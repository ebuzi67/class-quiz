// 선생님 화면: 방 만들기 · 방 번호와 QR · 시작/멈춤/끝 · 학생 목록 · 내보내기 · 모둠 나누기 · 방 정리
// 학생 화면에는 이 페이지로 가는 링크가 없어요(주소 끝을 teacher.html로 바꿔서 열어요).
import { ONLINE, TEAMS } from './config.js';
import { loadFirebase, signIn, roomPath } from './net-firebase.js';

const $ = (id) => document.getElementById(id);
const MY_ROOMS = 'snowyard-teacher-v1'; // 이 기기가 만든 방 번호들(정리·이어서 하기용)

let fb, d, db, uid;
let code = null;
let info = null;
let players = {};
let offs = [];
let serverOffset = 0;
const serverNow = () => Date.now() + serverOffset;

// ---------- 이 기기가 만든 방 목록 ----------
function myRooms() {
  try { return JSON.parse(localStorage.getItem(MY_ROOMS) || '[]'); } catch (_) { return []; }
}
function saveRooms(list) {
  try { localStorage.setItem(MY_ROOMS, JSON.stringify(list.slice(-20))); } catch (_) { /* 괜찮아요 */ }
}

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
}

// ---------- 시작 ----------
async function boot() {
  try {
    fb = await Promise.race([
      (async () => { const f = await loadFirebase(); await signIn(f); return f; })(),
      new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ONLINE.connectTimeout)),
    ]);
  } catch (_) {
    $('conn').textContent = '연결 안 됨';
    $('conn').classList.add('bad');
    showError('학교 인터넷에서 연결이 안 돼요. 와이파이를 확인하고 새로고침해 주세요. (학생들은 혼자 놀기로 놀 수 있어요.)');
    return;
  }
  ({ d, db } = fb);
  uid = fb.auth.currentUser.uid;
  d.onValue(d.ref(db, '.info/serverTimeOffset'), (s) => { serverOffset = s.val() || 0; });
  d.onValue(d.ref(db, '.info/connected'), (s) => {
    const ok = !!s.val();
    $('conn').textContent = ok ? '연결됨' : '다시 연결 중…';
    $('conn').classList.toggle('bad', !ok);
  });

  // 새로고침해도 아직 쓰는 방이 있으면 이어서 열어요.
  const fresh = await cleanOld(true);
  if (fresh) openRoom(fresh);
  else showStart();
}

function showStart() {
  $('view-start').hidden = false;
  $('view-room').hidden = true;
}

// 3시간 지난 방 정리. keepFresh면 아직 쓸 수 있는 내 방 번호를 돌려줘요.
async function cleanOld(keepFresh = false) {
  const list = myRooms();
  const keep = [];
  let removed = 0;
  let fresh = null;
  for (const c of list) {
    const snap = await d.get(d.ref(db, `${roomPath(c)}/info`)).catch(() => null);
    const v = snap?.val();
    if (!v) continue;                                // 이미 없는 방
    const old = serverNow() - v.createdAt > ONLINE.roomMaxAge;
    if (old || v.status === 'end') {
      if (v.teacher === uid || old) {
        await d.remove(d.ref(db, roomPath(c))).then(() => { removed++; }).catch(() => keep.push(c));
        continue;
      }
    }
    keep.push(c);
    if (v.teacher === uid && !old && v.status !== 'end') fresh = c;
  }
  saveRooms(keep);
  if (!keepFresh) $('clean-msg').textContent = removed ? `지난 방 ${removed}개를 정리했어요.` : '정리할 방이 없어요.';
  return fresh;
}

