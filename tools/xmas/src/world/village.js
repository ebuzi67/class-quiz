// 광장 마을 전체를 조립해요: 바닥, 숲, 트리, 가게, 연못, 가로등, 소품.
// 걷기 충돌에 쓰는 장애물(colliders)도 함께 돌려줘요.
import * as THREE from 'three';
import { C } from '../config/colors.js';
import { LAYOUT } from '../config/layout.js';
import { flatMat, mesh, instances, rng, paint, glowMat, part, merge } from './kit.js';
import * as M from './models.js';
import { signBoard, glowTexture, pillLabel } from './labels.js';
import { wrapById, ribbonById } from '../ui/patterns.js';
import { Snowman } from './character.js';

export function buildVillage(scene, { shadows = true } = {}) {
  const colliders = []; // {x,z,r} 원 또는 {box:[x0,z0,x1,z1]}
  const animated = [];
  const root = new THREE.Group();
  scene.add(root);

  root.add(ground());

  // ── 광장 테두리 눈덩이 + 연못 테두리
  const lumps = [];
  const rand = rng(7);
  const R = LAYOUT.plazaRadius;
  for (let a = 200; a <= 345; a += 4.2) {
    const t = (a * Math.PI) / 180;
    const rr = R + (rand() - 0.5) * 0.5;
    const lx = Math.cos(t) * rr, lz = Math.sin(t) * rr - 2;
    if (Math.hypot(lx - LAYOUT.pond.x, (lz - LAYOUT.pond.z) / 0.82) < LAYOUT.pond.r + 1.2) continue; // 연못 위는 건너뛰기
    lumps.push({ x: lx, y: 0.05, z: lz, sx: 0.75 + rand() * 0.3, sy: 0.32 + rand() * 0.12, sz: 0.6 + rand() * 0.2, ry: rand() * 6 });
  }
  const P = LAYOUT.pond;
  for (let a = 0; a < 360; a += 9) {
    const t = (a * Math.PI) / 180;
    const rr = P.r + 0.35;
    lumps.push({ x: P.x + Math.cos(t) * rr, y: 0.03, z: P.z + Math.sin(t) * rr * 0.82, sx: 0.55 + rand() * 0.25, sy: 0.25 + rand() * 0.1, sz: 0.45 + rand() * 0.15, ry: rand() * 6 });
  }
  // 여기저기 쌓인 눈 더미
  for (const [x, z, s] of [[-21, 3, 1.0], [20, -1, 1.1], [-6, -12, 0.9], [8, 12.5, 0.8]]) {
    lumps.push({ x, y: 0, z, s, sy: s * 0.55, ry: x });
  }
  root.add(instances(M.snowLumpGeometry(), flatMat, lumps, { receive: shadows }));

  // ── 연못 (얼음)
  const ice = new THREE.Mesh(
    new THREE.CylinderGeometry(P.r, P.r, 0.08, 24, 1),
    new THREE.MeshLambertMaterial({ color: C.ice, emissive: '#2F5C8C', emissiveIntensity: 0.35 }),
  );
  ice.scale.z = 0.82;
  ice.position.set(P.x, 0.04, P.z);
  ice.receiveShadow = shadows;
  root.add(ice);
  // 얼음 위 반짝이는 결
  const streak = new THREE.MeshBasicMaterial({ color: '#D8ECFF', transparent: true, opacity: 0.35, depthWrite: false });
  for (const [dx, dz, w, r] of [[-1.5, -1, 2.4, 0.5], [1, 0.8, 1.8, 0.4], [0.5, -2, 1.2, 0.6]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.08), streak);
    s.rotation.set(-Math.PI / 2, 0, r);
    s.position.set(P.x + dx, 0.09, P.z + dz);
    root.add(s);
  }

  // ── 숲 (InstancedMesh 한 번으로 모든 나무)
  const trees = forestLayout();
  root.add(instances(M.pineGeometry(), flatMat, trees, { cast: false }));
  for (const t of trees) {
    if (Math.hypot(t.x, t.z) < LAYOUT.walkRadius + 3) colliders.push({ x: t.x, z: t.z, r: 1.2 * t.s });
  }

  // ── 큰 트리
  const T = LAYOUT.tree;
  const tree = new THREE.Group();
  tree.position.set(T.x, 0, T.z);
  const treeMesh = mesh(M.bigTreeGeometry(), flatMat, { cast: shadows });
  tree.add(treeMesh);
  // 금빛 장식 줄(나선)
  const garland = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(M.spiralPoints(60, 3.2, 1.0, 5.6, 2.35, 0.75)), 160, 0.045, 4);
  tree.add(new THREE.Mesh(garland, glowMat('#E8C268')));
  // 전구(색색) — 나선 두 줄
  const bulbCols = ['#FF5A4E', '#FFD35C', '#6FE08A', '#5CC8FF', '#FF8AD8', '#FFFFFF'];
  const bulbs = [...M.spiralPoints(44, 3.3, 0.9, 5.7, 2.55, 0.65, 1.2), ...M.spiralPoints(30, 2.2, 1.2, 5.2, 2.4, 0.9, 3.6)];
  const bulbMesh = instances(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), bulbs.map((p) => ({ x: p.x, y: p.y, z: p.z })));
  bulbs.forEach((_, i) => bulbMesh.setColorAt(i, new THREE.Color(bulbCols[i % bulbCols.length])));
  tree.add(bulbMesh);
  // 동그란 장식 공
  const balls = M.spiralPoints(16, 2.6, 1.3, 5.0, 2.3, 0.9, 0.4);
  const ballMesh = instances(paint(new THREE.IcosahedronGeometry(0.16, 1), '#ffffff', 0), flatMat, balls.map((p) => ({ x: p.x * 1.03, y: p.y - 0.15, z: p.z * 1.03 })));
  balls.forEach((_, i) => ballMesh.setColorAt(i, new THREE.Color(i % 2 ? '#C9302C' : '#E8B94A')));
  tree.add(ballMesh);
  // 꼭대기 금색 별
  const star = new THREE.Mesh(M.treeStarGeometry(), glowMat('#F7DC86'));
  star.position.y = 6.55;
  tree.add(star);
  animated.push((t) => { star.rotation.y = Math.sin(t * 0.8) * 0.5; });
  const starLight = new THREE.PointLight('#FFD98A', 6, 9, 1.6);
  starLight.position.y = 6.3;
  tree.add(starLight);
  // 트리 밑 선물 상자(지금은 장식, 나중에 실제 선물로 바뀜)
  const giftSpots = [[-1.6, 1.4, '#D63B33', '#F2D27A', 0.62], [1.3, 1.7, '#3A7D41', '#FFFFFF', 0.55], [0.1, 2.2, '#F4F1EA', '#D63B33', 0.5], [2.0, 0.3, '#2A2F55', '#F2D27A', 0.58], [-2.2, -0.2, '#D63B33', '#FFFFFF', 0.48], [-0.8, 2.3, '#F2D27A', '#D63B33', 0.42]];
  const giftGroup = new THREE.Group();
  for (const [x, z, col, rib, s] of giftSpots) {
    const g = mesh(M.giftBoxGeometry(col, rib, s), flatMat, { cast: false });
    g.position.set(x, 0, z);
    g.rotation.y = x * 0.7;
    g.updateMatrix();
    giftGroup.add(g);
  }
  tree.add(giftGroup);
  root.add(tree);
  colliders.push({ x: T.x, z: T.z, r: T.r + 0.6 }); // 트리 밑 선물 상자까지 둘러서

  // ── 가게 3채 + 가게 주인
  const cab = M.cabinGeometry();
  const shopLights = [];
  LAYOUT.shops.forEach((s, i) => {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.add(mesh(cab.geo, flatMat));
    // 따뜻하게 빛나는 진열창
    const win = new THREE.Mesh(new THREE.PlaneGeometry(cab.windowW, 1.0), glowMat('#FFB45C'));
    win.position.set(0, cab.windowY + 0.05, cab.d / 2 - 0.15);
    g.add(win);
    const sign = signBoard(s.name, { w: 2.1, h: 0.5 });
    sign.position.set(0, cab.signY, cab.signZ + 0.02);
    g.add(sign);
    root.add(g);
    colliders.push({ box: [s.x - 2.7, s.z - 2.3, s.x + 2.7, s.z + 2.4] });
    shopLights.push([s.x, 1.6, s.z + 3]);
    const owner = new Snowman({ name: `${s.name} 주인`, hat: s.hat, scarf: s.scarf, labelColor: '#1F5C46', owner: true, shadow: shadows });
    owner.setPosition(s.x + 0.4 * (i - 1), s.z + 3.6);
    owner.heading = 0;
    owner.update(0);
    root.add(owner.group);
    colliders.push({ x: owner.group.position.x, z: owner.group.position.z, r: 0.6 });
    animated.push((t) => { owner.body.rotation.z = Math.sin(t * 1.5 + i * 2) * 0.05; });
  });
  for (const [x, y, z] of shopLights) {
    const l = new THREE.PointLight('#FFB25A', 6, 8, 1.5);
    l.position.set(x, y, z);
    root.add(l);
  }

  // ── 산타우체국 건물
  const PO = LAYOUT.postOffice;
  const po = new THREE.Group();
  po.position.set(PO.x, 0, PO.z);
  po.add(mesh(M.postOfficeGeometry(PO.w, PO.d), flatMat));
  const poSign = signBoard('산타우체국', { w: 2.6, h: 0.6, bg: '#B92D27', fg: '#FBF6EC', border: '#7A1E1A' });
  poSign.position.set(PO.w / 2 + 0.12, 2.75, 0);
  poSign.rotation.y = Math.PI / 2;
  po.add(poSign);
  for (const z of [-1.9, 1.9]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), glowMat('#FFC273'));
    w.position.set(PO.w / 2 + 0.1, 1.8, z);
    w.rotation.y = Math.PI / 2;
    po.add(w);
  }
  root.add(po);
  colliders.push({ box: [PO.x - PO.w / 2 - 0.3, PO.z - PO.d / 2 - 0.3, PO.x + PO.w / 2 + 0.3, PO.z + PO.d / 2 + 0.3] });
  const poLight = new THREE.PointLight('#FFB25A', 5, 7, 1.5);
  poLight.position.set(PO.x + PO.w / 2 + 1.5, 2.2, PO.z);
  root.add(poLight);

  // ── 아치형 입구
  const A = LAYOUT.arch;
  const arch = new THREE.Group();
  arch.position.set(A.x, 0, A.z);
  arch.add(mesh(M.archGeometry(A.half), flatMat));
  const archBulbs = [];
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * Math.PI;
    archBulbs.push({ x: Math.cos(t) * A.half, y: 3.5 + Math.sin(t) * A.half, z: 0.3 });
  }
  arch.add(instances(new THREE.IcosahedronGeometry(0.11, 0), glowMat('#FFF1C9'), archBulbs));
  const archSign = signBoard('우리 반 눈꽃마을', { w: 3.0, h: 0.62, bg: '#B92D27', fg: '#FBF6EC', border: '#7A1E1A' });
  archSign.position.set(0, 4.6, 0.1);
  arch.add(archSign);
  root.add(arch);
  colliders.push({ x: A.x - A.half, z: A.z, r: 0.45 }, { x: A.x + A.half, z: A.z, r: 0.45 });

  // ── 가로등 (기둥·불빛 모두 InstancedMesh) + 바닥 불빛
  const lampItems = LAYOUT.lamps.map(([x, z]) => ({ x, z }));
  root.add(instances(M.lampPostGeometry(), flatMat, lampItems));
  root.add(instances(M.lampHeadGeometry(), glowMat(C.lantern), lampItems));
  lampItems.forEach((l) => colliders.push({ x: l.x, z: l.z, r: 0.35 }));

  const glows = [
    ...lampItems.map((l) => ({ x: l.x, y: 0.03, z: l.z, s: 4.6 })),
    ...LAYOUT.shops.map((s) => ({ x: s.x, y: 0.035, z: s.z + 3.2, s: 7 })),
    { x: PO.x + PO.w / 2 + 1.5, y: 0.035, z: PO.z, s: 4.5 },
    { x: T.x, y: 0.03, z: T.z + 1, s: 9 },
  ];
  const glowMesh = instances(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#FFA63D', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }),
    glows,
  );
  glowMesh.renderOrder = 1;
  root.add(glowMesh);

  // ── 소품: 벤치, 종, 우체통, 포토존
  const B = LAYOUT.bench;
  addProp(root, M.benchGeometry(), B.x, B.z, 0);
  colliders.push({ box: [B.x - 1.2, B.z - 0.5, B.x + 1.2, B.z + 0.4] });

  const bell = LAYOUT.bell;
  addProp(root, M.bellFrameGeometry(), bell.x, bell.z, 0.25);
  const bellSign = signBoard('종을 울려요', { w: 1.2, h: 0.28, bg: '#D9BC8F' });
  bellSign.position.set(bell.x + 0.04, 0.75, bell.z + 0.18);
  bellSign.rotation.y = 0.25;
  root.add(bellSign);
  colliders.push({ x: bell.x, z: bell.z, r: 1.0 });

  const pb = LAYOUT.postbox;
  addProp(root, M.postboxGeometry(), pb.x, pb.z, 0.3);
  colliders.push({ x: pb.x, z: pb.z, r: 0.55 });

  // 포토존: 넓은 무대(바닥 고리) + 북쪽 배경판 + 옆 사진기 기둥
  const ph = LAYOUT.photo;
  const bdZ = ph.z - ph.r - 0.2, bdW = ph.r * 2 + 0.6;
  addProp(root, M.photoBackdropGeometry(bdW), ph.x, bdZ, 0);
  const bdSign = signBoard('우리 반 포토존', { w: 2.4, h: 0.5, bg: '#B92D27', fg: '#FBF6EC', border: '#7A1E1A' });
  bdSign.position.set(ph.x, 2.95, bdZ + 0.2);
  root.add(bdSign);
  const bdBulbs = [];
  for (let i = 0; i <= 14; i++) bdBulbs.push({ x: ph.x - bdW / 2 + (i / 14) * bdW, y: 2.38 - Math.sin((i / 14) * Math.PI) * 0.18, z: bdZ + 0.22 });
  root.add(instances(new THREE.IcosahedronGeometry(0.09, 0), glowMat('#FFE7A8'), bdBulbs));
  colliders.push({ box: [ph.x - bdW / 2 - 0.2, bdZ - 0.3, ph.x + bdW / 2 + 0.2, bdZ + 0.3] });
  addProp(root, M.photoPoleGeometry(), ph.x - ph.r - 0.9, ph.z + 1.8, -0.4);
  colliders.push({ x: ph.x - ph.r - 0.9, z: ph.z + 1.8, r: 0.6 });
  const stageMat = new THREE.MeshBasicMaterial({ color: '#F2E3B5', transparent: true, opacity: 0.85, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(ph.r - 0.22, ph.r, 48).rotateX(-Math.PI / 2), stageMat);
  ring.position.set(ph.x, 0.04, ph.z);
  root.add(ring);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(ph.r - 0.22, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#FFF6DD', transparent: true, opacity: 0.16, depthWrite: false }));
  floor.position.set(ph.x, 0.035, ph.z);
  root.add(floor);

  // 연못 북쪽 장식 전구 기둥
  const poleItems = [], poleBulbs = [];
  for (let a = 200; a <= 340; a += 35) {
    const t = (a * Math.PI) / 180;
    const x = P.x + Math.cos(t) * (P.r + 1.4), z = P.z + Math.sin(t) * (P.r + 1.2);
    poleItems.push({ x, z });
  }
  for (let i = 0; i < poleItems.length - 1; i++) {
    const a = poleItems[i], b = poleItems[i + 1];
    for (let k = 1; k < 6; k++) {
      const f = k / 6;
      poleBulbs.push({ x: a.x + (b.x - a.x) * f, y: 2.0 - Math.sin(f * Math.PI) * 0.35, z: a.z + (b.z - a.z) * f });
    }
  }
  root.add(instances(merge([part(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 5), C.iron, { y: 1.05 }, 0)]), flatMat, poleItems));
  const pbMesh = instances(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), poleBulbs);
  poleBulbs.forEach((_, i) => pbMesh.setColorAt(i, new THREE.Color(bulbCols[i % 5])));
  root.add(pbMesh);
  poleItems.forEach((p) => colliders.push({ x: p.x, z: p.z, r: 0.25 }));

  // 전구가 살짝 깜빡여요
  animated.push((t) => {
    bulbMesh.material.color.setScalar(0.85 + Math.sin(t * 3) * 0.15);
  });

  // 종을 울리면 종 둘레가 잠깐 반짝여요
  const bellLight = new THREE.PointLight('#FFE08A', 0, 6, 1.5);
  bellLight.position.set(bell.x, 1.9, bell.z + 0.6);
  root.add(bellLight);
  let bellAt = -10, now = 0;
  animated.push((t) => {
    now = t;
    const k = Math.max(0, 1 - (t - bellAt) / 1.4);
    bellLight.intensity = k * k * 14;
  });

  // ── 보낸 선물: 트리 아래에 받는 친구 이름표를 단 상자로 쌓여요
  const sentGroup = new THREE.Group();
  tree.add(sentGroup);
  const drops = [];
  let giftCount = 0;
  function addGift(g, { animate = true } = {}) {
    const i = giftCount++;
    const ring = Math.floor(i / 9);
    const order = [0, 1, -1, 2, -2, 3, -3, 4, -4][i % 9];
    const a = Math.PI / 2 + order * 0.36 + (ring % 2) * 0.18; // 앞 가운데(화면 쪽)부터 양옆으로
    const r = 3.0 + ring * 0.8;
    const box = new THREE.Group();
    box.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    box.rotation.y = -a + Math.PI / 2 + ((i * 37) % 10 - 5) * 0.04;
    const size = 0.5 + (g.items?.length || 1) * 0.06;
    const m = new THREE.Mesh(M.giftBoxGeometry(wrapById(g.wrap).base, ribbonById(g.ribbon).color, size), flatMat);
    m.castShadow = false;
    box.add(m);
    const label = g.label ?? g.to;
    if (label) {
      const tag = pillLabel(`${label}에게`, { bg: '#FBF6EC', fg: '#2A2420', height: 0.017, bold: 700 });
      tag.position.y = size + 0.45;
      box.add(tag);
    }
    sentGroup.add(box);
    if (animate) { box.position.y = 4; drops.push({ box, v: 0 }); }
    return box;
  }
  animated.push(() => {
    for (let k = drops.length - 1; k >= 0; k--) {
      const d = drops[k];
      d.v += 0.018;
      d.box.position.y = Math.max(0, d.box.position.y - d.v);
      if (d.box.position.y === 0) drops.splice(k, 1);
    }
  });

  // 서버의 선물 목록과 맞춰요: 새 상자는 떨어뜨리고, 없어진 상자는 치워요
  const giftBoxes = new Map();
  let firstSync = true;
  function syncGifts(gifts, nameOf) {
    const ids = new Set(Object.keys(gifts || {}));
    for (const [id, box] of giftBoxes) if (!ids.has(id)) { sentGroup.remove(box); giftBoxes.delete(id); }
    const fresh = Object.entries(gifts || {}).filter(([id]) => !giftBoxes.has(id)).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    for (const [id, g] of fresh) giftBoxes.set(id, addGift({ ...g, items: { length: g.n || 1 }, label: nameOf(g.to) }, { animate: !firstSync }));
    firstSync = false;
  }

  return {
    root,
    colliders,
    tree,
    star,
    starLight,
    addGift,
    syncGifts,
    giftCount: () => sentGroup.children.length,
    ringBell() { bellAt = now; },
    update(t) {
      for (const f of animated) f(t);
    },
  };
}

