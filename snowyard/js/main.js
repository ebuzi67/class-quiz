// 펑펑 눈마당 — 시작 파일
// 놀이 데이터(state)는 three.js와 따로 있는 평범한 자바스크립트 값이에요.
// 그림은 매 화면마다 state를 보고 그리기만 해요.
// 함께 쓰는 데이터(눈덩이·눈사람·이글루·과녁·선·방)는 놀이 코드가 직접 바꾸지 않고 net을 거쳐요.
// 혼자 놀 때는 net-local.js, 친구들과 놀 때는 같은 모양의 net-firebase.js를 끼워요.
import * as THREE from 'three';
import { GAME, SOLO, DEFAULTS, ONLINE } from './config.js';
import { createWorld, zoneAt } from './world.js';
import { createPlayerData, stepPlayer, createPlayerView, drawPlayer } from './player.js';
import { createSnowData, stepSnow, createSnowView, ballPushedBy, pushSpeed, applyBalls, snowmanHeightCm, stackHint } from './snowball.js';
import { createIglooData, stepIgloo, createIglooView, iglooPercent } from './igloo.js';
import { createThrowData, stepThrow, createThrowView, receiveThrow } from './throw.js';
import { createDrawData, stepDraw, createDrawView } from './draw.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import { createUI, actionHint, createScreens } from './ui.js';
import { createLocalNet } from './net-local.js';
import { createFirebaseNet } from './net-firebase.js';
import { sound } from './sound.js';
import { createFx } from './fx.js';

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
};
let look = { hatColor: DEFAULTS.hatColor, hatTop: DEFAULTS.hatTop, name: '동글이' };

// 새 판: 데이터를 처음으로(그림이 같은 물건을 보고 있어서 안쪽만 바꿔요)
function resetState() {
  const fresh = createSnowData();
  state.snow.balls = [];
  state.snow.snowmen = fresh.snowmen;
  state.snow.spots.forEach((s) => { s.cooldown = 0; });
  state.igloos = createIglooData();
  const t = createThrowData();
  state.throwing.throws = [];
  state.throwing.targetScores = t.targetScores;
  state.drawing.lines = [];
  state.events.length = 0;
  state.players = { [state.me]: createPlayerData(state.me, { ...look, team: DEFAULTS.team }) };
  state.zone = null;
  state.room = null;
}
resetState();

// ---------- 연결 통로 ----------
// 혼자 놀기는 localNet, 친구들과는 onlineNet. 둘 다 같은 모양이라 놀이 코드는 net만 봐요.
const localNet = createLocalNet();
const onlineNet = createFirebaseNet();
let net = localNet;

for (const n of [localNet, onlineNet]) {
  n.onRoom((info) => {
    if (n !== net) return;
    state.room = info;
    if (info.status === 'end' && playing) finish(timeUp);
  });
  n.onBalls((list) => applyBalls(state.snow, list));
  n.onSnowmen((m) => { state.snow.snowmen = m; });
  n.onIgloos((m) => { state.igloos = m; });
  n.onTargets((m) => { state.throwing.targetScores = m; });
  n.onThrow((d) => receiveThrow(state, d));
  n.onLines((list) => { state.drawing.lines = list; });
}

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
  }
});
onlineNet.onCount((n) => { state.online.count = n; });
onlineNet.onStatus((s) => { state.online.conn = s; });
onlineNet.onTeam((t) => { state.players[state.me].team = t; }); // 선생님이 모둠을 고르게 나눴어요
onlineNet.onKicked((why) => { if (net === onlineNet) { playing = false; screens.kicked(why); } });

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
  };
}

// ---------- 그림 준비 ----------
const container = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, GAME.maxPixelRatio));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = false; // 그림자 끔
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const world = createWorld(scene);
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

// ---------- 화면 글자(HTML)와 조작 ----------
const ui = createUI();
const input = createInput({
  joystickEl: document.getElementById('joystick'),
  actionEl: document.getElementById('action'),
  altEl: document.getElementById('width-btn'),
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
    resetState();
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
    if (!r.ok) { net = localNet; state.mode = 'solo'; return r; }
    playing = true;
    timeUp = false;
    return r;
  },
  stopGame() { if (!playing) return; if (net === localNet) net.end(); else finish(false); }, // 그만하기 → 결과
  leaveGame() {
    playing = false;
    net.leave();
    net = localNet;
    state.mode = 'solo';
    resetState();
  },
  // 메뉴를 열면 혼자 놀 때만 멈춰요(친구들과는 선생님이 멈춰요).
  pause() { if (net === localNet) net.pause(); },
  resume() { if (net === localNet) net.resume(); },
  setLook(l) {
    look = { hatColor: l.hatColor, hatTop: l.hatTop, name: l.name };
    Object.assign(state.players[state.me], look);
  },
  emote(id) {
    state.players[state.me].emote = { id, at: Date.now() };
    sound.pop();
  },
};
const screens = createScreens(app);

function finish(timeUp) {
  playing = false;
  const team = state.players[state.me].team;
  screens.showResult({
    snowman: snowmanHeightCm(state.snow.snowmen[team] || []),
    igloo: iglooPercent(state.igloos[team] || 0),
    target: state.throwing.targetScores[team] || 0,
  }, timeUp);
}

// ---------- 놀이 계산(초당 60번 고정) ----------
const STEP = 1 / GAME.tickRate;
function step(dt) {
  const inp = input.getState();
  const me = state.players[state.me];
  const pushing = ballPushedBy(state.snow, me.id);
  const before = { x: me.x, z: me.z };
  stepPlayer(me, inp, dt, pushing ? pushSpeed(pushing.r) : 1);
  const zone = zoneAt(me.x, me.z);
  state.zone = zone ? zone.id : null;
  if (state.room.status === 'lobby') { // 선생님이 시작하기 전: 걷기만
    net.sendMe(publicMe(me));
    state.action.pressed = false;
    state.action.kind = 'explore';
    state.tick++;
    return;
  }
  stepSnow(state.snow, me, inp, before, dt, net);
  stepIgloo(state, me, inp, dt, state.zone, net);
  stepThrow(state, me, inp, dt, state.zone, net);
  stepDraw(state, me, inp, dt, state.zone, net);
  net.sendMe(publicMe(me));
  state.action.pressed = inp.action;
  state.action.kind = actionHint(state);
  state.tick++;
}

// 소리·효과 알림 처리
function handleEvents() {
  for (const e of state.events) {
    throwView.onEvent(e);
    if (e.type === 'brick' || e.type === 'brickMade' || e.type === 'draw' || e.type === 'width') sound.pop();
  }
  state.events.length = 0;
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
  const status = state.room?.status;
  const live = playing && screens.screen === 'play' && (status === 'play' || (status === 'lobby' && state.mode === 'online'));
  if (live) {
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    if (status === 'play' && state.room.endAt && Date.now() >= state.room.endAt) { // 시간 끝
      timeUp = true;
      if (net === localNet) net.end(); else finish(true);
    }
  } else {
    acc = 0;
    input.getState(); // 멈춘 동안 눌린 것은 버려요
  }
  const alpha = live ? acc / STEP : 1;

  smoothFriends(dt);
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
requestAnimationFrame(frame);
