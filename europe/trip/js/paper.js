// 종이 팝업북 그림 도구: 오린 종이를 겹쳐 붙인 것처럼 그려요. (캔버스 2D, 바깥 파일 없음)
// 좌표: 바닥이 y=0, 위로 갈수록 y가 작아져요. 단위는 '칸'(아이 키가 약 3칸).
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lit = (c, t) => (t >= 0 ? mix(c, '#fff4dc', t) : mix(c, '#2b2440', -t));
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
const lum = (c) => { const [r, g, b] = hex(c); return (r * .3 + g * .59 + b * .11) / 255; };
const SHADOW = '#4b3a55';                       // 그림자는 검정이 아니라 보랏빛 갈색

// 종이결 한 장 (256 x 256, 이어 붙여도 티가 안 나요)
let SHEET = null;
function sheet() {
  if (SHEET) return SHEET;
  const n = 256, c = mk(n, n), x = c.getContext('2d'), r = rng(7), im = x.createImageData(n, n), d = im.data, v = new Float32Array(n * n);
  for (const [step, amp] of [[2, 5], [7, 5], [32, 5]]) {
    const m = Math.ceil(n / step), g = Array.from({ length: m * m }, () => r() * 2 - 1);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / step, w = j / step, a = u | 0, b = w | 0, fu = u - a, fw = w - b, G = (p, q) => g[(q % m) * m + (p % m)];
      v[j * n + i] += amp * ((G(a, b) * (1 - fu) + G(a + 1, b) * fu) * (1 - fw) + (G(a, b + 1) * (1 - fu) + G(a + 1, b + 1) * fu) * fw);
    }
  }
  for (let k = 0; k < 520; k++) {                // 가는 섬유
    let px = r() * n, py = r() * n, a = r() * 6.28; const s = (r() - .55) * 15, len = 6 + r() * 16;
    for (let q = 0; q < len; q++) { a += (r() - .5) * .5; px += Math.cos(a); py += Math.sin(a); v[((py | 0) & 255) * n + ((px | 0) & 255)] += s; }
  }
  for (let i = 0; i < n * n; i++) { const q = 248 + v[i] * .9; d[i * 4] = q + 2; d[i * 4 + 1] = q; d[i * 4 + 2] = q - 4; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return (SHEET = c);
}

// 오린 모양들. 손으로 오린 것처럼 모서리를 아주 조금 흔들어요.
let J = rng(1);
const jit = (a) => (J() - .5) * 2 * a;
const poly = (pts, j = .018) => { const p = new Path2D(); pts.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x + jit(j), y + jit(j))); p.closePath(); return p; };
const box = (x, y, w, h, j = .015) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], j);
const soft = (pts) => { const p = new Path2D(), n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...m(pts[n - 1], pts[0])); for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...m(pts[i], pts[(i + 1) % n])); p.closePath(); return p; };
const round = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); const p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };
const oval = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, 7); return p; };
const arch = (x, y, w, h) => { const p = new Path2D(); p.moveTo(x, y + h); p.lineTo(x, y + w / 2); p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath(); return p; };
const mound = (w, h, n, r, depth = .16) => {      // 둥글둥글한 덤불 모양
  const a = [], k = n * 2; for (let i = 0; i <= k; i++) { const t = Math.PI - Math.PI * i / k, b = i % 2 ? 1 + depth * (.6 + r() * .7) : 1 - depth * .35; a.push([Math.cos(t) * w / 2 * b, -Math.sin(t) * h * b * .92 - .02]); }
  const p = new Path2D(); p.moveTo(-w / 2, 0); p.lineTo(a[0][0], a[0][1]); for (let i = 1; i < a.length - 1; i += 2) p.quadraticCurveTo(a[i][0] * 1.06, a[i][1] * 1.06, a[i + 1] ? a[i + 1][0] : w / 2, a[i + 1] ? a[i + 1][1] : 0); p.lineTo(w / 2, 0); p.closePath(); return p;
};
const crown = (cx, cy, rx, ry, n, r, depth = .2) => { const p = new Path2D(), pt = (t, b) => [cx + Math.cos(t) * rx * b, cy + Math.sin(t) * ry * b], o = r() * 6; p.moveTo(...pt(o, 1)); for (let i = 0; i < n; i++) { const a = o + (i + .5) / n * 6.283, b = o + (i + 1) / n * 6.283; p.quadraticCurveTo(...pt(a, 1 + depth * (1.1 + r() * .7)), ...pt(b, 1 - depth * .1 * r())); } p.closePath(); return p; };

