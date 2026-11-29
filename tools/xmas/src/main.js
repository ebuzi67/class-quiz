// 학생 화면(마을). 마일스톤 2: 3D 마을 + 탭해서 걷기 + 바로가기.
import * as THREE from 'three';
import './ui/base.css';
import { LAYOUT, WARPS } from './config/layout.js';
import { createStage, CameraRig, FpsWatch } from './world/stage.js';
import { buildVillage } from './world/village.js';
import { createSnow } from './world/snow.js';
import { Snowman } from './world/character.js';
import { TapToWalk, Walker } from './world/walk.js';

const params = new URLSearchParams(location.search);
const app = document.getElementById('scene');
const stage = createStage(app);
const { renderer, scene, camera } = stage;

const village = buildVillage(scene, { shadows: !stage.low });
const snow = createSnow(1600);
snow.setCount(stage.low ? 500 : 1400);
scene.add(snow.object);

const me = new Snowman({ name: params.get('name') || '은은한 눈송이', hat: '#9AA6C8', scarf: '#2F5DA8', shadow: !stage.low });
me.setPosition(LAYOUT.spawn.x, LAYOUT.spawn.z);
me.heading = 0; // 처음엔 화면(카메라) 쪽을 봐요
scene.add(me.group);
const walker = new Walker(me, village.colliders);

const rig = new CameraRig(camera, scene);
if (params.get('view') === 'overview') rig.setView('overview');
rig.target.copy(me.group.position);
rig.update(0, true);

// 탭한 자리에 잠깐 보이는 동그라미
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.35, 0.5, 20).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }),
);
marker.position.y = 0.05;
scene.add(marker);

new TapToWalk({
  dom: renderer.domElement,
  camera,
  onTarget(x, z) {
    const p = walker.goTo(x, z);
    marker.position.set(p.x, 0.05, p.z);
    marker.material.opacity = 0.9;
    marker.scale.setScalar(1);
  },
});

// 임시 바로가기(마일스톤 3에서 HUD로 바뀌어요)
const warpBar = document.getElementById('warps');
for (const [key, w] of Object.entries(WARPS)) {
  const b = document.createElement('button');
  b.textContent = w.label;
  b.onclick = () => { walker.warp(w.x, w.z); rig.target.copy(me.group.position); };
  b.dataset.warp = key;
  warpBar.appendChild(b);
}

const fpsEl = document.getElementById('fps');
const fps = new FpsWatch(() => {
  if (params.has('quality')) return; // 품질을 직접 정했으면 자동으로 바꾸지 않아요
  // 가벼운 모드: 눈송이 줄이고 그림자 끄고 해상도 낮추기
  snow.setCount(400);
  renderer.shadowMap.enabled = false;
  stage.moon.castShadow = false;
  renderer.setPixelRatio(1);
  stage.resize();
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  document.body.dataset.light = '1';
});

const clock = new THREE.Clock();
const center = new THREE.Vector3();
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
  center.copy(rig.look);
  snow.update(t, center, renderer.domElement.height / renderer.getPixelRatio());
  renderer.render(scene, camera);
  fps.tick(dt);
  if (fpsEl) fpsEl.textContent = `${fps.fps.toFixed(0)} fps · ${renderer.info.render.calls} draws`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 테스트용으로 밖에서 볼 수 있게
window.__xmas = { me, walker, rig, renderer, village, scene };
