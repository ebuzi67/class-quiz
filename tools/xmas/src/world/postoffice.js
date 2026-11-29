// 산타우체국 실내 (ref4): 위에서 내려다본 방. 앞쪽 벽이 없는 인형의 집처럼 보여요.
import * as THREE from 'three';
import { C } from '../config/colors.js';
import { flatMat, mesh, part, merge, glowMat, instances } from './kit.js';
import * as M from './models.js';
import { signBoard, pillLabel } from './labels.js';
import { Snowman } from './character.js';

const W = 14, D = 10, H = 4.6; // 방 크기 (x: -7~7, z: -5~5)

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

/** 줄무늬 + 작은 물방울 벽지 */
function wallpaper() {
  return canvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#F7E9DC';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#EED3C3';
    ctx.fillRect(0, 0, 40, 128);
    ctx.fillRect(64, 0, 40, 128);
    ctx.fillStyle = '#E3A99A';
    for (const [x, y] of [[20, 20], [84, 52], [20, 84], [84, 116], [52, 4], [116, 68]]) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
  }, [7, 2.3]);
}

/** 나무 마루 */
function planks() {
  return canvasTex(256, 256, (ctx) => {
    const cols = ['#A0673E', '#9A6139', '#A86E43', '#93603A'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.fillRect(0, i * 32, 256, 32);
      ctx.fillStyle = '#6E4428';
      ctx.fillRect(0, i * 32 + 30, 256, 2);
      const off = (i * 97) % 256;
      ctx.fillRect(off, i * 32, 2, 32);
      ctx.fillRect((off + 128) % 256, i * 32, 2, 32);
    }
  }, [3, 3]);
}

/** 둥근 창 밖 밤 풍경 */
function windowView() {
  return canvasTex(128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#16204A'); g.addColorStop(1, '#2C3B78');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.5 + Math.random() * 0.5; ctx.fillRect(Math.random() * 128, Math.random() * 80, 1.6, 1.6); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#E8ECF8'; ctx.fillRect(0, 100, 128, 28);
    ctx.fillStyle = '#1E4A40';
    for (const [x, h] of [[24, 40], [46, 30], [92, 44], [110, 28]]) { ctx.beginPath(); ctx.moveTo(x, 104 - h); ctx.lineTo(x + h * 0.35, 104); ctx.lineTo(x - h * 0.35, 104); ctx.fill(); }
  });
}

