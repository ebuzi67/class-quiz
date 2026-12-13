// 겨울 광장: 눈 바닥, 나무(구슬 장식), 울타리(장식 줄·전구), 가운데 크리스마스트리, 사탕 지팡이 이정표,
// 놀이 구역 4곳, 해 질 녘 하늘, 내리는 눈
import * as THREE from 'three';
import { COLORS, WORLD, ZONES, FONTS, XMAS_TREE, SIGNPOST } from './config.js';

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
  scene.fog = new THREE.Fog(COLORS.fog, 45, 110);
  addSky(scene);

  // 빛: 하늘빛 + 따뜻한 해 질 녘 해빛(그림자는 끔)
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#C9C6DA', 1.9));
  const sun = new THREE.DirectionalLight('#FFF1E2', 1.35);
  sun.position.set(-20, 40, 25);
  scene.add(sun);

  addGround(scene);
  addZones(scene);
  const fence = addFence(scene);
  const trees = addTrees(scene);
  const tree = addChristmasTree(scene);
  addSignpost(scene);
  const snow = addSnowfall(scene);

  return {
    update(dt, elapsed) {
      snow.update(dt, elapsed);
      tree.update(elapsed);
      fence.update(elapsed);
    },
    // 가볍게 보기: 내리는 눈 절반, 가장자리 나무는 눈 덮개·구슬 없이 단순하게
    setLight(on) {
      snow.setCount(on ? 0.5 : 1);
      trees.setSimple(on);
    },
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
    ctx.font = `${size}px ${FONTS.round}`;
    size -= 4;
  } while (ctx.measureText(text).width > canvas.width - 60 && size > 40);
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 2.1, 0.08);
  group.add(face);

  // 팻말 위에 소복한 눈(가운데가 볼록)
  const snowMat = lambert(COLORS.snow);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.14, 0.3), snowMat);
  cap.position.y = 2.1 + H / 2 + 0.16;
  group.add(cap);
  for (const [x, r] of [[-1.1, 0.22], [-0.3, 0.3], [0.7, 0.26], [1.4, 0.18]]) {
    const lump = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), snowMat);
    lump.position.set(x, cap.position.y + 0.05, 0);
    lump.scale.set(1.4, 0.8, 0.8);
    group.add(lump);
  }
  // 빨간 리본: 판 왼쪽 위 모서리를 감싸고 매듭
  const rib = lambert(COLORS.xmasRed);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.2, H + 0.26, 0.2), rib);
  band.position.set(-W / 2 + 0.25, 2.1, 0);
  group.add(band);
  const bow = makeBow(rib, 0.34, 0);
  bow.position.set(-W / 2 + 0.25, 2.1 + H / 2 - 0.05, 0.12);
  bow.rotation.x = Math.PI / 2 - 0.2;
  group.add(bow);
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

  // 초록 장식 줄: 기둥 꼭대기에서 늘어졌다 올라가요.
  const pts = [];
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2;
    const mid = a + Math.PI / posts;
    pts.push(new THREE.Vector3(Math.cos(a) * (R + 0.12), 0.88, Math.sin(a) * (R + 0.12)));
    pts.push(new THREE.Vector3(Math.cos(mid) * (R + 0.12), 0.62, Math.sin(mid) * (R + 0.12)));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const garland = new THREE.Mesh(new THREE.TubeGeometry(curve, posts * 6, 0.09, 6, true), lambert(COLORS.xmasGreen));
  scene.add(garland);

  // 작은 전구: 늘어진 곳마다 하나씩, 색이 돌아가며 반짝
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial(), posts);
  const cols = [COLORS.xmasRed, COLORS.gold, '#7FD3FF', '#7CE0A3'].map((c) => new THREE.Color(c));
  for (let i = 0; i < posts; i++) {
    const mid = (i / posts) * Math.PI * 2 + Math.PI / posts;
    m.makeTranslation(Math.cos(mid) * (R + 0.14), 0.52, Math.sin(mid) * (R + 0.14));
    bulbs.setMatrixAt(i, m);
    bulbs.setColorAt(i, cols[i % cols.length]);
  }
  scene.add(bulbs);
  const tmp = new THREE.Color();
  let lastStep = -1;
  return {
    update(t) {
      const step = Math.floor(t * 2); // 0.5초마다
      if (step === lastStep) return;
      lastStep = step;
      for (let i = 0; i < posts; i++) {
        const on = (i + step) % 3 !== 0;
        bulbs.setColorAt(i, tmp.copy(cols[i % cols.length]).multiplyScalar(on ? 1 : 0.45));
      }
      bulbs.instanceColor.needsUpdate = true;
    },
  };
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

  // 빨강·금색 구슬: 나무마다 6개씩 가지 끝에
  const per = 6;
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), lambert('#FFFFFF'), n * per);
  const bcols = [new THREE.Color(COLORS.xmasRed), new THREE.Color(COLORS.gold)];
  const rand2 = seeded(1225);
  const rand3 = seeded(2026); // 나무 자리를 같은 순서로 다시 계산
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rand3() - 0.5) * 0.08;
    const r = WORLD.treeRingMin + rand3() * (WORLD.treeRingMax - WORLD.treeRingMin);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const size = 0.85 + rand3() * 0.45;
    rand3(); // 회전 몫
    for (let k = 0; k < per; k++) {
      const L = LAYERS[k % 3];
      const t = 0.08 + rand2() * 0.3;               // 층의 아래쪽(0) ~ 위(1) 중 아래쪽
      const rr = L.r * (1 - t) + 0.06;              // 그 높이의 가지 겉면
      const b = rand2() * Math.PI * 2;
      p.set(x + Math.cos(b) * rr * size, (L.y - L.h * 0.5 + L.h * t) * size, z + Math.sin(b) * rr * size);
      m.compose(p, q.identity(), s.setScalar(1));
      baubles.setMatrixAt(i * per + k, m);
      baubles.setColorAt(i * per + k, bcols[(i + k) % 2]);
    }
  }
  scene.add(baubles);
  return {
    setSimple(on) {
      for (const m of snows) m.visible = !on;
      baubles.visible = !on;
    },
  };
}

