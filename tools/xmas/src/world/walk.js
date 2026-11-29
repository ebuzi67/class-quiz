// 걷기: 땅을 탭하면 그 자리로 걸어가요. 장애물에 부딪히면 옆으로 미끄러져 돌아가요.
import * as THREE from 'three';
import { LAYOUT } from '../config/layout.js';

export const WALK_SPEED = 5.2;

/** 점(x,z)을 장애물 밖으로 밀어내요. 반지름 r은 캐릭터 크기. */
export function resolve(x, z, colliders, r = 0.5) {
  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.box) {
        const [x0, z0, x1, z1] = c.box;
        const cx = Math.max(x0, Math.min(x, x1)), cz = Math.max(z0, Math.min(z, z1));
        let dx = x - cx, dz = z - cz;
        const d = Math.hypot(dx, dz);
        if (d < r) {
          if (d < 1e-6) {
            // 상자 안쪽: 가장 가까운 변으로 밀어내요
            const opts = [[x - x0, -1, 0], [x1 - x, 1, 0], [z - z0, 0, -1], [z1 - z, 0, 1]].sort((a, b) => a[0] - b[0]);
            const [dist, ox, oz] = opts[0];
            x += ox * (dist + r);
            z += oz * (dist + r);
          } else {
            x = cx + (dx / d) * r;
            z = cz + (dz / d) * r;
          }
        }
      } else {
        const dx = x - c.x, dz = z - c.z;
        const d = Math.hypot(dx, dz), min = c.r + r;
        if (d < min) {
          // 정확히 한가운데면 화면 아래쪽(남쪽)으로 밀어내요
          const ux = d > 1e-6 ? dx / d : 0, uz = d > 1e-6 ? dz / d : 1;
          x = c.x + ux * min;
          z = c.z + uz * min;
        }
      }
    }
    // 마을 밖으로 나가지 않게 (남쪽 입구 길은 조금 더 내려갈 수 있어요)
    const cz = z + 2;
    const lim = z > 8 && Math.abs(x) < 6 ? LAYOUT.walkRadius + 2 : LAYOUT.walkRadius;
    const d = Math.hypot(x, cz);
    if (d > lim) {
      x = (x / d) * lim;
      z = (cz / d) * lim - 2;
    }
  }
  return { x, z };
}

/** 탭/클릭 → 목표 지점. 끌기(화면 드래그)와 구분하려고 손가락이 거의 안 움직였을 때만 받아요. */
export class TapToWalk {
  constructor({ dom, camera, onTarget }) {
    this.camera = camera;
    this.onTarget = onTarget;
    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.enabled = true;
    let down = null;
    dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    dom.addEventListener('pointerup', (e) => {
      if (!down || !this.enabled) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 14) return;
      const p = this.pick(e.clientX, e.clientY, dom);
      if (p) this.onTarget(p.x, p.z);
    });
  }

  pick(cx, cy, dom) {
    const r = dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.plane, hit) ? hit : null;
  }
}

/** 내 캐릭터를 목표까지 걸어가게 하는 작은 상태 기계 */
export class Walker {
  constructor(snowman, colliders) {
    this.s = snowman;
    this.colliders = colliders;
    this.target = null;
    this.stuck = 0;
  }

  goTo(x, z) {
    const p = resolve(x, z, this.colliders, 0.55);
    this.target = p;
    this.stuck = 0;
    return p;
  }

  warp(x, z) {
    const p = resolve(x, z, this.colliders, 0.55);
    this.s.setPosition(p.x, p.z);
    this.target = null;
  }

  update(dt) {
    const g = this.s.group.position;
    if (!this.target) {
      this.s.moving = false;
      return false;
    }
    const dx = this.target.x - g.x, dz = this.target.z - g.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) {
      this.target = null;
      this.s.moving = false;
      return false;
    }
    const step = Math.min(d, WALK_SPEED * dt);
    const nx = g.x + (dx / d) * step, nz = g.z + (dz / d) * step;
    const p = resolve(nx, nz, this.colliders, 0.55);
    const progress = Math.hypot(p.x - g.x, p.z - g.z);
    // 장애물에 막혀 거의 못 움직이면 잠시 뒤 멈춰요
    this.stuck = progress < step * 0.2 ? this.stuck + dt : 0;
    if (this.stuck > 0.35) this.target = null;
    this.s.faceTo(p.x - g.x, p.z - g.z);
    this.s.setPosition(p.x, p.z);
    this.s.moving = true;
    return true;
  }
}
