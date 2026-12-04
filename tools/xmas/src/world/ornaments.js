// 숨은 오너먼트: 마을 곳곳에 둥둥 떠서 반짝이는 장식 공. 주우면 큰 트리에 걸려요.
import * as THREE from 'three';
import { ORNAMENTS, PICK_RADIUS } from '../config/ornaments.js';
import { glowTexture } from './labels.js';

// 트리에 걸리는 자리(트리 기준, 공 7개가 골고루 보이게 앞쪽 위주)
const TREE_SPOTS = [
  [0.0, 5.2, 0.95], [-1.25, 4.1, 1.15], [1.3, 3.9, 1.1], [-0.4, 3.0, 1.75],
  [1.75, 2.3, 1.2], [-1.9, 1.9, 1.25], [0.55, 1.6, 2.15],
];

function ballMesh(color, r) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.45, flatShading: true });
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.32, r * 0.3, 6), new THREE.MeshLambertMaterial({ color: '#E8C268' }));
  cap.position.y = r * 1.02;
  g.add(cap);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.16, r * 0.05, 4, 8), new THREE.MeshBasicMaterial({ color: '#E8C268' }));
  loop.position.y = r * 1.28;
  g.add(loop);
  // 반짝이는 띠
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.07, 4, 16), new THREE.MeshBasicMaterial({ color: '#FFF4D0' }));
  band.rotation.x = Math.PI / 2;
  g.add(band);
  return g;
}

export function buildOrnaments(scene, tree, { found = [] } = {}) {
  const glowTex = glowTexture();
  const field = new Map(); // 아직 마을에 있는 것
  const popping = [];
  const onTree = new Map();

  for (const o of ORNAMENTS) {
    if (found.includes(o.id)) continue;
    const g = new THREE.Group();
    const ball = ballMesh(o.color, 0.3);
    ball.position.y = 1.0;
    g.add(ball);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: o.color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(2.2);
    glow.position.y = 1.0;
    g.add(glow);
    // 바닥의 빛 고리(멀리서도 보이게)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.55, depthWrite: false }));
    ring.position.y = 0.05;
    g.add(ring);
    g.position.set(o.x, 0, o.z);
    g.userData = { ball, glow, ring, phase: (o.x + o.z) * 0.7 };
    scene.add(g);
    field.set(o.id, g);
  }

  function hang(id, animate) {
    const i = ORNAMENTS.findIndex((o) => o.id === id);
    if (i < 0 || onTree.has(id)) return;
    const [x, y, z] = TREE_SPOTS[i];
    const b = ballMesh(ORNAMENTS[i].color, 0.24);
    b.position.set(x, y, z);
    b.scale.setScalar(animate ? 0.01 : 1);
    tree.add(b);
    onTree.set(id, { b, at: animate ? -1 : null });
  }
  // 별 밝기(다 찾으면 0 → 1). celebrate()보다 먼저 만들어 둬야 해요
  let starBoost = 0;
  function celebrate(animate) {
    starBoost = animate ? 0.001 : 1;
  }

  for (const id of found) hang(id, false);
  if (found.length >= ORNAMENTS.length) celebrate(false);

  let now = 0;
  return {
    /** 내 위치 근처 오너먼트를 찾아요. 주운 id를 돌려줘요(없으면 null) */
    check(x, z) {
      for (const [id, g] of field) {
        if (Math.hypot(g.position.x - x, g.position.z - z) < PICK_RADIUS) {
          field.delete(id);
          popping.push({ g, t0: now });
          hang(id, true);
          return id;
        }
      }
      return null;
    },
    celebrate,
    left: () => field.size,
    positions: () => [...field.entries()].map(([id, g]) => ({ id, x: g.position.x, z: g.position.z })),
    update(t) {
      now = t;
      for (const g of field.values()) {
        const { ball, glow, ring, phase } = g.userData;
        ball.position.y = 1.0 + Math.sin(t * 2 + phase) * 0.15;
        ball.rotation.y = t * 1.2 + phase;
        glow.position.y = ball.position.y;
        glow.material.opacity = 0.6 + Math.sin(t * 3.2 + phase) * 0.25;
        ring.scale.setScalar(1 + ((t * 0.8 + phase) % 1) * 0.5);
        ring.material.opacity = 0.55 * (1 - ((t * 0.8 + phase) % 1));
      }
      // 주운 공: 위로 솟으며 사라져요
      for (let k = popping.length - 1; k >= 0; k--) {
        const p = popping[k];
        const a = (t - p.t0) / 0.6;
        if (a >= 1) { scene.remove(p.g); popping.splice(k, 1); continue; }
        p.g.position.y = a * 1.6;
        p.g.scale.setScalar(1 + a * 0.6);
        p.g.userData.glow.material.opacity = 0.9 * (1 - a);
        p.g.userData.ball.visible = a < 0.7;
      }
      // 트리에 걸리는 공: 톡 하고 커져요
      for (const v of onTree.values()) {
        if (v.at === null) continue;
        if (v.at < 0) v.at = t + 0.5;
        const a = Math.min(1, Math.max(0, (t - v.at) / 0.45));
        v.b.scale.setScalar(a < 1 ? 0.01 + Math.sin(a * Math.PI * 0.75) * 1.25 : 1);
        if (a >= 1) v.at = null;
      }
      if (starBoost > 0 && starBoost < 1) starBoost = Math.min(1, starBoost + 0.02);
      return starBoost;
    },
  };
}

export { TREE_SPOTS };
