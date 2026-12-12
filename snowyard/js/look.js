// 그림 도우미: 평평한 색칠 재질, 남색 테두리, 바닥에 붙인 동그란 그림자
import * as THREE from 'three';
import { COLORS } from './config.js';

export function lambert(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

// 테두리: 같은 모양을 조금 크게, 뒷면만 남색으로 칠하면 가장자리에 선이 생겨요.
const outlineMat = new THREE.MeshBasicMaterial({ color: COLORS.outline, side: THREE.BackSide });
export function addOutline(mesh, grow = 1.06) {
  const line = new THREE.Mesh(mesh.geometry, outlineMat);
  line.scale.setScalar(grow);
  line.userData.isOutline = true;
  mesh.add(line);
  return line;
}

// 바닥에 붙인 반투명 남색 원(진짜 그림자 계산 없이)
const shadowGeo = new THREE.CircleGeometry(1, 24);
const shadowMat = new THREE.MeshBasicMaterial({
  color: COLORS.ink, transparent: true, opacity: COLORS.shadowOpacity, depthWrite: false,
});
export function makeShadow(radius = 1) {
  const m = new THREE.Mesh(shadowGeo, shadowMat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  m.scale.setScalar(radius);
  m.renderOrder = 1;
  return m;
}
