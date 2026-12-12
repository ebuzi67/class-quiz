// 눈뭉치 과녁 (눈뭉치 과녁장, 남쪽)
// - 놀이 데이터: state.throws(날아가는 눈뭉치), state.targetScores[모둠], 동글이 data.ammo·ammoTimer·snowHat
// - 그림: 나무 벽·과녁 6개·흔들리는 종 2개·날아가는 눈뭉치·퍽 흩어지는 눈
import * as THREE from 'three';
import { THROW, TEAMS, ZONES, COLORS, WORLD } from './config.js';
import { lambert, addOutline, makeShadow } from './look.js';
import { pushOutOf } from './player.js';
import { sound } from './sound.js';

const ZONE = ZONES.find((z) => z.id === 'target');
const W = THROW.wall;
const deg = Math.PI / 180;

// ================= 놀이 데이터 =================
export function createThrowData() {
  const targetScores = {};
  for (const team in TEAMS) targetScores[team] = 0;
  return { throws: [], nextThrowId: 1, targetScores };
}

// 과녁 하나에 맞은 점수(0이면 빗나감). hx, hy: 벽에 닿은 자리
export function targetPoints(hx, hy) {
  for (const t of THROW.targets) {
    const d = Math.hypot(hx - (W.x + t.x), hy - t.y);
    if (d <= THROW.bullRadius) return THROW.targetPoints.bull;
    if (d <= THROW.targetRadius) return THROW.targetPoints.outer;
  }
  return 0;
}

// net에서 받은 눈뭉치: 날아가기 시작해요(날아가는 계산은 기기마다 해요).
export function receiveThrow(state, data) {
  state.throwing.throws.push({ ...data, px: data.x, py: data.y, pz: data.z });
  state.events.push({ type: 'throw' });
}

function bellPos(b) { return { x: W.x + b.x, y: b.y, z: W.z }; }

// 1/60초마다
export function stepThrow(state, p, input, dt, zoneId, net) {
  const T = state.throwing;

  // 눈뭉치 다시 채우기: 2초마다 1개
  if (p.ammo < THROW.maxAmmo) {
    p.ammoTimer += dt;
    if (p.ammoTimer >= THROW.reload) { p.ammo += 1; p.ammoTimer = 0; }
  } else p.ammoTimer = 0;
  for (const id in state.players) {
    const q = state.players[id];
    if (q.snowHat > 0) q.snowHat = Math.max(0, q.snowHat - dt);
  }

  // 나무 벽은 뚫고 지나가지 못해요(벽을 작은 원 여러 개로 막아요).
  for (let x = -W.width / 2; x <= W.width / 2; x += 0.5) pushOutOf(p, W.x + x, W.z, 0.2);

  // 과녁장 안에서만 던지기
  if (zoneId === 'target' && input.actionDown && p.ammo > 0) {
    p.ammo -= 1;
    const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
    const v = THROW.speed, up = THROW.upAngle * deg;
    net.throwSnow({                       // 던졌다고 알려요(받으면 날아가기 시작)
      id: `${p.id}-${T.nextThrowId++}`, owner: p.id, team: p.team,
      x: p.x + fx * 0.7, y: THROW.handHeight, z: p.z + fz * 0.7,
      vx: fx * v * Math.cos(up), vy: v * Math.sin(up), vz: fz * v * Math.cos(up),
    });
  }

  // 날아가는 눈뭉치
  for (let i = T.throws.length - 1; i >= 0; i--) {
    const b = T.throws[i];
    b.px = b.x; b.py = b.y; b.pz = b.z;
    b.vy -= THROW.gravity * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const hit = checkHit(state, b);
    if (hit) {
      T.throws.splice(i, 1);
      state.events.push({ type: 'splat', x: hit.x, y: hit.y, z: hit.z, points: hit.points || 0, bell: hit.bell });
      if (hit.points && b.owner === p.id) net.targetAdd(b.team, hit.points); // 던진 사람만 점수를 보내요
    }
  }
}

