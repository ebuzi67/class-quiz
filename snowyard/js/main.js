// 펑펑 눈마당 — 시작 파일
// 놀이 데이터(state)는 three.js와 따로 있는 평범한 자바스크립트 값이에요.
// 그림은 매 화면마다 state를 보고 그리기만 해요.
// 함께 쓰는 데이터(눈덩이·눈사람·이글루·과녁·선·방)는 놀이 코드가 직접 바꾸지 않고 net을 거쳐요.
// 혼자 놀 때는 net-local.js, 친구들과 놀 때는 같은 모양의 net-firebase.js를 끼워요.
import * as THREE from 'three';
import { GAME, SOLO, DEFAULTS, ONLINE, SNOWBALL, THROW, SNOWMAN, IGLOO } from './config.js';
import { createWorld, zoneAt } from './world.js';
import { createPlayerData, stepPlayer, createPlayerView, drawPlayer } from './player.js';
import { createSnowData, stepSnow, createSnowView, ballPushedBy, pushSpeed, applyBalls, smoothBalls, snowmanHeightCm, stackHint } from './snowball.js';
import { createIglooData, stepIgloo, createIglooView, iglooPercent, IGLOO_TOTAL } from './igloo.js';
import { createThrowData, stepThrow, createThrowView, receiveThrow } from './throw.js';
import { createDrawData, stepDraw, createDrawView, undoLine, clearMyLines } from './draw.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import { createUI, actionHint, createScreens } from './ui.js';
import { createLocalNet } from './net-local.js';
import { createFirebaseNet } from './net-firebase.js';
import { sound } from './sound.js';
import { createFx } from './fx.js';
import { computeResults } from './results.js';
import { createBag, stepFigures, createFigureView, dropBagBall } from './figure.js';

// 둥근 글꼴을 먼저 불러 둬요(팻말·이름표 그림에 써요). 1.5초가 넘으면 기본 글꼴로 그려요.
await Promise.race([
  Promise.all([document.fonts.load('40px "Jua"'), document.fonts.load('20px "Gowun Dodum"')]).catch(() => {}),
  new Promise((ok) => setTimeout(ok, 1500)),
]);

// ---------- 놀이 데이터 ----------
const state = {
  mode: 'solo',      // 'solo' 혼자 놀기 / 'online' 친구들과
  me: 'me',          // 내 동글이 id
  tick: 0,           // 계산한 횟수
  players: {},       // id → 동글이 데이터(나 + 친구들)
  zone: null,        // 내가 서 있는 구역 id
  room: null,        // 방 정보 { status, endAt, settings }
  online: { code: null, count: 0, conn: 'online' }, // 친구들과: 방 번호·인원·연결 상태
  action: { pressed: false, kind: 'explore' }, // 행동 버튼과 지금 할 일
  snow: createSnowData(),       // 눈덩이·모둠 눈사람·새 눈 자리
  igloos: createIglooData(),    // 모둠별 이글루 벽돌 수
  throwing: createThrowData(),  // 날아가는 눈뭉치·모둠 과녁 점수
  drawing: createDrawData(),    // 눈밭에 그린 선
  events: [],                   // 소리·효과용 알림(그린 뒤 비워요)
  teamStats: { done: {}, coop: {} }, // 친구들과: 이글루 다 지은 시각·함께 민 시간(초)
  clockOffset: 0,               // 친구들과: 서버 시계와의 차이(ms)
};
let look = { hatColor: DEFAULTS.hatColor, hatTop: DEFAULTS.hatTop, name: '동글이' };

// 새 판: 데이터를 처음으로(그림이 같은 물건을 보고 있어서 안쪽만 바꿔요)
function resetState() {
  resetWorld();
  state.players = { [state.me]: createPlayerData(state.me, { ...look, team: DEFAULTS.team }) };
  state.zone = null;
  state.room = null;
}
// 놀이 물건만 처음으로(다음 판: 동글이는 그대로)
function resetWorld() {
  const fresh = createSnowData();
  state.snow.balls = [];
  state.snow.snowmen = fresh.snowmen;
  state.snow.spots.forEach((s) => { s.cooldown = 0; });
  state.igloos = createIglooData();
  const t = createThrowData();
  state.throwing.throws = [];
  state.throwing.targetScores = t.targetScores;
  state.drawing.lines = [];
  state.snow.figures = [];
  state.snow.items = {};
  state.snow.bag = createBag();
  state.events.length = 0;
  state.teamStats = { done: {}, coop: {} };
  coopAcc = 0;
  soundQuietUntil = performance.now() + 1500;
  // 번호가 친구들과 겹치지 않게 시작 번호를 섞어요(id = 기기번호-번호).
  const start = Date.now() % 1e7;
  state.snow.nextBallId = start;
  state.drawing.nextLineId = start;
  state.throwing.nextThrowId = start;
  for (const id in state.players) {
    const p = state.players[id];
    p.drawing = false; p.lineId = null; p.bricks = 0; p.holdUsed = false; p.drawTool = 'pen';
  }
}
let coopAcc = 0; // 아직 보내지 않은 함께 민 시간(초)
let helpGrace = 0, lastHelpers = 1; // 함께 밀기 봐주는 시간
let soundQuietUntil = 0; // 들어가자마자 받은 기록에는 소리를 내지 않아요
let rollSoundT = 0;      // 굴리기 사각사각 간격
let lastStatus = null;
resetState();

