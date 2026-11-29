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
    h('div.t-card', { style: { maxWidth: '640px' } }, tabs, body)));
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
  const live = { meta: {}, roster: {}, claims: {}, presence: {}, gifts: {}, sentBy: {} };
  const statsEl = h('div.stats');
  const kidsEl = h('div.kids');
  const lockBtn = h('button.btn-line');
  const titleEl = h('h1');
  const url = joinURL(code);

  app.replaceChildren(h('div.t-wrap', {},
    h('div.t-head', {},
      h('div', {}, h('div.eyebrow', {}, 'Snowflake Village · Teacher'), titleEl, h('p', {}, '학생은 태블릿에서 QR을 찍거나 입장 코드를 넣어 들어와요.')),
      h('div', { style: { display: 'flex', gap: '6px' } },
        h('a.pill', { href: url, target: '_blank', style: { textDecoration: 'none' } }, '🎄 학생 화면'),
        h('button.pill', { onclick: () => { saveT(null); startView('open'); } }, '나가기'),
        h('button.pill', { onclick: () => wipe() }, '🗑 학급 데이터 지우기'))),
    practiceBanner(),
    h('div.t-grid', {},
      h('div.t-card.code-box', {},
        h('div.eyebrow', {}, 'Class Code'),
        h('div.big-code', {}, code),
        h('div.qr', { html: qrSvg(url) }),
        h('div.url', {}, url),
        h('div.t-actions', { style: { justifyContent: 'center' } },
          h('button.btn-line', { onclick: () => bigCode(code, url) }, '🖥 크게 보여 주기'),
          lockBtn)),
      h('div.t-card', {},
        h('div.eyebrow', {}, 'Students'),
        h('h2.title', {}, '우리 반 친구들'),
        h('p.sub', {}, '🟢 마을에 있음 · ✉️ 보낸 선물 · 🎁 받은 선물. 받은 선물이 0개인 친구는 빨갛게 보여요.'),
        statsEl, kidsEl,
        h('p.t-note', {}, '"이름 풀기"는 학생이 다른 기기로 바꿔 들어갈 때 눌러요. 받는 친구 정하기(무작위·마니또·직접 선택), 채워주기, 선물 열기는 다음 단계에서 붙어요.')))));

  // 수업이 끝나면 이 학급의 모든 데이터(명단·선물·편지)를 한 번에 지워요
  async function wipe() {
    if (prompt(`이 학급의 명단·선물·편지를 모두 지워요. 되돌릴 수 없어요.\n지우려면 입장 코드 ${code}를 적어 주세요.`) !== code) return;
    for (const off of unsubs) off?.();
    await db.remove(c);
    saveT(null);
    startView('new', '');
    alert('학급 데이터를 모두 지웠어요.');
  }
  const unsubs = [];

  const render = () => {
    const { meta, roster, claims, presence, gifts, sentBy } = live;
    titleEl.textContent = meta.name || '우리 반';
    lockBtn.textContent = meta.locked ? '🔒 입장 잠금 풀기' : '🔓 입장 잠그기';
    lockBtn.onclick = () => net.setLocked(db, code, !meta.locked);
    const recv = {};
    for (const g of Object.values(gifts)) recv[g.to] = (recv[g.to] || 0) + 1;
    const ids = Object.keys(roster).sort();
    const present = ids.filter((s) => !roster[s].absent);
    const online = present.filter((s) => presence[s]).length;
    const sentKids = present.filter((s) => sentBy[s] && Object.keys(sentBy[s]).length).length;
    const zero = present.filter((s) => !recv[s]).length;
    statsEl.replaceChildren(
      h('div.stat', {}, h('b', {}, `${online}/${present.length}`), '마을에 있음'),
      h('div.stat', {}, h('b', {}, `${sentKids}/${present.length}`), '선물 보냄'),
      h('div.stat', {}, h('b', {}, Object.keys(gifts).length), '트리 아래 선물'),
      h(`div.stat${zero ? '.warn' : ''}`, {}, h('b', {}, zero), '아직 못 받음 🔴'));
    kidsEl.replaceChildren(...ids.map((sid) => {
      const r = roster[sid];
      const sent = sentBy[sid] ? Object.keys(sentBy[sid]).length : 0;
      return h(`div.kid${presence[sid] ? '.on' : ''}${!recv[sid] && !r.absent ? '.zero' : ''}`, {},
        h('div.nm', {}, h('i'), r.name),
        h('div.meta', {},
          h('span', {}, claims[sid] ? (presence[sid] ? '마을에 있음' : '들어왔음') : '아직'),
          h('span', {}, `✉️ ${sent}`), h('span', {}, `🎁 ${recv[sid] || 0}`)),
        claims[sid] ? h('button.mini', { onclick: () => confirm(`${r.name}의 이름을 풀까요? 다른 기기에서 다시 고를 수 있어요.`) && net.releaseName(db, code, sid) }, '이름 풀기') : null);
    }));
  };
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