export function buildPostOffice({ me }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.nightDeep);
  scene.add(new THREE.HemisphereLight('#FFF1DF', '#6B4A3A', 1.35));
  const sun = new THREE.DirectionalLight('#FFE3C2', 1.1);
  sun.position.set(3, 12, 8);
  scene.add(sun);
  const animated = [];

  // 바닥·벽
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), new THREE.MeshLambertMaterial({ map: planks() }));
  floor.position.y = -0.15;
  scene.add(floor);
  const wallMat = new THREE.MeshLambertMaterial({ map: wallpaper() });
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3), wallMat);
  back.position.set(0, H / 2, -D / 2 - 0.15);
  scene.add(back);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), wallMat);
    side.position.set(sx * (W / 2 + 0.15), H / 2, 0);
    scene.add(side);
  }
  // 벽 위 테두리와 걸레받이
  const trim = [];
  trim.push(part(new THREE.BoxGeometry(W + 0.9, 0.3, 0.6), '#7A4A2C', { y: H + 0.15, z: -D / 2 - 0.15 }));
  for (const sx of [-1, 1]) trim.push(part(new THREE.BoxGeometry(0.6, 0.3, D + 0.6), '#7A4A2C', { x: sx * (W / 2 + 0.15), y: H + 0.15 }));
  trim.push(part(new THREE.BoxGeometry(W, 0.35, 0.08), '#8A5A3B', { y: 0.17, z: -D / 2 + 0.02 }));
  for (const sx of [-1, 1]) trim.push(part(new THREE.BoxGeometry(0.08, 0.35, D), '#8A5A3B', { x: sx * (W / 2 - 0.02), y: 0.17 }));
  scene.add(mesh(merge(trim)));

  // 가랜드(뒷벽 위쪽) + 전구
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, x = -W / 2 + 0.4 + t * (W - 0.8);
    pts.push(new THREE.Vector3(x, H - 0.55 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.45, -D / 2 + 0.2));
  }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.16, 6), new THREE.MeshLambertMaterial({ color: '#2E6B45', flatShading: true })));
  const bulbs = pts.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x, y: p.y - 0.12, z: p.z + 0.15 }));
  const bulbMesh = instances(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), bulbs);
  const bc = ['#FF5A4E', '#FFD35C', '#6FE08A', '#5CC8FF'];
  bulbs.forEach((_, i) => bulbMesh.setColorAt(i, new THREE.Color(bc[i % 4])));
  scene.add(bulbMesh);

  // 편지 분류함(뒷벽 왼쪽)
  const rack = [part(new THREE.BoxGeometry(3.6, 2.6, 0.5), '#3B2A22', { x: -3.4, y: 2.0, z: -D / 2 + 0.3 })];
  const letterCols = ['#FFFFFF', '#F3E3BF', '#E9EEF8', '#FFFFFF'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    if ((r * 6 + c) % 5 === 3) continue;
    rack.push(part(new THREE.BoxGeometry(0.42, 0.3, 0.05), letterCols[(r + c) % 4], { x: -4.9 + c * 0.6, y: 1.05 + r * 0.6, z: -D / 2 + 0.58, rz: ((r + c) % 3 - 1) * 0.06 }, 0.04));
  }
  scene.add(mesh(merge(rack)));
  const rackSign = signBoard('편지 분류함', { w: 2.2, h: 0.5, bg: '#F3E3BF', fg: '#4A2E1C', border: '#6B4129' });
  rackSign.position.set(-3.4, 3.65, -D / 2 + 0.36);
  scene.add(rackSign);

  // 둥근 창 + 화환 + 시계
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), new THREE.MeshBasicMaterial({ map: windowView() }));
  win.position.set(1.6, 2.9, -D / 2 + 0.02);
  scene.add(win);
  scene.add(mesh(merge([
    part(new THREE.TorusGeometry(1.05, 0.14, 6, 20), '#F4EFE6', { x: 1.6, y: 2.9, z: -D / 2 + 0.06 }),
    part(new THREE.BoxGeometry(0.08, 2, 0.06), '#F4EFE6', { x: 1.6, y: 2.9, z: -D / 2 + 0.05 }),
    part(new THREE.BoxGeometry(2, 0.08, 0.06), '#F4EFE6', { x: 1.6, y: 2.9, z: -D / 2 + 0.05 }),
    part(new THREE.TorusGeometry(0.5, 0.17, 6, 14), '#2E6B45', { x: 4.6, y: 3.1, z: -D / 2 + 0.1 }, 0.1),
    part(new THREE.IcosahedronGeometry(0.14, 0), '#C9302C', { x: 4.6, y: 2.58, z: -D / 2 + 0.25 }, 0),
    part(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16), '#F4EFE6', { x: 4.4, y: 1.95, z: -D / 2 + 0.06, rx: Math.PI / 2 }, 0),
    part(new THREE.BoxGeometry(0.04, 0.3, 0.02), '#2A2420', { x: 4.4, y: 2.05, z: -D / 2 + 0.12 }, 0),
    part(new THREE.BoxGeometry(0.22, 0.04, 0.02), '#2A2420', { x: 4.48, y: 1.95, z: -D / 2 + 0.12 }, 0),
  ])));

  // 카운터 + 카운터 위 물건
  const counter = [
    part(new THREE.BoxGeometry(6.2, 1.1, 1.3), '#8A5A3B', { x: 0.4, y: 0.55, z: -2.4 }),
    part(new THREE.BoxGeometry(6.4, 0.14, 1.45), '#A8743F', { x: 0.4, y: 1.17, z: -2.4 }),
    part(new THREE.BoxGeometry(6.22, 0.12, 0.02), '#C9302C', { x: 0.4, y: 0.95, z: -1.74 }, 0),
    part(new THREE.BoxGeometry(0.7, 0.06, 0.5), '#FFFFFF', { x: -1.4, y: 1.27, z: -2.3, ry: 0.2 }, 0),
    part(new THREE.BoxGeometry(0.66, 0.06, 0.46), '#F3E3BF', { x: -1.35, y: 1.33, z: -2.32, ry: 0.4 }, 0),
    part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), '#E9B83B', { x: 0.2, y: 1.28, z: -2.0 }, 0),
    part(new THREE.BoxGeometry(1.4, 0.22, 0.3), '#C9302C', { x: 2.4, y: 1.35, z: -2.5 }),
    part(new THREE.BoxGeometry(0.5, 0.23, 0.31), '#2E6B45', { x: 2.0, y: 1.35, z: -2.5 }, 0),
    part(new THREE.BoxGeometry(0.5, 0.23, 0.31), '#E9C46A', { x: 2.9, y: 1.35, z: -2.5 }, 0),
  ];
  scene.add(mesh(merge(counter)));
  // 초록 스탠드 2개 (빛나는 갓)
  for (const x of [-3.6, 4.2]) {
    scene.add(mesh(merge([
      part(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), '#3B2A22', { x, y: 0.8, z: x < 0 ? -3.3 : -2.6 }, 0),
      part(new THREE.CylinderGeometry(0.06, 0.65, 0.6, 9), '#2E6B45', { x, y: 1.8, z: x < 0 ? -3.3 : -2.6 }, 0.08),
    ])));
    const l = new THREE.PointLight('#FFD39A', 5, 5, 1.6);
    l.position.set(x, 1.5, x < 0 ? -3.3 : -2.6);
    scene.add(l);
  }

  // 산타 우체부(카운터 뒤)
  const santa = new Snowman({ name: '산타 우체부', hat: '#D63B33', scarf: '#D63B33', labelColor: '#1F5C46', owner: true, shadow: false });
  santa.setPosition(0.5, -3.4);
  santa.update(0);
  const beard = new THREE.Mesh(merge([part(new THREE.IcosahedronGeometry(0.34, 1), '#FFFFFF', { y: 1.2, z: 0.2, sy: 0.8, sx: 1.1 }, 0.03)]), flatMat);
  beard.scale.setScalar(1.25);
  santa.group.add(beard);
  scene.add(santa.group);
  animated.push((t) => { santa.body.rotation.z = Math.sin(t * 1.4) * 0.05; beard.rotation.z = santa.body.rotation.z; });

  // 벽난로(왼쪽 벽) + 불빛
  const fire = [
    part(new THREE.BoxGeometry(1.0, 2.4, 3.0), '#B9332D', { x: -W / 2 + 0.5, y: 1.2, z: 0.4 }),
    part(new THREE.BoxGeometry(1.3, 0.25, 3.4), '#F4EFE6', { x: -W / 2 + 0.6, y: 2.5, z: 0.4 }),
    part(new THREE.BoxGeometry(0.2, 1.1, 1.6), '#2A1A14', { x: -W / 2 + 1.0, y: 0.6, z: 0.4 }),
    part(new THREE.BoxGeometry(0.25, 0.5, 0.3), '#2E6B45', { x: -W / 2 + 1.2, y: 2.85, z: -0.4 }),
    part(new THREE.BoxGeometry(0.25, 0.4, 0.3), '#E9C46A', { x: -W / 2 + 1.2, y: 2.8, z: 0.1 }),
  ];
  for (const [z, col] of [[-0.5, '#C9302C'], [0.4, '#2E6B45'], [1.3, '#C9302C']]) {
    fire.push(part(new THREE.BoxGeometry(0.12, 0.5, 0.3), col, { x: -W / 2 + 1.2, y: 2.05, z }));
    fire.push(part(new THREE.BoxGeometry(0.12, 0.18, 0.42), col, { x: -W / 2 + 1.2, y: 1.75, z: z + 0.08 }));
    fire.push(part(new THREE.BoxGeometry(0.13, 0.12, 0.32), '#FFFFFF', { x: -W / 2 + 1.2, y: 2.28, z }, 0));
  }
  scene.add(mesh(merge(fire)));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 6), glowMat('#FFB45C'));
  flame.position.set(-W / 2 + 1.0, 0.4, 0.4);
  scene.add(flame);
  const fireLight = new THREE.PointLight('#FF9A4A', 8, 6, 1.5);
  fireLight.position.set(-W / 2 + 1.8, 0.8, 0.4);
  scene.add(fireLight);
  animated.push((t) => {
    fireLight.intensity = 7 + Math.sin(t * 9) * 1.2 + Math.sin(t * 23) * 0.6;
    flame.scale.y = 1 + Math.sin(t * 11) * 0.12;
  });

  // 선물 자루, 안락의자, 작은 트리, 선물 더미, 둥근 깔개
  scene.add(mesh(merge([
    part(new THREE.IcosahedronGeometry(1.0, 1), '#C9302C', { x: -4.6, y: 0.95, z: -2.6, sy: 1.0 }, 0.06),
    part(new THREE.CylinderGeometry(0.22, 0.35, 0.4, 7), '#A8322C', { x: -4.6, y: 2.0, z: -2.6 }, 0.06),
    part(new THREE.BoxGeometry(0.45, 0.35, 0.45), '#E9C46A', { x: -4.75, y: 2.3, z: -2.6, ry: 0.4 }),
    part(new THREE.BoxGeometry(0.4, 0.35, 0.4), '#2E6B45', { x: -4.4, y: 2.25, z: -2.5, ry: -0.3 }),
    // 안락의자
    part(new THREE.BoxGeometry(1.5, 0.5, 1.4), '#4E8A55', { x: -4.6, y: 0.45, z: 0.2 }, 0.06),
    part(new THREE.BoxGeometry(0.4, 1.3, 1.4), '#3F7448', { x: -5.2, y: 0.85, z: 0.2 }, 0.06),
    part(new THREE.BoxGeometry(1.5, 0.75, 0.35), '#3F7448', { x: -4.6, y: 0.75, z: -0.4 }, 0.06),
    part(new THREE.BoxGeometry(1.5, 0.75, 0.35), '#3F7448', { x: -4.6, y: 0.75, z: 0.8 }, 0.06),
    // 선물 더미(오른쪽)
    part(new THREE.BoxGeometry(1.1, 1.0, 1.0), '#1F2A55', { x: 5.3, y: 0.5, z: -3.2, ry: 0.2 }),
    part(new THREE.BoxGeometry(0.75, 0.7, 0.75), '#2E6B45', { x: 4.4, y: 0.35, z: -3.5, ry: -0.3 }),
    part(new THREE.BoxGeometry(0.6, 0.55, 0.6), '#F29BB2', { x: 4.9, y: 0.28, z: -2.5, ry: 0.5 }),
    part(new THREE.BoxGeometry(0.5, 0.5, 0.5), '#E9C46A', { x: 4.3, y: 0.95, z: -3.5, ry: 0.1 }),
    part(new THREE.BoxGeometry(1.12, 0.14, 1.02), '#F2D27A', { x: 5.3, y: 0.7, z: -3.2, ry: 0.2 }, 0),
  ])));
  const rug = merge([
    part(new THREE.CylinderGeometry(3.0, 3.0, 0.03, 28), '#C9302C', { y: 0.02 }, 0),
    part(new THREE.CylinderGeometry(2.55, 2.55, 0.035, 28), '#E9C46A', { y: 0.025 }, 0),
    part(new THREE.CylinderGeometry(2.25, 2.25, 0.04, 28), '#B9332D', { y: 0.03 }, 0),
  ]);
  const rugMesh = mesh(rug);
  rugMesh.position.set(0.6, 0, 1.2);
  rugMesh.scale.z = 0.75;
  rugMesh.updateMatrix();
  scene.add(rugMesh);
  const tree = mesh(M.bigTreeGeometry());
  tree.position.set(-5.3, 0, 3.3);
  tree.scale.setScalar(0.42);
  tree.updateMatrix();
  scene.add(tree);
  const orn = M.spiralPoints(12, 2, 0.6, 2.3, 1.05, 0.4).map((p) => ({ x: -5.3 + p.x, y: p.y, z: 3.3 + p.z }));
  const ornMesh = instances(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), orn);
  orn.forEach((_, i) => ornMesh.setColorAt(i, new THREE.Color(['#E8564E', '#F2C14E', '#5CC8FF'][i % 3])));
  scene.add(ornMesh);

  // 나가는 문(오른쪽 벽)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(W / 2 - 0.05, 0, 2.2);
  const door = mesh(merge([
    part(new THREE.BoxGeometry(0.16, 2.9, 1.7), '#8A5A3B', { y: 1.45 }),
    part(new THREE.BoxGeometry(0.2, 3.1, 1.95), '#E9E4DA', { y: 1.5, x: 0.04 }),
    part(new THREE.BoxGeometry(0.06, 1.3, 1.0), '#1F2A55', { x: -0.1, y: 2.0 }, 0),
    part(new THREE.IcosahedronGeometry(0.08, 0), '#E9B83B', { x: -0.14, y: 1.3, z: -0.6 }, 0),
  ]));
  doorGroup.add(door);
  const doorSign = signBoard('나가는 문', { w: 1.5, h: 0.42, bg: '#2E6B45', fg: '#F4F1EA', border: '#1F4A30' });
  doorSign.position.set(-0.2, 3.45, 0);
  doorSign.rotation.y = -Math.PI / 2;
  doorGroup.add(doorSign);
  scene.add(doorGroup);
  // 탭하기 쉽게 문 앞에 보이지 않는 큰 판
  const doorHit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 2.4), new THREE.MeshBasicMaterial({ visible: false }));
  doorHit.position.set(W / 2 - 0.6, 1.8, 2.2);
  scene.add(doorHit);

  // 나(카운터 앞)
  const meSnow = new Snowman({ name: me.name, hat: me.hat, scarf: me.scarf, shadow: false });
  meSnow.setPosition(-1.2, 0.2);
  meSnow.heading = Math.PI * 0.85;
  meSnow.update(0);
  scene.add(meSnow.group);

  // 카메라: 방 앞쪽 위에서 내려다봐요
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 80);
  const fit = (aspect) => {
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 62 : 42;
    // 조금 뒤로 빼서 뒷벽 전체(편지 분류함·둥근 창·화환)와 벽지가 보이게
    const back = aspect < 1 ? 1.4 : 1;
    camera.position.set(0, 13.2 * back, 15.2 * back);
    camera.lookAt(0, 1.0, aspect < 1 ? 0.2 : 0.9); // 방을 화면 위쪽에 둬서 아래 패널에 가리지 않게
    camera.updateProjectionMatrix();
  };
  fit(16 / 9);

  return {
    scene, camera, fit, doorHit, santa, me: meSnow,
    update(t, dt) {
      for (const f of animated) f(t);
      meSnow.update(dt);
      bulbMesh.material.color.setScalar(0.85 + Math.sin(t * 3) * 0.15);
    },
  };
}

// 이름표 등 다른 모듈에서도 쓸 수 있게
export { pillLabel };