function addProp(root, geo, x, z, ry) {
  const m = mesh(geo, flatMat);
  m.position.set(x, 0, z);
  m.rotation.y = ry;
  m.updateMatrix();
  root.add(m);
}

/** 살짝 울퉁불퉁한 눈 바닥 (광장 안은 평평하게) */
function ground() {
  const size = 170, seg = 56;
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const bump = (Math.sin(x * 0.37) * Math.cos(z * 0.29) + Math.sin(x * 0.11 + z * 0.17)) * 0.25;
    const k = THREE.MathUtils.smoothstep(d, 20, 34);
    pos.setY(i, bump * (0.15 + k * 1.6) - 0.02);
  }
  const geo = paint(g, C.snow, 0.03);
  // 광장 쪽은 살짝 보랏빛으로 다져진 눈
  const col = geo.attributes.color, p2 = geo.attributes.position;
  const trod = new THREE.Color('#D9DBEC');
  const snow = new THREE.Color(C.snow);
  for (let i = 0; i < p2.count; i += 3) {
    const cx = (p2.getX(i) + p2.getX(i + 1) + p2.getX(i + 2)) / 3;
    const cz = (p2.getZ(i) + p2.getZ(i + 1) + p2.getZ(i + 2)) / 3;
    const k = 1 - THREE.MathUtils.smoothstep(Math.hypot(cx, cz + 2), 9, 16);
    const c = snow.clone().lerp(trod, k * 0.6);
    const j = col.getX(i) / snow.r; // 기존 밝기 흔들림 유지
    for (let v = 0; v < 3; v++) col.setXYZ(i + v, c.r * j, c.g * j, c.b * j);
  }
  const m = new THREE.Mesh(geo, flatMat);
  m.receiveShadow = true;
  return m;
}