// ---------- 연결 통로 ----------
// 혼자 놀기는 localNet, 친구들과는 onlineNet. 둘 다 같은 모양이라 놀이 코드는 net만 봐요.
const localNet = createLocalNet();
const onlineNet = createFirebaseNet();
let net = localNet;

for (const n of [localNet, onlineNet]) {
  n.onRoom((info) => {
    if (n !== net) return;
    const was = lastStatus;
    state.room = info;
    lastStatus = info.status;
    if (net === localNet) { if (info.status === 'end' && playing) finish(timeUp); return; }
    // 친구들과: 선생님이 끝냄 → 모둠 결과, 다음 판 → 다시 광장으로
    if (info.status === 'end') {
      if (playing || was !== 'end' || info.results) teamFinish(info.results);
    } else if (was === 'end' && (info.status === 'lobby' || info.status === 'play')) {
      resetWorld();
      playing = true;
      timeUp = false;
      screens.show('play');
    }
  });
  n.onBalls((list) => applyBalls(state.snow, list, n === onlineNet ? state.me : null));
  n.onSnowmen((m) => {
    for (const t in m) if ((m[t]?.length || 0) > (state.snow.snowmen[t]?.length || 0)) teamSound('stack', t, SNOWMAN.bases[t]);
    state.snow.snowmen = m;
  });
  n.onIgloos((m) => {
    for (const t in m) if (m[t] >= IGLOO_TOTAL && (state.igloos[t] || 0) < IGLOO_TOTAL) teamSound('iglooDone', t, IGLOO.plots?.[t]);
    state.igloos = m;
  });
  n.onTargets((m) => { state.throwing.targetScores = m; });
  n.onThrow((d) => receiveThrow(state, d));
  n.onLines((list) => { state.drawing.lines = list; });
  n.onCoop((m) => { state.teamStats.coop = m; });
  n.onDone((m) => { state.teamStats.done = m; });
  n.onFigures((list) => { state.snow.figures = list; });
  n.onItems((m) => {
    // 내가 방금 주운 것(아직 기록이 안 왔어요)은 그대로 둬요.
    const now = serverNow();
    const out = { ...m };
    for (const i in state.snow.items) if (!(out[i] > state.snow.items[i]) && now - state.snow.items[i] < 3000) out[i] = state.snow.items[i];
    state.snow.items = out;
  });
}
function serverNow() { return Date.now() + (state.mode === 'online' ? state.clockOffset : 0); }

// 친구들: 받은 위치는 목표(tx, tz)로 두고, 그림을 그릴 때 부드럽게 따라가요.
onlineNet.onPlayers((others) => {
  if (net !== onlineNet) return;
  for (const id in state.players) if (id !== state.me && !others[id]) delete state.players[id];
  for (const id in others) {
    const o = others[id];
    let p = state.players[id];
    if (!p) {
      p = state.players[id] = createPlayerData(id, o);
      p.facing = o.facing;
    }
    Object.assign(p, { name: o.name, team: o.team, hatColor: o.hatColor, hatTop: o.hatTop });
    p.tx = o.x; p.tz = o.z; p.tdir = o.facing; p.remoteMoving = o.moving;
    // 감정: 새로 온 것만 2초 보여요(늦게 들어온 친구에게 옛 말풍선이 뜨지 않게)
    const key = o.emoteId ? `${o.emoteId}|${o.emoteAt}` : null;
    if (key && key !== p.emoteKey) {
      if (p.emoteKey !== undefined || Math.abs(Date.now() - o.emoteAt) < 3000) p.emote = { id: o.emoteId, at: Date.now() };
    }
    p.emoteKey = key;
    // 눈 모자: 친구 눈뭉치에 맞은 지 3초가 안 됐으면 보여요(늦게 본 기기도 같게)
    if (o.snowAt && o.snowAt !== p.snowAt) {
      p.snowAt = o.snowAt;
      const left = THROW.snowHatTime - (Date.now() + state.clockOffset - o.snowAt) / 1000;
      if (left > 0) p.snowHat = Math.max(p.snowHat || 0, Math.min(THROW.snowHatTime, left));
    }
  }
  state.clockOffset = onlineNet.serverOffset || 0;
});
onlineNet.onCount((n) => { state.online.count = n; });
onlineNet.onStatus((s) => { state.online.conn = s; });
onlineNet.onTeam((t) => { state.players[state.me].team = t; }); // 선생님이 모둠을 고르게 나눴어요
onlineNet.onKicked((why) => { if (net === onlineNet) { playing = false; lastStatus = null; screens.kicked(why); } });

