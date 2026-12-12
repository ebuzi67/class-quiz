// 카메라: 동글이 뒤쪽(남쪽) 위에서 45도로 내려다보며 부드럽게 따라가요.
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

  function follow(x, z, dt) {
    goal.set(x, 0.8, z);
    if (first) { focus.copy(goal); first = false; }
    else focus.lerp(goal, 1 - Math.exp(-CAMERA.follow * dt));
    camera.position.copy(focus).add(offset);
    camera.lookAt(focus);
  }

  function resize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return { camera, follow, resize };
}
