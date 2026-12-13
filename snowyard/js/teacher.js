// 선생님 화면: 방 만들기 · 방 번호와 QR · 시작/멈춤/다시 시작 · 학생 목록 · 내보내기 · 모둠 나누기
//              친구 맞히기·그림 눈밭 켜고 끄기 · 눈 내리기 · 전체 보기 · 결과와 배지 · 다음 판 · 방 닫기
// 학생 화면에는 이 페이지로 가는 링크가 없어요(주소 끝을 teacher.html로 바꿔서 열어요).
import { ONLINE, TEAMS, LOOK, DRAW, SNOWBALL, WORLD } from './config.js';
import { loadFirebase, signIn, roomPath } from './net-firebase.js';
import { computeResults, badgeInfo } from './results.js';
import { ICONS } from './icons.js';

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
    if (old || v.status === 'closed') {
      if (v.teacher === uid || old) {
        await d.remove(d.ref(db, roomPath(c))).then(() => { removed++; }).catch(() => keep.push(c));
        continue;
      }
    }
    keep.push(c);
    if (v.teacher === uid && !old) fresh = c;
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
      if (!info || info.status === 'closed') { closeView(); return; }
      if (ov) ov.state.room = info;
      drawControl();
    }),
    d.onValue(d.ref(db, `${roomPath(c)}/players`), (s) => {
      players = s.val() || {};
      drawPlayers();
    }),
  ];
  clearInterval(sweepTimer);
  sweepTimer = setInterval(sweep, 20000);
  if (TEST) startFakes(c);
}

// ---------- 데이터 정리(선생님 기기가 20초마다) ----------
// - 10초 지난 눈뭉치(던진 친구가 창을 닫아 못 지운 것)
// - 사라질 때가 지난 그림 선(3분 + 1분)
// - 나간 친구가 밀던 눈덩이는 '미는 사람'을 비워 다른 친구가 굴릴 수 있게
let sweepTimer = null;
async function sweep() {
  if (!code || !info) return;
  const base = roomPath(code);
  const now = serverNow();
  const old = async (p, ms) => {
    const q = d.query(d.ref(db, `${base}/${p}`), d.orderByChild('at'), d.endAt(now - ms));
    const snap = await d.get(q).catch(() => null);
    const out = {};
    snap?.forEach((c) => { out[`${p}/${c.key}`] = null; });
    return out;
  };
  const changes = {
    ...(await old('throws', 10000)),
    ...(await old('strokes', (DRAW.keepTime + DRAW.fadeTime) * 1000)),
  };
  const balls = (await d.get(d.ref(db, `${base}/balls`)).catch(() => null))?.val() || {};
  for (const id in balls) {
    const b = balls[id];
    if (b.pusher && !players[b.pusher]) changes[`balls/${id}/pusher`] = null;
    if (b.roll && !players[b.roll.by]) { changes[`balls/${id}/roll`] = null; changes[`balls/${id}/y`] = null; }
  }
  if (Object.keys(changes).length) await d.update(d.ref(db, base), changes).catch((e) => console.warn(e));
  return changes;
}