// 종이 한 장을 붙이는 붓. L = 오려 붙인 종이(그림자 + 밝은 모서리 + 어두운 모서리), ink = 인쇄한 무늬
class Paper {
  constructor(c, q) { this.c = c; this.q = q; }
  L(p, col, o = {}) {
    const { c, q } = this, d = o.d ?? 1, e = o.e ?? .035;
    c.save(); c.shadowColor = rgba(SHADOW, o.sa ?? .44); c.shadowBlur = .11 * d * q; c.shadowOffsetX = .05 * d * q; c.shadowOffsetY = .075 * d * q; c.fillStyle = col; c.fill(p); c.restore();
    if (o.g) { const [y0, y1, amt = .14] = o.g, gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, lit(col, amt)); gr.addColorStop(1, lit(col, -amt)); c.fillStyle = gr; c.fill(p); }
    if (o.in) { c.save(); c.clip(p); o.in(this); c.restore(); }
    c.save(); c.clip(p); c.lineJoin = 'round';
    c.lineWidth = e * 1.5; c.strokeStyle = rgba(lit(col, -.6), .5); c.translate(-e * .7, -e * .85); c.stroke(p);
    c.translate(e * 1.4, e * 1.75); c.strokeStyle = rgba(lit(col, .6), .28 + .62 * clamp(lum(col) * 1.5 - .15)); c.stroke(p); c.restore();
    return this;
  }
  ink(p, col, a = 1) { const { c } = this; c.globalAlpha = a; c.fillStyle = col; c.fill(p); c.globalAlpha = 1; return this; }
  line(p, col, w, a = 1) { const { c } = this; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); c.globalAlpha = 1; return this; }
  at(x, y, f, a = 0, sx = 1, sy = sx) { const { c } = this; c.save(); c.translate(x, y); c.rotate(a); c.scale(sx, sy); f(this); c.restore(); return this; }
  way(f, col, w, a = 1) { const p = new Path2D(); f(p); return this.line(p, col, w, a); }
  // 잔무늬: 종이에 찍힌 작은 점과 얼룩
  fleck(x, y, w, h, cols, n, r, s0 = .02, s1 = .07) { for (let i = 0; i < n; i++) { const t = s0 + r() * (s1 - s0); this.ink(oval(x + r() * w, y + r() * h, t * (1 + r()), t, r() * 3), cols[i % cols.length], .35 + r() * .35); } return this; }
}

// 다 그린 것 위에 종이결을 입혀요. 그림이 있는 자리에만 묻어요.
let GRAIN; const fiber = (c, a = .9) => { if (!GRAIN) { const b = sheet(), n = b.width; GRAIN = mk(n, n); const x = GRAIN.getContext('2d'), s = b.getContext('2d').getImageData(0, 0, n, n), d = s.data; for (let i = 0; i < d.length; i += 4) { d[i + 3] = Math.max(0, 255 - d[i + 1]) * 1.25; d[i] = 62; d[i + 1] = 40; d[i + 2] = 48; } x.putImageData(s, 0, 0); } const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.restore(); };

