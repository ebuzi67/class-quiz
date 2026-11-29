// 로우폴리 모형을 만드는 작은 도구 모음.
// 모양마다 색을 칠해(꼭짓점 색) 하나로 합치면, 재질 하나로 그려서 빠르고 면이 각지게 보여요.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmp = new THREE.Object3D();

/** 모양에 한 가지 색을 칠해요. (면마다 꼭짓점을 따로 둬서 플랫 셰이딩이 돼요) */
export function paint(geo, color, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    // 면마다 아주 살짝 밝기를 다르게 하면 손으로 만든 느낌이 나요
    const j = jitter ? 1 + (hash(i * 7.13 + n) - 0.5) * jitter : 1;
    for (let v = 0; v < 3; v++) arr.set([c.r * j, c.g * j, c.b * j], (i + v) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}

/** 모양을 옮기고 돌리고 늘려요. */
export function place(geo, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
  tmp.position.set(x, y, z);
  tmp.rotation.set(rx, ry, rz);
  tmp.scale.set(sx, sy, sz);
  tmp.updateMatrix();
  geo.applyMatrix4(tmp.matrix);
  return geo;
}

/** 칠한 모양 + 배치를 한 번에 */
export function part(geo, color, where, jitter = 0.06) {
  return place(paint(geo, color, jitter), where);
}

export function merge(list) {
  return mergeGeometries(list.filter(Boolean), false);
}

export const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** 스스로 빛나는(조명 영향 없는) 재질 */
export function glowMat(color) {
  return new THREE.MeshBasicMaterial({ color, fog: true });
}

export function mesh(geo, mat = flatMat, { cast = false, receive = false } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  return m;
}

/** 같은 모양을 여러 군데 한 번에 그려요(InstancedMesh). items: [{x,y,z,ry,s,...}] */
export function instances(geo, mat, items, { cast = false, receive = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((it, i) => {
    tmp.position.set(it.x || 0, it.y || 0, it.z || 0);
    tmp.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const s = it.s || 1;
    tmp.scale.set(it.sx || s, it.sy || s, it.sz || s);
    tmp.updateMatrix();
    im.setMatrixAt(i, tmp.matrix);
  });
  im.castShadow = cast;
  im.receiveShadow = receive;
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

/** 늘 같은 결과가 나오는 난수(새로고침해도 숲 모양이 같아요) */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/** 별 모양 입체(트리 꼭대기 별) */
export function starGeometry(outer = 0.6, inner = 0.27, depth = 0.22) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    i ? shape.lineTo(px, py) : shape.moveTo(px, py);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}
