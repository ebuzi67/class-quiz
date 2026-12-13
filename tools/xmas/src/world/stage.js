// 렌더러·하늘·안개·조명·카메라·품질(가벼운 모드)을 한곳에서 관리해요.
import * as THREE from 'three';
import { C } from '../config/colors.js';

const FOG = '#2B3260';

export function detectLowEnd() {
  const q = new URLSearchParams(location.search).get('quality');
  if (q === 'low') return true;
  if (q === 'high') return false;
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  return mem <= 2 || cores <= 2;
}

export function createStage(container) {
  const low = detectLowEnd();
  const renderer = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5));
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(FOG, 34, 78);

  // 밤하늘 반구광(위는 푸른빛, 아래는 보랏빛 눈 반사) + 푸른 달빛
  const hemi = new THREE.HemisphereLight('#B7C0EE', '#7F84AE', 1.4);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight('#D2DCFF', 1.15);
  moon.position.set(-14, 26, 12);
  moon.target.position.set(0, 0, -2);
  moon.castShadow = !low;
  moon.shadow.mapSize.set(1024, 1024);
  const sc = moon.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 5; sc.far = 70;
  moon.shadow.bias = -0.0008;
  moon.shadow.normalBias = 0.04;
  scene.add(moon, moon.target);
  // 시점에 따라 밝기를 바꿀 수 있게 기억해 둬요(CameraRig.setView)
  scene.userData.mood = { hemi, moon };

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 140);

  function resize() {
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    // 세로 화면에서는 시야를 넓혀 마을이 잘리지 않게 해요
    camera.fov = w / h < 1 ? 58 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, moon, low, resize };
}

/** 위는 짙은 남색, 지평선은 안개색인 밤하늘 + 작은 별 */
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, C.nightDeep);
  g.addColorStop(0.55, C.nightSky);
  g.addColorStop(1, FOG);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
    const r = Math.random() * 1.1 + 0.3;
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 300, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * 하이앵글 3인칭 카메라. 회전은 막아 두고 캐릭터를 부드럽게 따라가요.
 * view: 'follow'(마을) | 'overview'(입장 화면·전자칠판)
 */
export class CameraRig {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.target = new THREE.Vector3(0, 0, 10);
    this.look = this.target.clone();
    this.view = 'follow';
    this.ahead = new THREE.Vector3();
    this.lead = new THREE.Vector3(0, 0, -6);
    this.offsets = {
      follow: new THREE.Vector3(0, 13.2, 14.9), // 거리는 그대로, 약 42°로 들어서 위쪽에 트리·가게가 보여요
      overview: new THREE.Vector3(0, 19, 15.5), // ref1처럼 위에서 가깝게: 트리가 크고 아치는 화면 밖
    };
    this.pos = this.target.clone().add(this.offsets.follow);
    this.zoom = 1; // 마우스 휠·두 손가락으로 가까이(작게)·멀리(크게)
    this.focus = null; // 포토존에서 사진 찍을 때 잠깐 무대 가운데를 봐요
    this.focusZoom = 0.62; // 그때는 조금 가까이(앞의 큰 나무가 가리지 않게)
  }

  /** 줌: k < 1이면 가까이, k > 1이면 멀리 */
  zoomBy(k) {
    this.zoom = Math.min(CameraRig.ZOOM_MAX, Math.max(CameraRig.ZOOM_MIN, this.zoom * k));
  }

  setView(v, snap = false) {
    this.view = v;
    // 입장 화면(위에서 본 전체 모습)은 안개를 가깝게 해서 먼 숲이 밤하늘색으로 흐려져요
    const fog = this.camera.parent?.fog || this.scene?.fog;
    if (fog) [fog.near, fog.far] = v === 'overview' ? [16, 42] : [34, 78];
    // 입장 화면은 더 어둡고 대비가 강한 밤 분위기
    const mood = this.scene?.userData.mood;
    if (mood) {
      mood.hemi.intensity = v === 'overview' ? 0.95 : 1.4;
      mood.moon.intensity = v === 'overview' ? 1.35 : 1.15;
    }
    if (snap) this.update(1, true);
  }

  update(dt, snap = false) {
    // 캐릭터보다 조금 앞(북쪽)을 봐서 캐릭터가 화면 아래쪽에 오고 앞이 넓게 보여요
    const goal = this.view === 'overview' ? new THREE.Vector3(0, 0, -4.5) : this.focus || this.ahead.copy(this.target).add(this.lead.clone().multiplyScalar(Math.min(1, this.zoom)));
    const k = snap ? 1 : 1 - Math.exp(-dt * 4);
    this.look.lerp(goal, k);
    const off = this.offsets[this.view];
    // 세로 화면에서는 조금 더 멀리서 봐요
    const z = this.focus ? this.focusZoom : this.zoom;
    const far = (this.camera.aspect < 1 ? 1.25 : 1) * (this.view === 'follow' ? z : 1);
    const want = this.look.clone().add(off.clone().multiplyScalar(far));
    this.pos.lerp(want, k);
    this.camera.position.copy(this.pos);
    // 멀리 볼수록 안개도 멀리 밀어서 마을이 흐려지지 않게 해요
    if (this.view === 'follow' && this.scene?.fog) {
      this.scene.fog.near = 34 + Math.max(0, this.zoom - 1) * 22;
      this.scene.fog.far = 78 + Math.max(0, this.zoom - 1) * 30;
    }
    this.camera.lookAt(this.look.x, this.look.y + (this.view === 'overview' ? 0 : 0.8), this.look.z);
  }
}

CameraRig.ZOOM_MIN = 0.5;
CameraRig.ZOOM_MAX = 1.7;

/** 처음 몇 초 프레임을 재서 느리면 가벼운 모드로 바꿔요 */
export class FpsWatch {
  constructor(onSlow) {
    this.onSlow = onSlow;
    this.frames = 0;
    this.time = 0;
    this.done = false;
    this.fps = 60;
  }

  tick(dt) {
    this.frames++;
    this.time += dt;
    if (this.time >= 1) {
      this.fps = this.frames / this.time;
      this.frames = 0;
      this.time = 0;
      this.samples = (this.samples || 0) + 1;
      if (!this.done && this.samples >= 3 && this.samples <= 6 && this.fps < 26) {
        this.done = true;
        this.onSlow(this.fps);
      }
    }
  }
}
