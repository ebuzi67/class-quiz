// 전자칠판 화면: 광장의 큰 트리를 크게 보여 주고, 선물 상자가 하나씩 쌓이는 장면을 실시간으로 띄워요.
// "선물 열기"를 누르면 카운트다운과 반짝이가 나오고 모든 학생 기기에서 선물이 열려요. 끝나면 학급 기록 카드.
import * as THREE from 'three';
import '../ui/fonts.css';
import '../ui/tokens.css';
import '../ui/base.css';
import '../ui/components.css';
import '../ui/opening.css';
import './board.css';
import { h } from '../ui/dom.js';
import { createStage } from '../world/stage.js';
import { buildVillage } from '../world/village.js';
import { createSnow } from '../world/snow.js';
import { Others } from '../world/others.js';
import { connect, isPractice } from '../net/connect.js';
import * as net from '../net/classroom.js';
import { closeOpening, classRecord } from '../net/opening.js';
import { showCountdown, sparkle } from '../ui/countdown.js';
import { askOpen } from '../ui/openwarn.js';
import { GIFTS } from '../config/gifts.js';
import { giftSvg } from '../ui/giftArt.js';
import { wrapById } from '../ui/patterns.js';
import { LAYOUT } from '../config/layout.js';

const ui = document.getElementById('ui');
const params = new URLSearchParams(location.search);
const T_KEY = 'xmas-teacher';
const loadT = () => { try { return JSON.parse(localStorage.getItem(T_KEY) || 'null'); } catch { return null; } };
const saveT = (v) => { try { localStorage.setItem(T_KEY, JSON.stringify(v)); } catch { /* */ } };

// ── 3D: 트리를 크게
const stage = createStage(document.getElementById('scene'));
const { renderer, scene, camera } = stage;
const village = buildVillage(scene, { shadows: !stage.low });
const snow = createSnow(1600);
snow.setCount(stage.low ? 500 : 1200);
scene.add(snow.object);
const others = new Others(scene, { shadows: false });
scene.fog.near = 24; scene.fog.far = 60;
const T = LAYOUT.tree;
const look = new THREE.Vector3(T.x, 2.9, T.z + 1); // 트리와 그 아래 선물 상자가 화면 가운데에, 아래 버튼과 겹치지 않게
function placeCamera(t) {
  // 아주 천천히 좌우로 흔들려서 살아 있는 느낌
  const sway = Math.sin(t * 0.12) * 1.6;
  camera.position.set(T.x + sway, 10.5, T.z + 14.5);
  camera.lookAt(look);
}
camera.fov = camera.aspect < 1 ? 60 : 44;
camera.updateProjectionMatrix();
addEventListener('resize', () => { camera.fov = camera.aspect < 1 ? 60 : 44; camera.updateProjectionMatrix(); });

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  placeCamera(t);
  village.update(t);
  others.update(dt);
  snow.update(t, look, renderer.domElement.height / renderer.getPixelRatio());
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ── 화면 위 글자
let db, code;
const live = { meta: {}, roster: {}, gifts: {}, letters: {}, looks: {} };
const nameOf = (sid) => live.roster[sid]?.name || '친구';
const titleEl = h('div.b-title');
const countEl = h('div.b-count');
const statusEl = h('div.b-status');
const actEl = h('div.b-actions');
const toastEl = h('div.b-toast');

function layout() {
  ui.replaceChildren(
    h('div.b-top', {}, h('div.eyebrow', {}, 'Snowflake Village'), titleEl, isPractice() ? h('div.practice-tag', {}, '연습 모드') : null),
    h('div.b-counter', {}, h('div.b-label', {}, '트리 아래 선물'), countEl),
    toastEl,
    h('div.b-bottom', {}, statusEl, actEl),
  );
}

let actKey = '';
function render() {
  const { meta, gifts } = live;
  titleEl.textContent = meta.name || '우리 반 눈꽃마을';
  countEl.textContent = `${Object.keys(gifts).length}개`;
  const phase = meta.phase || 'play';
  const zero = Object.keys(live.roster).filter((s) => !live.roster[s].absent && !Object.values(gifts).some((g) => g.to === s)).length;
  // 버튼은 상태가 바뀔 때만 다시 그려요(누르는 중에 바뀌지 않게)
  const key = `${phase}`;
  const same = key === actKey;
  actKey = key;
  if (phase === 'opened') {
    statusEl.textContent = '🧦 선물이 열렸어요! 모두 반짝이는 양말을 눌러 선물을 열어 보세요';
    if (!same) actEl.replaceChildren(
      h('button.b-btn', { onclick: () => recordCard() }, '📜 우리 반 기록 카드'),
      h('button.b-btn.ghosty', { onclick: () => confirm('선물 열기를 다시 닫을까요? (연습할 때만 쓰세요)') && closeOpening(db, code) }, '다시 닫기'));
  } else if (phase === 'counting') {
    statusEl.textContent = '두근두근…';
    actEl.replaceChildren();
  } else {
    statusEl.textContent = zero ? `아직 선물이 없는 친구 ${zero}명 · 모두 받으면 선물을 열어요` : '모두 선물을 받았어요! 이제 열 수 있어요';
    if (!same) actEl.replaceChildren(h('button.b-open', { onclick: () => askOpen({ db, code, roster: live.roster, gifts: live.gifts, big: true }) }, '🎁 선물 열기'));
  }
}

