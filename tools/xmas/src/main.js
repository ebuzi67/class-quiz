// 학생 화면(마을). 마일스톤 3: 3D 마을 + 입장 화면 + HUD + 가게 패널.
import * as THREE from 'three';
import './ui/fonts.css';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import './ui/entry.css';
import { LAYOUT, WARPS } from './config/layout.js';
import { createStage, CameraRig, FpsWatch } from './world/stage.js';
import { buildVillage } from './world/village.js';
import { createSnow } from './world/snow.js';
import { Snowman } from './world/character.js';
import { TapToWalk, Walker } from './world/walk.js';
import { Hud } from './ui/hud.js';
import { ShopPanel } from './ui/shop.js';
import { showEntry } from './ui/entry.js';
import { anySheetOpen } from './ui/sheet.js';
import { state, stamp } from './state.js';
import { sfx } from './sound/sfx.js';

const params = new URLSearchParams(location.search);
const ME = { name: params.get('name') || '은은한 눈송이', hat: '#9AA6C8', scarf: '#2F5DA8' };

document.documentElement.dataset.easy = state.settings.easy ? '1' : '0';

const stage = createStage(document.getElementById('scene'));
const { renderer, scene, camera } = stage;
const village = buildVillage(scene, { shadows: !stage.low });
const snow = createSnow(1600);
scene.add(snow.object);

const me = new Snowman({ name: ME.name, hat: ME.hat, scarf: ME.scarf, shadow: !stage.low });
me.setPosition(LAYOUT.spawn.x, LAYOUT.spawn.z);
me.heading = 0; // 처음엔 화면(카메라) 쪽을 봐요
scene.add(me.group);
const walker = new Walker(me, village.colliders);

const rig = new CameraRig(camera, scene);
rig.target.copy(me.group.position);

