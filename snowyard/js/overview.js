// 선생님 '전체 보기': 광장 전체를 위에서 내려다봐요(전자칠판용).
// 학생 화면과 같은 그림 코드(world·snowball·igloo·throw·draw·player)를 그대로 써요.
// 동글이로 들어가지 않고 net.watch(방코드)로 받기만 해요.
import * as THREE from 'three';
import { TEAMS, ONLINE, THROW } from './config.js';
import { createWorld } from './world.js';
import { createPlayerData, createPlayerView, drawPlayer } from './player.js';
import { createSnowData, createSnowView, applyBalls, smoothBalls, snowmanHeightCm } from './snowball.js';
import { createIglooData, createIglooView, iglooPercent } from './igloo.js';
import { createThrowData, createThrowView, receiveThrow, simulateThrows } from './throw.js';
import { createDrawData, createDrawView } from './draw.js';
import { createFirebaseNet } from './net-firebase.js';
import { createFx } from './fx.js';
import { createFigureView } from './figure.js';
import { ICONS } from './icons.js';

// 확대·축소: 마우스 휠, 두 손가락 벌리기, +/- 버튼. 끌어서 옮기기. '전체' 버튼으로 처음처럼.
const ZOOM = { min: 0.22, max: 1.15, step: 1.35 };

