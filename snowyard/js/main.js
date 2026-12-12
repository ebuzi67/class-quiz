// 펑펑 눈마당 — 시작 파일
// 놀이 데이터(state)는 three.js와 따로 있는 평범한 자바스크립트 값이에요.
// 그림은 매 화면마다 state를 보고 그리기만 해요.
// 나중에 친구들과 함께 놀 때는 이 데이터를 주고받으면 돼요.
import * as THREE from 'three';
import { GAME } from './config.js';
import { createWorld, zoneAt } from './world.js';
import { createPlayerData, stepPlayer, createPlayerView, drawPlayer } from './player.js';
import { createSnowData, stepSnow, createSnowView, ballPushedBy, pushSpeed } from './snowball.js';
import { createIglooData, stepIgloo, createIglooView } from './igloo.js';
import { createThrowData, stepThrow, createThrowView } from './throw.js';
import { createDrawData, stepDraw, createDrawView } from './draw.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';
import { createUI, actionHint } from './ui.js';
import { sound } from './sound.js';

// ---------- 놀이 데이터 ----------
const state = {
  mode: 'solo',      // 'solo' 혼자 놀기 / 나중에 'online'
  me: 'me',          // 내 동글이 id
  tick: 0,           // 계산한 횟수
  players: {},       // id → 동글이 데이터
  zone: null,        // 내가 서 있는 구역 id
  action: { pressed: false, kind: 'explore' }, // 행동 버튼과 지금 할 일
  snow: createSnowData(),       // 눈덩이·모둠 눈사람·새 눈 자리
  igloos: createIglooData(),    // 모둠별 이글루 벽돌 수
  throwing: createThrowData(),  // 날아가는 눈뭉치·모둠 과녁 점수
  drawing: createDrawData(),    // 눈밭에 그린 선
  events: [],                   // 소리·효과용 알림(그린 뒤 비워요)
};
state.players[state.me] = createPlayerData(state.me);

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
  stepSnow(state.snow, me, inp, before, dt);
  stepIgloo(state, me, inp, dt, state.zone);
  stepThrow(state, me, inp, dt, state.zone);
  stepDraw(state, me, inp, dt, state.zone);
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
  acc += dt;
  elapsed += dt;
  while (acc >= STEP) { step(STEP); acc -= STEP; }
  const alpha = acc / STEP;

  syncViews();
  for (const id in views) drawPlayer(views[id], state.players[id], alpha);
  const me = views[state.me].root.position;
  cam.follow(me.x, me.z, dt);
  snowView.draw(alpha, elapsed);
  iglooView.draw(state, state.players[state.me].team, state.action.kind === 'brickPlace', elapsed, dt);
  throwView.draw(state, alpha, elapsed, dt);
  drawView.draw(state);
  handleEvents();
  world.update(dt, elapsed);
  ui.update(state, toScreen);
  renderer.render(scene, cam.camera);
  requestAnimationFrame(frame);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  cam.resize(innerWidth, innerHeight);
});

// 확인·나중 연결용으로 데이터를 꺼내 볼 수 있게 둬요(개발자 도구에서 snowyard.state).
window.snowyard = { state };

document.getElementById('loading')?.remove();
requestAnimationFrame(frame);
