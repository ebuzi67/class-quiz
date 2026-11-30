// 눈사람 캐릭터 한 명: 모양 + 머리 위 이름표 + 걷기(뒤뚱뒤뚱) + 말풍선 자리.
import * as THREE from 'three';
import { flatMat } from './kit.js';
import { snowmanGeometry } from './models.js';
import { pillLabel } from './labels.js';

const geoCache = new Map();
function geoFor(hat, scarf, owner) {
  const key = hat + scarf + owner;
  if (!geoCache.has(key)) geoCache.set(key, snowmanGeometry(hat, scarf, { owner }));
  return geoCache.get(key);
}

export class Snowman {
  constructor({ name, hat, scarf, labelColor = '#D63B33', labelText = '#fff', owner = false, shadow = true, friend = false }) {
    this.group = new THREE.Group();
    this.body = new THREE.Mesh(geoFor(hat, scarf, owner), flatMat);
    this.body.castShadow = shadow;
    this.body.scale.setScalar(1.25);
    this.group.add(this.body);
    if (name) {
      // 내 이름표는 빨갛게 맨 앞에, 친구 이름표는 작은 남색으로(나무 뒤에선 가려져요)
      this.label = friend
        ? pillLabel(name, { bg: '#1B2342', fg: '#fff', height: 0.019, onTop: false, opacity: 0.9 })
        : pillLabel(name, { bg: labelColor, fg: labelText, height: owner ? 0.02 : 0.024 });
      this.label.position.y = 2.65;
      this.group.add(this.label);
    }
    this.heading = 0;
    this.walkPhase = 0;
    this.moving = false;
  }

  setPosition(x, z) {
    this.group.position.set(x, 0, z);
  }

  faceTo(dx, dz) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
    this.targetHeading = Math.atan2(dx, dz);
  }

  update(dt) {
    if (this.targetHeading !== undefined) {
      let d = this.targetHeading - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, dt * 10);
    }
    this.group.rotation.y = this.heading;
    if (this.moving) this.walkPhase += dt * 11;
    else this.walkPhase *= Math.max(0, 1 - dt * 8);
    // 뒤뚱뒤뚱 + 살짝 통통
    this.body.rotation.z = Math.sin(this.walkPhase) * 0.12;
    this.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.1;
  }
}
