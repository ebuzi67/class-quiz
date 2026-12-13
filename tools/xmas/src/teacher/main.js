// 선생님 화면: 학급 만들기 / 다른 기기에서 열기(코드+PIN) → 입장 코드·QR, 학생 접속·선물 현황.
// (받는 친구 3모드·채워주기·선물 열기는 마일스톤 6·7에서 이어서 붙어요)
import '../ui/fonts.css';
import '../ui/tokens.css';
import '../ui/components.css';
import './teacher.css';
import qrcode from 'qrcode-generator';
import { h } from '../ui/dom.js';
import { connect, isPractice } from '../net/connect.js';
import * as net from '../net/classroom.js';
import * as assignLogic from '../logic/assign.js';
import { findBad, parseExtra } from '../logic/filter.js';
import { SHOPS, GIFTS } from '../config/gifts.js';
import { askOpen } from '../ui/openwarn.js';
import { closeOpening } from '../net/opening.js';
import '../ui/opening.css';

const app = document.getElementById('app');
const T_KEY = 'xmas-teacher';
const loadT = () => { try { return JSON.parse(localStorage.getItem(T_KEY) || 'null'); } catch { return null; } };
const saveT = (v) => { try { v ? localStorage.setItem(T_KEY, JSON.stringify(v)) : localStorage.removeItem(T_KEY); } catch { /* */ } };

const MODES = [
  ['random', '무작위', '모두 한 명에게 주고 한 명에게 받아요. 받는 친구가 바로 보여요.'],
  ['manito', '마니또', '배정은 무작위와 같고, 보낸 사람은 "선물 열기" 뒤에 공개돼요.'],
  ['choose', '직접 선택', '학생이 받을 친구를 골라요. 못 받는 친구가 없게 보호 장치가 있어요.'],
];

let db;

function joinURL(code) {
  const u = new URL('./', location.href);
  u.search = `?c=${code}${new URLSearchParams(location.search).has('practice') ? '&practice' : ''}`;
  return u.href;
}
function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

function header(title, sub) {
  return h('div.t-head', {},
    h('div', {}, h('div.eyebrow', {}, 'Snowflake Village · Teacher'), h('h1', {}, title), sub ? h('p', {}, sub) : null),
    h('a.pill', { href: './' + location.search, style: { textDecoration: 'none' } }, '🎄 학생 화면 열기'));
}

function practiceBanner() {
  return isPractice()
    ? h('div.practice-banner', {}, h('b', {}, '연습 모드예요. '), 'Firebase 설정 전이라 이 기기(같은 브라우저) 안에서만 함께 써요. ',
      '새 탭에서 학생 화면을 여러 개 열면 친구들이 들어온 것처럼 해 볼 수 있어요.')
    : null;
}

// ── 시작: 새 학급 만들기 / 이미 만든 학급 열기
function startView(tab = 'new', err = '', keepCode = '') {
  const tabs = h('div.t-tabs', {},
    h('button.pill', { 'aria-pressed': String(tab === 'new'), onclick: () => startView('new') }, '새 학급 만들기'),
    h('button.pill', { 'aria-pressed': String(tab === 'open'), onclick: () => startView('open') }, '만든 학급 열기'));
  const body = tab === 'new' ? newForm(err) : openForm(err, keepCode);
  app.replaceChildren(h('div.t-wrap', {}, header('우리 반 눈꽃마을', '종강 수업에서 반 친구에게 선물을 보내는 마을'), practiceBanner(),
    h('div.t-card', { style: { maxWidth: '640px' } }, tabs, body),
    h('details.t-card.t-guide', { style: { maxWidth: '640px', marginTop: '16px' } },
      h('summary', {}, '📋 수업 진행 순서 (40분) 보기'),
      h('ol', {},
        h('li', {}, h('b', {}, '준비 10분 · '), '코드·QR 띄우기 → 학생 입장(이름·색) → 결석 표시 → 입장 잠그기 → (무작위·마니또) 짝 정하기'),
        h('li', {}, h('b', {}, '활동 25분 · '), '가게에서 담기 → 우체국에서 포장·편지 → 우체통. 선생님은 🔴 못 받은 친구·편지 확인'),
        h('li', {}, h('b', {}, '선물 열기 5분 · '), '전자칠판에서 🎁 선물 열기 → 🧦 상자 열기 → 📜 기록 카드'),
        h('li', {}, h('b', {}, '끝나면 · '), '🗑 학급 데이터 지우기')))));
}

