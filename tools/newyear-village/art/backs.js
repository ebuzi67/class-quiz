// 뒤에서 본 일곱 머리와 모자(12-backs.png, 지피티). 앞얼굴 손그림과 귀, 정수리 높이를 맞추고 머리색도 앞모습에 맞춰요
const { Path2D } = require('@napi-rs/canvas'), { cut, board, jade } = require('./painted'), { tint } = require('./hanbok'), F = '12-backs.png';
// 칸, 가운데 줄, 정수리 줄(원본 칸 안), 배율, 정수리 자리, 빛깔 맞추기
const lift = (a, b, c, k = 0) => (r, g, bl) => { const m = Math.max(r, g, bl), n = Math.min(r, g, bl); if (r - bl > 70 && r > 170) return [r * .985, Math.min(255, g * 1.1), Math.min(255, bl * 1.3)]; if (m - n > 90) return null; const t = .55 + m / 255 * .9; return [r * a * t + k, g * b * t + k, bl * c * t + k].map((v) => Math.min(255, v)); };
const L = [
  { r: [20, 90, 290, 412], cx: 144, top: 13, k: .392, y: -57, f: lift(1.18, 1.2, 1.2, 8) },
  { r: [320, 76, 296, 300], cx: 147, top: 26, k: .392, y: -57, f: lift(1.18, 1.2, 1.2, 8) },
  { r: [622, 96, 300, 290], cx: 147, top: 12, k: .43, y: -58, f: lift(1.02, 1.1, 1.18, 6) },
  { r: [934, 90, 280, 300], cx: 139, top: 12, k: .392, y: -58, f: lift(1.18, 1.2, 1.2, 8) },
  { r: [1230, 98, 296, 290], cx: 147, top: 12, k: .42, y: -58, f: lift(1.14, 1.08, 1.0, 8) },
  { r: [16, 574, 292, 300], cx: 145, top: 10, k: .395, y: -59, f: lift(1.02, 1.05, 1.08, 4), jade: [[40, 180, 50, 50], [184, 172, 70, 56]] },
  { r: [334, 570, 276, 290], cx: 136, top: 12, k: .392, y: -61, f: lift(.83, .845, .85, 0) }];
const back = (i) => async (box, s) => { const q = L[i], c0 = tint(await cut(F, q.r, false, true), q.f), im = q.jade ? await jade(c0, F, q.r, q.jade) : c0; return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; if (q.flip) x.scale(-1, 1); x.drawImage(im, -q.cx * q.k, q.y - q.top * q.k, im.width * q.k, im.height * q.k); }); };
const hat = (r, clip, cx, top, k, y, kx = k, navy) => async (box, s) => { const im = await cut(F, r, false, true); if (navy) { const y = im.getContext('2d'), D = y.getImageData(0, 0, im.width, im.height), d = D.data; for (let j = 199; j < 300; j++) { let l = -1, e = -1; for (let i = 0; i < im.width; i++) { const o = (j * im.width + i) * 4; if (d[o + 3] > 200 && d[o + 2] > d[o] * 1.2 && d[o + 2] > 44) { if (l < 0) l = i; e = i; } } if (l >= 0) for (let i = 0; i < im.width; i++) if (i < l - 5 || i > e + 5) d[(j * im.width + i) * 4 + 3] = 0; } y.putImageData(D, 0, 0); } return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; x.translate(-cx * kx, y - top * k); x.scale(kx, k); x.clip(new Path2D(clip)); x.drawImage(im, 0, 0); }); };
module.exports = [
  ...L.map((q, i) => ({ name: `f${i}_b`, box: i ? [-68, -74, 68, 62] : [-60, -66, 60, 106], s: 2.4, make: back(i) })),
  // 조바위: 아래 금줄까지만 오려 머리 위에 얹어요
  { name: 'h2_b', box: [-68, -80, 68, 32], s: 2.4, make: hat([630, 570, 280, 280], 'M8 -10H272V145C262 160 215 184 139 184C62 184 16 160 8 145Z', 139, 12, .455, -76, .468) },
  { name: 'h3_b', box: [-72, -84, 72, 96], s: 2.4, make: hat([940, 540, 280, 380], 'M136 6L268 110L256 142L258 200L247 238L262 338L240 352L206 356C180 380 100 380 76 356L24 338L36 238L24 200L26 142L14 110Z', 136, 13, .475, -80, .49, true) },
];