// 친구 동글이를 목표 위치로 부드럽게
function smoothFriends(dt) {
  const k = 1 - Math.exp(-ONLINE.smooth * dt);
  for (const id in state.players) {
    if (id === state.me) continue;
    const p = state.players[id];
    if (p.tx === undefined) continue;
    const dx = p.tx - p.x, dz = p.tz - p.z;
    if (dx * dx + dz * dz > 64) { p.x = p.tx; p.z = p.tz; } // 너무 멀면 바로 옮겨요
    else { p.x += dx * k; p.z += dz * k; }
    p.prevX = p.x; p.prevZ = p.z;
    let da = p.tdir - p.facing;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    p.facing += da * k;
    p.moving = p.remoteMoving || dx * dx + dz * dz > 0.0025;
    if (p.moving) p.walkTime += dt;
  }
}

// 친구들에게 보내는 내 동글이(움직임에 필요한 것만)
function publicMe(p) {
  return {
    name: p.name, hatColor: p.hatColor, hatTop: p.hatTop, team: p.team,
    x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100,
    facing: Math.round(p.facing * 100) / 100, moving: p.moving, bricks: p.bricks, emote: p.emote,
    snowAt: p.snowHat > 0 ? p.snowAt : 0,
  };
}

// ---------- 그림 준비 ----------
const container = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const savedLight = (() => { try { return ['on', 'auto'].includes(localStorage.getItem('snowyard-light')); } catch (_) { return false; } })();
renderer.setPixelRatio(savedLight ? 1 : Math.min(devicePixelRatio || 1, GAME.maxPixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false; // 그림자 끔
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const world = createWorld(scene);

// ---------- 가볍게 보기(느린 기기) ----------
// 켜면: 내리는 눈 절반, 픽셀 비율 1, 가장자리 나무는 단순하게.
// 놀이 화면에서 3초 동안 1초에 40장보다 적게 그려지면 저절로 켜져요(메뉴에서 직접 고르면 그대로 둬요).
const LIGHT_KEY = 'snowyard-light';
let light = false;
let lightLocked = false; // 직접 고른 뒤에는 저절로 바꾸지 않아요
try {
  const v = localStorage.getItem(LIGHT_KEY);
  light = v === 'on' || v === 'auto';
  lightLocked = v === 'on' || v === 'off';
} catch (_) { /* 괜찮아요 */ }
function setLight(on, byHand = false) {
  light = !!on;
  if (byHand) lightLocked = true;
  world.setLight(light);
  renderer.setPixelRatio(light ? 1 : Math.min(devicePixelRatio || 1, GAME.maxPixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  try { localStorage.setItem(LIGHT_KEY, byHand ? (light ? 'on' : 'off') : 'auto'); } catch (_) { /* 괜찮아요 */ }
}
if (light) world.setLight(true);
const fps = { frames: 0, time: 0, slow: 0 };
function watchSpeed(dt) {
  if (light || lightLocked || screens.screen !== 'play') { fps.frames = 0; fps.time = 0; fps.slow = 0; return; }
  fps.frames++; fps.time += dt;
  if (fps.time < 1) return;
  fps.slow = fps.frames / fps.time < GAME.slowFps ? fps.slow + 1 : 0;
  fps.frames = 0; fps.time = 0;
  if (fps.slow >= 3) { setLight(true); screens.drawLight(); }
}
const cam = createCamera();
const views = {}; // id → 동글이 그림

function syncViews() {
  for (const id in state.players) {
    if (!views[id]) {
      views[id] = createPlayerView(state.players[id]);
      scene.add(views[id].root);
    }
  }
  for (const id in views) {
    if (!state.players[id]) { scene.remove(views[id].root); delete views[id]; }
  }
}

const fx = createFx(scene);
const snowView = createSnowView(scene, state.snow, fx);
const iglooView = createIglooView(scene);
const throwView = createThrowView(scene, fx);
const drawView = createDrawView(scene);
const figureView = createFigureView(scene, state.snow, fx, serverNow);

// ---------- 화면 글자(HTML)와 조작 ----------
const ui = createUI();
const input = createInput({
  joystickEl: document.getElementById('joystick'),
  actionEl: document.getElementById('action'),
  altEl: [document.getElementById('width-btn'), document.getElementById('pop-btn')],
});

// ---------- 화면 흐름 ----------
let playing = false;
let timeUp = false; // 5분이 다 돼서 끝났는지
const app = {
  startSolo(kind) {
    if (net !== localNet) { net.leave(); net = localNet; }
    resetState();
    state.mode = 'solo';
    playing = true;
    timeUp = false;
    net.connect({ duration: kind === 'challenge' ? SOLO.challengeTime : 0 });
  },
  // 친구들과: 방 확인 → 들어가기
  warmUp() { onlineNet.warmUp(); },
  checkRoom(code) { return onlineNet.check(code); },
  async startOnline(code, team) {
    if (net === onlineNet) onlineNet.leave();
    state.me = onlineNet.uid || 'me'; // 친구들과는 기기번호가 내 id예요(눈덩이·선 번호가 안 겹치게)
    resetState();
    lastStatus = null;
    const me = state.players[state.me];
    me.team = team;
    // 친구들과 겹치지 않게 트리 남쪽에 조금씩 다른 자리에서 시작해요.
    const a = Math.PI / 2 + (Math.random() - 0.5) * 2.2, d = 6.5 + Math.random() * 3;
    me.x = me.prevX = Math.round(Math.cos(a) * d * 100) / 100;
    me.z = me.prevZ = Math.round(Math.sin(a) * d * 100) / 100;
    state.mode = 'online';
    state.online = { code, count: 1, conn: 'online' };
    net = onlineNet;
    const r = await onlineNet.connect({ code, me: publicMe(state.players[state.me]) });
    if (!r.ok) { net = localNet; state.mode = 'solo'; state.me = 'me'; resetState(); return r; }
    playing = true;
    timeUp = false;
    return r;
  },
  stopGame() { if (!playing) return; if (net === localNet) net.end(); else finish(false); }, // 그만하기 → 결과
  leaveGame() {
    playing = false;
    if (net === onlineNet && coopAcc > 0) flushCoop();
    net.leave();
    net = localNet;
    state.mode = 'solo';
    state.me = 'me';
    lastStatus = null;
    resetState();
  },
  // 메뉴를 열면 혼자 놀 때만 멈춰요(친구들과는 선생님이 멈춰요).
  pause() { if (net === localNet) net.pause(); },
  resume() { if (net === localNet) net.resume(); },
  setLook(l) {
    look = { hatColor: l.hatColor, hatTop: l.hatTop, name: l.name };
    Object.assign(state.players[state.me], look);
  },
  get light() { return light; },
  setLight(on, byHand) { setLight(on, byHand); },
  emote(id) {
    state.players[state.me].emote = { id, at: Date.now() };
    sound.pop();
  },
  // 가방: 눈덩이 꺼내 놓기 · 꾸밀 소품 고르기
  get bag() { return state.snow.bag; },
  bagDrop(i) {
    if (!playing || state.room?.status !== 'play') return;
    const why = dropBagBall(state, state.players[state.me], i, net);
    if (why) say(why);
  },
  // 그림 눈밭: 내 마지막 선 지우기 · 내 그림 모두 지우기
  drawUndo() {
    if (!playing || state.room?.status !== 'play' || state.zone !== 'drawing') return;
    if (undoLine(state, state.players[state.me], net)) state.events.push({ type: 'erase' });
  },
  drawClear() {
    if (!playing || state.room?.status !== 'play' || state.zone !== 'drawing') return;
    const n = clearMyLines(state, state.players[state.me], net);
    if (n) { state.events.push({ type: 'erase' }); say('내 그림을 지웠어요'); }
  },
  bagSelect(i) { const bag = state.snow.bag; if (i < bag.items.length) { bag.sel = i; sound.pop(); } },
};
const screens = createScreens(app);

function finish(timeUp) {
  playing = false;
  sound.play('cheer');
  const team = state.players[state.me].team;
  screens.showResult({
    snowman: snowmanHeightCm(state.snow.snowmen[team] || []),
    igloo: iglooPercent(state.igloos[team] || 0),
    target: state.throwing.targetScores[team] || 0,
  }, timeUp);
}

// 친구들과: 판 끝 → 모둠 결과(선생님 기기가 계산한 결과가 오면 그걸로 바꿔요)
function teamFinish(results) {
  if (playing) sound.play('cheer');
  playing = false;
  if (coopAcc > 0) flushCoop();
  const mine = results || computeResults({
    players: state.players, snowmen: state.snow.snowmen, igloos: state.igloos,
    done: state.teamStats.done, scores: state.throwing.targetScores, coop: state.teamStats.coop,
  });
  screens.showTeamResult(mine, state.players[state.me].team, !results);
}

// 함께 밀기: 큰 눈덩이(0.9m 넘게)를 미는데 1.5m 안 친구가 같은 쪽으로 걸으면 같이 미는 거예요.
function helpersFor(ball, me) {
  if (!ball || ball.r <= SNOWBALL.heavyRadius || state.mode !== 'online') return 1;
  let n = 1;
  for (const id in state.players) {
    if (id === me.id) continue;
    const q = state.players[id];
    if (!q.moving) continue;
    if (Math.hypot(q.x - ball.x, q.z - ball.z) > ball.r + SNOWBALL.togetherRange) continue;
    if (Math.cos(q.facing - me.facing) < 0.7) continue; // 같은 쪽(약 45도 안)
    n++;
  }
  return n;
}
function flushCoop() {
  const team = state.players[state.me].team;
  net.coopAdd(team, coopAcc);
  coopAcc = 0;
}

// ---------- 놀이 계산(초당 60번 고정) ----------
const STEP = 1 / GAME.tickRate;
function step(dt) {
  const inp = input.getState();
  const me = state.players[state.me];
  const pushing = ballPushedBy(state.snow, me.id);
  const before = { x: me.x, z: me.z };
  // 친구 위치는 조금 늦게 와서 잠깐 벗어나 보일 수 있어요: 0.5초 동안은 함께 미는 걸로 봐 줘요.
  let helpers = helpersFor(pushing, me);
  if (helpers > 1) { helpGrace = 0.5; lastHelpers = helpers; }
  else if (pushing && helpGrace > 0) { helpGrace -= dt; helpers = lastHelpers; }
  else helpGrace = 0;
  stepPlayer(me, inp, dt, pushing ? pushSpeed(pushing.r, helpers) : 1);
  if (pushing && me.moving && state.room.status === 'play') { // 사각사각(작게)
    rollSoundT -= dt;
    if (rollSoundT <= 0) { sound.play('roll'); rollSoundT = 0.3 / Math.max(0.5, pushSpeed(pushing.r, helpers)); }
  }
  const together = helpers > 1 && me.moving && state.room.status === 'play';
  if (together) coopAcc += dt;                     // 협동왕 배지용 시간
  if (coopAcc >= 1 || (!together && coopAcc > 0)) flushCoop(); // 1초마다, 또는 함께 밀기가 끝나면 보내요
  const zone = zoneAt(me.x, me.z);
  state.zone = zone ? zone.id : null;
  if (state.room.status === 'lobby') { // 선생님이 시작하기 전: 걷기만
    net.sendMe(publicMe(me));
    state.action.pressed = false;
    state.action.kind = 'explore';
    state.tick++;
    return;
  }
  stepFigures(state, me, inp, net, serverNow(), say);   // 소품 줍기·꾸미기·맨 위 꺼내기
  // 행동 버튼을 소품에 썼으면 손을 뗄 때까지 눈을 굴리지 않아요.
  stepSnow(state.snow, me, me.holdUsed ? { ...inp, action: false, actionDown: false } : inp, before, dt, net);
  stepIgloo(state, me, inp, dt, state.zone, net);
  const hatBefore = me.snowHat || 0;
  stepThrow(state, me, inp, dt, state.zone, net);
  if ((me.snowHat || 0) > hatBefore) me.snowAt = Date.now() + state.clockOffset; // 내가 맞았어요
  stepDraw(state, me, inp, dt, state.zone, net);
  net.sendMe(publicMe(me));
  state.action.pressed = inp.action;
  state.action.kind = actionHint(state);
  state.tick++;
}

// 소리·효과 알림 처리
// 소리: 내 것은 또렷하게, 친구 것은 작게(sound.friend가 거리·횟수를 봐서 줄이거나 빼요)
const EVENT_SOUND = { brick: 'brick', brickMade: 'pop', draw: 'pop', width: 'pop', throw: 'whoosh', pick: 'ding', decorate: 'stack', popBall: 'puff', erase: 'puff' };
function handleEvents() {
  const me = state.players[state.me];
  for (const e of state.events) {
    throwView.onEvent(e);
    const mine = e.owner === undefined || e.owner === state.me;
    const name = e.type === 'splat' ? (e.bell !== undefined ? 'ding' : e.points ? 'hit' : 'puff') : EVENT_SOUND[e.type];
    if (!name) continue;
    if (mine) sound.play(name);
    else sound.friend(name, Math.hypot((e.x ?? me.x) - me.x, (e.z ?? me.z) - me.z));
  }
  state.events.length = 0;
}

// 눈사람 한 층·이글루 완성 소리: 우리 모둠은 또렷하게, 다른 모둠은 작게
function teamSound(name, team, base) {
  if (performance.now() < soundQuietUntil || !playing) return;
  const me = state.players[state.me];
  if (team === me.team) sound.play(name);
  else sound.friend(name, base ? Math.hypot(base.x - me.x, base.z - me.z) : 99);
}

// 내 머리 위에 짧은 말(가방이 가득해요 등)
let sayT = 0;
function say(text) {
  const now = performance.now();
  if (now - sayT < 800) return;
  sayT = now;
  const me = state.players[state.me];
  fx.pop(text, me.x, 2.2, me.z, '#FFFFFF');
}

// 화면 좌표 구하기(머리 위 원 등)
const tmp = new THREE.Vector3();
function toScreen(x, y, z) {
  tmp.set(x, y, z).project(cam.camera);
  return { x: (tmp.x + 1) / 2 * innerWidth, y: (1 - tmp.y) / 2 * innerHeight };
}

// ---------- 화면 반복 ----------
let last = performance.now();
let acc = 0;
let elapsed = 0;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // 오래 멈췄다 돌아오면 한꺼번에 많이 계산하지 않기
  elapsed += dt;
  watchSpeed(dt);
  const status = state.room?.status;
  const live = playing && screens.screen === 'play' && (status === 'play' || (status === 'lobby' && state.mode === 'online'));
  if (live) {
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    if (status === 'play' && state.room.endAt && Date.now() + state.clockOffset >= state.room.endAt) { // 시간 끝
      timeUp = true;
      if (net === localNet) net.end(); else teamFinish(null);
    }
  } else {
    acc = 0;
    input.getState(); // 멈춘 동안 눌린 것은 버려요
  }
  const alpha = live ? acc / STEP : 1;

  smoothFriends(dt);
  if (state.mode === 'online') smoothBalls(state.snow, state.me, dt);
  syncViews();
  for (const id in views) {
    drawPlayer(views[id], state.players[id], alpha);
    views[id].root.visible = screens.screen !== 'title'; // 첫 화면 글자를 가리지 않게
  }
  const me = views[state.me].root.position;
  cam.follow(me.x, me.z, dt);
  const meData = state.players[state.me];
  const ok = live ? stackHint(state.snow, meData) : null;
  snowView.draw(alpha, elapsed, ok === null ? null : { team: meData.team, ok });
  fx.update(dt);
  iglooView.draw(state, state.players[state.me].team, state.action.kind === 'brickPlace' && live, elapsed, dt);
  throwView.draw(state, alpha, elapsed, dt);
  drawView.draw(state);
  figureView.draw(elapsed);
  handleEvents();
  world.update(dt, elapsed);
  if (screens.screen === 'play' || screens.screen === 'menu') ui.update(state, toScreen);
  renderer.render(scene, cam.camera);
  requestAnimationFrame(frame);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  cam.resize(innerWidth, innerHeight);
});

// 확인·나중 연결용으로 데이터를 꺼내 볼 수 있게 둬요(개발자 도구에서 snowyard.state).
window.snowyard = { state, get net() { return net; }, app, get screen() { return screens.screen; } };

document.getElementById('loading')?.remove();
// 홈 화면에 추가해 쓸 수 있게(이 폴더의 sw.js만, 파일 더블클릭으로 열었을 때는 빼요)
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
requestAnimationFrame(frame);