function newForm(err) {
  const f = h('form.t-form', {},
    h('label', {}, '반 이름', h('small', {}, '예: 5학년 2반')),
    h('input', { type: 'text', name: 'name', required: true, maxlength: '20', placeholder: '5학년 2반' }),
    h('div.row2', {},
      h('div', {}, h('label', {}, '학년', h('small', {}, '1~2학년은 쉬운 모드')),
        h('select', { name: 'grade' }, [1, 2, 3, 4, 5, 6].map((g) => h('option', { value: g, selected: g === 5 }, `${g}학년`)))),
      h('div', {}, h('label', {}, '선생님 PIN', h('small', {}, '숫자 4~6자리')),
        h('input', { type: 'password', name: 'pin', inputmode: 'numeric', required: true, pattern: '[0-9]{4,6}', maxlength: '6', placeholder: '••••••', autocomplete: 'new-password' }))),
    h('label', {}, '학생 명단', h('small', {}, '한 줄에 한 명. 이름이나 별명만 적어요')),
    h('textarea', { name: 'roster', required: true, placeholder: '김하늘\n이바다\n박서준\n…' }),
    h('label', {}, '받는 친구 방식'),
    h('div.mode-pick', {}, MODES.map(([v, t, d], i) => h('label', {}, h('input', { type: 'radio', name: 'mode', value: v, checked: i === 0 }), h('span', {}, t, h('small', {}, d))))),
    err ? h('div.t-error', {}, err) : null,
    h('div', { style: { height: '14px' } }),
    h('button.cta', { type: 'submit' }, '학급 만들기'),
    h('p.t-note', {}, 'PIN은 전자칠판 같은 다른 기기에서 선생님 화면을 열 때 써요. 학생에게 알려 주지 마세요. 학생 정보는 이름만 저장되고, 수업이 끝나면 한 번에 지울 수 있어요.'));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const roster = net.parseRoster(fd.get('roster'));
    if (roster.length < 2) return startView('new', '학생을 두 명 이상 적어 주세요.');
    if (!/^\d{4,6}$/.test(fd.get('pin'))) return startView('new', 'PIN은 숫자 4~6자리로 적어 주세요.');
    const btn = f.querySelector('.cta');
    btn.disabled = true;
    btn.textContent = '만드는 중…';
    try {
      const grade = +fd.get('grade');
      const code = await net.createClass(db, {
        name: fd.get('name').trim(), grade, easy: grade <= 2, mode: fd.get('mode'), roster, pin: fd.get('pin'),
      });
      saveT({ code });
      dashboard(code);
    } catch (er) {
      console.error(er);
      startView('new', `만들지 못했어요: ${er.message || er}`);
    }
  };
  return f;
}

function openForm(err, keepCode = '') {
  const last = loadT();
  const f = h('form.t-form', {},
    h('div.row2', {},
      h('div', {}, h('label', {}, '입장 코드'), h('input', { type: 'text', name: 'code', inputmode: 'numeric', maxlength: '4', required: true, value: keepCode || last?.code || '' })),
      h('div', {}, h('label', {}, '선생님 PIN'), h('input', { type: 'password', name: 'pin', inputmode: 'numeric', maxlength: '6', required: true, autocomplete: 'current-password' }))),
    err ? h('div.t-error', {}, err) : null,
    h('div', { style: { height: '14px' } }),
    h('button.cta', { type: 'submit' }, '선생님 화면 열기'),
    h('p.t-note', {}, '전자칠판이나 다른 노트북에서도 같은 학급을 열 수 있어요.'));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const code = String(fd.get('code')).trim();
    const r = await net.teacherLogin(db, code, String(fd.get('pin')).trim()).catch(() => ({ ok: false, reason: 'pin' }));
    if (!r.ok) return startView('open', r.reason === 'noclass' ? `${code}번 학급을 찾지 못했어요.` : 'PIN이 맞지 않아요.', code);
    saveT({ code });
    dashboard(code);
  };
  return f;
}