function checkHit(state, b) {
  // 종(5점)
  for (let k = 0; k < THROW.bells.length; k++) {
    const c = bellPos(THROW.bells[k]);
    if (Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) <= THROW.bellRadius + THROW.ballRadius) {
      return { x: b.x, y: b.y, z: b.z, points: THROW.bellPoints, bell: k };
    }
  }
  // 나무 벽: 벽 면을 지나갔는지
  const crossed = (b.pz - W.z) * (b.z - W.z) <= 0 && b.pz !== b.z;
  if (crossed) {
    const t = (W.z - b.pz) / (b.z - b.pz);
    const hx = b.px + (b.x - b.px) * t, hy = b.py + (b.y - b.py) * t;
    if (Math.abs(hx - W.x) <= W.width / 2 && hy >= 0 && hy <= W.height) {
      const front = b.pz > W.z; // 과녁이 있는 남쪽 면
      return { x: hx, y: hy, z: W.z + (front ? 0.12 : -0.12), points: front ? targetPoints(hx, hy) : 0 };
    }
  }
  // 친구 맞히기(설정이 켜졌을 때만)
  const friendHit = state.room?.settings?.friendHit ?? THROW.friendHit; // 방 설정이 먼저
  if (friendHit) {
    for (const id in state.players) {
      if (id === b.owner) continue;
      const q = state.players[id];
      if (Math.hypot(b.x - q.x, b.y - 0.8, b.z - q.z) <= 0.75) {
        q.snowHat = THROW.snowHatTime;
        return { x: b.x, y: b.y, z: b.z };
      }
    }
  }
  if (b.y <= 0) return { x: b.x, y: 0.05, z: b.z };                  // 땅
  if (Math.hypot(b.x, b.z) > WORLD.radius + 2) return { x: b.x, y: b.y, z: b.z };
  return null;
}

