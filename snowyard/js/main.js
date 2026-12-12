// 펑펑 눈마당 — 시작 파일
// 놀이 데이터(state)는 three.js와 따로 있는 평범한 자바스크립트 값이에요.
// 그림은 매 화면마다 state를 보고 그리기만 해요.
// 함께 쓰는 데이터(눈덩이·눈사람·이글루·과녁·선·방)는 놀이 코드가 직접 바꾸지 않고 net을 거쳐요.
// 혼자 놀 때는 net-local.js, 친구들과 놀 때는 같은 모양의 net-firebase.js를 끼워요.
import * as THREE from 'three';
import { GAME, SOLO, DEFAULTS } from './config.js';
import { createWorld, zoneAt } from './world.js';
import { createPlayerData, stepPlayer, createPlayerView, drawPlayer } from './player.js';
import { createSnowData, stepSnow, createSnowView, ballPushedBy, pushSpeed, applyBalls, snowmanHeightCm } from './snowball.js';
import { createIglooData, stepIgloo, createIglooView, iglooPercent } from './igloo.js';
import { createThrowData, stepThrow, createThrowView, receiveThrow } from './throw.js';
import { createDrawData, stepDraw, createDrawView } from './draw.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import { createUI, actionHint, createScreens } from './ui.js';
import { createLocalNet } from './net-local.js';
import { sound } from './sound.js';

// ---------- 놀이 데이터 ----------
const state = {
  mode: 'solo',      // 'solo' 혼자 놀기 / 'online' 친구들과
  me: 'me',          // 내 동글이 id
  tick: 0,           // 계산한 횟수
  players: {},       // id → 동글이 데이터(나 + 친구들)
  zone: null,        // 내가 서 있는 구역 id
  room: null,        // 방 정보 { status, endAt, settings }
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
const net = createLocalNet();
net.onRoom((info) => {
  state.room = info;
  if (info.status === 'end' && playing) finish(timeUp);
});
net.onPlayers((others) => {
  for (const id in state.players) if (id !== state.me && !others[id]) delete state.players[id];
  for (const id in others) {
    if (id === state.me) continue;
    const old = state.players[id];
    state.players[id] = old ? Object.assign(old, { prevX: old.x, prevZ: old.z }, others[id]) : createPlayerData(id, others[id]);
  }
});
net.onBalls((list) => applyBalls(state.snow, list));
net.onSnowmen((m) => { state.snow.snowmen = m; });
net.onIgloos((m) => { state.igloos = m; });
net.onTargets((m) => { state.throwing.targetScores = m; });
net.onThrow((d) => receiveThrow(state, d));
net.onLines((list) => { state.drawing.lines = list; });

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

const snowView = createSnowView(scene, state.snow);
const iglooView = createIglooView(scene);
const throwView = createThrowView(scene);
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
    resetState();
    state.mode = 'solo';
    playing = true;
    timeUp = false;
    net.connect({ duration: kind === 'challenge' ? SOLO.challengeTime : 0 });
  },
  stopGame() { if (playing) net.end(); },          // 그만하기 → 결과
  leaveGame() { playing = false; net.leave(); resetState(); },
  pause() { net.pause(); },
  resume() { net.resume(); },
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
  const live = playing && screens.screen === 'play' && state.room?.status === 'play';
  if (live) {
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    if (state.room.endAt && Date.now() >= state.room.endAt) { timeUp = true; net.end(); } // 5분 끝
  } else {
    acc = 0;
    input.getState(); // 멈춘 동안 눌린 것은 버려요
  }
  const alpha = live ? acc / STEP : 1;

  syncViews();
  for (const id in views) {
    drawPlayer(views[id], state.players[id], alpha);
    views[id].root.visible = screens.screen !== 'title'; // 첫 화면 글자를 가리지 않게
  }
  const me = views[state.me].root.position;
  cam.follow(me.x, me.z, dt);
  snowView.draw(alpha, elapsed);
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
window.snowyard = { state, net, app, get screen() { return screens.screen; } };

document.getElementById('loading')?.remove();
requestAnimationFrame(frame);