// ---------- 30명 시험: teacher.html?test=25 → 가짜 친구 25명 ----------
// 가짜 친구는 이 선생님 기기가 써요(1초에 5번, 한 번에 모아서). 방을 닫거나 창을 닫으면 함께 사라져요.
const TEST = Math.max(0, Math.min(29, Number(new URLSearchParams(location.search).get('test')) || 0));
let fakes = [];
let fakeTimer = null;
const rnd = (a, b) => a + Math.random() * (b - a);
function startFakes(c) {
  stopFakes();
  const teams = Object.keys(TEAMS);
  const base = roomPath(c);
  fakes = Array.from({ length: TEST }, (_, i) => {
    const a = rnd(0, Math.PI * 2), r = rnd(6, 28);
    return {
      id: `test-${i + 1}`, x: Math.cos(a) * r, z: Math.sin(a) * r, dir: 0,
      tx: 0, tz: 0, pause: rnd(0, 2), roller: i % 3 === 0, ball: null, n: 0,
      rec: {
        name: `시험 친구 ${i + 1}`, hat: LOOK.hatColors[i % LOOK.hatColors.length],
        top: LOOK.hatTops[i % LOOK.hatTops.length].id || LOOK.hatTops[i % LOOK.hatTops.length],
        team: teams[i % teams.length],
      },
    };
  });
  const first = {};
  for (const f of fakes) {
    pickTarget(f);
    first[`players/${f.id}`] = { ...f.rec, x: r2(f.x), z: r2(f.z), dir: 0, act: 'idle', at: d.serverTimestamp() };
    d.onDisconnect(d.ref(db, `${base}/players/${f.id}`)).remove().catch(() => {});
  }
  d.update(d.ref(db, base), first).catch((e) => showError('가짜 친구를 넣지 못했어요. 새 보안 규칙을 게시했는지 확인해 주세요.') || console.warn(e));
  $('test-note').hidden = false;
  $('test-note').textContent = `시험 모드: 가짜 친구 ${TEST}명이 돌아다녀요(방을 닫으면 사라져요).`;
  let last = performance.now();
  fakeTimer = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.5, (now - last) / 1000);
    last = now;
    const changes = {};
    const play = info?.status === 'play';
    for (const f of fakes) stepFake(f, dt, play, changes);
    if (Object.keys(changes).length) d.update(d.ref(db, base), changes).catch(() => {});
  }, 1000 / ONLINE.sendPerSec);
}
const r2 = (v) => Math.round(v * 100) / 100;
function pickTarget(f) {
  const a = rnd(0, Math.PI * 2), r = rnd(5, WORLD.walkRadius - 4);
  f.tx = Math.cos(a) * r; f.tz = Math.sin(a) * r;
}
function stepFake(f, dt, play, out) {
  const P = `players/${f.id}`;
  if (f.pause > 0) {                     // 잠깐 서 있기(서 있으면 안 보내요)
    f.pause -= dt;
    if (f.pause <= 0) out[`${P}/act`] = 'walk';
    return;
  }
  const dx = f.tx - f.x, dz = f.tz - f.z, dist = Math.hypot(dx, dz);
  const speed = f.ball ? 2 : 3.5;
  if (dist < 0.5) {
    pickTarget(f);
    f.pause = rnd(0.5, 3);
    out[`${P}/act`] = 'idle';
    if (f.ball) { // 눈덩이를 두고 가요(한 명이 남기는 눈덩이는 1개까지: 앞의 것은 녹아요)
      out[`balls/${f.ball.id}/pusher`] = null;
      if (f.left) out[`balls/${f.left}`] = null;
      f.left = f.ball.id;
      f.ball = null;
    }
    return;
  }
  const step = Math.min(dist, speed * dt);
  f.x += dx / dist * step; f.z += dz / dist * step;
  f.dir = Math.atan2(dx, dz);
  Object.assign(out, { [`${P}/x`]: r2(f.x), [`${P}/z`]: r2(f.z), [`${P}/dir`]: r2(f.dir) });
  // 세 명 중 한 명은 놀이 중에 눈덩이를 굴려요.
  if (play && f.roller) {
    if (!f.ball) f.ball = { id: `${f.id}-b${++f.n}`, r: SNOWBALL.startRadius };
    f.ball.r = Math.min(1.2, f.ball.r + step * SNOWBALL.growPerMeter);
    const front = 0.55 + f.ball.r;
    out[`balls/${f.ball.id}`] = {
      x: r2(f.x + Math.sin(f.dir) * front), z: r2(f.z + Math.cos(f.dir) * front),
      r: Math.round(f.ball.r * 1000) / 1000, pusher: f.id,
    };
  }
}
function stopFakes() {
  clearInterval(fakeTimer);
  fakeTimer = null;
  fakes = [];
}

function closeView() {
  closeOverview();
  stopFakes();
  clearInterval(sweepTimer);
  offs.forEach((o) => o());
  offs = [];
  code = null;
  info = null;
  players = {};
  showStart();
}

const STATE_NAME = { lobby: '기다리는 중', play: '노는 중', paused: '멈춤', end: '끝났어요', closed: '닫는 중' };

function drawControl() {
  const st = info.status;
  const el = $('state');
  el.textContent = STATE_NAME[st];
  el.className = `state ${st}`;
  $('settings').hidden = st !== 'lobby';
  $('btn-start').hidden = st !== 'lobby';
  $('btn-pause').hidden = st !== 'play';
  $('btn-resume').hidden = st !== 'paused';
  $('btn-end').hidden = st !== 'play' && st !== 'paused';
  $('btn-next').hidden = st !== 'end';
  const s = { ...ONLINE.defaultSettings, ...(info.settings || {}) };
  $('dur').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === s.duration));
  $('set-draw').checked = s.draw;
  $('set-hit').checked = s.friendHit;
  // 끝났는데 결과가 없으면(끝난 뒤 새로고침 등) 이 기기가 계산해요.
  if (st === 'end' && !info.results) endRound();
  drawResults(st === 'end' ? info.results : null);
  drawTime();
}

// ---------- 결과와 배지 ----------
let ending = false;
async function endRound() {
  if (ending || !code) return;
  ending = true;
  try {
    const base = roomPath(code);
    const get = (p) => d.get(d.ref(db, `${base}/${p}`)).then((s) => s.val() || {});
    const [pl, snowmen, igloos, done, scores, coop] = await Promise.all(
      ['players', 'snowmen', 'igloos', 'done', 'scores', 'coop'].map(get));
    // 눈사람 목록은 {0:…, 1:…}로 올 수도 있어요.
    for (const t in snowmen) snowmen[t] = Object.values(snowmen[t] || {});
    const results = computeResults({ players: pl, snowmen, igloos, done, scores, coop });
    await setInfo({ status: 'end', results });
  } catch (e) {
    console.warn(e);
    await setInfo({ status: 'end' });
  } finally {
    ending = false;
  }
}

