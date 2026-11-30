// 선물 상자 열기 장면: 고른 포장지·리본으로 싼 상자가 통통 튀다가, 누르면
// ① 나비 리본이 빙글 풀리고 ② 리본 끈이 스르르 빠지고 ③ 뚜껑이 휙 날아가고 ④ 반짝이가 터져요.
import * as THREE from 'three';
import { C } from '../config/colors.js';
import { drawWrap, wrapById, ribbonById } from '../ui/patterns.js';
import { flatMat, part, merge } from './kit.js';

function wrapTexture(wrapId) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  drawWrap(c.getContext('2d'), 128, wrapById(wrapId));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  return t;
}

const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const easeIn = (x) => Math.pow(Math.min(1, Math.max(0, x)), 2);

export class GiftOpenScene {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#151B38');
    this.scene.fog = new THREE.Fog('#151B38', 12, 26);
    this.scene.add(new THREE.HemisphereLight('#C9D2FF', '#3A2A40', 1.2));
    const key = new THREE.DirectionalLight('#FFE7C4', 1.6);
    key.position.set(3, 8, 6);
    this.scene.add(key);
    this.glow = new THREE.PointLight('#FFD98A', 0, 8, 1.5);
    this.glow.position.set(0, 1.6, 0);
    this.scene.add(this.glow);

