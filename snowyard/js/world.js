// 겨울 광장: 눈 바닥, 나무, 울타리, 얼음 시계탑, 놀이 구역 4곳, 내리는 눈
import * as THREE from 'three';
import { COLORS, WORLD, ZONES } from './config.js';

function lambert(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

// 늘 같은 자리에 나무가 서도록 정해진 순서의 '랜덤' 숫자
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 놀이 데이터용: (x, z)가 어느 구역 안인지 알려 줘요. 없으면 null.
export function zoneAt(x, z) {
  for (const zone of ZONES) {
    if (Math.hypot(x - zone.x, z - zone.z) <= zone.r) return zone;
  }
  return null;
}

export function createWorld(scene) {
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 45, 110);

  // 빛: 하늘빛 + 해빛(그림자는 끔)
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B9CCE0', 1.9));
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.35);
  sun.position.set(-20, 40, 25);
  scene.add(sun);

  addGround(scene);
  addZones(scene);
  addFence(scene);
  addTrees(scene);
  addClockTower(scene);
  const snow = addSnowfall(scene);

  return {
    update(dt, elapsed) { snow.update(dt, elapsed); },
  };
}

function addGround(scene) {
  const far = new THREE.Mesh(new THREE.CircleGeometry(140, 48), lambert(COLORS.snowFar));
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.05;
  scene.add(far);

  // 바닥: 옅은 하늘빛 회색 눈 + 반짝이 점과 눈 결무늬(평평해 보이지 않게)
  const tex = new THREE.CanvasTexture(groundCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(WORLD.radius, 64),
    lambert('#FFFFFF', { map: tex, flatShading: false }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
}

function groundCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const rand = seeded(5);
  g.fillStyle = COLORS.ground;
  g.fillRect(0, 0, 256, 256);
  // 옅은 눈 결(바람 자국)
  g.strokeStyle = 'rgba(160, 182, 206, 0.18)';
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = rand() * 256, y = rand() * 256, w = 30 + rand() * 50;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke();
  }
  // 반짝이 점
  g.fillStyle = COLORS.sparkle;
  for (let i = 0; i < 60; i++) {
    const r = rand() < 0.2 ? 2.2 : 1.3;
    g.beginPath(); g.arc(rand() * 256, rand() * 256, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}

function addZones(scene) {
  for (const zone of ZONES) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(zone.r, 48), lambert(zone.tint));
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(zone.x, 0.02, zone.z);
    scene.add(disc);

    // 테두리 고리
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(zone.r - 0.25, zone.r, 64),
      new THREE.MeshBasicMaterial({ color: COLORS.accent, transparent: true, opacity: 0.35 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(zone.x, 0.03, zone.z);
    scene.add(ring);

    // 나무 팻말: 구역 북쪽 끝에, 카메라(남쪽) 쪽을 바라보게
    const sign = makeSign(zone.name);
    const off = zone.sign || { x: 0, z: -zone.r + 2.5 };
    sign.position.set(zone.x + off.x, 0, zone.z + off.z);
    scene.add(sign);
  }
}

// canvas에 글자를 그려서 팻말 판에 붙여요.
function makeSign(text) {
  const group = new THREE.Group();
  const woodMat = lambert(COLORS.fence);

  for (const sx of [-1.25, 1.25]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 8), woodMat);
    post.position.set(sx, 1.3, -0.14);
    group.add(post);
  }

  const W = 3.4, H = 1.3;
  const board = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, H + 0.2, 0.15), woodMat);
  board.position.y = 2.1;
  group.add(board);

  const canvas = document.createElement('canvas');
  canvas.width = 680; canvas.height = 260;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // 나뭇결
  ctx.strokeStyle = 'rgba(122, 86, 56, 0.18)';
  ctx.lineWidth = 4;
  for (let y = 30; y < canvas.height; y += 46) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(200, y + 10, 480, y - 10, 680, y); ctx.stroke();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 110;
  do {
    ctx.font = `bold ${size}px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif`;
    size -= 4;
  } while (ctx.measureText(text).width > canvas.width - 60 && size > 40);
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 2.1, 0.08);
  group.add(face);

  // 팻말 위에 소복한 눈
  const cap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.14, 0.3), lambert(COLORS.snow));
  cap.position.y = 2.1 + H / 2 + 0.16;
  group.add(cap);
  return group;
}