// ── 가벼운 모드
let light = false;
function setLight(on) {
  light = on;
  snow.setCount(on ? 400 : 1400);
  renderer.shadowMap.enabled = !on && !stage.low;
  stage.moon.castShadow = !on && !stage.low;
  renderer.setPixelRatio(on ? 1 : Math.min(devicePixelRatio || 1, 1.5));
  stage.resize();
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
setLight(stage.low || state.settings.light);

// ── UI
const hud = new Hud({
  me: ME,
  onWarp: (k) => warp(k),
  onEmote: (e) => hud.bubble(e, () => screenOf(me.group, 2.9)),
  onAction: (k) => doAction(k),
  onSettings: (key, on) => {
    if (key === 'sound') sfx.setEnabled(on);
    if (key === 'easy') document.documentElement.dataset.easy = on ? '1' : '0';
    if (key === 'light') setLight(on);
  },
});
const shop = new ShopPanel({ onGoPost: () => warp('post') });

function warp(k) {
  const w = WARPS[k];
  walker.warp(w.x, w.z);
  me.heading = Math.PI; // 북쪽(장소 쪽)을 봐요
  if (k === 'post') me.heading = -Math.PI / 2;
  rig.target.copy(me.group.position);
  sfx.click();
}

function doAction(k) {
  if (k === 'shop') {
    if (stamp('shop')) hud.stampToast('shop');
    shop.open(nearShop()?.id);
  } else if (k === 'gopost') warp('post');
  else if (k === 'post') {
    if (stamp('post')) hud.stampToast('post');
    else hud.toast('✉️', '산타우체국', '포장과 편지 쓰기는 다음 단계(마일스톤 4)에서 열려요');
  } else if (k === 'bell') {
    sfx.bell();
    village.ringBell?.();
    hud.bubble('🔔✨', () => screenOf(new THREE.Vector3(LAYOUT.bell.x, 0, LAYOUT.bell.z), 2.6), 1600);
    if (stamp('bell')) setTimeout(() => hud.stampToast('bell'), 500);
  } else if (k === 'photo') {
    if (stamp('photo')) hud.stampToast('photo');
    else hud.toast('📸', '포토존', '친구들과 사진 찍기는 다음 단계에서 열려요');
  }
}

// 가까이 있는 장소에 따라 하단 버튼이 바뀌어요
const dist = (x, z) => Math.hypot(me.group.position.x - x, me.group.position.z - z);
function nearShop() {
  return LAYOUT.shops.find((s) => dist(s.x, s.z + 3.6) < 3.6);
}
function updateAction() {
  const PO = LAYOUT.postOffice;
  if (nearShop()) hud.setAction('shop', '🧺 선물 고르러 가기');
  else if (dist(PO.x + PO.w / 2 + 1.2, PO.z) < 4) hud.setAction('post', '✉️ 우체국 들어가기', state.basket.length > 0);
  else if (dist(LAYOUT.bell.x, LAYOUT.bell.z) < 3) hud.setAction('bell', '🔔 종 울리기');
  else if (dist(LAYOUT.photo.x + 2.2, LAYOUT.photo.z - 1.6) < 2.6) hud.setAction('photo', '📸 포토존에서 사진 찍기');
  else if (state.basket.length) hud.setAction('gopost', `✉️ 포장하러 가기 · 선물 ${state.basket.length}개`, true);
  else hud.setAction('shop', '🧺 선물 고르러 가기');
}

// 3D 위치 → 화면 좌표
const v3 = new THREE.Vector3();
function screenOf(objOrVec, up = 0) {
  if (objOrVec.isObject3D) objOrVec.getWorldPosition(v3); else v3.copy(objOrVec);
  v3.y += up;
  v3.project(camera);
  if (v3.z > 1) return null;
  const r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
}

// ── 탭해서 걷기
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.5, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }),
);
scene.add(marker);
const tap = new TapToWalk({
  dom: renderer.domElement,
  camera,
  onTarget(x, z) {
    if (anySheetOpen()) return; // 패널이 열려 있으면 걷지 않아요
    hud.closePop();
    const p = walker.goTo(x, z);
    marker.position.set(p.x, 0.05, p.z);
    marker.material.opacity = 0.9;
    marker.scale.setScalar(1);
  },
});

// ── 입장 화면 → 마을
let entered = false;
function enter() {
  entered = true;
  tap.enabled = true;
  rig.setView('follow');
  hud.show();
  if (state.settings.sound) sfx.setEnabled(true);
  if (!state.guideSeen) setTimeout(() => hud.openGuide(true), 900);
}
if (params.has('skip')) {
  rig.setView('follow', true);
  enter();
} else {
  rig.setView('overview', true);
  tap.enabled = false;
  showEntry({ me: ME, onEnter: enter });
}
if (params.get('view') === 'overview') rig.setView('overview', true);

const fpsEl = document.getElementById('fps');
const fps = new FpsWatch(() => {
  if (params.has('quality') || light) return; // 품질을 직접 정했으면 자동으로 바꾸지 않아요
  setLight(true);
  hud.toast('🍃', '가벼운 모드로 바꿨어요', '이 기기에서 더 부드럽게 움직이도록 눈송이를 줄였어요');
});

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  walker.update(dt);
  me.update(dt);
  rig.target.copy(me.group.position);
  rig.update(dt);
  village.update(t);
  if (marker.material.opacity > 0) {
    marker.material.opacity = Math.max(0, marker.material.opacity - dt * 1.4);
    marker.scale.multiplyScalar(1 + dt * 0.6);
  }
  if (entered) updateAction();
  snow.update(t, rig.look, renderer.domElement.height / renderer.getPixelRatio());
  renderer.render(scene, camera);
  fps.tick(dt);
  if (fpsEl) fpsEl.textContent = `${fps.fps.toFixed(0)} fps · ${renderer.info.render.calls} draws`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 테스트용으로 밖에서 볼 수 있게
window.__xmas = { me, walker, rig, renderer, village, scene, hud, shop, state };
