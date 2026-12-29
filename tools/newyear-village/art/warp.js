// 손그림 옷을 자세에 맞게 휘어요. 테두리와 무늬도 천을 따라 함께 휘어서, 따로 선을 두르지 않아요
const { createCanvas } = require('@napi-rs/canvas');
// 점들을 부드럽게 잇는 곡선 위의 한 점(t 0~1)
const curve = (P, t) => { const n = P.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i, g = (k) => P[Math.max(0, Math.min(n, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
const tri = (x, im, [a, b, c], [A, B, D]) => {
  const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - a[0], c[1] - a[1]], k = u[0] * v[1] - u[1] * v[0]; if (Math.abs(k) < 1e-6) return; const U = [B[0] - A[0], B[1] - A[1]], V = [D[0] - A[0], D[1] - A[1]], m0 = (U[0] * v[1] - V[0] * u[1]) / k, m2 = (V[0] * u[0] - U[0] * v[0]) / k, m1 = (U[1] * v[1] - V[1] * u[1]) / k, m3 = (V[1] * u[0] - U[1] * v[0]) / k;
  const cx = (A[0] + B[0] + D[0]) / 3, cy = (A[1] + B[1] + D[1]) / 3, out = ([p, q]) => { const l = Math.hypot(p - cx, q - cy) || 1; return [p + (p - cx) / l * .5, q + (q - cy) / l * .5]; };
  x.save(); x.beginPath(); [A, B, D].map(out).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.clip(); x.transform(m0, m1, m2, m3, A[0] - m0 * a[0] - m2 * a[1], A[1] - m1 * a[0] - m3 * a[1]); x.drawImage(im, 0, 0); x.restore();
};
// 띠 휘기: 원본의 두 가장자리(U, L)를 새 두 가장자리(O, I)로. x 는 이미 새 자리 좌표
exports.strip = (x, im, U, L, O, I, n = 48, m = 6) => { const at = (P, Q, t, w) => { const a = curve(P, t), b = curve(Q, t); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(U, L, a / n, b / m)), d = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(O, I, a / n, b / m)); tri(x, im, [s[0], s[1], s[2]], [d[0], d[1], d[2]]); tri(x, im, [s[0], s[2], s[3]], [d[0], d[2], d[3]]); } };
// 엎드린 뒷모습처럼 둥글게 부푼 치마: 가로줄마다 너비를 바꿔 주름이 허리에서 퍼져 나가요. y0~y1 은 원본에서 쓸 줄
exports.dome = (im, y0, y1, box, s, edge) => {
  const D = im.getContext('2d').getImageData(0, 0, im.width, im.height).data, ext = (y) => { let l = -1, r = -1; for (let i = 0; i < im.width; i++) if (D[(y * im.width + i) * 4 + 3] > 120) { if (l < 0) l = i; r = i; } return [l, r]; };
  const c = createCanvas(Math.round((box[2] - box[0]) * s), Math.round((box[3] - box[1]) * s)), x = c.getContext('2d'), top = -75, bot = 0, cx = 38, W = (v) => (v < 0 ? 0 : 55 * Math.pow(1 - Math.pow(1 - Math.min(1, v), 2.6), .52) + 5 * Math.max(0, v - .7) / .3), X = (v) => cx - 7 * (1 - v);
  x.imageSmoothingQuality = 'high'; for (let j = 0; j < c.height; j++) { const y = box[1] + j / s, v = (y - top) / (bot - top); if (v < 0 || v > 1) continue; const q = Math.min(im.height - 1, Math.round(y0 + (y1 - y0) * v)), [l, r] = ext(q); if (l < 0) continue; x.drawImage(im, l, q, r - l + 1, 1, (X(v) - W(v) - box[0]) * s, j, W(v) * 2 * s, 1.6); }
  // 붓으로 두른 테두리: 굵기가 조금씩 달라요
  x.setTransform(s, 0, 0, s, -box[0] * s, -box[1] * s); x.lineCap = 'round'; x.strokeStyle = edge; for (const k of [-1, 1]) for (let i = 0; i < 60; i++) { const a = i / 60, b = (i + 1) / 60; x.lineWidth = 1.5 + Math.sin(i * .37 + k) * .5; x.beginPath(); x.moveTo(X(a) + k * W(a), top + a * (bot - top)); x.lineTo(X(b) + k * W(b), top + b * (bot - top)); x.stroke(); } x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(1) - W(1), bot); x.quadraticCurveTo(X(1), bot + 2.4, X(1) + W(1), bot); x.stroke(); return c;
};
// 천 한 폭과 뒤집은 한 폭을 이어서 가운데 솔기가 있는 넓은 천으로
exports.pair = (im, [l, t, w, h]) => { const c = createCanvas(w * 2, h), x = c.getContext('2d'); x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(im, l, t, w, h, 0, 0, w, h); x.restore(); x.drawImage(im, l, t, w, h, w, 0, w, h); return c; };