/** 숲 나무 자리: 광장을 둘러싸는 고리 + 화면 앞쪽 큰 나무 */
function forestLayout() {
  const rand = rng(42);
  const items = [];
  const PO = LAYOUT.postOffice, P = LAYOUT.pond;
  const blocked = (x, z) =>
    (Math.abs(x) < 7.5 && z > 6) || // 남쪽 입구 길
    (x > PO.x - PO.w / 2 - 2.5 && x < PO.x + PO.w / 2 + 4 && z > PO.z - PO.d / 2 - 2.5 && z < PO.z + PO.d / 2 + 2.5) ||
    (x > -26 && x < -4 && z > -12.5 && z < 2) || // 가게 줄과 그 앞
    Math.hypot(x - P.x, (z - P.z) / 0.82) < P.r + 2.4 ||
    items.some((t) => Math.hypot(t.x - x, t.z - z) < 2.4 * Math.max(t.s, 1));
  let tries = 0;
  while (items.length < 120 && tries++ < 6000) {
    const a = rand() * Math.PI * 2;
    const r = 17 + Math.pow(rand(), 0.8) * 34;
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 2;
    if (blocked(x, z)) continue;
    // 뒤쪽 먼 숲은 성기게
    if (r > 27 && rand() < 0.45) continue;
    const s = 0.8 + rand() * 0.55 + (r > 30 ? 0.2 : 0);
    items.push({ x, z, s, ry: rand() * 6 });
  }
  // ref2처럼 화면 앞쪽 양옆에 커다란 나무
  for (const [x, z, s] of [[-8.6, 13.5, 1.5], [9.2, 12.8, 1.55], [-9.2, 2.4, 1.5], [20.5, 3.5, 1.5], [16, 7.5, 1.45], [-8.2, 19, 1.45], [8.8, 18.5, 1.5], [-12.5, 16.5, 1.5], [13, 16, 1.5], [-9, -14, 1.3], [8.5, -15, 1.35]]) {
    items.push({ x, z, s, ry: x });
  }
  return items;
}
