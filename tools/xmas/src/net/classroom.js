// 학급 데이터 다루기 (학생·선생님 화면이 함께 써요). 데이터 구조는 xmas/docs/PLAN.md 4절.
//
// classes/{코드}/
//   meta        { name, grade, easy, mode, sendMax, cap, phase, locked, teacherUid, createdAt }
//   secret/pin  선생님 PIN (아무도 못 읽어요. 보안 규칙에서만 비교)
//   teacherAuth/{uid}  그 기기가 넣은 PIN (맞으면 선생님 기기)
//   roster/{sid} { name, absent }
//   claims/{sid} 이름을 누른 기기의 uid    members/{uid} sid
//   looks/{sid}  { hat, scarf }            presence/{sid} { x, z, r, p, e, et, t }
//   gifts/{gid}  { to, wrap, ribbon, n, at, hidden }       ← 트리 아래 상자(모두 읽음)
//   letters/{gid} { from, items, paper, font, seal, text }  ← 보낸 사람·선생님, 받는 사람은 선물 열기 뒤
//   sentBy/{sid}/{gid} true

import { isPractice } from './connect.js';

export const cls = (code) => `classes/${code}`;
export const SESSION_KEY = 'xmas-session';

// 연습 모드는 한 브라우저의 탭 하나가 학생 한 명이라 탭마다(sessionStorage), 진짜 기기는 기기마다(localStorage) 기억해요
const store = () => (isPractice() ? sessionStorage : localStorage);
export function loadSession() {
  try { return JSON.parse(store().getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
export function saveSession(s) {
  try { s ? store().setItem(SESSION_KEY, JSON.stringify(s)) : store().removeItem(SESSION_KEY); } catch { /* */ }
}

/** 명단 붙여 넣기 → [{ sid, name }] (빈 줄·번호·중복 정리) */
export function parseRoster(text) {
  const seen = new Set();
  const out = [];
  for (let line of text.split(/\r?\n|,/)) {
    line = line.replace(/^\s*\d+\s*[.)번:\-]?\s*/, '').trim().slice(0, 12);
    if (!line || seen.has(line)) continue;
    seen.add(line);
    out.push({ sid: `s${String(out.length + 1).padStart(2, '0')}`, name: line });
  }
  return out;
}

const randCode = () => String(1000 + Math.floor(Math.random() * 9000));

/** 새 학급 만들기 → 입장 코드 */
export async function createClass(db, { name, grade, easy, mode, sendMax = 1, cap = 3, roster, pin }) {
  let code = null;
  for (let i = 0; i < 20 && !code; i++) {
    const c = randCode();
    if (!(await db.get(`${cls(c)}/meta`))) code = c;
  }
  if (!code) throw new Error('입장 코드를 만들지 못했어요. 다시 눌러 주세요.');
  const r = {};
  for (const s of roster) r[s.sid] = { name: s.name };
  await db.update('', {
    [`${cls(code)}/meta`]: {
      name: name.slice(0, 20), grade: +grade || 0, easy: !!easy, mode, sendMax: +sendMax || 1, cap: +cap || 3,
      phase: 'play', locked: false, teacherUid: db.uid, createdAt: db.serverTime(),
    },
    [`${cls(code)}/secret/pin`]: String(pin),
    [`${cls(code)}/teacherAuth/${db.uid}`]: String(pin),
    [`${cls(code)}/roster`]: r,
  });
  return code;
}

/** 다른 기기에서 선생님 화면 열기: PIN이 맞으면 true */
export async function teacherLogin(db, code, pin) {
  if (!(await db.get(`${cls(code)}/meta`))) return { ok: false, reason: 'noclass' };
  await db.set(`${cls(code)}/teacherAuth/${db.uid}`, String(pin));
  try {
    // 선생님만 읽을 수 있는 곳을 읽어 봐요(연습 모드에서는 PIN을 직접 비교)
    if (db.kind === 'practice') return { ok: (await db.get(`${cls(code)}/secret/pin`)) === String(pin), reason: 'pin' };
    await db.get(`${cls(code)}/members`);
    return { ok: true };
  } catch (e) {
    console.warn('선생님 확인 실패', e?.message || e);
    return { ok: false, reason: 'pin' };
  }
}

/** 입장 화면에 필요한 것: 반 정보, 명단, 누가 들어왔는지 */
export async function readJoinInfo(db, code) {
  const meta = await db.get(`${cls(code)}/meta`);
  if (!meta) return null;
  const [roster, claims] = await Promise.all([db.get(`${cls(code)}/roster`), db.get(`${cls(code)}/claims`)]);
  return { meta, roster: roster || {}, claims: claims || {} };
}

/** 내 이름 누르기. 다른 기기가 먼저 눌렀으면 false */
export async function claimName(db, code, sid) {
  const r = await db.transaction(`${cls(code)}/claims/${sid}`, (cur) => (cur == null || cur === db.uid ? db.uid : undefined));
  if (!r.committed || r.value !== db.uid) return false;
  await db.set(`${cls(code)}/members/${db.uid}`, sid);
  return true;
}

export const setLook = (db, code, sid, look) => db.set(`${cls(code)}/looks/${sid}`, { hat: look.hat, scarf: look.scarf });

export function setPresence(db, code, sid, p) {
  return db.set(`${cls(code)}/presence/${sid}`, { ...p, t: db.serverTime() });
}

/**
 * 선물 보내기: 트리 아래 상자(gifts) + 편지(letters) + 내 보낸 칸(sentBy/나/칸) + 받은 수(recv)+1 을 한 번에 써요.
 * 두 학생이 동시에 같은 친구에게 보내면 한 명은 거절돼요 → 새 숫자를 읽어서 다시 시도해요.
 * 돌려주는 값: { ok, gid, reason }  reason: 'full'(상한) | 'nomore'(더 못 보냄) | 'error'
 */
export async function sendGift(db, code, sid, g, { tries = 8 } = {}) {
  const c = cls(code);
  for (let i = 0; i < tries; i++) {
    const [meta, mine, recvNow] = await Promise.all([db.get(`${c}/meta`), db.get(`${c}/sentBy/${sid}`), db.get(`${c}/recv/${g.to}`)]);
    const max = meta?.mode === 'choose' ? meta.sendMax || 1 : 1;
    const used = Object.keys(mine || {});
    const slot = [1, 2, 3].find((k) => k <= max && !used.includes(String(k)));
    if (!slot) return { ok: false, reason: 'nomore' };
    const n = (recvNow || 0) + 1;
    if (meta?.mode === 'choose' && n > (meta.cap || 3)) return { ok: false, reason: 'full' };
    const gid = db.newKey();
    try {
      await db.update('', {
        [`${c}/gifts/${gid}`]: { to: g.to, wrap: g.wrap, ribbon: g.ribbon, n: g.items.length, at: db.serverTime(), slot },
        [`${c}/letters/${gid}`]: { from: sid, items: g.items, paper: g.paper, font: g.font, seal: g.seal, text: g.text || '', ...(g.drawing ? { drawing: g.drawing } : {}) },
        [`${c}/sentBy/${sid}/${slot}`]: gid,
        [`${c}/recv/${g.to}`]: n,
      });
      return { ok: true, gid };
    } catch (e) {
      console.warn('보내기 다시 시도', i + 1, e?.message || e);
      // 부딪히면 점점 길게, 학생마다 다르게 기다렸다가 다시 (최대 약 2.5초)
      await new Promise((r) => setTimeout(r, Math.min(2500, 150 * 2 ** i) * (0.5 + Math.random())));
    }
  }
  return { ok: false, reason: 'error' };
}

// ── 선생님 기능 (보안 규칙에서 선생님 기기만 쓸 수 있어요)

/** 짝 정하기(무작위·마니또): { 주는 sid: 받는 sid } 를 통째로 써요 */
export function writeAssign(db, code, assign) {
  return db.set(`${cls(code)}/assign`, Object.keys(assign).length ? assign : null);
}

export const setAbsent = (db, code, sid, on) => db.set(`${cls(code)}/roster/${sid}/absent`, on ? true : null);
export const setMeta = (db, code, patch) => db.update(`${cls(code)}/meta`, patch);

/** 채워주기: 학생들에게 "○○에게 아직 선물이 없어요" 알림 */
export function sendNudges(db, code, helpers, friend) {
  const upd = {};
  for (const h of helpers) upd[`${cls(code)}/nudges/${h}`] = { friend, at: db.serverTime() };
  return db.update('', upd);
}

/** 산타 선생님 선물 */
export async function sendTeacherGift(db, code, to, { items, text }) {
  const c = cls(code);
  const gid = db.newKey();
  const n = ((await db.get(`${c}/recv/${to}`)) || 0) + 1;
  await db.update('', {
    [`${c}/gifts/${gid}`]: { to, wrap: 'gold', ribbon: 'red', n: items.length, at: db.serverTime(), fromTeacher: true },
    [`${c}/letters/${gid}`]: { from: 'teacher', items, paper: 'cream', font: 'hand', seal: 'star', text },
    [`${c}/recv/${to}`]: n,
  });
  return gid;
}

/** 편지 숨기기/보이기 */
/** 선생님이 더한 비속어 (쉼표로 구분) */
export const setExtraWords = (db, code, text) => db.set(`${cls(code)}/meta/extraWords`, String(text || '').slice(0, 500) || null);

export const setHidden = (db, code, gid, on) => db.set(`${cls(code)}/gifts/${gid}/hidden`, on ? true : null);

/** 선생님: 이름 풀어 주기(다른 기기에서 다시 고를 수 있게) */
export async function releaseName(db, code, sid) {
  const uid = await db.get(`${cls(code)}/claims/${sid}`);
  const upd = { [`${cls(code)}/claims/${sid}`]: null, [`${cls(code)}/presence/${sid}`]: null };
  if (uid) upd[`${cls(code)}/members/${uid}`] = null;
  await db.update('', upd);
}

export const setLocked = (db, code, on) => db.set(`${cls(code)}/meta/locked`, !!on);