// ---------- 해 질 녘 하늘: 위는 연한 하늘색, 지평선 쪽은 분홍빛 ----------
function addSky(scene) {
  const geo = new THREE.SphereGeometry(160, 32, 16);
  const top = new THREE.Color(COLORS.sky), glow = new THREE.Color(COLORS.skyGlow);
  const cols = [];
  const pos = geo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / 160;                     // -1(아래) ~ 1(위)
    const k = Math.min(1, Math.max(0, (h + 0.05) / 0.45)); // 지평선 근처만 분홍
    c.copy(glow).lerp(top, k * k * (3 - 2 * k));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1;
  scene.add(sky);
}

// ---------- 가운데 큰 크리스마스트리(반짝이는 전구, 꼭대기 별, 발밑 선물) ----------
function addChristmasTree(scene) {
  const T = XMAS_TREE;
  const group = new THREE.Group();
  const leaf = lambert(COLORS.xmasGreen);
  const snowMat = lambert(COLORS.snow);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(T.baseRadius + 0.2, T.baseRadius + 0.4, 0.3, 24), snowMat);
  base.position.y = 0.15;
  group.add(base);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.4, 10), lambert(COLORS.treeTrunk));
  trunk.position.y = 0.9;
  group.add(trunk);

  // 가지 4겹(아래가 크고 위로 갈수록 작게) + 가지 끝 눈
  const layers = 4;
  const cones = [];
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    const r = T.baseRadius * (1 - k * 0.68);
    const h = T.height * 0.36 * (1 - k * 0.35);
    const y = 1.2 + i * T.height * 0.19 + h / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), leaf);
    cone.position.y = y;
    cone.rotation.y = i * 0.4;
    group.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.42, 12), snowMat);
    cap.position.y = y + h * 0.3;
    cap.rotation.y = i * 0.4;
    group.add(cap);
    cones.push({ r, h, y });
  }

  // 전구: 가지를 따라 빙글빙글 감긴 줄
  const lightMats = T.lightColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const bulbGeo = new THREE.SphereGeometry(0.1, 8, 6);
  const top = cones[cones.length - 1].y + cones[cones.length - 1].h / 2;
  for (let i = 0; i < T.lights; i++) {
    const k = i / T.lights;
    const y = 1.5 + k * (top - 2.2);
    // 그 높이의 가지 반지름(위 가지들 중 가장 바깥)
    let r = 0;
    for (const c of cones) {
      const t = (y - (c.y - c.h / 2)) / c.h;
      if (t >= 0 && t <= 1) r = Math.max(r, c.r * (1 - t));
    }
    const a = k * Math.PI * 2 * 5.5;
    const bulb = new THREE.Mesh(bulbGeo, lightMats[i % lightMats.length]);
    bulb.position.set(Math.cos(a) * (r + 0.05), y, Math.sin(a) * (r + 0.05));
    group.add(bulb);
  }

  // 꼭대기 별(금색, 천천히 돌아요)
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? 0.32 : 0.78, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  shape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
  starGeo.center();
  const star = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: COLORS.gold }));
  star.position.y = top + 0.65;
  const starEdge = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: COLORS.ink, side: THREE.BackSide }));
  starEdge.scale.setScalar(1.12);
  star.add(starEdge);
  group.add(star);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.25, 24),
    new THREE.MeshBasicMaterial({ color: '#FFF3C4', transparent: true, opacity: 0.35, depthWrite: false }));
  halo.position.set(0, star.position.y, -0.3);
  group.add(halo);

  // 발밑 선물 상자(빨강·금색·초록 + 리본)
  const giftCols = [COLORS.xmasRed, COLORS.gold, '#4F8FD9', COLORS.xmasRed, '#8E6BD6'];
  const ribbonCols = [COLORS.gold, COLORS.xmasRed, '#FFFFFF', COLORS.xmasGreen, COLORS.gold];
  for (let i = 0; i < T.gifts; i++) {
    const a = Math.PI / 2 + (i - (T.gifts - 1) / 2) * 0.62; // 남쪽(카메라 쪽)에 모아서
    const sz = 0.55 + (i % 3) * 0.12;
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(sz, sz * 0.85, sz), lambert(giftCols[i % giftCols.length]));
    box.position.y = sz * 0.425;
    addOutlineBox(box);
    g.add(box);
    const rib = lambert(ribbonCols[i % ribbonCols.length]);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.02, sz * 0.87, sz * 0.18), rib);
    r1.position.y = sz * 0.425;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(sz * 0.18, sz * 0.87, sz * 1.02), rib);
    r2.position.y = sz * 0.425;
    g.add(r1, r2, makeBow(rib, sz * 0.32, sz * 0.86));
    g.position.set(Math.cos(a) * (T.baseRadius - 0.15), 0.25, Math.sin(a) * (T.baseRadius - 0.15));
    g.rotation.y = i * 0.7;
    group.add(g);
  }
  scene.add(group);

  return {
    update(t) {
      // 전구 색마다 다른 박자로 반짝반짝
      lightMats.forEach((m, i) => {
        const on = 0.55 + 0.45 * Math.max(0, Math.sin(t * XMAS_TREE.twinkle + i * 1.3));
        m.color.set(XMAS_TREE.lightColors[i]).multiplyScalar(on);
      });
      star.rotation.y = Math.sin(t * 0.6) * 0.5;
      halo.material.opacity = 0.25 + Math.sin(t * 2) * 0.1;
    },
  };
}

