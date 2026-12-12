// 카메라: 동글이 뒤쪽(남쪽) 위에서 비스듬히(config CAMERA.angle) 내려다보며 부드럽게 따라가요.
// 동글이보다 조금 앞(북쪽)을 바라봐서 가는 쪽이 넓게 보이고, 화면 위로 나무와 하늘이 살짝 보여요.
// 카메라는 돌아가지 않아서 화면 위쪽은 언제나 북쪽이에요.
import * as THREE from 'three';
import { CAMERA } from './config.js';

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, innerWidth / innerHeight, 0.1, 200);
  const rad = THREE.MathUtils.degToRad(CAMERA.angle);
  const offset = new THREE.Vector3(0, Math.sin(rad) * CAMERA.distance, Math.cos(rad) * CAMERA.distance);
  const focus = new THREE.Vector3();
  const goal = new THREE.Vector3();
  let first = true;

  const look = new THREE.Vector3();
  function follow(x, z, dt) {
    goal.set(x, 0, z);
    if (first) { focus.copy(goal); first = false; }
    else focus.lerp(goal, 1 - Math.exp(-CAMERA.follow * dt));
    camera.position.copy(focus).add(offset);
    look.set(focus.x, CAMERA.lookHeight, focus.z - CAMERA.lookAhead);
    camera.lookAt(look);
  }

  function resize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return { camera, follow, resize };
}
