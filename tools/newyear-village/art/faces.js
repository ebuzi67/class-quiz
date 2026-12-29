// 얼굴: 손그림 머리 일곱(8-faces.png)을 인형 머리 자리에 맞춰요. 눈 감은 얼굴과 활짝 웃는 얼굴은 같은 그림에서 눈과 입만 붓으로 고쳐 그려요
const { createCanvas } = require('@napi-rs/canvas'); const { cut, board } = require('./painted'); const S = '8-faces.png';
// r 오릴 자리, c 얼굴 가운데 x, chin 턱 y, e 두 눈 [x, y], m 입 [x, y], k [가로, 세로 배율], w 지울 넓이(눈 가로, 세로)
const H = [
  { r: [40, 50, 240, 260], c: 160, chin: 296, e: [[118, 219], [202, 219]], m: [160, 262], k: [.525, .47], w: [27, 20] },
  { r: [318, 50, 244, 260], c: 438, chin: 296, e: [[398, 217], [477, 217]], m: [438, 262], k: [.515, .465], w: [26, 20] },
  { r: [584, 60, 262, 250], c: 716, chin: 296, e: [[675, 219], [756, 219]], m: [716, 263], k: [.505, .47], w: [27, 20] },
  { r: [862, 56, 256, 255], c: 992, chin: 299, e: [[952, 211], [1033, 211]], m: [992, 265], k: [.525, .465], w: [29, 18] },
  { r: [28, 362, 262, 250], c: 160, chin: 599, e: [[120, 526], [200, 526]], m: [160, 566], k: [.505, .475], w: [25, 20] },
  { r: [304, 362, 258, 252], c: 437, chin: 602, e: [[398, 507], [475, 507]], m: [437, 562], k: [.525, .46], w: [22, 13], old: 1 },
  { r: [598, 350, 236, 300], c: 712, chin: 600, e: [[674, 493], [749, 493]], m: [713, 556], k: [.54, .455], w: [24, 14], old: 1 },
];
const Z = 2; // 크게 놓고 붓질해요
// 둥근 자리 안을 둘레 살빛으로 메우고 종이결을 얹어요
function heal(x, cx, cy, rx, ry, grain) {
  const X = Math.round((cx - rx) * Z) - 4, Y = Math.round((cy - ry) * Z) - 4, W = Math.round(rx * 2 * Z) + 8, T = Math.round(ry * 2 * Z) + 8, D = x.getImageData(X, Y, W, T), d = D.data, inn = new Uint8Array(W * T), N = W * T;
  for (let j = 0; j < T; j++) for (let i = 0; i < W; i++) { const u = (i + X - cx * Z) / (rx * Z), v = (j + Y - cy * Z) / (ry * Z); if (u * u * u * u + v * v * v * v < 1) inn[j * W + i] = 1; }
  const f = [0, 1, 2].map((c) => { const a = new Float32Array(N); let s = 0, n = 0; for (let q = 0; q < N; q++) { a[q] = d[q * 4 + c]; if (!inn[q]) { s += a[q]; n++; } } for (let q = 0; q < N; q++) if (inn[q]) a[q] = s / n; return a; });
  for (const a of f) for (let k = 0; k < 900; k++) for (let j = 1; j < T - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; if (inn[q]) a[q] += 1.7 * ((a[q - 1] + a[q + 1] + a[q - W] + a[q + W]) / 4 - a[q]); }
  for (let q = 0; q < N; q++) if (inn[q]) { const g = grain[(((q / W) | 0) % 40) * 40 + (q % W) % 40]; for (let c = 0; c < 3; c++) d[q * 4 + c] = Math.max(0, Math.min(255, f[c][q] + g)); d[q * 4 + 3] = 255; }
  x.putImageData(D, X, Y);
}
// 이마의 종이결 40x40(밝기 차이만)
function grainOf(x, cx, cy) { const n = 40, D = x.getImageData(Math.round(cx * Z) - 20, Math.round(cy * Z) - 20, n, n).data, L = new Float32Array(n * n), out = new Float32Array(n * n); for (let i = 0; i < n * n; i++) L[i] = (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / 3; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { s += L[((j + v + n) % n) * n + (i + u + n) % n]; k++; } out[j * n + i] = Math.max(-9, Math.min(9, L[j * n + i] - s / k)); } return out; }
// 붓 한 획: 굵기가 가운데서 굵고 끝에서 가늘어져요
function brush(x, P, w, col, lo = .3) { const n = 40, B = (t) => { const u = 1 - t, [a, b, c, d] = P; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); }, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = B(t), q = B(Math.min(1, t + .01)), o = B(Math.max(0, t - .01)), a = Math.atan2(q[1] - o[1], q[0] - o[0]), h = w / 2 * (lo + (1 - lo) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** .8); L.push([p[0] + Math.sin(a) * h, p[1] - Math.cos(a) * h]); R.unshift([p[0] - Math.sin(a) * h, p[1] + Math.cos(a) * h]); } x.beginPath(); [...L, ...R].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.fillStyle = col; x.fill(); }
// 옥비녀는 초록을 걷어 낼 때 붉어져서 옥빛을 다시 입혀요
const jade = (x, w, h) => { const D = x.getImageData(0, 0, w, h), d = D.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = i / Z + 304, Y = j / Z + 362; if (!((X < 362 && Y > 534 && Y < 566) || (X > 508 && Y > 540 && Y < 566))) continue; const q = (j * w + i) * 4, m = Math.max(d[q], d[q + 1], d[q + 2]); if (X > 356 && X < 512) continue; if (d[q + 3] && (Y < 562)) { const L = (d[q] + d[q + 1] + d[q + 2]) / 3 / 255; if (X < 336 || X > 520 || (Y > 545 && Y < 559)) { d[q] = 255 * L * .62; d[q + 1] = 255 * Math.min(1, L * 1.08); d[q + 2] = 255 * L * .92; } } } x.putImageData(D, 0, 0); };
async function head(i, mood) {
  const h = H[i], im = await cut(S, h.r, false, true), c = createCanvas(h.r[2] * Z, h.r[3] * Z), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); if (i === 5) jade(x, c.width, c.height); const o = (p) => [p[0] - h.r[0], p[1] - h.r[1]];
  if (mood) { const g = grainOf(x, ...o([h.c, h.e[0][1] + (h.old ? -46 : -8)])), ink = '#3B2820';
    if (mood === 'smile') h.e.forEach((e, k) => { const [a, b] = o(e), s = k ? 1 : -1; heal(x, a, b, h.w[0], h.w[1], g); x.save(); x.scale(Z, Z); const w = h.old ? 15 : 18, q = h.old ? 9 : 12; x.globalAlpha = .28; brush(x, [[a - w, b + 6], [a - w * .5, b - q + 3], [a + w * .5, b - q + 3], [a + w, b + 6]], 8, '#C9805F'); x.globalAlpha = 1; brush(x, [[a - w, b + 4], [a - w * .5, b - q], [a + w * .5, b - q], [a + w, b + 4]], h.old ? 3.8 : 5, ink, .35); if (!h.old) { brush(x, [[a + s * w * .82, b], [a + s * w, b - 1], [a + s * (w + 3), b - 3], [a + s * (w + 5), b - 5]], 2, ink, .4); if (i !== 1 && i !== 4) brush(x, [[a + s * w * .97, b + 3], [a + s * (w + 3), b + 2.5], [a + s * (w + 5), b + 1], [a + s * (w + 7), b]], 2, ink, .4); } x.restore(); });
    if (mood === 'big') { const [a, b] = o(h.m); if (i !== 6) heal(x, a, b + 1, h.old ? 32 : 26, h.old ? 11 : 9, g); x.save(); x.scale(Z, Z); const w = i === 6 ? 16 : 20, t = i === 6 ? 14 : 21, y = b - 5 + (i === 6 ? 2 : 0), path = () => { x.beginPath(); x.moveTo(a - w, y); x.quadraticCurveTo(a, y + 6, a + w, y); x.bezierCurveTo(a + w * .95, y + t * .8, a + w * .45, y + t, a, y + t); x.bezierCurveTo(a - w * .45, y + t, a - w * .95, y + t * .8, a - w, y); x.closePath(); }; path(); const G = x.createLinearGradient(0, y, 0, y + t); G.addColorStop(0, '#6E2226'); G.addColorStop(1, '#A33C3C'); x.fillStyle = G; x.fill(); x.save(); x.clip(); x.fillStyle = '#EE9A8E'; x.beginPath(); x.ellipse(a, y + t * 1.02, w * .62, t * .42, 0, 0, 7); x.fill(); x.globalAlpha = .5; x.fillStyle = '#F9C2B5'; x.beginPath(); x.ellipse(a - w * .15, y + t * .84, w * .3, t * .12, 0, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#FFF9EE'; x.beginPath(); x.moveTo(a - w * .86, y - 1); x.quadraticCurveTo(a, y + 6, a + w * .86, y - 1); x.quadraticCurveTo(a + w * .7, y + 7, a, y + 9.5); x.quadraticCurveTo(a - w * .7, y + 7, a - w * .86, y - 1); x.fill(); x.restore(); path(); x.strokeStyle = '#5A2A22'; x.lineWidth = 1.8; x.lineJoin = 'round'; x.stroke(); brush(x, [[a - w - 2, y - 2.5], [a - w, y - 1], [a - w + 1, y], [a - w + 3, y + 1]], 2.6, '#5A2A22', .6); brush(x, [[a + w + 2, y - 2.5], [a + w, y - 1], [a + w - 1, y], [a + w - 3, y + 1]], 2.6, '#5A2A22', .6); x.restore(); } }
  return c;
}
const BOX = [-70, -66, 70, 80];
const at = (i, x) => { const h = H[i]; x.translate(0, 47); x.scale(...h.k); x.translate(-h.c, -h.chin); };
exports.H = H; exports.head = head; exports.brush = brush;
exports.list = H.flatMap((h, i) => [['f', ''], ['s', 'smile'], ['o', 'big']].map(([k, mood]) => ({ name: 'f' + i + '_' + k, box: BOX, s: 2.5, make: async (box, s) => { const c = await head(i, mood); return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; at(i, x); x.drawImage(c, h.r[0], h.r[1], h.r[2], h.r[3]); }); } })));
