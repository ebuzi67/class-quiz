// 펑펑 눈마당 — 시작 파일
// 놀이 데이터(state)는 three.js와 따로 있는 평범한 자바스크립트 값이에요.
// 그림은 매 화면마다 state를 보고 그리기만 해요.
// 나중에 친구들과 함께 놀 때는 state.players를 주고받으면 돼요.
import * as THREE from 'three';
import { GAME, MODE_LABEL, ACTIONS } from './config.js';
import { createWorld, zoneAt } from './world.js';
import { createPlayerData, stepPlayer, createPlayerView, drawPlayer } from './player.js';
import { createInput } from './input.js';
import { createCamera } from './camera.js';

// ---------- 놀이 데이터 ----------
const state = {
  mode: 'solo',      // 'solo' 혼자 놀기 / 나중에 'online'
  me: 'me',          // 내 동글이 id
  tick: 0,           // 계산한 횟수
  players: {},       // id → 동글이 데이터
  zone: null,        // 내가 서 있는 구역 id
  action: { pressed: false, kind: 'explore' },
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

// ---------- 화면 글자(HTML) ----------
const ui = {
  status: document.getElementById('status'),
  zone: document.getElementById('zone-banner'),
  actionName: document.getElementById('action-name'),
  actionHelp: document.getElementById('action-help'),
};
const input = createInput({
  joystickEl: document.getElementById('joystick'),
  actionEl: document.getElementById('action'),
});
let shown = {};
function drawUI() {
  const label = MODE_LABEL[state.mode];
  if (shown.mode !== label) { ui.status.textContent = label; shown.mode = label; }
  if (shown.zone !== state.zone) {
    shown.zone = state.zone;
    const z = state.zone && zoneAt(state.players[state.me].x, state.players[state.me].z);
    ui.zone.textContent = z ? `${z.name}에 왔어요!` : '';
    ui.zone.classList.toggle('show', !!z);
  }
  if (shown.action !== state.action.kind) {
    shown.action = state.action.kind;
    ui.actionName.textContent = ACTIONS[state.action.kind].name;
    ui.actionHelp.textContent = ACTIONS[state.action.kind].help;
  }
}

// ---------- 놀이 계산(초당 60번 고정) ----------
const STEP = 1 / GAME.tickRate;
function step(dt) {
  const inp = input.getState();
  const me = state.players[state.me];
  stepPlayer(me, inp, dt);
  const z = zoneAt(me.x, me.z);
  state.zone = z ? z.id : null;
  state.action.pressed = inp.action; // 다음 단계에서 구역마다 하는 일이 생겨요.
  state.tick++;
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
  world.update(dt, elapsed);
  drawUI();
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