// 흐리게: 필터를 못 쓰는 아이패드에서도 되도록 줄였다가 늘려요.
function blurred(src, px) {
  let c = src, f = 1; const goal = 1 / Math.max(1, px * .8);
  while (f * .5 > goal) { const n = mk(c.width / 2, c.height / 2), x = n.getContext('2d'); x.imageSmoothingQuality = 'medium'; x.drawImage(c, 0, 0, n.width, n.height); c = n; f /= 2; }
  const n = mk(src.width * goal, src.height * goal), x = n.getContext('2d'); x.imageSmoothingQuality = 'medium';
  for (const [dx, dy, a] of [[0, 0, 1], [1, 0, .5], [0, 1, .34], [-1, 0, .25], [0, -1, .2]]) { x.globalAlpha = a; x.drawImage(c, dx * .8, dy * .8, n.width, n.height); }
  const up = mk(src.width / 2, src.height / 2), u = up.getContext('2d'); u.imageSmoothingQuality = 'high'; u.drawImage(n, 0, 0, up.width, up.height); return up;
}
const tinted = (src, col) => { const c = mk(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };

// 굵기가 변하는 길쭉한 종이: 팔, 꼬리, 나뭇가지, 목도리. pts = [[x, y, 반폭], ...]
const tube = (pts, j = 0) => {
  const L = [], R = [], n = pts.length;
  pts.forEach(([x, y, w], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w; L.push([x + nx + jit(j), y + ny + jit(j)]); R.unshift([x - nx + jit(j), y - ny + jit(j)]); });
  const p = new Path2D(), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  p.moveTo(...L[0]); for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...L[i], ...m(L[i], L[i + 1])); p.lineTo(...L[n - 1]);
  const e = pts[n - 1], f = pts[n - 2], a = Math.atan2(e[1] - f[1], e[0] - f[0]); p.arc(e[0], e[1], e[2], a + Math.PI / 2, a - Math.PI / 2, true);
  p.lineTo(...R[0]); for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...R[i], ...m(R[i], R[i + 1])); p.lineTo(...R[n - 1]); { const s = pts[0], t = pts[1], b = Math.atan2(t[1] - s[1], t[0] - s[0]); p.arc(s[0], s[1], s[2], b - Math.PI / 2, b + Math.PI / 2, true); } p.closePath(); return p;
};

// 카드 한 장 찍기: b = [왼쪽, 위, 오른쪽, 아래] 칸, q = 한 칸의 픽셀 수
// haze = [색, 세기] 멀리 있는 조각에 하늘빛을 섞어요. glow = 바닥에서 되비친 빛의 색. foot = 바닥과 이어지는 풀이나 자갈
function print(b, q, draw, o = {}) {
  const pad = Math.ceil(5 + (o.blur || 0) * 2), w = (b[2] - b[0]) * q + pad * 2, h = (b[3] - b[1]) * q + pad * 2;
  const art = mk(w, h), a = art.getContext('2d'); J = rng(o.seed || 5);
  a.setTransform(q, 0, 0, q, pad - b[0] * q, pad - b[1] * q); const R = rng((o.seed || 5) * 31 + 7), PP = new Paper(a, q); draw(PP, R); if (o.foot) o.foot(PP, b, R);
  a.setTransform(1, 0, 0, 1, 0, 0);
  if (o.edge !== false && o.light !== false) {          // 모든 조각이 같은 빛을 받아요: 왼쪽 위는 밝게, 오른쪽 아래는 서늘하게
    a.globalCompositeOperation = 'source-atop'; const gr = a.createLinearGradient(w * .2, 0, w * .8, h); gr.addColorStop(0, 'rgba(255,236,190,.17)'); gr.addColorStop(.5, 'rgba(255,236,190,0)'); gr.addColorStop(1, 'rgba(70,58,110,.17)'); a.fillStyle = gr; a.fillRect(0, 0, w, h);
    if (o.glow) { const g2 = a.createLinearGradient(0, h - pad - Math.min(h * .3, q * 1.3), 0, h - pad); g2.addColorStop(0, rgba(o.glow, 0)); g2.addColorStop(1, rgba(o.glow, .34)); a.fillStyle = g2; a.fillRect(0, 0, w, h); }
    if (o.haze) { a.fillStyle = rgba(o.haze[0], o.haze[1]); a.fillRect(0, 0, w, h); }
    a.globalCompositeOperation = 'source-over';
  }
  const cut = o.shadow === false && o.edge === false ? null : tinted(art, '#3d2c35');
  { const t = mk(w, h), x = t.getContext('2d'); x.drawImage(art, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(sheet(), 'repeat'); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(art, 0, 0); a.clearRect(0, 0, w, h); a.drawImage(t, 0, 0); }
  if (o.edge !== false) { a.globalCompositeOperation = 'destination-over'; const e = Math.max(.7, q / 40); for (const [x, y] of [[e, e * 1.3], [-e * .6, 0], [0, -e * .6], [e, 0], [0, e]]) a.drawImage(cut, x, y); a.globalCompositeOperation = 'source-over'; }
  const s = { img: art, x: b[0] - pad / q, y: b[1] - pad / q, w: w / q, h: h / q, b };
  if (o.blur > .6) s.img = blurred(art, o.blur);
  if (o.shadow !== false) s.sh = blurred(tinted(art, SHADOW), Math.max(3, q * .16 + (o.blur || 0)));
  return s;
}
