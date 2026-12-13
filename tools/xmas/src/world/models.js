// 마을에 놓이는 물건들의 모양(지오메트리). 모두 코드로 만든 로우폴리예요.
import * as THREE from 'three';
import { C } from '../config/colors.js';
import { part, merge, starGeometry } from './kit.js';

const Cone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg, 1);
const Cyl = (rt, rb, h, seg = 7) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);

/** 눈 덮인 전나무(높이 약 6.3). 숲에서 InstancedMesh로 여러 번 그려요. */
export function pineGeometry() {
  // 위로 갈수록 좁아지는 뾰족한 원뿔 4단. 키 약 6.3
  const tiers = [
    { r: 1.7, h: 2.3, y: 1.9 },
    { r: 1.38, h: 2.0, y: 3.35 },
    { r: 1.06, h: 1.8, y: 4.65 },
    { r: 0.74, h: 1.6, y: 5.75 },
  ];
  const parts = [part(Cyl(0.2, 0.26, 1.0, 6), C.logDark, { y: 0.5 })];
  tiers.forEach((t, i) => {
    const ry = i * 0.45;
    parts.push(part(Cone(t.r, t.h), i % 2 ? C.pine : '#1A4239', { y: t.y, ry }, 0.1));
    // 각 단 꼭대기에 또렷한 흰 눈 모자. 아래 가장자리가 살짝 튀어나와서 위에서 봐도 하얗게 보여요
    const k = 0.6, capH = t.h * k, capR = t.r * k * 1.18; // 단 사이를 벌려서 아래 단의 눈도 보여요
    const tip = t.y + t.h / 2;
    parts.push(part(Cone(capR, capH), '#F3F4FA', { y: tip - capH / 2 + 0.05, ry }, 0.04));
  });
  return merge(parts);
}

/** 광장 가운데 큰 트리 (전구·별은 village.js에서 따로 붙여요) */
export function bigTreeGeometry() {
  const green = ['#2E6B3A', '#3A7D41', '#2E6B3A', '#3A7D41', '#448A47'];
  const tiers = [
    { r: 2.6, h: 2.2, y: 1.6 },
    { r: 2.2, h: 2.0, y: 2.7 },
    { r: 1.8, h: 1.8, y: 3.7 },
    { r: 1.35, h: 1.6, y: 4.6 },
    { r: 0.85, h: 1.4, y: 5.45 },
  ];
  const parts = [part(Cyl(0.35, 0.42, 1.2, 7), C.logDark, { y: 0.6 })];
  tiers.forEach((t, i) => parts.push(part(Cone(t.r, t.h, 10), green[i], { y: t.y, ry: i * 0.3 }, 0.12)));
  return merge(parts);
}

/** 트리를 휘감는 나선 위의 점들 (전구·장식 자리) */
export function spiralPoints(n, turns, y0, y1, r0, r1, phase = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = phase + t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r));
  }
  return pts;
}

export function treeStarGeometry() {
  return part(starGeometry(0.55, 0.24, 0.2), C.gold, {}, 0);
}