// ================= 그림 =================
function targetTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const R = 62, bull = (THROW.bullRadius / THROW.targetRadius) * R;
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(64, 64, R, 0, Math.PI * 2); g.fill();
  g.fillStyle = COLORS.accent; g.beginPath(); g.arc(64, 64, R - 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(64, 64, bull + 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#F2545B'; g.beginPath(); g.arc(64, 64, bull, 0, Math.PI * 2); g.fill();
  g.lineWidth = 5; g.strokeStyle = COLORS.ink; g.beginPath(); g.arc(64, 64, R - 2, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FFFFFF'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('3', 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createThrowView(scene) {
  const wood = lambert(COLORS.fence);
  const plank = lambert('#C99A6A');
  const root = new THREE.Group();
  root.position.set(W.x, 0, W.z);

  // 나무 벽(널빤지 여러 장)
  const planks = 6;
  for (let i = 0; i < planks; i++) {
    const h = W.height / planks;
    const m = new THREE.Mesh(new THREE.BoxGeometry(W.width, h - 0.04, 0.2), i % 2 ? wood : plank);
    m.position.y = h * i + h / 2;
    root.add(m);
  }
  for (const sx of [-W.width / 2, W.width / 2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, W.height + 0.4, 0.34), wood);
    post.position.set(sx, (W.height + 0.4) / 2, 0);
    root.add(post);
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(W.width + 0.5, 0.16, 0.42), lambert(COLORS.snow));
  cap.position.y = W.height + 0.08;
  root.add(cap);
  const shadow = makeShadow(1);
  shadow.scale.set(W.width / 2 + 0.3, 0.6, 1);
  root.add(shadow);

  // 과녁 6개
  const tex = targetTexture();
  for (const t of THROW.targets) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(THROW.targetRadius, 32), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(t.x, t.y, 0.11);
    root.add(m);
  }

  // 종 2개: 기둥 + 팔 + 흔들리는 종
  const gold = lambert('#FFC93C');
  const bells = THROW.bells.map((b) => {
    const side = Math.sign(b.x);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, b.y + 1.1, 8), wood);
    post.position.set(b.x + side * 0.6, (b.y + 1.1) / 2, 0);
    root.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.1), wood);
    arm.position.set(b.x + side * 0.25, b.y + 1.0, 0);
    root.add(arm);
    const pivot = new THREE.Group();
    pivot.position.set(b.x, b.y + 0.95, 0);
    root.add(pivot);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 4), lambert(COLORS.ink));
    rope.position.y = -0.31;
    pivot.add(rope);
    const bell = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.03, 0.3), new THREE.Vector2(0.2, 0.26), new THREE.Vector2(0.27, 0.05),
      new THREE.Vector2(0.36, -0.3), new THREE.Vector2(0.42, -0.36), new THREE.Vector2(0.3, -0.34),
    ], 16), gold);
    bell.material.side = THREE.DoubleSide;
    bell.position.y = -0.92;
    pivot.add(bell);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lambert(COLORS.ink));
    clapper.position.y = -1.27;
    pivot.add(clapper);
    return { pivot, swing: 0, phase: Math.random() * 6 };
  });
  scene.add(root);

  // 날아가는 눈뭉치
  const ballGeo = new THREE.SphereGeometry(THROW.ballRadius, 10, 8);
  const ballMat = lambert(COLORS.body);
  const balls = new Map();

  // 퍽 흩어지는 눈 조각(미리 만들어 두고 돌려 써요)
  const bitGeo = new THREE.OctahedronGeometry(0.07);
  const bitMat = lambert('#FFFFFF');
  const bits = [];
  for (let i = 0; i < 60; i++) {
    const m = new THREE.Mesh(bitGeo, bitMat);
    m.visible = false;
    scene.add(m);
    bits.push({ m, vx: 0, vy: 0, vz: 0, life: 0 });
  }
  let bitIndex = 0;
  function splat(x, y, z) {
    for (let i = 0; i < 10; i++) {
      const b = bits[bitIndex++ % bits.length];
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 2;
      b.m.position.set(x, y, z);
      b.vx = Math.cos(a) * s; b.vz = Math.sin(a) * s; b.vy = 1 + Math.random() * 2.5;
      b.life = 0.5 + Math.random() * 0.2;
      b.m.visible = true;
    }
  }

  // 점수 글자(+3)가 떠올라요.
  const floats = [];
  function floatText(text, x, y, z) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = COLORS.ink; g.strokeText(text, 64, 34);
    g.fillStyle = '#FFC93C'; g.fillText(text, 64, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set(1.2, 0.6, 1);
    s.position.set(x, y + 0.4, z + 0.3);
    s.renderOrder = 6;
    scene.add(s);
    floats.push({ s, life: 1.2 });
  }

  function onEvent(e) {
    if (e.type === 'throw') return;
    if (e.type !== 'splat') return;
    splat(e.x, e.y, e.z);
    if (e.bell !== undefined) {
      bells[e.bell].swing = 0.7;
      sound.ding();
    } else sound.puff();
    if (e.points) { floatText(`+${e.points}`, e.x, e.y, e.z); if (e.bell === undefined) sound.point(); }
  }

  function draw(state, alpha, elapsed, dt) {
    // 종 흔들기: 늘 살랑살랑 + 맞으면 크게
    for (const b of bells) {
      b.swing *= Math.exp(-dt * 1.2);
      b.pivot.rotation.z = Math.sin(elapsed * 2.2 + b.phase) * (0.08 + b.swing);
    }
    const alive = new Set();
    for (const t of state.throwing.throws) {
      alive.add(t.id);
      let m = balls.get(t.id);
      if (!m) { m = new THREE.Mesh(ballGeo, ballMat); addOutline(m, 1.15); scene.add(m); balls.set(t.id, m); }
      m.position.set(t.px + (t.x - t.px) * alpha, t.py + (t.y - t.py) * alpha, t.pz + (t.z - t.pz) * alpha);
    }
    for (const [id, m] of balls) if (!alive.has(id)) { scene.remove(m); balls.delete(id); }
    for (const b of bits) {
      if (b.life <= 0) continue;
      b.life -= dt;
      b.vy -= 9.8 * dt;
      b.m.position.x += b.vx * dt; b.m.position.y = Math.max(0.05, b.m.position.y + b.vy * dt); b.m.position.z += b.vz * dt;
      b.m.visible = b.life > 0;
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      f.s.position.y += dt * 0.8;
      f.s.material.opacity = Math.min(1, f.life * 2);
      if (f.life <= 0) { scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); floats.splice(i, 1); }
    }
  }

  return { draw, onEvent };
}

export { ZONE as THROW_ZONE };