    // 둥근 눈 받침 + 별빛 바닥
    this.scene.add(new THREE.Mesh(merge([
      part(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 20), '#E8E9F3', { y: -0.25 }, 0.04),
      part(new THREE.CylinderGeometry(30, 30, 0.1, 24), '#1B2342', { y: -0.55 }, 0),
    ]), flatMat));
    // 멀리 작은 별
    const stars = new THREE.BufferGeometry();
    const pts = [];
    for (let i = 0; i < 160; i++) pts.push((Math.random() - 0.5) * 30, 2 + Math.random() * 10, -6 - Math.random() * 10);
    stars.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#FFF4D6', size: 0.06 })));

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    this.box = null;
    this.confetti = null;
  }

  fit(aspect) {
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? 58 : 40;
    this.camera.position.set(0, 3.4, aspect < 1 ? 8.6 : 7);
    this.camera.lookAt(0, 0.9, 0);
    this.camera.updateProjectionMatrix();
  }

  /** 새 상자 놓기 (wrap, ribbon: 포장지·리본 id) */
  setBox(wrap = 'red', ribbon = 'gold') {
    if (this.box) this.scene.remove(this.box.group);
    if (this.confetti) { this.scene.remove(this.confetti.mesh); this.confetti = null; }
    const W = 1.6, H = 1.25;
    const wrapMat = new THREE.MeshLambertMaterial({ map: wrapTexture(wrap) });
    const rb = new THREE.MeshLambertMaterial({ color: ribbonById(ribbon).color, flatShading: true });
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), wrapMat);
    body.position.y = H / 2;
    group.add(body);
    // 상자 몸통의 리본 끈(십자)
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H + 0.01, 0.24), rb);
    const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, H + 0.01, W + 0.02), rb);
    strap1.position.y = strap2.position.y = H / 2;
    group.add(strap1, strap2);
    // 뚜껑 (뚜껑만 따로 움직여요)
    const lid = new THREE.Group();
    lid.position.y = H;
    const lidBox = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.3, W + 0.12), wrapMat);
    lidBox.position.y = 0.12;
    const ls1 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.31, 0.24), rb);
    const ls2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.31, W + 0.14), rb);
    ls1.position.y = ls2.position.y = 0.12;
    lid.add(lidBox, ls1, ls2);
    // 나비 리본
    const bow = new THREE.Group();
    bow.position.y = 0.32;
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 12), rb);
      loop.position.x = sx * 0.24;
      loop.rotation.set(Math.PI / 2.4, sx * 0.5, 0);
      loop.scale.set(1, 1.3, 1);
      bow.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.5), rb);
      tail.position.set(sx * 0.15, -0.06, 0.28);
      tail.rotation.y = sx * 0.4;
      bow.add(tail);
    }
    bow.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), rb));
    lid.add(bow);
    group.add(lid);
    // 상자 안쪽(열리면 보이는 따뜻한 빛)
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, W - 0.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFE6A8' }));
    inner.position.y = H - 0.02;
    group.add(inner);
    this.scene.add(group);
    this.box = { group, body, strap1, strap2, lid, bow, inner, state: 'idle', t0: 0, H };
    this.glow.intensity = 0;
  }

  /** 열기 시작 (애니메이션 약 1.6초). 다 열리면 onOpened() */
  open(onOpened) {
    if (!this.box || this.box.state !== 'idle') return false;
    this.box.state = 'opening';
    this.box.t0 = performance.now() / 1000;
    this.onOpened = onOpened;
    return true;
  }

  burst() {
    const n = 140;
    const geo = new THREE.PlaneGeometry(0.09, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const cols = ['#FF5A4E', '#FFD35C', '#6FE08A', '#5CC8FF', '#FF8AD8', '#FFFFFF', C.gold];
    const parts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, up = 4 + Math.random() * 4, out = 1 + Math.random() * 2.6;
      parts.push({ p: new THREE.Vector3(0, this.box.H + 0.2, 0), v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), s: Math.random() * 8 });
      mesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    this.scene.add(mesh);
    this.confetti = { mesh, parts, age: 0 };
  }

  update(t, dt) {
    const b = this.box;
    if (b) {
      if (b.state === 'idle') {
        // 통통 튀고 살짝 흔들려요 ("눌러 봐!")
        b.group.position.y = Math.abs(Math.sin(t * 2.4)) * 0.18;
        b.group.rotation.y = Math.sin(t * 0.7) * 0.35;
        b.group.rotation.z = Math.sin(t * 7) * 0.025;
      } else {
        const k = performance.now() / 1000 - b.t0;
        b.group.position.y *= 0.9;
        b.group.rotation.z *= 0.9;
        // ① 나비 리본이 빙글 돌며 작아져요 (0~0.5초)
        const s1 = 1 - ease(k / 0.5);
        b.bow.scale.setScalar(Math.max(0.001, s1));
        b.bow.rotation.y = k * 9;
        // ② 리본 끈이 스르르 빠져요 (0.3~0.8초)
        const s2 = 1 - ease((k - 0.3) / 0.5);
        for (const m of [b.strap1, b.strap2, ...b.lid.children.slice(1, 3)]) m.scale.y = Math.max(0.001, s2);
        // ③ 뚜껑이 들썩이다 휙 날아가요 (0.8~1.5초)
        const k3 = (k - 0.8) / 0.7;
        if (k3 > 0) {
          b.lid.position.y = b.H + easeIn(k3) * 3.4 + Math.sin(Math.min(k3, 0.25) * 40) * 0.05;
          b.lid.position.x = easeIn(k3) * 1.8;
          b.lid.rotation.z = -easeIn(k3) * 1.4;
          b.lid.rotation.x = easeIn(k3) * 0.6;
        }
        this.glow.intensity = Math.max(0, Math.min(1, (k - 1.0) / 0.4)) * 10;
        // ④ 반짝이 (1.2초)
        if (k > 1.2 && !this.confetti && b.state === 'opening') this.burst();
        if (k > 1.6 && b.state === 'opening') {
          b.state = 'open';
          b.lid.visible = false;
          this.onOpened?.();
        }
      }
    }
    if (this.confetti) {
      const c = this.confetti;
      c.age += dt;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion();
      c.parts.forEach((p, i) => {
        p.v.y -= 7 * dt;
        p.v.multiplyScalar(0.985);
        p.p.addScaledVector(p.v, dt);
        if (p.p.y < 0.05) { p.p.y = 0.05; p.v.set(0, 0, 0); }
        p.r.x += p.s * dt; p.r.y += p.s * 0.7 * dt;
        q.setFromEuler(p.r);
        m.compose(p.p, q, new THREE.Vector3(1, 1, 1));
        c.mesh.setMatrixAt(i, m);
      });
      c.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** 상자 화면 위치(말풍선·선물 카드를 띄울 자리) */
  boxTop() {
    return new THREE.Vector3(0, (this.box?.H || 1.2) + 0.4, 0);
  }
}