function drawResults(results) {
  $('results').hidden = !results;
  if (!results) return;
  const teams = results.teams || {};
  $('results-list').innerHTML = Object.keys(TEAMS).filter((t) => teams[t]).map((t) => {
    const v = teams[t];
    const badges = Object.values(v.badges || {}).map((id) => {
      const b = badgeInfo(id);
      return `<span class="badge"><span class="bi">${ICONS[b.icon] || ''}</span>${b.name}</span>`;
    }).join('');
    return `<div class="result-row" style="--team:${TEAMS[t].color}">
      <h3><i></i>${TEAMS[t].name}</h3>
      <p>${ICONS.snowman}${v.snowman}cm ${ICONS.igloo}${v.igloo}% ${ICONS.throw}${v.target}점</p>
      <div class="badges">${badges}</div>
    </div>`;
  }).join('') || '<p class="small">기록이 없어요</p>';
}

function drawTime() {
  if (!info) return;
  let left = null;
  if (info.status === 'play') left = info.endAt - serverNow();
  else if (info.status === 'paused') left = info.endAt - info.pausedAt;
  else if (info.status === 'lobby') left = info.settings.duration * 1000;
  const text = left === null ? (info.status === 'end' ? '끝!' : '')
    : (() => { const sec = Math.max(0, Math.ceil(left / 1000)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; })();
  $('time').textContent = left === null ? '' : text;
  if (ov) {
    $('ov-time').textContent = text;
    $('ov-state').textContent = STATE_NAME[info.status] || '';
  }
  // 시간이 다 되면 끝 + 결과(학생 화면은 끝 시각을 보고 스스로도 멈춰요).
  if (info.status === 'play' && left !== null && left <= 0) endRound();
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
  const dur = info.settings?.duration || ONLINE.defaultSettings.duration;
  setInfo({ status: 'play', endAt: Math.round(serverNow() + dur * 1000), pausedAt: null });
};
$('btn-pause').onclick = () => setInfo({ status: 'paused', pausedAt: Math.round(serverNow()) });
$('btn-resume').onclick = () => setInfo({
  status: 'play', endAt: Math.round(info.endAt + (serverNow() - info.pausedAt)), pausedAt: null,
});
$('btn-end').onclick = () => { if (confirm('놀이를 끝낼까요? 학생 화면에 결과가 나와요.')) endRound(); };
// 다음 판: 학생은 그대로, 눈덩이·눈사람·이글루·점수·눈뭉치·그림은 지우고 기다리는 중으로
$('btn-next').onclick = () => {
  const clear = {};
  for (const k of ['balls', 'snowmen', 'igloos', 'done', 'scores', 'coop', 'throws', 'strokes', 'figures', 'items']) clear[k] = null;
  Object.assign(clear, { 'info/status': 'lobby', 'info/endAt': null, 'info/pausedAt': null, 'info/results': null });
  d.update(d.ref(db, roomPath(code)), clear).catch((e) => { showError('다음 판을 준비하지 못했어요. 인터넷 연결을 확인해 주세요.'); console.warn(e); });
};
// 눈 내리기: 그림 눈밭의 선을 모두 지워요.
$('btn-snow').onclick = async () => {
  await d.remove(d.ref(db, `${roomPath(code)}/strokes`)).catch((e) => console.warn(e));
  $('tool-msg').textContent = '펑펑! 눈이 내려 그림이 모두 덮였어요.';
  setTimeout(() => { $('tool-msg').textContent = ''; }, 3000);
};

// ---------- 전체 보기(전자칠판) ----------
let ov = null;
async function openOverviewPanel() {
  if (ov || !code) return;
  $('overview').hidden = false;
  $('ov-code').textContent = code;
  try {
    const { openOverview } = await import('./overview.js');
    ov = await openOverview($('ov-scene'), $('ov-board'), code);
    ov.state.room = info;
    drawTime();
  } catch (e) {
    console.warn(e);
    $('overview').hidden = true;
    showError('전체 보기를 열지 못했어요. 새로고침해 주세요.');
  }
}
function closeOverview() {
  if (ov) { ov.close(); ov = null; }
  $('overview').hidden = true;
}
$('btn-overview').onclick = openOverviewPanel;
$('ov-close').onclick = closeOverview;
$('btn-balance').onclick = balance;
// 방 닫기: 학생 화면에 '오늘 눈마당은 여기까지!'가 뜨게 먼저 알리고, 3초 뒤 방 데이터를 지워요.
$('btn-close').onclick = async () => {
  if (!confirm('방을 닫을까요? 학생들은 첫 화면으로 돌아가요.')) return;
  const c = code;
  await d.update(d.ref(db, `${roomPath(c)}/info`), { status: 'closed' }).catch(() => {});
  closeView();
  $('start-msg').textContent = '방을 닫고 있어요…';
  setTimeout(async () => {
    await d.remove(d.ref(db, roomPath(c))).catch(() => {});
    saveRooms(myRooms().filter((x) => x !== c));
    $('start-msg').textContent = '방을 닫았어요.';
  }, 3000);
};

// 시험용으로 꺼내 둬요(개발자 도구에서 snowyardTeacher).
window.snowyardTeacher = {
  get code() { return code; }, get info() { return info; }, get players() { return players; },
  get overview() { return ov; }, balanceTeams, endRound, setInfo, serverNow, sweep, get fakes() { return fakes; },
};

boot();