/** 통나무 오두막 가게. 앞(+z)에 진열창과 간판 자리가 있어요. */
export function cabinGeometry({ w = 4.6, d = 3.8, wallH = 2.3 } = {}) {
  const parts = [];
  const r = 0.2, step = 0.37;
  // 쌓은 통나무 벽 (앞뒤·옆을 번갈아 높이를 엇갈려 쌓아요)
  for (let k = 0, y = r; y < wallH; k++, y += step) {
    const col = k % 2 ? C.log : '#7E5034';
    const fb = Cyl(r, r, w + 0.55, 7);
    const sd = Cyl(r, r, d + 0.55, 7);
    if (y < 0.6 || y > 1.75) parts.push(part(fb.clone(), col, { x: 0, y, z: d / 2, rz: Math.PI / 2 }));
    parts.push(part(fb.clone(), col, { x: 0, y, z: -d / 2, rz: Math.PI / 2 }));
    parts.push(part(sd.clone(), col, { x: w / 2, y: y + step / 2, rx: Math.PI / 2 }));
    parts.push(part(sd.clone(), col, { x: -w / 2, y: y + step / 2, rx: Math.PI / 2 }));
  }
  // 진열창 양옆 기둥(앞쪽 가운데 뚫린 부분)
  for (const sx of [-1, 1]) parts.push(part(Box(0.5, 1.2, 0.42), '#7E5034', { x: sx * (w / 2 - 0.25), y: 1.2, z: d / 2 }));
  // 안쪽 벽(창으로 보이는 따뜻한 방)
  parts.push(part(Box(w - 0.4, wallH, d - 0.4), '#5A3220', { y: wallH / 2 }));
  // 진열대
  parts.push(part(Box(w - 0.6, 0.18, 0.7), '#A8743F', { y: 0.68, z: d / 2 + 0.1 }));
  // 진열대 위 선물 상자
  const giftCols = ['#D63B33', '#3A7D41', '#F2D27A', '#D63B33', '#2F5DA8'];
  giftCols.forEach((col, i) => {
    const gx = -1.4 + i * 0.7, s = 0.32 + (i % 3) * 0.08;
    parts.push(part(Box(s, s, s), col, { x: gx, y: 0.77 + s / 2, z: d / 2 - 0.05, ry: i * 0.5 }));
    parts.push(part(Box(s + 0.02, s + 0.02, 0.07), C.gold, { x: gx, y: 0.77 + s / 2, z: d / 2 - 0.05, ry: i * 0.5 }, 0));
  });
  // 지붕 (박공): 경사면 두 장 + 두툼한 눈
  const a = 0.62; // 경사 각도
  const hw = w / 2 + 0.55;
  const L = hw / Math.cos(a);
  const rise = Math.tan(a) * hw;
  for (const sx of [-1, 1]) {
    const cx = (sx * hw) / 2, cy = wallH + rise / 2 + 0.1;
    parts.push(part(Box(L + 0.1, 0.22, d + 0.7), '#5E3A24', { x: cx, y: cy, rz: -sx * a }));
    const off = 0.38;
    parts.push(part(Box(L + 0.55, 0.62, d + 1.05), C.snow, {
      x: cx + sx * Math.sin(a) * off, y: cy + Math.cos(a) * off, rz: -sx * a,
    }, 0.04));
  }
  // 처마 끝에 처진 눈 덩어리 + 용마루 눈
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const z = -d / 2 - 0.35 + (k * (d + 0.7)) / 5;
      parts.push(part(Ico(0.32, 0), C.snow, { x: sx * (hw + 0.15), y: wallH + 0.05, z, sx: 0.9, sy: 0.6, sz: 1.3, ry: k }, 0.04));
    }
  }
  parts.push(part(Cyl(0.42, 0.42, d + 1.05, 7), C.snow, { y: wallH + rise + 0.42, rx: Math.PI / 2 }, 0.04));
  // 앞뒤 박공 삼각형
  const tri = new THREE.Shape();
  tri.moveTo(-w / 2 - 0.1, 0);
  tri.lineTo(w / 2 + 0.1, 0);
  tri.lineTo(0, rise * (w / 2 + 0.1) / hw);
  const triG = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false });
  parts.push(part(triG.clone(), C.log, { y: wallH + 0.1, z: d / 2 - 0.3 }));
  parts.push(part(triG.clone(), C.log, { y: wallH + 0.1, z: -d / 2 }));
  // 굴뚝
  parts.push(part(Box(0.6, 1.2, 0.6), '#B9B4B0', { x: -1.1, y: wallH + rise + 0.2, z: -0.6 }));
  parts.push(part(Box(0.75, 0.25, 0.75), C.snow, { x: -1.1, y: wallH + rise + 0.85, z: -0.6 }));
  // 문 앞 눈 더미
  parts.push(part(Ico(0.6), C.snow, { x: w / 2 + 0.3, y: 0.1, z: d / 2 + 0.3, sy: 0.5 }));
  return { geo: merge(parts), signY: wallH - 0.12, signZ: d / 2 + 0.24, windowY: 1.2, windowW: w - 1.2, d };
}

/** 눈사람 캐릭터(아이·가게 주인 공통). 앞은 +z. */
export function snowmanGeometry(hat = C.red, scarf = C.red, { owner = false } = {}) {
  const p = [];
  p.push(part(Ico(0.55, 1), '#F4F5FB', { y: 0.55, sy: 0.92 }, 0.04));
  p.push(part(Ico(0.4, 1), '#F7F8FC', { y: 1.3 }, 0.04));
  // 털모자: 몸통 + 접은 단 + 방울
  p.push(part(Cyl(0.26, 0.38, 0.38, 9), hat, { y: 1.6 }, 0.05));
  p.push(part(Cyl(0.41, 0.41, 0.14, 10), shade(hat, owner ? 1 : 0.86), { y: 1.47 }, 0.03));
  p.push(part(Ico(0.13, 0), '#FFFFFF', { y: 1.85 }, 0));
  // 목도리: 고리 + 늘어진 꼬리
  p.push(part(Cyl(0.4, 0.44, 0.17, 10), scarf, { y: 1.0 }, 0.05));
  p.push(part(Box(0.16, 0.42, 0.06), scarf, { x: 0.2, y: 0.8, z: 0.38, rz: 0.15 }, 0.05));
  // 눈·코·단추
  for (const sx of [-1, 1]) p.push(part(Ico(0.045, 0), '#1E1E24', { x: sx * 0.13, y: 1.37, z: 0.35 }, 0));
  p.push(part(Cone(0.06, 0.26, 6), '#F08A24', { y: 1.28, z: 0.48, rx: Math.PI / 2 }, 0));
  for (const by of [0.45, 0.68]) p.push(part(Ico(0.045, 0), '#1E1E24', { y: by, z: 0.52 }, 0));
  return merge(p);
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  return c.multiplyScalar(k).getStyle();
}

