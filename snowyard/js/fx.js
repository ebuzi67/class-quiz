// 반짝 효과: 별이 퍼지며 반짝이고, '+3' 같은 숫자가 톡 튀어 올라요.
// 놀이 데이터와 상관없는 그림 장식이에요. 과녁 맞힘·눈사람 한 층 올림에 써요.
import * as THREE from 'three';
import { COLORS, FONTS } from './config.js';

let starTex = null;
function starTexture() {
  if (starTex) return starTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 11 : 28, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = 5; g.strokeStyle = COLORS.ink; g.stroke();
  g.fillStyle = COLORS.gold; g.fill();
  starTex = new THREE.CanvasTexture(c);
  starTex.colorSpace = THREE.SRGBColorSpace;
  return starTex;
}

function textTexture(text, color) {
  const c = document.createElement('canvas');
  let g = c.getContext('2d');
  g.font = `64px ${FONTS.round}`;
  c.width = Math.max(192, Math.ceil(g.measureText(text).width) + 40); c.height = 80; // 긴 글자는 넓게
  g = c.getContext('2d');
  g.font = `64px ${FONTS.round}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 10; g.strokeStyle = COLORS.ink; g.strokeText(text, c.width / 2, 44);
  g.fillStyle = color; g.fillText(text, c.width / 2, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.aspect = c.width / c.height;
  return tex;
}

export function createFx(scene) {
  const items = [];

  // 별 여러 개가 사방으로 퍼지며 반짝
  function stars(x, y, z, count = 7) {
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), depthTest: false, transparent: true }));
      s.renderOrder = 6;
      s.position.set(x, y, z);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 1.6 + Math.random() * 1.2;
      items.push({
        s, kind: 'star', t: 0, life: 0.9 + Math.random() * 0.3,
        vx: Math.cos(a) * speed, vy: 1.5 + Math.random() * 1.5, vz: Math.sin(a) * speed * 0.6,
        size: 0.35 + Math.random() * 0.25, spin: (Math.random() - 0.5) * 8,
      });
      scene.add(s);
    }
  }

  // 숫자·글자가 톡 커졌다가 떠올라요.
  function pop(text, x, y, z, color = COLORS.gold) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(text, color), depthTest: false, transparent: true }));
    s.renderOrder = 7;
    s.position.set(x, y + 0.3, z + 0.3);
    s.userData.y0 = s.position.y;
    s.scale.set(0.01, 0.01, 1);
    items.push({ s, kind: 'text', t: 0, life: 1.4, w: 0.96 * s.material.map.userData.aspect });
    scene.add(s);
  }

  function update(dt) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.t += dt;
      const k = it.t / it.life;
      if (it.kind === 'star') {
        it.vy -= 4 * dt;
        it.s.position.x += it.vx * dt;
        it.s.position.y += it.vy * dt;
        it.s.position.z += it.vz * dt;
        const tw = 0.75 + Math.abs(Math.sin(it.t * 18)) * 0.25; // 반짝반짝
        const sc = it.size * tw * (k < 0.15 ? k / 0.15 : 1);
        it.s.scale.set(sc, sc, 1);
        it.s.material.rotation += it.spin * dt;
        it.s.material.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      } else {
        // 0~0.2초: 0 → 1.35배로 톡, 0.2~0.35초: 1배로 돌아오기, 그 뒤 천천히 떠올라요.
        const p = it.t < 0.2 ? (it.t / 0.2) * 1.35 : it.t < 0.35 ? 1.35 - ((it.t - 0.2) / 0.15) * 0.35 : 1;
        it.s.scale.set(it.w * p, 0.96 * p, 1);
        it.s.position.y = it.s.userData.y0 + Math.max(0, it.t - 0.1) * 0.9;
        it.s.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      }
      if (it.t >= it.life) {
        scene.remove(it.s);
        if (it.kind === 'text') it.s.material.map.dispose();
        it.s.material.dispose();
        items.splice(i, 1);
      }
    }
  }

  return { stars, pop, update };
}
