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
import { ICONS } from './icons.js';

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
  camera.position.set(0, 92, 38);   // 남쪽 위 높은 곳에서 광장 전체를
  camera.lookAt(0, 0, 2);
  const fx = createFx(scene);
  const snowView = createSnowView(scene, state.snow, fx);
  const iglooView = createIglooView(scene);
  const throwView = createThrowView(scene, fx);
  const drawView = createDrawView(scene);
  const views = {};

  function resize() {
    const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // 좁은 화면이면 조금 더 멀리서
    camera.position.set(0, w / h < 1.3 ? 118 : 92, w / h < 1.3 ? 48 : 38);
    camera.lookAt(0, 0, 2);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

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
    close() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      net.unwatch();
      renderer.dispose();
      renderer.domElement.remove();
      board.innerHTML = '';
    },
  };
}
