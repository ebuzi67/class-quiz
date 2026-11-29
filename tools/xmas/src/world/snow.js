// 계속 내리는 눈송이. 위치 계산을 그래픽 카드(셰이더)에서 해서 태블릿에서도 가벼워요.
import * as THREE from 'three';

const BOX = { w: 70, h: 26, d: 60 };

export function createSnow(maxCount = 1600) {
  const base = new Float32Array(maxCount * 3);
  const seed = new Float32Array(maxCount);
  for (let i = 0; i < maxCount; i++) {
    base[i * 3] = Math.random() * BOX.w;
    base[i * 3 + 1] = Math.random() * BOX.h;
    base[i * 3 + 2] = Math.random() * BOX.d;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCenter: { value: new THREE.Vector3() },
      uScale: { value: 300 },
      uBox: { value: new THREE.Vector3(BOX.w, BOX.h, BOX.d) },
    },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime, uScale;
      uniform vec3 uCenter, uBox;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float speed = 0.9 + seed * 1.1;
        p.y = mod(p.y - uTime * speed, uBox.y);
        p.x += sin(uTime * 0.6 + seed * 40.0) * 0.8;
        // 카메라가 따라가는 곳을 중심으로 상자를 반복해서 눈이 끝없이 내려요
        vec3 o = uCenter - uBox * 0.5;
        p.x = mod(p.x - o.x, uBox.x) + o.x;
        p.z = mod(p.z - o.z, uBox.z) + o.z;
        p.y += -3.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.06 + seed * 0.07) * uScale / -mv.z;
        vAlpha = 0.55 + seed * 0.45;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * smoothstep(0.5, 0.15, d));
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return {
    object: points,
    setCount(n) {
      geo.setDrawRange(0, Math.min(n, maxCount));
    },
    update(t, center, viewportHeight) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uCenter.value.copy(center);
      mat.uniforms.uScale.value = viewportHeight;
    },
  };
}
