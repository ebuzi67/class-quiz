// 그림 눈밭 (서쪽): 걸어간 자리에 남색 띠가 그려져요.
// - 놀이 데이터: state.drawing.lines = [{ id, owner, width, points: [x, z, x, z, ...], time }]
//   time은 선을 시작한 시각(ms, Date.now). 3분 뒤 1분에 걸쳐 사라져요.
// - 동글이 data.drawing(켜짐), data.drawWidth('thin'/'thick'), data.lineId(지금 그리는 선)
import * as THREE from 'three';
import { DRAW } from './config.js';

// ================= 놀이 데이터 =================
export function createDrawData() {
  return { lines: [], nextLineId: 1 };
}

// 선 하나가 얼마나 보이는지(1 = 또렷, 0 = 사라짐)
export function lineFade(line, now) {
  const age = (now - line.time) / 1000;
  if (age <= DRAW.keepTime) return 1;
  return Math.max(0, 1 - (age - DRAW.keepTime) / DRAW.fadeTime);
}

// 모두 지우기(나중에 선생님 '눈 내리기'용)
export function clearAllLines(state, net) {
  net.clearLines();
  for (const id in state.players) state.players[id].lineId = null;
}

function startLine(state, p, now, net, points = [round(p.x), round(p.z)]) {
  const D = state.drawing;
  const line = { id: `${p.id}-${D.nextLineId++}`, owner: p.id, width: p.drawWidth, points, time: now };
  net.lineAdd(line);
  p.lineId = line.id;
  // 한 사람 30선까지: 넘으면 내 선 중 오래된 것부터 지워요.
  const mine = D.lines.filter((l) => l.owner === p.id);
  for (let i = 0; i < mine.length - DRAW.maxLinesPerPlayer; i++) net.lineRemove(mine[i].id);
  return D.lines.find((l) => l.id === line.id) || line;
}

const round = (v) => Math.round(v * 100) / 100;

// 1/60초마다
export function stepDraw(state, p, input, dt, zoneId, net, now = Date.now()) {
  const D = state.drawing;

  // 다 사라진 내 선은 정리해요.
  for (const l of D.lines.slice()) {
    if (l.owner === p.id && lineFade(l, now) <= 0) {
      if (l.id === p.lineId) p.lineId = null;
      net.lineRemove(l.id);
    }
  }

  const allowed = state.room?.settings?.draw !== false; // 방 설정에서 그리기를 끌 수 있어요
  if (zoneId !== 'drawing' || !allowed) { // 눈밭을 나가면 그리기 자동 꺼짐
    if (p.lineId && net.lineEnd) net.lineEnd(p.lineId); // 다 그린 선은 친구들에게 저장
    p.drawing = false;
    p.lineId = null;
    return;
  }

  if (input.alt) {                    // 굵기 바꾸기(버튼 또는 B)
    p.drawWidth = p.drawWidth === 'thin' ? 'thick' : 'thin';
    if (p.drawing) startLine(state, p, now, net);
    state.events.push({ type: 'width', width: p.drawWidth });
  }

  if (input.actionDown) {             // 그리기 켜기/끄기
    if (p.drawing && p.lineId && net.lineEnd) net.lineEnd(p.lineId); // 끄면 선 저장
    p.drawing = !p.drawing;
    p.lineId = null;
    if (p.drawing) startLine(state, p, now, net);
    state.events.push({ type: 'draw', on: p.drawing });
  }

  if (!p.drawing) return;
  let line = D.lines.find((l) => l.id === p.lineId) || startLine(state, p, now, net);
  const n = line.points.length;
  const lx = line.points[n - 2], lz = line.points[n - 1];
  if (Math.hypot(p.x - lx, p.z - lz) >= DRAW.step) {
    if (n / 2 >= DRAW.maxPoints) {    // 200점이 차면 새 선으로 이어 그려요.
      line = startLine(state, p, now, net, [lx, lz]);
    }
    net.lineUpdate(line.id, [...line.points, round(p.x), round(p.z)]);
  }
}

// ================= 그림 =================
function ribbonGeometry(points, width) {
  const n = points.length / 2;
  const pos = new Float32Array(Math.max(n, 2) * 2 * 3);
  const index = [];
  const half = width / 2;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = points[b * 2] - points[a * 2], tz = points[b * 2 + 1] - points[a * 2 + 1];
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    const x = points[i * 2], z = points[i * 2 + 1];
    pos.set([x - tz * half, 0, z + tx * half, x + tz * half, 0, z - tx * half], i * 6);
    if (i > 0) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  if (n === 1) { // 점 하나면 작은 네모
    const x = points[0], z = points[1];
    pos.set([x - half, 0, z - half, x + half, 0, z - half, x - half, 0, z + half, x + half, 0, z + half]);
    index.push(0, 2, 1, 1, 2, 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

export function createDrawView(scene) {
  const meshes = new Map(); // 선 id → { mesh, count }
  const root = new THREE.Group();
  root.position.y = 0.045;
  scene.add(root);

  function draw(state, now = Date.now()) {
    const alive = new Set();
    for (const line of state.drawing.lines) {
      alive.add(line.id);
      let v = meshes.get(line.id);
      if (!v) {
        const mat = new THREE.MeshBasicMaterial({
          color: DRAW.color, transparent: true, opacity: DRAW.opacity, depthWrite: false, side: THREE.DoubleSide,
        });
        v = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), mat), count: -1 };
        v.mesh.renderOrder = 2;
        root.add(v.mesh);
        meshes.set(line.id, v);
      }
      if (v.count !== line.points.length) { // 점이 늘었을 때만 다시 만들어요.
        v.count = line.points.length;
        v.mesh.geometry.dispose();
        v.mesh.geometry = ribbonGeometry(line.points, DRAW.widths[line.width]);
      }
      v.mesh.material.opacity = DRAW.opacity * lineFade(line, now);
    }
    for (const [id, v] of meshes) {
      if (!alive.has(id)) { root.remove(v.mesh); v.mesh.geometry.dispose(); v.mesh.material.dispose(); meshes.delete(id); }
    }
  }

  return { draw };
}
