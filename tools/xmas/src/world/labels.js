// 3D 장면 안의 글자: 머리 위 이름표(알약), 가게 간판(나무판)
import * as THREE from 'three';

export const TITLE_FONT = "'Gowun Batang', 'Nanum Myeongjo', serif";
export const BODY_FONT = "'XmasVillageSans', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

// 글꼴 파일이 늦게 도착하면, 그때 간판·이름표 글자를 새 글꼴로 다시 그려요
const redraws = new Set();
if (typeof document !== 'undefined' && document.fonts) {
  Promise.all([
    document.fonts.load(`700 40px 'Gowun Batang'`),
    document.fonts.load(`700 40px 'XmasVillageSans'`),
  ]).then(() => redraws.forEach((f) => f())).catch(() => {});
}

function canvasFor(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

/** 머리 위에 뜨는 알약 이름표. 화면에서 늘 같은 크기로 보이게 sizeAttenuation을 꺼요. */
export function pillLabel(text, { bg = '#D63B33', fg = '#fff', height = 0.034, bold = 700, onTop = true, opacity = 1 } = {}) {
  const px = 44, H = 72;
  const c = canvasFor(8, H);
  const tex = texture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, depthTest: !onTop, transparent: true, opacity });
  const s = new THREE.Sprite(mat);
  s.center.set(0.5, 0);
  s.renderOrder = 10;
  const draw = () => {
    const ctx0 = c.getContext('2d');
    ctx0.font = `${bold} ${px}px ${BODY_FONT}`;
    const W = Math.ceil(ctx0.measureText(text).width) + 52;
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    roundRect(ctx, 2, 2, W - 4, H - 4, (H - 4) / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.font = `${bold} ${px}px ${BODY_FONT}`;
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + 2);
    tex.dispose();
    tex.needsUpdate = true;
    s.scale.set((height * W) / H, height, 1);
  };
  draw();
  redraws.add(draw);
  return s;
}

/** 나무 간판(평면). 가게 지붕 밑, 아치 등에 붙여요. */
export function signBoard(text, { w = 2.4, h = 0.6, bg = '#C9A06A', fg = '#4A2E1C', border = '#6B4129', font = TITLE_FONT, weight = 700 } = {}) {
  const S = 200;
  const W = Math.round(w * S), H = Math.round(h * S);
  const c = canvasFor(W, H);
  const tex = texture(c);
  const draw = () => {
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    roundRect(ctx, 0, 0, W, H, 18);
    ctx.fillStyle = border;
    ctx.fill();
    roundRect(ctx, 10, 10, W - 20, H - 20, 12);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = `${weight} ${Math.round(H * 0.46)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + 4);
    tex.needsUpdate = true;
  };
  draw();
  redraws.add(draw);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  // 조명 대신 살짝 어둡게 해서 밤 분위기에 맞춰요
  mat.color.setScalar(0.82);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

/** 바닥에 깔리는 둥근 빛 번짐(가로등·창문 불빛) */
export function glowTexture() {
  const c = canvasFor(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return texture(c);
}