// 상자 테두리(남색 얇은 선)
function addOutlineBox(mesh) {
  const edge = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: COLORS.ink, side: THREE.BackSide }));
  edge.scale.setScalar(1.07);
  mesh.add(edge);
}

// 리본 매듭(고리 두 개 + 가운데 매듭)
function makeBow(mat, size, y) {
  const bow = new THREE.Group();
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(size * 0.45, size * 0.16, 6, 12), mat);
    loop.position.set(s * size * 0.45, 0, 0);
    loop.rotation.set(0, 0, s * 0.5);
    bow.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.22, 8, 6), mat);
  bow.add(knot);
  bow.position.y = y + size * 0.15;
  return bow;
}

// ---------- 트리 아래 사탕 지팡이 이정표: 네 구역 방향 ----------
function addSignpost(scene) {
  const group = new THREE.Group();
  group.position.set(SIGNPOST.x, 0, SIGNPOST.z);

  // 빨강·흰 줄무늬 기둥
  const c = document.createElement('canvas');
  c.width = 32; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 32, 128);
  g.fillStyle = COLORS.xmasRed;
  for (let y = -32; y < 160; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(32, y - 16); g.lineTo(32, y); g.lineTo(0, y + 16); g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  const caneMat = lambert('#FFFFFF', { map: tex, flatShading: false });
  const H = 3.6;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, H, 12), caneMat);
  pole.position.y = H / 2;
  group.add(pole);
  // 지팡이 고리(위쪽)
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.13, 8, 16, Math.PI), caneMat);
  hook.position.set(0.4, H, 0);
  group.add(hook);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 12), caneMat);
  tip.position.set(0.8, H - 0.2, 0);
  group.add(tip);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.2, 12), lambert(COLORS.snow));
  foot.position.y = 0.1;
  group.add(foot);
  group.add(makeShadowDisc(0.6));

  // 방향 팻말 4개: 화면 위쪽 = 북쪽이라, 화살표 모양이 그대로 가는 방향이에요.
  const dirs = [
    { zone: 'snowman', arrow: 'up' },
    { zone: 'igloo', arrow: 'right' },
    { zone: 'drawing', arrow: 'left' },
    { zone: 'target', arrow: 'down' },
  ];
  dirs.forEach((d, i) => {
    const zone = ZONES.find((z) => z.id === d.zone);
    if (!zone) return;
    const board = makeArrowBoard(zone.name, d.arrow, zone.tint);
    const side = d.arrow === 'left' ? -1 : d.arrow === 'right' ? 1 : (i % 2 ? -1 : 1);
    board.position.set(side * 0.95, H - 0.55 - i * 0.62, 0.16);
    group.add(board);
  });
  scene.add(group);
}