// box: 그림을 넣을 곳, board: 모둠 점수판을 넣을 곳
export async function openOverview(box, board, code) {
  const state = {
    mode: 'watch', me: null, players: {}, room: null,
    snow: createSnowData(), igloos: createIglooData(), throwing: createThrowData(), drawing: createDrawData(),
    events: [], teamStats: { done: {}, coop: {} },
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  box.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const world = createWorld(scene);
  scene.fog.near = 150; scene.fog.far = 320; // 높은 곳에서 봐도 안개에 가리지 않게
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 300);
  // 남쪽 위 높은 곳에서 광장 전체를. view.k: 1 = 전체, 작을수록 가까이. view.x, view.z: 바라보는 곳
  const view = { k: 1, x: 0, z: 2, far: [0, 92, 36] };
  function placeCamera() {
    const [, h, d] = view.far;
    camera.position.set(view.x, h * view.k, view.z + d * view.k);
    camera.lookAt(view.x, 0, view.z);
  }
  const fx = createFx(scene);
  const snowView = createSnowView(scene, state.snow, fx);
  const iglooView = createIglooView(scene);
  const throwView = createThrowView(scene, fx);
  const drawView = createDrawView(scene);
  const figureView = createFigureView(scene, state.snow, fx, () => Date.now() + net.serverOffset);
  const views = {};

  function resize() {
    const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // 좁은 화면이면 조금 더 멀리서
    view.far = w / h < 1.3 ? [0, 118, 46] : [0, 92, 36];
    placeCamera();
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // ---------- 확대·축소·옮기기 ----------
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  const zoomUI = document.createElement('div');
  zoomUI.className = 'ov-zoom';
  zoomUI.innerHTML = `<button type="button" data-z="in" aria-label="크게 보기">+</button>
    <button type="button" data-z="out" aria-label="작게 보기">−</button>
    <button type="button" data-z="all" class="all">전체</button>`;
  box.appendChild(zoomUI);
  // 화면 1픽셀이 바닥에서 몇 m인지(대략)
  const metersPerPixel = () => {
    const dist = Math.hypot(view.far[1], view.far[2]) * view.k;
    return 2 * dist * Math.tan((camera.fov * Math.PI / 180) / 2) / (canvas.clientHeight || 1);
  };
  function clampView() {
    view.k = Math.min(ZOOM.max, Math.max(ZOOM.min, view.k));
    const d = Math.hypot(view.x, view.z), lim = 38 * (1 - Math.min(1, view.k) * 0.6);
    if (d > lim) { view.x = view.x / d * lim; view.z = view.z / d * lim; }
    if (view.k >= 1) { view.x = 0; view.z = 2; } // 전체 크기면 가운데로
    placeCamera();
  }
  // 손가락·마우스 아래 자리를 향해 확대해요
  function zoomAt(factor, px, py) {
    const before = view.k;
    view.k = Math.min(ZOOM.max, Math.max(ZOOM.min, view.k * factor));
    if (px !== undefined && view.k !== before) {
      const r = canvas.getBoundingClientRect();
      const mpp = metersPerPixel() / view.k * before; // 바꾸기 전 크기
      const dx = (px - r.left - r.width / 2) * mpp, dz = (py - r.top - r.height / 2) * mpp;
      const t = 1 - view.k / before;
      view.x += dx * t; view.z += dz * t;
    }
    clampView();
  }
  zoomUI.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.z === 'in') zoomAt(1 / ZOOM.step);
    else if (b.dataset.z === 'out') zoomAt(ZOOM.step);
    else { view.k = 1; view.x = 0; view.z = 2; clampView(); }
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(Math.exp(e.deltaY * 0.0015), e.clientX, e.clientY);
  }, { passive: false });
  const pts = new Map();
  let pinch = 0;
  canvas.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 괜찮아요 */ }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) {          // 한 손가락·마우스로 끌면 옮겨요
      const mpp = metersPerPixel();
      view.x -= (e.clientX - p.x) * mpp;
      view.z -= (e.clientY - p.y) * mpp;
      p.x = e.clientX; p.y = e.clientY;
      if (view.k < 1) clampView();
      else { view.x = 0; view.z = 2; }
      return;
    }
    p.x = e.clientX; p.y = e.clientY;
    const [a, b] = [...pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch > 0 && d > 0) zoomAt(pinch / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinch = d;
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('dblclick', () => { view.k = 1; view.x = 0; view.z = 2; clampView(); });

  // ---------- 받기 ----------
  const net = createFirebaseNet();
  net.onPlayers((all) => {
    for (const id in state.players) if (!all[id]) delete state.players[id];
    for (const id in all) {
      const o = all[id];
      let p = state.players[id];
      if (!p) { p = state.players[id] = createPlayerData(id, o); p.facing = o.facing; }
      Object.assign(p, { name: o.name, team: o.team, hatColor: o.hatColor, hatTop: o.hatTop });
      p.tx = o.x; p.tz = o.z; p.tdir = o.facing; p.remoteMoving = o.moving;
      if (o.snowAt && o.snowAt !== p.snowAt) {
        p.snowAt = o.snowAt;
        const left = THROW.snowHatTime - (Date.now() + net.serverOffset - o.snowAt) / 1000;
        if (left > 0) p.snowHat = Math.max(p.snowHat || 0, left);
      }
    }
  });
  net.onBalls((list) => applyBalls(state.snow, list, '-'));  // 모든 눈덩이를 부드럽게
  net.onSnowmen((m) => { state.snow.snowmen = m; });
  net.onIgloos((m) => { state.igloos = m; });
  net.onTargets((m) => { state.throwing.targetScores = m; });
  net.onThrow((dt) => receiveThrow(state, dt));
  net.onLines((list) => { state.drawing.lines = list; });
  net.onCoop((m) => { state.teamStats.coop = m; });
  net.onDone((m) => { state.teamStats.done = m; });
  net.onFigures((list) => { state.snow.figures = list; });
  net.onItems((m) => { state.snow.items = m; });
  await net.watch(code);

  // ---------- 모둠 점수판 ----------
  let lastBoard = '';
  function drawBoard() {
    const rows = Object.keys(TEAMS).map((t) => {
      const n = Object.values(state.players).filter((p) => p.team === t).length;
      const cm = snowmanHeightCm(state.snow.snowmen[t] || []);
      const ig = iglooPercent(state.igloos[t] || 0);
      const sc = state.throwing.targetScores[t] || 0;
      return `<div class="ov-team" style="--team:${TEAMS[t].color}">
        <h3><i></i>${TEAMS[t].name} <small>${n}명</small></h3>
        <p>${ICONS.snowman}<b>${cm}cm</b></p>
        <p>${ICONS.igloo}<b>${ig}%</b></p>
        <p>${ICONS.throw}<b>${sc}점</b></p>
      </div>`;
    }).join('');
    if (rows !== lastBoard) { board.innerHTML = rows; lastBoard = rows; }
  }

  // ---------- 그리기 ----------
  let last = performance.now(), elapsed = 0, raf = 0, boardT = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    elapsed += dt;
    const k = 1 - Math.exp(-ONLINE.smooth * dt);
    for (const id in state.players) {
      const p = state.players[id];
      if (p.tx !== undefined) {
        const dx = p.tx - p.x, dz = p.tz - p.z;
        if (dx * dx + dz * dz > 64) { p.x = p.tx; p.z = p.tz; } else { p.x += dx * k; p.z += dz * k; }
        let da = p.tdir - p.facing;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        p.facing += da * k;
        p.moving = p.remoteMoving || dx * dx + dz * dz > 0.0025;
        if (p.moving) p.walkTime += dt;
      }
      p.prevX = p.x; p.prevZ = p.z;
      if (p.snowHat > 0) p.snowHat = Math.max(0, p.snowHat - dt);
      if (!views[id]) { views[id] = createPlayerView(p); scene.add(views[id].root); }
    }
    for (const id in views) if (!state.players[id]) { scene.remove(views[id].root); delete views[id]; }
    for (const id in views) drawPlayer(views[id], state.players[id], 1);
    smoothBalls(state.snow, null, dt);
    for (const b of state.snow.balls) { b.prevX = b.x; b.prevZ = b.z; }
    simulateThrows(state, dt);
    snowView.draw(1, elapsed, null);
    fx.update(dt);
    iglooView.draw(state, null, false, elapsed, dt);
    throwView.draw(state, 1, elapsed, dt);
    drawView.draw(state);
    figureView.draw(elapsed);
    for (const e of state.events) throwView.onEvent(e);
    state.events.length = 0;
    world.update(dt, elapsed);
    boardT -= dt;
    if (boardT <= 0) { drawBoard(); boardT = 0.3; }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    state,
    view,
    zoom(factor) { zoomAt(factor); },
    close() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      net.unwatch();
      renderer.dispose();
      renderer.domElement.remove();
      zoomUI.remove();
      board.innerHTML = '';
    },
  };
}