/** 가로등 기둥(불빛 부분은 따로 빛나는 재질로) */
export function lampPostGeometry() {
  return merge([
    part(Cyl(0.08, 0.1, 2.7, 6), C.iron, { y: 1.35 }, 0),
    part(Cyl(0.17, 0.2, 0.18, 6), C.iron, { y: 0.09 }, 0),
    part(Cyl(0.05, 0.27, 0.16, 6), C.iron, { y: 3.3 }, 0),
  ]);
}
export function lampHeadGeometry() {
  return Cyl(0.25, 0.18, 0.5, 6).translate(0, 3.0, 0);
}

export function benchGeometry() {
  const p = [];
  for (let i = 0; i < 3; i++) p.push(part(Box(2.2, 0.08, 0.16), '#5B3B2A', { y: 0.55, z: -0.18 + i * 0.18 }));
  for (let i = 0; i < 2; i++) p.push(part(Box(2.2, 0.14, 0.06), '#5B3B2A', { y: 0.85 + i * 0.22, z: -0.32, rx: -0.15 }));
  for (const sx of [-0.9, 0.9]) {
    p.push(part(Box(0.08, 0.55, 0.5), C.iron, { x: sx, y: 0.28 }, 0));
    p.push(part(Box(0.08, 0.6, 0.06), C.iron, { x: sx, y: 0.85, z: -0.33 }, 0));
  }
  p.push(part(Box(2.25, 0.1, 0.5), C.snow, { y: 0.62 }, 0.03));
  return merge(p);
}