function makeShadowDisc(r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20),
    new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true, opacity: COLORS.shadowOpacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

// 화살표 모양 팻말: 둥근 글씨 + 구역 색 리본
function makeArrowBoard(text, arrow, ribbon) {
  const W = 1.85;
  const c = document.createElement('canvas');
  c.width = 400; c.height = 112;
  const g = c.getContext('2d');
  const pad = 6, tipW = 44;
  const left = arrow === 'left', right = arrow === 'right';
  // 판 모양(좌우 화살표면 한쪽 끝이 뾰족)
  g.beginPath();
  const x0 = pad + (left ? tipW : 0), x1 = c.width - pad - (right ? tipW : 0);
  g.moveTo(x0, pad);
  g.lineTo(x1, pad);
  if (right) g.lineTo(c.width - pad, c.height / 2);
  g.lineTo(x1, c.height - pad);
  g.lineTo(x0, c.height - pad);
  if (left) g.lineTo(pad, c.height / 2);
  g.closePath();
  g.fillStyle = COLORS.wood; g.fill();
  g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = COLORS.ink; g.stroke();
  // 구역 색 리본(아래 띠)
  g.save(); g.clip();
  g.fillStyle = ribbon; g.fillRect(0, c.height - 30, c.width, 24);
  g.restore();
  g.lineWidth = 8; g.strokeStyle = COLORS.ink; g.stroke();
  // 위아래 방향은 작은 세모 화살표를 글자 앞에
  g.fillStyle = COLORS.ink;
  g.font = `52px ${FONTS.round}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cx = (x0 + x1) / 2;
  const tw = g.measureText(text).width;
  const hasTri = arrow === 'up' || arrow === 'down';
  const tx = cx + (hasTri ? 22 : 0);
  if (hasTri) {
    const ax = tx - tw / 2 - 34, ay = 46;
    g.beginPath();
    if (arrow === 'up') { g.moveTo(ax, ay - 18); g.lineTo(ax + 18, ay + 12); g.lineTo(ax - 18, ay + 12); }
    else { g.moveTo(ax, ay + 18); g.lineTo(ax + 18, ay - 12); g.lineTo(ax - 18, ay - 12); }
    g.closePath(); g.fill();
  }
  g.fillText(text, tx, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(W, W * c.height / c.width), mat);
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

  let count = n;
  return {
    setCount(f) { count = Math.round(n * f); geo.setDrawRange(0, count); },
    update(dt, t) {
      for (let i = 0; i < count; i++) {
        const k = i * 3;
        pos[k + 1] -= speed[i] * dt;
        pos[k] += Math.sin(t * 0.8 + phase[i]) * 0.3 * dt;
        if (pos[k + 1] < 0) pos[k + 1] += H;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
