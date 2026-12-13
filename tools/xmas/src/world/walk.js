// 걷기: 땅을 탭하면 그 자리로 걸어가요. 장애물에 부딪히면 옆으로 미끄러져 돌아가요.
import * as THREE from 'three';
import { LAYOUT } from '../config/layout.js';

export const WALK_SPEED = 5.2;
const DRAG_START = 14; // 이만큼(px) 끌면 '탭'이 아니라 '끌어서 걷기'예요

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

// 방향키·WASD. 카메라가 북쪽을 보고 고정이라 ↑=화면 위쪽(−z), →=화면 오른쪽(+x)이에요.
// e.code를 써서 한글 입력 상태(ㅈㅁㄴㅇ)에서도 똑같이 돼요.
export const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** 눌린 키들 → 걷는 방향 {x, z} (대각선도 같은 빠르기가 되게 길이 1로) */
export function keysToDir(pressed) {
  let x = 0, z = 0;
  for (const code of pressed) {
    const d = MOVE_KEYS[code];
    if (d) { x += d[0]; z += d[1]; }
  }
  const len = Math.hypot(x, z);
  return len ? { x: x / len, z: z / len } : null;
}

/** 키보드 걷기: 누르고 있는 동안 그 방향으로 걸어요. canMove()가 false면(패널·글쓰기 중) 무시해요 */
export class KeyWalk {
  constructor({ canMove, onAction }) {
    this.pressed = new Set();
    addEventListener('keydown', (e) => {
      const typing = isTyping(e.target);
      if (MOVE_KEYS[e.code]) {
        if (typing || !canMove()) { this.pressed.clear(); return; }
        this.pressed.add(e.code);
        e.preventDefault(); // 화면이 스크롤되지 않게
      } else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && !e.repeat) {
        // 버튼에 포커스가 있으면 브라우저가 그 버튼을 눌러 줘요(두 번 눌리지 않게)
        if (typing || (e.target?.closest?.('button, a, [role=button]') && e.target.offsetParent !== null)) return; // 누를 수 있는지는 onAction이 판단해요
        e.preventDefault();
        onAction?.();
      }
    });
    addEventListener('keyup', (e) => this.pressed.delete(e.code));
    addEventListener('blur', () => this.pressed.clear()); // 다른 창으로 가면 멈춰요
  }

  dir() { return keysToDir(this.pressed); }
  clear() { this.pressed.clear(); }
}

/** 지금 글자를 쓰는 중인지 (편지·이름·코드 칸) */
export function isTyping(el) {
  if (!el || el === document.body) el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'TEXTAREA' || el.isContentEditable || (tag === 'INPUT' && !['button', 'checkbox', 'radio', 'range', 'submit'].includes(el.type));
}

/** 탭/클릭 → 목표 지점. 끌기(화면 드래그)와 구분하려고 손가락이 거의 안 움직였을 때만 받아요. */
export class TapToWalk {
  constructor({ dom, camera, onTarget }) {
    this.camera = camera;
    this.onTarget = onTarget;
    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.enabled = true;
    this.drag = null; // 끄는 중이면 걷는 방향 {x, z}
    this.canDrag = () => true;
    this.onZoom = null; // 두 손가락 벌리기·오므리기, 마우스 휠 → onZoom(배율)
    // 끌기 표시(손가락 아래 동그라미)
    this.stick = document.createElement('div');
    this.stick.className = 'drag-stick hidden';
    this.stick.innerHTML = '<i></i>';
    document.body.append(this.stick);
    let down = null;
    // 두 손가락(핀치) 줌: 손가락 두 개가 닿으면 걷기를 멈추고 거리 변화로 확대·축소해요
    const fingers = new Map();
    let pinch = 0;
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    const stopWalk = () => { down = null; this.drag = null; this.stick.classList.add('hidden'); };
    dom.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) { stopWalk(); pinch = spread(); return; }
      if (fingers.size > 2 || pinch) return;
      if (down) return; // 두 번째 손가락은 무시
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
      try { dom.setPointerCapture(e.pointerId); } catch { /* */ }
    });
    dom.addEventListener('pointermove', (e) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && fingers.size === 2) {
        const d = spread();
        if (this.enabled) this.onZoom?.(pinch / d); // 벌리면(d가 커지면) 가까이
        pinch = d;
        return;
      }
      if (!down || e.pointerId !== down.id || !this.enabled) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      const d = Math.hypot(dx, dy);
      if (!down.dragging && d > DRAG_START && this.canDrag()) {
        down.dragging = true;
        this.stick.style.left = `${down.x}px`;
        this.stick.style.top = `${down.y}px`;
        this.stick.classList.remove('hidden');
      }
      if (down.dragging) {
        // 화면에서 끈 방향 그대로: 오른쪽 → +x, 아래쪽 → +z
        this.drag = d > 6 ? { x: dx / d, z: dy / d } : null;
        const k = Math.min(d, 46) / (d || 1);
        this.stick.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      }
    });
    const end = (e) => {
      fingers.delete(e.pointerId);
      if (pinch) { if (!fingers.size) pinch = 0; return; }
      if (!down || e.pointerId !== down.id) return;
      const wasDrag = down.dragging;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      this.drag = null;
      this.stick.classList.add('hidden');
      if (e.type !== 'pointerup' || wasDrag || !this.enabled || moved > DRAG_START) return;
      const p = this.pick(e.clientX, e.clientY, dom);
      if (p) this.onTarget(p.x, p.z);
    };
    dom.addEventListener('pointerup', end);
    dom.addEventListener('pointercancel', end);
    // 마우스 휠: 아래로 굴리면 멀리, 위로 굴리면 가까이
    dom.addEventListener('wheel', (e) => {
      if (!this.enabled || !this.onZoom) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      this.onZoom(Math.exp(Math.max(-120, Math.min(120, dy)) * 0.0018));
    }, { passive: false });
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

  /** 키보드·끌기로 걷기: 방향 {x, z}(길이 1)로 한 프레임 걸어요. 충돌은 탭해서 걷기와 똑같이 처리해요 */
  steer(dir, dt) {
    const g = this.s.group.position;
    this.target = null; // 탭한 목표는 취소
    const step = WALK_SPEED * dt;
    const p = resolve(g.x + dir.x * step, g.z + dir.z * step, this.colliders, 0.55);
    this.s.faceTo(dir.x, dir.z);
    this.s.setPosition(p.x, p.z);
    this.s.moving = true;
    return true;
  }

  update(dt, dir = null) {
    if (dir) return this.steer(dir, dt);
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