// ---------- 방 만들기 ----------
async function createRoom() {
  $('btn-create').disabled = true;
  $('start-msg').textContent = '방을 만들고 있어요…';
  try {
    for (let i = 0; i < 20; i++) {
      const c = String(1000 + Math.floor(Math.random() * 9000));
      const snap = await d.get(d.ref(db, `${roomPath(c)}/info`));
      const v = snap.val();
      if (v) {
        if (serverNow() - v.createdAt <= ONLINE.roomMaxAge) continue; // 다른 반이 쓰는 중
        await d.remove(d.ref(db, roomPath(c)));                       // 3시간 지난 방은 정리하고 써요
      }
      await d.set(d.ref(db, `${roomPath(c)}/info`), {
        createdAt: d.serverTimestamp(),
        teacher: uid,
        status: 'lobby',
        settings: { ...ONLINE.defaultSettings },
      });
      saveRooms([...myRooms().filter((x) => x !== c), c]);
      $('start-msg').textContent = '';
      openRoom(c);
      return;
    }
    $('start-msg').textContent = '빈 방 번호를 못 찾았어요. 다시 눌러 주세요.';
  } catch (e) {
    $('start-msg').textContent = '방을 만들지 못했어요. Firebase 보안 규칙을 게시했는지 확인해 주세요.';
    console.warn(e);
  } finally {
    $('btn-create').disabled = false;
  }
}

// ---------- 방 화면 ----------
function joinUrl(c) {
  const u = new URL('index.html', location.href);
  u.searchParams.set('room', c);
  const emu = new URLSearchParams(location.search).get('emu');
  if (emu) u.searchParams.set('emu', emu);
  return u.href;
}

function drawQr(text) {
  const box = $('qr');
  box.innerHTML = '';
  if (typeof window.qrcode !== 'function') { box.classList.add('none'); return; }
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  box.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

function openRoom(c) {
  code = c;
  $('view-start').hidden = true;
  $('view-room').hidden = false;
  $('code').textContent = c;
  const url = joinUrl(c);
  $('join-url').textContent = url;
  drawQr(url);
  offs.forEach((o) => o());
  offs = [
    d.onValue(d.ref(db, `${roomPath(c)}/info`), (s) => {
      info = s.val();
      if (!info) { closeView(); return; }
      drawControl();
    }),
    d.onValue(d.ref(db, `${roomPath(c)}/players`), (s) => {
      players = s.val() || {};
      drawPlayers();
    }),
  ];
}

function closeView() {
  offs.forEach((o) => o());
  offs = [];
  code = null;
  info = null;
  players = {};
  showStart();
}

const STATE_NAME = { lobby: '기다리는 중', play: '노는 중', paused: '잠깐 멈춤', end: '끝났어요' };

function drawControl() {
  const st = info.status;
  const el = $('state');
  el.textContent = STATE_NAME[st];
  el.className = `state ${st}`;
  $('settings').hidden = st !== 'lobby';
  $('btn-start').hidden = st !== 'lobby' && st !== 'end';
  $('btn-start').textContent = st === 'end' ? '한 번 더 하기' : '시작하기';
  $('btn-pause').hidden = st !== 'play';
  $('btn-resume').hidden = st !== 'paused';
  $('btn-end').hidden = st !== 'play' && st !== 'paused';
  const s = info.settings;
  $('dur').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === s.duration));
  $('set-draw').checked = s.draw;
  $('set-hit').checked = s.friendHit;
  drawTime();
}

function drawTime() {
  if (!info) return;
  let left = null;
  if (info.status === 'play') left = info.endAt - serverNow();
  else if (info.status === 'paused') left = info.endAt - info.pausedAt;
  else if (info.status === 'lobby') left = info.settings.duration * 1000;
  if (left === null) { $('time').textContent = ''; return; }
  const sec = Math.max(0, Math.ceil(left / 1000));
  $('time').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  // 시간이 다 되면 끝으로 바꿔요(학생 화면은 끝 시각을 보고 스스로도 끝나요).
  if (info.status === 'play' && sec === 0) setInfo({ status: 'end' });
}
setInterval(drawTime, 250);

function setInfo(changes) {
  return d.update(d.ref(db, `${roomPath(code)}/info`), changes).catch((e) => {
    showError('바꾸지 못했어요. 인터넷 연결을 확인해 주세요.');
    console.warn(e);
  });
}