export function bellFrameGeometry() {
  const p = [];
  for (const sx of [-0.75, 0.75]) p.push(part(Box(0.16, 2.3, 0.16), '#5B3B2A', { x: sx, y: 1.15 }));
  p.push(part(Box(1.9, 0.16, 0.2), '#5B3B2A', { y: 2.3 }));
  p.push(part(Box(2.0, 0.08, 0.3), C.snow, { y: 2.42 }, 0.03));
  // 종
  const bell = new THREE.LatheGeometry(
    [[0, 0.62], [0.12, 0.6], [0.2, 0.5], [0.24, 0.3], [0.3, 0.12], [0.38, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
  p.push(part(bell, '#D9A640', { y: 1.5 }, 0.08));
  p.push(part(Cyl(0.02, 0.02, 0.2, 4), C.iron, { y: 2.18 }, 0));
  // 안내판
  p.push(part(Box(1.3, 0.32, 0.06), '#B98E5E', { y: 0.75, z: 0.12 }));
  return merge(p);
}

export function postboxGeometry() {
  return merge([
    part(Cyl(0.4, 0.4, 1.15, 10), C.red, { y: 0.58 }, 0.05),
    part(new THREE.SphereGeometry(0.4, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.red, { y: 1.15 }, 0.05),
    part(Box(0.45, 0.07, 0.1), '#1E1E24', { y: 1.0, z: 0.38 }, 0),
    part(Cyl(0.46, 0.46, 0.1, 10), '#8E2420', { y: 0.05 }, 0),
    part(Ico(0.32, 0), C.snow, { y: 1.5, sy: 0.4 }, 0.03),
  ]);
}

/** 포토존: 산타 모자를 얹은 기둥 + 안내판 */
export function photoPoleGeometry() {
  return merge([
    part(Cyl(0.07, 0.08, 2.6, 6), '#5B3B2A', { y: 1.3 }),
    part(Cyl(0.08, 0.08, 1.4, 6), '#5B3B2A', { x: 0.45, y: 2.6, rz: Math.PI / 2.6 }),
    part(Cone(0.32, 0.7, 8), C.red, { x: 1.0, y: 2.55, rz: -1.2 }, 0.05),
    part(Cyl(0.34, 0.34, 0.14, 8), '#FFFFFF', { x: 0.82, y: 2.47, rz: -1.2 }, 0),
    part(Ico(0.12, 0), '#FFFFFF', { x: 1.34, y: 2.42 }, 0),
    part(Box(0.9, 0.7, 0.5), '#8A5A3B', { y: 0.35, z: 0.2 }),
    part(Box(0.95, 0.1, 0.55), C.snow, { y: 0.74, z: 0.2 }, 0.03),
  ]);
}

/** 포토존 배경판: 기둥 두 개 + 위 가로대 + 초록 가랜드(가로 w, 남쪽을 봐요) */
export function photoBackdropGeometry(w = 6.6) {
  const p = [];
  for (const sx of [-1, 1]) {
    p.push(part(Cyl(0.13, 0.16, 2.6, 7), '#5B3B2A', { x: (sx * w) / 2, y: 1.3 }));
    p.push(part(Ico(0.2, 0), '#FFFFFF', { x: (sx * w) / 2, y: 2.72 }, 0));
  }
  p.push(part(Box(w, 0.2, 0.2), '#5B3B2A', { y: 2.5 }));
  p.push(part(Box(w + 0.3, 0.1, 0.3), C.snow, { y: 2.64 }, 0.03));
  // 처진 가랜드(초록 덩어리 여러 개)
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    p.push(part(Ico(0.2, 0), i % 2 ? '#2E6B45' : '#245A3A', { x: -w / 2 + t * w, y: 2.36 - Math.sin(t * Math.PI) * 0.18, z: 0.08 }));
  }
  for (let i = 0; i < 6; i++) p.push(part(Ico(0.11, 0), ['#D63B33', '#F2C14E', '#4C8DE0'][i % 3], { x: -w / 2 + ((i + 0.5) / 6) * w, y: 2.1 - Math.sin(((i + 0.5) / 6) * Math.PI) * 0.18, z: 0.12 }, 0));
  return merge(p);
}

/** 아치형 입구(초록 아치 + 갈색 기둥). 전구·간판은 village.js에서 붙여요. */
export function archGeometry(half = 3.6) {
  const p = [];
  for (const sx of [-1, 1]) p.push(part(Cyl(0.2, 0.26, 3.6, 7), '#3B2618', { x: sx * half, y: 1.8 }));
  const arc = new THREE.TorusGeometry(half, 0.32, 6, 22, Math.PI);
  p.push(part(arc, '#1F4A35', { y: 3.5 }, 0.08));
  return merge(p);
}

/** 산타우체국 건물(밖). 문은 +x(광장 쪽). */
export function postOfficeGeometry(w = 7, d = 6) {
  const h = 3.4, p = [];
  p.push(part(Box(w, h, d), C.brick, { y: h / 2 }, 0.08));
  // 벽돌 줄무늬 느낌
  for (let y = 0.4; y < h; y += 0.55) p.push(part(Box(w + 0.04, 0.06, d + 0.04), '#7A3127', { y }, 0));
  p.push(part(Box(w + 0.5, 0.35, d + 0.5), '#E9E4DA', { y: h + 0.15 }));
  p.push(part(Box(w + 0.6, 0.45, d + 0.6), C.snow, { y: h + 0.5 }, 0.03));
  // 문(동쪽)
  p.push(part(Box(0.12, 2.1, 1.3), '#3B2618', { x: w / 2 + 0.03, y: 1.05 }));
  p.push(part(Box(0.16, 0.22, 1.6), '#E9E4DA', { x: w / 2 + 0.05, y: 2.2 }));
  p.push(part(Box(0.7, 0.18, 2.0), '#C9C2B8', { x: w / 2 + 0.35, y: 0.09 }));
  // 창문 틀
  for (const z of [-1.9, 1.9]) p.push(part(Box(0.1, 1.2, 1.1), '#E9E4DA', { x: w / 2 + 0.03, y: 1.8, z }));
  return merge(p);
}

/** 선물 상자(트리 밑에 쌓이는 상자, 가게 진열 등) */
export function giftBoxGeometry(color = C.red, ribbon = C.gold, s = 0.6) {
  return merge([
    part(Box(s, s * 0.8, s), color, { y: s * 0.4 }, 0.04),
    part(Box(s * 1.06, s * 0.16, s * 1.06), color, { y: s * 0.82 }, 0.04),
    part(Box(s * 1.08, s * 0.82, s * 0.14), ribbon, { y: s * 0.43 }, 0),
    part(Box(s * 0.14, s * 0.82, s * 1.08), ribbon, { y: s * 0.43 }, 0),
    part(new THREE.TorusGeometry(s * 0.12, s * 0.05, 4, 6), ribbon, { x: -s * 0.1, y: s * 0.95, ry: 0.6, s: 1 }, 0),
    part(new THREE.TorusGeometry(s * 0.12, s * 0.05, 4, 6), ribbon, { x: s * 0.1, y: s * 0.95, ry: -0.6 }, 0),
  ]);
}

export function snowLumpGeometry() {
  return part(Ico(1, 1), '#F1F2FA', {}, 0.04);
}