let lastPhase = null;
function onPhase(p) {
  if (p === lastPhase) return;
  const was = lastPhase;
  lastPhase = p;
  if (p === 'counting' && was !== null) showCountdown({ big: true, onDone: () => sparkle({ big: true }) });
  if (p === 'opened' && was === 'counting') setTimeout(() => sparkle({ big: true }), 1500);
}

// 새 선물이 도착하면 잠깐 알려요 (보낸 사람은 말하지 않아요: 마니또 비밀)
let known = null, toastTimer;
function onGifts(gifts) {
  const ids = Object.keys(gifts);
  if (known) {
    const fresh = ids.filter((id) => !known.has(id));
    if (fresh.length) {
      const g = gifts[fresh[fresh.length - 1]];
      toastEl.replaceChildren(h('span', { html: '🎁' }), ` ${nameOf(g.to)}에게 선물이 도착했어요!`);
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
    }
  }
  known = new Set(ids);
}

// ── 학급 기록 카드
function recordCard() {
  const r = classRecord(live, GIFTS);
  const o = h('div.b-record', { onclick: () => o.remove() },
    h('div.rc', {},
      h('div.eyebrow', {}, 'Our Class Record'),
      h('h2', {}, `${live.meta.name || '우리 반'}의 눈꽃마을`),
      h('div.rc-grid', {},
        h('div.rc-num', {}, h('b', {}, r.gifts), '주고받은 선물'),
        h('div.rc-num', {}, h('b', {}, r.items), '선물 상자 속 물건'),
        h('div.rc-num', {}, h('b', {}, r.letters), '마음을 담은 편지'),
        h('div.rc-num', {}, h('b', {}, r.chars.toLocaleString()), '편지에 쓴 글자')),
      r.top.length ? h('div.rc-top', {}, h('div.rc-label', {}, '가장 인기 있던 선물'),
        h('div.rc-items', {}, r.top.map((x, i) => h('div.rc-item', { html: `${giftSvg(x.id)}<b>${['🥇', '🥈', '🥉'][i]} ${x.name}</b><small>${x.n}번</small>` })))) : null,
      r.topWrap ? h('p.rc-wrap', {}, `가장 많이 고른 포장지: ${wrapById(r.topWrap).name}`) : null,
      h('p.rc-thanks', {}, '모두 한 학기 동안 고마웠어요. 즐거운 방학 보내요! 🎄'),
      h('small', {}, '화면을 누르면 닫혀요')));
  ui.append(o);
  sparkle({ big: true, count: 80 });
}

// ── 연결: 선생님 기기만 열 수 있어요 (선생님 화면에서 쓰던 PIN 확인을 그대로 써요)
function loginForm(err = '') {
  const f = h('form.b-login', {},
    h('div.eyebrow', {}, 'Teacher Only'),
    h('h2', {}, '전자칠판 화면 열기'),
    h('input', { name: 'code', inputmode: 'numeric', maxlength: '4', placeholder: '입장 코드', value: params.get('c') || loadT()?.code || '' }),
    h('input', { name: 'pin', type: 'password', inputmode: 'numeric', maxlength: '6', placeholder: '선생님 PIN' }),
    err ? h('p.err', {}, err) : null,
    h('button.cta', { type: 'submit' }, '열기'));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const c = f.code.value.trim();
    const r = await net.teacherLogin(db, c, f.pin.value.trim()).catch(() => ({ ok: false }));
    if (!r.ok) return loginForm(r.reason === 'noclass' ? `${c}번 학급을 찾지 못했어요.` : 'PIN이 맞지 않아요.');
    saveT({ code: c });
    start(c);
  };
  ui.replaceChildren(f);
}

function start(c) {
  code = c;
  layout();
  const p = net.cls(code);
  const keys = ['meta', 'roster', 'gifts', 'letters', 'looks', 'presence'];
  for (const k of keys) {
    db.on(`${p}/${k}`, (v, err) => {
      if (err) return;
      if (k === 'presence') { others.sync(v); return; }
      live[k] = v || {};
      if (k === 'roster') others.setRoster(live.roster);
      if (k === 'looks') others.setLooks(live.looks);
      if (k === 'gifts') { village.syncGifts(live.gifts, nameOf); onGifts(live.gifts); }
      if (k === 'meta') onPhase(live.meta.phase || 'play');
      render();
    });
  }
}

connect().then(async (d) => {
  db = d;
  const t = loadT();
  const c = params.get('c') || t?.code;
  if (c) {
    const ok = db.kind === 'practice'
      ? (await db.get(`${net.cls(c)}/teacherAuth/${db.uid}`)) != null
      : await db.get(`${net.cls(c)}/members`).then(() => true).catch(() => false);
    if (ok) return start(c);
  }
  loginForm();
}).catch(() => ui.replaceChildren(h('div.b-login', {}, h('h2', {}, '연결하지 못했어요'), h('p', {}, '인터넷을 확인하고 새로고침해 주세요.'))));

window.__board = { live, village, get db() { return db; } };