function drawPlayers() {
  const ids = Object.keys(players);
  $('count').textContent = `${ids.length}명`;
  const box = $('teams');
  box.innerHTML = '';
  for (const t in TEAMS) {
    const members = ids.filter((id) => players[id].team === t)
      .sort((a, b) => players[a].name.localeCompare(players[b].name, 'ko'));
    const col = document.createElement('div');
    col.className = 'team';
    col.style.setProperty('--team', TEAMS[t].color);
    col.innerHTML = `<h3>${TEAMS[t].name} <b>${members.length}명</b></h3>`;
    const ul = document.createElement('ul');
    for (const id of members) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = players[id].name;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'kick';
      x.textContent = 'X';
      x.title = '내보내기';
      x.setAttribute('aria-label', `${players[id].name} 내보내기`);
      x.onclick = () => kick(id);
      li.append(name, x);
      ul.appendChild(li);
    }
    if (!members.length) ul.innerHTML = '<li class="empty">아직 없어요</li>';
    col.appendChild(ul);
    box.appendChild(col);
  }
}

async function kick(id) {
  const p = players[id];
  if (!p || !confirm(`'${p.name}' 학생을 방에서 내보낼까요?`)) return;
  // 먼저 표시를 남기고 지워요(학생 화면이 표시를 보고 첫 화면으로 가요).
  await d.set(d.ref(db, `${roomPath(code)}/kicked/${id}`), true).catch(() => {});
  await d.remove(d.ref(db, `${roomPath(code)}/players/${id}`)).catch(() => {});
}

// 모둠 고르게 나누기: 사람이 많은 모둠에서 적은 모둠으로 꼭 필요한 만큼만 옮겨요.
export function balanceTeams(list, teamIds) {
  const groups = Object.fromEntries(teamIds.map((t) => [t, []]));
  for (const p of list) (groups[p.team] || groups[teamIds[0]]).push(p.id);
  const n = list.length;
  const base = Math.floor(n / teamIds.length);
  let extra = n % teamIds.length;
  // 지금 많은 모둠부터 한 명씩 더 가져요.
  const order = [...teamIds].sort((a, b) => groups[b].length - groups[a].length);
  const want = {};
  for (const t of order) want[t] = base + (extra > 0 ? (extra--, 1) : 0);
  const moving = [];
  for (const t of teamIds) while (groups[t].length > want[t]) moving.push(groups[t].pop());
  const moves = {};
  for (const t of teamIds) while (groups[t].length < want[t]) { const id = moving.shift(); groups[t].push(id); moves[id] = t; }
  return moves; // { 기기번호: 새 모둠 }
}

async function balance() {
  const list = Object.entries(players).map(([id, p]) => ({ id, team: p.team }));
  const moves = balanceTeams(list, Object.keys(TEAMS));
  await Promise.all(Object.entries(moves).map(([id, team]) =>
    d.update(d.ref(db, `${roomPath(code)}/players/${id}`), { team }).catch(() => {})));
}

// ---------- 버튼 ----------
$('btn-create').onclick = createRoom;
$('btn-clean').onclick = () => cleanOld(false);
$('dur').querySelectorAll('button').forEach((b) => {
  b.onclick = () => setInfo({ 'settings/duration': Number(b.dataset.v) });
});
$('set-draw').onchange = (e) => setInfo({ 'settings/draw': e.target.checked });
$('set-hit').onchange = (e) => setInfo({ 'settings/friendHit': e.target.checked });
$('btn-start').onclick = () => {
  if (info.status === 'end') { setInfo({ status: 'lobby', endAt: null, pausedAt: null }); return; }
  setInfo({ status: 'play', endAt: Math.round(serverNow() + info.settings.duration * 1000), pausedAt: null });
};
$('btn-pause').onclick = () => setInfo({ status: 'paused', pausedAt: Math.round(serverNow()) });
$('btn-resume').onclick = () => setInfo({
  status: 'play', endAt: Math.round(info.endAt + (serverNow() - info.pausedAt)), pausedAt: null,
});
$('btn-end').onclick = () => { if (confirm('놀이를 끝낼까요? 학생 화면에 결과가 나와요.')) setInfo({ status: 'end' }); };
$('btn-balance').onclick = balance;
$('btn-close').onclick = async () => {
  if (!confirm('방을 닫을까요? 학생들은 첫 화면으로 돌아가요.')) return;
  const c = code;
  await d.remove(d.ref(db, roomPath(c))).catch(() => {});
  saveRooms(myRooms().filter((x) => x !== c));
  closeView();
};

// 시험용으로 꺼내 둬요(개발자 도구에서 snowyardTeacher).
window.snowyardTeacher = { get code() { return code; }, get info() { return info; }, get players() { return players; }, balanceTeams };

boot();