function addFence(scene) {
  const R = WORLD.fenceRadius;
  const posts = 64;
  const mat = lambert(COLORS.fence);
  const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), mat, posts);
  const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), lambert(COLORS.snow), posts);
  const railMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 0.08), mat, posts * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const seg = 2 * R * Math.sin(Math.PI / posts); // 기둥 사이 거리

  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2;
    m.makeTranslation(Math.cos(a) * R, 0.45, Math.sin(a) * R);
    postMesh.setMatrixAt(i, m);
    m.makeTranslation(Math.cos(a) * R, 0.95, Math.sin(a) * R);
    capMesh.setMatrixAt(i, m);

    const mid = a + Math.PI / posts;
    const r2 = R * Math.cos(Math.PI / posts);
    q.setFromAxisAngle(up, -mid + Math.PI / 2);
    for (let k = 0; k < 2; k++) {
      m.compose(
        new THREE.Vector3(Math.cos(mid) * r2, 0.35 + k * 0.35, Math.sin(mid) * r2),
        q, new THREE.Vector3(seg, 1, 1));
      railMesh.setMatrixAt(i * 2 + k, m);
    }
  }
  scene.add(postMesh, capMesh, railMesh);
}

function addTrees(scene) {
  const n = WORLD.treeCount;
  const rand = seeded(2026);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.32, 1.2, 7), lambert(COLORS.treeTrunk), n);
  // 원뿔 3겹(초록) + 위에 눈 3겹(흰색)
  const LAYERS = [
    { y: 1.6, r: 1.9, h: 2.0 },
    { y: 2.8, r: 1.5, h: 1.8 },
    { y: 3.9, r: 1.05, h: 1.6 },
  ];
  const leaves = LAYERS.map((L) =>
    new THREE.InstancedMesh(new THREE.ConeGeometry(L.r, L.h, 8), lambert(COLORS.treeLeaf), n));
  const snows = LAYERS.map((L) =>
    new THREE.InstancedMesh(new THREE.ConeGeometry(L.r * 0.62, L.h * 0.5, 8), lambert(COLORS.snow), n));

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const r = WORLD.treeRingMin + rand() * (WORLD.treeRingMax - WORLD.treeRingMin);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const size = 0.85 + rand() * 0.45;
    q.setFromAxisAngle(up, rand() * Math.PI);
    s.setScalar(size);

    p.set(x, 0.6 * size, z);
    trunk.setMatrixAt(i, m.compose(p, q, s));
    LAYERS.forEach((L, k) => {
      p.set(x, L.y * size, z);
      leaves[k].setMatrixAt(i, m.compose(p, q, s));
      p.set(x, (L.y + L.h * 0.27) * size, z);
      snows[k].setMatrixAt(i, m.compose(p, q, s));
    });
  }
  scene.add(trunk, ...leaves, ...snows);
}

function addClockTower(scene) {
  const T = WORLD.tower;
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(T.radius + 0.4, T.radius + 0.6, 0.4, 24), lambert(COLORS.snow));
  base.position.y = 0.2;
  group.add(base);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(T.radius, T.radius, T.height, 24),
    lambert(COLORS.ice, { transparent: true, opacity: 0.6 }));
  body.position.y = 0.4 + T.height / 2;
  group.add(body);

  // 안쪽 얼음 기둥(반투명 속이 비쳐 보이게)
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(T.radius * 0.45, T.radius * 0.45, T.height, 12),
    lambert('#E8F7FF', { transparent: true, opacity: 0.7 }));
  core.position.y = body.position.y;
  group.add(core);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(T.radius + 0.5, 3, 24), lambert(COLORS.iceRoof));
  roof.position.y = 0.4 + T.height + 1.5;
  group.add(roof);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), lambert(COLORS.accent));
  tip.position.y = roof.position.y + 1.6;
  group.add(tip);

  // 시계 얼굴(남쪽, 카메라 쪽)
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ map: clockTexture() }));
  clock.position.set(0, 0.4 + T.height - 1.4, T.radius + 0.02);
  group.add(clock);

  scene.add(group);
}

function clockTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.lineWidth = 12; g.strokeStyle = COLORS.ink; g.stroke();
  g.fillStyle = COLORS.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96, i % 3 === 0 ? 10 : 5, 0, Math.PI * 2); g.fill();
  }
  g.lineCap = 'round';
  g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
  g.strokeStyle = COLORS.accent;
  g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(186, 150); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 내리는 눈송이(장식이라 놀이 데이터가 아니에요)
function addSnowfall(scene) {
  const n = WORLD.snowflakes;
  const H = WORLD.snowHeight;
  const area = WORLD.radius + 6;
  const rand = seeded(77);
  const pos = new Float32Array(n * 3);
  const speed = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * area;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = rand() * H;
    pos[i * 3 + 2] = Math.sin(a) * r;
    speed[i] = 0.7 + rand() * 0.8;
    phase[i] = rand() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({
    size: 0.32, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#FFFFFF',
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  return {
    update(dt, t) {
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        pos[k + 1] -= speed[i] * dt;
        pos[k] += Math.sin(t * 0.8 + phase[i]) * 0.3 * dt;
        if (pos[k + 1] < 0) pos[k + 1] += H;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