// ── 대시보드
function dashboard(code) {
  const c = net.cls(code);
  const live = { meta: {}, roster: {}, claims: {}, presence: {}, gifts: {}, sentBy: {}, assign: {}, letters: {}, recv: {} };
  const statsEl = h('div.stats');
  const zeroEl = h('div');
  const kidsEl = h('div.kids');
  const ruleEl = h('div');
  const lettersEl = h('div.letters');
  const openEl = h('div');
  const setEl = h('div');
  const lockBtn = h('button.btn-line');
  const titleEl = h('h1');
  const url = joinURL(code);

  app.replaceChildren(h('div.t-wrap', {},
    h('div.t-head', {},
      h('div', {}, h('div.eyebrow', {}, 'Snowflake Village · Teacher'), titleEl, h('p', {}, '학생은 태블릿에서 QR을 찍거나 입장 코드를 넣어 들어와요.')),
      h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        h('a.pill', { href: url, target: '_blank', style: { textDecoration: 'none' } }, '🎄 학생 화면'),
        h('a.pill', { href: `./board.html?c=${code}${new URLSearchParams(location.search).has('practice') ? '&practice' : ''}`, target: '_blank', style: { textDecoration: 'none' } }, '🖥 전자칠판 화면'),
        h('button.pill', { onclick: () => { saveT(null); startView('open'); } }, '나가기'),
        h('button.pill', { onclick: () => wipe() }, '🗑 학급 데이터 지우기'))),
    practiceBanner(),
    h('div.t-grid', {},
      h('div', { style: { display: 'grid', gap: '16px' } },
        h('div.t-card.code-box', {},
          h('div.eyebrow', {}, 'Class Code'),
          h('div.big-code', {}, code),
          h('div.qr', { html: qrSvg(url) }),
          h('div.url', {}, url),
          h('div.t-actions', { style: { justifyContent: 'center' } },
            h('button.btn-line', { onclick: () => bigCode(code, url) }, '🖥 크게 보여 주기'),
            lockBtn)),
        h('div.t-card', {}, h('div.eyebrow', {}, 'Who Gets What'), h('h2.title', {}, '받는 친구 방식'), ruleEl),
        h('div.t-card', {}, h('div.eyebrow', {}, 'Open the Gifts'), h('h2.title', {}, '선물 열기'), openEl),
        h('div.t-card', {},
          h('div.eyebrow', {}, 'Class Gallery'),
          h('h2.title', {}, '📷 학급 갤러리'),
          h('p.sub', {}, '학생이 포토존에서 찍은 사진을 저장하면 여기에 모여요. 한 학생당 최근 10장까지 남아요.'),
          h('button.cta', { onclick: () => openGallery() }, '📷 갤러리 모아 보기')),
        h('div.t-card', {}, h('div.eyebrow', {}, 'Class Settings'), h('h2.title', {}, '학급 설정'), setEl)),
      h('div', { style: { display: 'grid', gap: '16px' } },
        h('div.t-card', {},
          h('div.eyebrow', {}, 'Students'),
          h('h2.title', {}, '우리 반 친구들'),
          h('p.sub', {}, '🟢 마을에 있음 · ✉️ 보낸 선물 · 🎁 받은 선물. 받은 선물이 0개인 친구는 빨갛게 보여요.'),
          statsEl, zeroEl, kidsEl,
          h('p.t-note', {}, '오늘 오지 않은 친구는 "결석"을 눌러 주세요. 받는 친구 정하기에서 빠져요. "이름 풀기"는 학생이 다른 기기로 바꿔 들어갈 때 눌러요.')),
        h('div.t-card', {},
          h('div.eyebrow', {}, 'Letters'),
          h('h2.title', {}, '편지 확인'),
          h('p.sub', {}, '"선물 열기" 전에 편지를 읽어 볼 수 있어요. 숨긴 편지는 받는 친구에게 보이지 않아요(선물은 그대로 받아요).'),
          lettersEl)))));

  // 학급 데이터 지우기: 전체 삭제(학급 통째로) 또는 선택 삭제(명단·선물·편지)
  function wipe() {
    let kind = 'pick';
    const box = (name, label, note) => h('label.wipe-opt', {},
      h('input', { type: 'checkbox', name, onchange: sync }), h('span', {}, h('b', {}, label), h('small', {}, note)));
    const optR = box('roster', '명단', '학생 이름·접속·짝·갤러리 사진을 지워요. 선물·편지도 함께 지워져요.');
    const optG = box('gifts', '선물', '트리 아래 선물을 모두 지워요. 편지도 함께 지워져요.');
    const optL = box('letters', '편지', '편지 글과 그림만 지워요. 선물 상자는 남아요.');
    const [cbR, cbG, cbL] = [optR, optG, optL].map((o) => o.querySelector('input'));
    const pickEl = h('div.wipe-opts', {}, optR, optG, optL);
    const descEl = h('p.sub');
    const codeIn = h('input', { type: 'text', inputmode: 'numeric', maxlength: '4', placeholder: code, oninput: sync, 'aria-label': '입장 코드 확인' });
    const errEl = h('div');
    const goBtn = h('button.cta', { style: { flex: 1 }, onclick: go });
    const tabs = h('div.pills', { style: { marginBottom: '10px' } },
      [['pick', '선택 삭제'], ['all', '전체 삭제']].map(([v, t]) => h('button.pill', { 'data-kind': v, onclick: () => { kind = v; sync(); } }, t)));
    function sync() {
      for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
      // 명단을 지우면 선물·편지도, 선물을 지우면 편지도 함께 지워져요
      if (cbR.checked) cbG.checked = true;
      if (cbG.checked) cbL.checked = true;
      cbG.disabled = cbR.checked;
      cbL.disabled = cbG.checked;
      pickEl.hidden = kind !== 'pick';
      descEl.textContent = kind === 'all'
        ? '이 학급의 명단·선물·편지·설정을 모두 지우고 학급을 없애요. 입장 코드도 더 쓸 수 없어요.'
        : '지울 것을 골라 주세요. 학급 코드와 PIN, 학급 설정은 그대로 남아요.';
      const any = kind === 'all' || cbL.checked;
      goBtn.textContent = kind === 'all' ? '🗑 학급 전체 지우기' : '🗑 고른 것 지우기';
      goBtn.disabled = !any || codeIn.value.trim() !== code;
    }
    async function go() {
      if (codeIn.value.trim() !== code) return;
      goBtn.disabled = true;
      try {
        if (kind === 'all') {
          o.remove();
          for (const off of unsubs) off?.();
          await db.remove(c);
          saveT(null);
          startView('new', '');
          alert('학급 데이터를 모두 지웠어요.');
          return;
        }
        const pick = { roster: cbR.checked, gifts: cbG.checked, letters: cbL.checked };
        await net.wipeParts(db, code, pick);
        o.remove();
        const done = [pick.roster && '명단', pick.gifts && '선물', pick.letters && '편지'].filter(Boolean).join('·');
        alert(`${done}을(를) 지웠어요.${pick.roster ? '\n"우리 반 친구들"에서 새 명단을 넣으면 같은 입장 코드로 다시 쓸 수 있어요.' : ''}`);
      } catch (er) {
        console.error(er);
        errEl.replaceChildren(h('div.t-error', {}, `지우지 못했어요: ${er.message || er}`));
        sync();
      }
    }
    const o = h('div.modal-back.wipe-modal', { onclick: (e) => e.target === o && o.remove() },
      h('div.t-card.modal.t-form', {},
        h('div.eyebrow', {}, 'Delete Class Data'),
        h('h2.title', {}, '🗑 학급 데이터 지우기'),
        tabs, descEl, pickEl,
        h('label', {}, `지우려면 입장 코드 ${code}를 적어 주세요 (되돌릴 수 없어요)`), codeIn,
        errEl,
        h('div.t-actions', {},
          h('button.btn-line', { onclick: () => o.remove() }, '취소'),
          goBtn)));
    sync();
    document.body.append(o);
    codeIn.focus();
  }
  const unsubs = [];

  // 지금 상황을 한 번에 계산해요
  function facts() {
    const { roster, gifts, sentBy, recv: recvNode } = live;
    const ids = Object.keys(roster).sort();
    const present = ids.filter((s) => !roster[s].absent);
    const recv = {};
    for (const g of Object.values(gifts)) recv[g.to] = (recv[g.to] || 0) + 1;
    const sentCount = {}, sentTo = {};
    for (const s of ids) {
      const gids = Object.values(sentBy[s] || {});
      sentCount[s] = gids.length;
      sentTo[s] = new Set(gids.map((gid) => gifts[gid]?.to).filter(Boolean));
    }
    const sentSet = new Set(ids.filter((s) => sentCount[s] > 0));
    const zero = present.filter((s) => !recv[s]);
    return { ids, present, recv, recvNode, sentCount, sentTo, sentSet, zero };
  }
  const nameOf = (sid) => (sid === 'teacher' ? '🎅 산타 선생님' : live.roster[sid]?.name || '?');

  // ── 받는 친구 방식
  async function makePairs() {
    const f = facts();
    if (f.present.length < 2) return alert('출석한 친구가 두 명 이상이어야 짝을 정할 수 있어요.');
    if (f.sentSet.size) return alert('이미 선물을 보낸 친구가 있어서 짝을 다시 정할 수 없어요.\n오늘 결석·지각한 친구는 "결석" 버튼으로 바꾸면 짝이 알아서 이어져요.');
    const had = Object.keys(live.assign).length;
    if (had && !confirm('짝을 새로 정할까요? 학생들 화면의 받는 친구가 바뀌어요.')) return;
    const a = assignLogic.makeCircle(f.present);
    const problems = assignLogic.checkAssignment(a, f.present);
    if (problems.length) return alert('짝 정하기에 문제가 있어요: ' + problems.join(', '));
    await net.writeAssign(db, code, a);
  }
  async function setMode(mode) {
    const f = facts();
    if (mode === live.meta.mode) return;
    if (Object.keys(live.gifts).some((g) => !live.gifts[g].fromTeacher)) return alert('이미 학생이 보낸 선물이 있어서 방식을 바꿀 수 없어요.');
    await net.setMeta(db, code, { mode });
    if (mode === 'choose') await net.writeAssign(db, code, {});
    void f;
  }
  function renderRules() {
    const { meta, assign } = live;
    const mode = meta.mode || 'random';
    const f = facts();
    const pairs = Object.keys(assign).length;
    const missing = f.present.filter((s) => !(s in assign));
    const pills = h('div.pills', { style: { marginBottom: '10px' } }, MODES.map(([v, t]) => h('button.pill', { 'aria-pressed': String(mode === v), onclick: () => setMode(v) }, t)));
    const desc = h('p.sub', {}, MODES.find((m) => m[0] === mode)?.[2] || '');
    let body;
    if (mode === 'choose') {
      const sel = (key, label, opts, val) => h('label.rule-row', {}, h('span', {}, label),
        h('select', { onchange: (e) => net.setMeta(db, code, { [key]: +e.target.value }) }, opts.map((o) => h('option', { value: o, selected: o === val }, `${o}개`))));
      body = h('div', {},
        sel('sendMax', '한 학생이 보낼 수 있는 선물', [1, 2, 3], meta.sendMax || 1),
        sel('cap', '한 친구가 받을 수 있는 선물(상한)', [1, 2, 3, 4, 5], meta.cap || 3),
        h('p.t-note', {}, '학생 화면에서 아직 못 받은 친구가 맨 위(⭐)에 나오고, 상한에 닿은 친구는 고를 수 없어요(🎁).'));
    } else {
      body = h('div', {},
        h('button.cta', { onclick: makePairs }, pairs ? '🎲 짝 다시 정하기' : '🎲 짝 정하기'),
        h('p.t-note', {}, pairs
          ? `출석한 ${f.present.length}명이 한 바퀴로 이어졌어요. 모두 한 명에게 주고 한 명에게 받아요.${mode === 'manito' ? ' 보낸 사람은 "선물 열기" 뒤에 공개돼요.' : ''}`
          : '결석한 친구에게 먼저 "결석"을 누른 다음 짝을 정해 주세요.'),
        pairs && missing.length ? h('div.t-error', {}, `짝이 없는 친구: ${missing.map(nameOf).join(', ')} — "결석"을 껐다 켜거나 짝을 다시 정해 주세요.`) : null);
    }
    ruleEl.replaceChildren(pills, desc, body);
  }

  // ── 결석 표시: 짝이 있으면 고리에서 빼고(이어 붙이고), 다시 오면 끼워 넣어요
  async function toggleAbsent(sid) {
    const r = live.roster[sid];
    const on = !r.absent;
    const f = facts();
    if (on && f.sentSet.has(sid) && !confirm(`${r.name}는 이미 선물을 보냈어요. 그래도 결석으로 할까요?`)) return;
    await net.setAbsent(db, code, sid, on);
    if ((live.meta.mode || 'random') === 'choose' || !Object.keys(live.assign).length) return;
    const res = on ? assignLogic.removeFromCircle(live.assign, sid, f.sentSet) : assignLogic.insertIntoCircle(live.assign, sid, f.sentSet);
    await net.writeAssign(db, code, res.assign);
    if (res.note?.type === 'orphan') alert(`${nameOf(res.note.sid)}에게 줄 친구가 없어졌어요(이미 ${r.name}에게 보낸 친구가 있어요).\n🎅 선생님 선물로 채워 주세요.`);
    if (res.note?.type === 'alone') alert(`${r.name}의 짝을 찾지 못했어요. 짝을 다시 정하거나 🎅 선생님 선물을 보내 주세요.`);
  }

  // ── 채워주기: 0개인 친구를 아직 덜 보낸 학생들에게 추천해요
  async function help(sid) {
    const f = facts();
    const helpers = assignLogic.pickHelpers({ present: f.present, zero: sid, sentCount: f.sentCount, sentTo: f.sentTo, sendMax: live.meta.sendMax || 1 });
    if (!helpers.length) {
      return alert(`${nameOf(sid)}에게 보내 줄 수 있는 친구가 없어요(모두 다 보냈어요).\n"한 학생이 보낼 수 있는 선물"을 늘리거나 🎅 선생님 선물을 보내 주세요.`);
    }
    await net.sendNudges(db, code, helpers, sid);
    alert(`${helpers.map(nameOf).join(', ')}에게 "${nameOf(sid)}에게 아직 선물이 없어요" 알림을 보냈어요.`);
  }

  function render() {
    const { meta, roster, claims, presence, gifts, assign } = live;
    const mode = meta.mode || 'random';
    titleEl.textContent = meta.name || '우리 반';
    lockBtn.textContent = meta.locked ? '🔒 입장 잠금 풀기' : '🔓 입장 잠그기';
    lockBtn.onclick = () => net.setLocked(db, code, !meta.locked);
    const f = facts();
    const online = f.present.filter((s) => presence[s]).length;
    const sentKids = f.present.filter((s) => f.sentCount[s]).length;
    statsEl.replaceChildren(
      h('div.stat', {}, h('b', {}, `${online}/${f.present.length}`), '마을에 있음'),
      h('div.stat', {}, h('b', {}, `${sentKids}/${f.present.length}`), '선물 보냄'),
      h('div.stat', {}, h('b', {}, Object.keys(gifts).length), '트리 아래 선물'),
      h(`div.stat${f.zero.length ? '.warn' : ''}`, {}, h('b', {}, f.zero.length), '아직 못 받음 🔴'));
    zeroEl.replaceChildren(f.zero.length && Object.keys(gifts).length
      ? h('div.zero-banner', {}, h('b', {}, `🔴 아직 선물이 없는 친구 ${f.zero.length}명: `), f.zero.map(nameOf).join(', '),
        h('span', {}, mode === 'choose' ? ' — 카드의 "채워주기"로 다른 친구에게 알리거나 🎅 선생님 선물을 보내 주세요.' : ' — 짝이 아직 안 보냈거나 결석했을 수 있어요. 필요하면 🎅 선생님 선물을 보내 주세요.'))
      : '');
    // 명단이 비면 새 명단 넣는 칸을 보여 줘요(다시 그려도 쓰던 글이 남게 한 번만 만들어요)
    if (f.ids.length) rosterEl = null;
    if (!f.ids.length) kidsEl.replaceChildren(rosterEl ||= rosterForm());
    else kidsEl.replaceChildren(...f.ids.map((sid) => {
      const r = roster[sid];
      const isZero = !r.absent && !f.recv[sid];
      const acts = h('div.acts', {},
        h('button.mini2', { onclick: () => toggleAbsent(sid) }, r.absent ? '출석으로' : '결석'),
        isZero && mode === 'choose' ? h('button.mini2.help', { onclick: () => help(sid) }, '🙋 채워주기') : null,
        isZero ? h('button.mini2.help', { onclick: () => santaGift(sid) }, '🎅 선물') : null,
        claims[sid] ? h('button.mini2', { onclick: () => confirm(`${r.name}의 이름을 풀까요? 다른 기기에서 다시 고를 수 있어요.`) && net.releaseName(db, code, sid) }, '이름 풀기') : null);
      return h(`div.kid${presence[sid] ? '.on' : ''}${isZero && Object.keys(gifts).length ? '.zero' : ''}${r.absent ? '.absent' : ''}`, {},
        h('div.nm', {}, h('i'), r.name, r.absent ? h('small.tag', {}, '오늘 결석') : null),
        h('div.meta', {},
          h('span', {}, r.absent ? '빠짐' : claims[sid] ? (presence[sid] ? '마을에 있음' : '들어왔음') : '아직'),
          h('span', {}, `✉️ ${f.sentCount[sid] || 0}`), h('span', {}, `🎁 ${f.recv[sid] || 0}`)),
        mode !== 'choose' && assign[sid] ? h('div.pair', {}, `→ ${nameOf(assign[sid])}`) : null,
        acts);
    }));
    renderRules();
    renderLetters();
    renderOpen(f);
    renderSettings();
  }

  // ── 쉬운 모드, 비속어 단어 더하기
  let wordsDraft = null;
  function renderSettings() {
    const { meta } = live;
    if (setEl.contains(document.activeElement)) return; // 단어를 쓰는 중에는 다시 그리지 않아요
    const sw = h('button.switch', { role: 'switch', 'aria-checked': String(!!meta.easy), 'aria-label': '쉬운 모드', onclick: () => net.setMeta(db, code, { easy: !meta.easy }) });
    const words = h('textarea', { rows: '2', placeholder: '예: 메롱, 똥개', 'aria-label': '더할 비속어' });
    words.value = wordsDraft ?? (meta.extraWords || '');
    words.oninput = () => { wordsDraft = words.value; };
    setEl.replaceChildren(
      h('div.menu-row', {}, h('div', {}, h('b', {}, '쉬운 모드 (1~2학년)'), h('small', {}, '글씨·버튼이 커지고, 편지를 문장 칩으로 써요')), sw),
      h('div.t-form', {},
        h('label', {}, '비속어 단어 더하기', h('small', {}, '쉼표로 구분 · 기본 목록은 이미 들어 있어요')),
        words,
        h('div.t-actions', {}, h('button.btn-line', { onclick: async () => { await net.setExtraWords(db, code, words.value); wordsDraft = null; alert('저장했어요. 학생들이 편지를 쓸 때 바로 적용돼요.'); } }, '단어 저장'))));
  }

  // ── 선물 열기 (전자칠판 화면에서도 할 수 있어요)
  function renderOpen(f) {
    const phase = live.meta.phase || 'play';
    if (phase === 'opened') {
      openEl.replaceChildren(
        h('p.sub', {}, '🧦 선물이 열렸어요! 학생들은 반짝이는 양말을 눌러 선물을 열어요. 새 선물은 더 보낼 수 없어요.'),
        h('div.t-actions', {},
          h('a.btn-line', { href: `./board.html?c=${code}${new URLSearchParams(location.search).has('practice') ? '&practice' : ''}`, target: '_blank', style: { textDecoration: 'none', display: 'grid', placeItems: 'center' } }, '📜 기록 카드(전자칠판)'),
          h('button.btn-line', { onclick: () => confirm('선물 열기를 다시 닫을까요? (연습할 때만 쓰세요)') && closeOpening(db, code) }, '다시 닫기')));
    } else if (phase === 'counting') {
      openEl.replaceChildren(h('p.sub', {}, '두근두근… 카운트다운 중이에요!'));
    } else {
      openEl.replaceChildren(
        h('p.sub', {}, f.zero.length ? `아직 선물이 없는 친구가 ${f.zero.length}명 있어요. 열기 전에 알려 드릴게요.` : '모두 선물을 받았어요. 수업 마지막에 눌러 주세요!'),
        h('button.cta', { onclick: () => askOpen({ db, code, roster: live.roster, gifts: live.gifts }) }, '🎁 선물 열기'),
        h('p.t-note', {}, '전자칠판에 "🖥 전자칠판 화면"을 띄우고 거기서 눌러도 돼요. 모든 학생 화면에서 5초 카운트다운 뒤 선물이 열려요.'));
    }
  }

  // ── 편지 확인·숨기기
  function renderLetters() {
    const { gifts, letters } = live;
    const list = Object.entries(gifts).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    if (!list.length) return lettersEl.replaceChildren(h('p.t-note', {}, '아직 보낸 선물이 없어요.'));
    lettersEl.replaceChildren(...list.map(([gid, g]) => {
      const L = letters[gid] || {};
      const items = (L.items || []).map((id) => GIFTS[id]?.name || id).join(', ');
      return h(`div.letter-row${g.hidden ? '.hidden-l' : ''}`, {},
        h('div.lr-head', {}, h('b', {}, `${nameOf(L.from)} → ${nameOf(g.to)}`), h('small', {}, items),
          h('button.mini2', { onclick: () => net.setHidden(db, code, gid, !g.hidden) }, g.hidden ? '다시 보이기' : '숨기기')),
        h('div.lr-text', {}, L.text || (L.drawing ? '' : '(편지 없이 선물만)')),
        L.drawing ? h('img.lr-drawing', { src: L.drawing, alt: '그림 편지' }) : null,
        findBad(L.text, parseExtra(live.meta.extraWords)).length ? h('div.lr-note', {}, `⚠️ 확인이 필요한 말: ${findBad(L.text, parseExtra(live.meta.extraWords)).join(', ')}`) : null,
        g.hidden ? h('div.lr-note', {}, '숨김 — 받는 친구에게 이 편지가 보이지 않아요') : null);
    }));
  }

  // ── 명단이 비었을 때: 새 명단 넣기(같은 입장 코드로 다시 쓰기)
  let rosterEl = null;
  function rosterForm() {
    const ta = h('textarea', { rows: '6', placeholder: '1. 김하늘\n2. 이바다\n3. 박구름' });
    const err = h('div');
    return h('div.t-form.roster-new', { style: { gridColumn: '1 / -1' } },
      h('p.sub', {}, '명단이 비어 있어요. 학생 이름을 한 줄에 한 명씩 넣어 주세요.'),
      ta, err,
      h('button.cta', {
        style: { marginTop: '10px' },
        onclick: async (e) => {
          const list = net.parseRoster(ta.value);
          if (list.length < 2) return err.replaceChildren(h('div.t-error', {}, '이름을 두 명 이상 넣어 주세요.'));
          e.currentTarget.disabled = true;
          await net.setRoster(db, code, list);
        },
      }, `📋 명단 넣기`));
  }

  // ── 학급 갤러리: 사진이 많으면 무거워서, 열 때만 한 번 읽어요
  async function openGallery() {
    const grid = h('div.gal-grid');
    const countEl = h('span.gal-count');
    const fileName = (p) => {
      const d = new Date(p.at || Date.now()), z = (n) => String(n).padStart(2, '0');
      return `class-photo-${code}-${p.sid}-${d.getMonth() + 1}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`;
    };
    const download = async (p) => {
      const blob = await (await fetch(p.img)).blob();
      const href = URL.createObjectURL(blob);
      const a = h('a', { href, download: fileName(p) });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
    };
    const when = (at) => (at ? new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
    let photos = [];
    const big = (p) => {
      const b = h('div.gal-big', { onclick: (e) => e.target === b && b.remove() },
        h('img', { src: p.img, alt: `${nameOf(p.sid)}의 사진` }),
        h('div.gal-big-bar', {},
          h('b', {}, `${nameOf(p.sid)} · ${when(p.at)}`),
          h('button.pill', { onclick: () => download(p) }, '💾 내려받기'),
          h('button.pill', { onclick: () => b.remove() }, '닫기')));
      document.body.append(b);
    };
    async function load() {
      grid.replaceChildren(h('p.t-note', {}, '사진을 불러오는 중…'));
      try { photos = await net.readGallery(db, code); } catch (er) { grid.replaceChildren(h('div.t-error', {}, `불러오지 못했어요: ${er.message || er}`)); return; }
      countEl.textContent = `${photos.length}장`;
      if (!photos.length) return grid.replaceChildren(h('p.t-note', {}, '아직 올라온 사진이 없어요. 학생이 포토존에서 사진을 찍고 "사진 저장하기"를 누르면 여기에 모여요.'));
      grid.replaceChildren(...photos.map((p) => h('figure.gal-item', {},
        h('img', { src: p.img, alt: `${nameOf(p.sid)}의 사진`, loading: 'lazy', onclick: () => big(p) }),
        h('figcaption', {}, h('b', {}, nameOf(p.sid)), h('small', {}, when(p.at))),
        h('div.gal-acts', {},
          h('button.mini2', { onclick: () => download(p) }, '💾 내려받기'),
          h('button.mini2', {
            onclick: async () => {
              if (!confirm(`${nameOf(p.sid)}의 사진을 갤러리에서 지울까요?`)) return;
              await net.removePhoto(db, code, p.sid, p.slot);
              load();
            },
          }, '🗑 지우기')))));
    }
    const o = h('div.gal-back', {},
      h('div.gal-head', {},
        h('div', {}, h('div.eyebrow', {}, 'Class Gallery'), h('h2', {}, '📷 학급 갤러리 ', countEl)),
        h('div.gal-tools', {},
          h('button.pill', { onclick: load }, '🔄 새로고침'),
          h('button.pill', {
            onclick: async (e) => {
              const btn = e.currentTarget;
              if (!photos.length) return;
              btn.disabled = true;
              for (const p of photos) { await download(p); await new Promise((r) => setTimeout(r, 350)); }
              btn.disabled = false;
            },
          }, '💾 모두 내려받기'),
          h('button.pill', {
            onclick: async () => {
              if (!photos.length || !confirm('갤러리 사진을 모두 지울까요? 되돌릴 수 없어요.')) return;
              await net.clearGallery(db, code);
              load();
            },
          }, '🗑 모두 지우기'),
          h('button.pill', { onclick: () => o.remove() }, '닫기'))),
      grid);
    document.body.append(o);
    load();
  }

  // ── 산타 선생님 선물
  function santaGift(sid) {
    const name = nameOf(sid);
    const sel = h('select', {}, SHOPS.map((shop) => h('optgroup', { label: shop.tab }, shop.gifts.map((g) => h('option', { value: g.id }, `${g.name} — ${g.line}`)))));
    sel.value = 'star';
    const ta = h('textarea', { maxlength: '200' });
    ta.value = `${name}아, 한 학기 동안 정말 고마웠어! 방학 동안 즐겁게 지내고 2학기에 웃으며 만나자. — 산타 선생님`;
    const o = h('div.modal-back', { onclick: (e) => e.target === o && o.remove() },
      h('div.t-card.modal.t-form', {},
        h('div.eyebrow', {}, 'From Santa Teacher'),
        h('h2.title', {}, `🎅 ${name}에게 선생님 선물`),
        h('label', {}, '선물'), sel,
        h('label', {}, '편지'), ta,
        h('div.t-actions', {},
          h('button.btn-line', { onclick: () => o.remove() }, '취소'),
          h('button.cta', {
            style: { flex: 1 },
            onclick: async (e) => {
              e.currentTarget.disabled = true;
              await net.sendTeacherGift(db, code, sid, { items: [sel.value], text: ta.value.trim().slice(0, 200) });
              o.remove();
            },
          }, '트리 아래에 놓기'))));
    document.body.append(o);
  }

  for (const k of Object.keys(live)) {
    unsubs.push(db.on(`${c}/${k}`, (v, err) => {
      if (err && k === 'meta') return;
      if (err) { saveT(null); startView('open', '이 기기에서는 이 학급을 볼 수 없어요. PIN을 다시 넣어 주세요.'); return; }
      live[k] = v || {};
      render();
    }));
  }
}

function bigCode(code, url) {
  const o = h('div.big-overlay', { onclick: () => o.remove() },
    h('div', {}, h('p', {}, '우리 반 눈꽃마을 입장 코드'), h('div.big-code', {}, code), h('div.qr', { html: qrSvg(url) }), h('p', {}, '화면을 누르면 닫혀요')));
  document.body.append(o);
}

connect().then(async (d) => {
  db = d;
  const t = loadT();
  if (t?.code) {
    // 이 기기가 이미 선생님으로 등록된 학급이면 바로 열어요
    const ok = db.kind === 'practice'
      ? (await db.get(`${net.cls(t.code)}/teacherAuth/${db.uid}`)) != null && (await db.get(`${net.cls(t.code)}/meta`))
      : await db.get(`${net.cls(t.code)}/members`).then(() => true).catch(() => false);
    if (ok) return dashboard(t.code);
  }
  startView(t?.code ? 'open' : 'new');
}).catch((e) => {
  console.error(e);
  app.replaceChildren(h('div.t-wrap', {}, header('연결하지 못했어요', '인터넷과 firebase-config.js 설정을 확인해 주세요.')));
});
