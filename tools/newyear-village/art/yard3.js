// 마당의 감나무, 장독, 갈대, 바위, 디딤돌, 눈 자리(14-yard3.png)와 단추에 넣는 손그림(15-icons.png)
const { cut, board } = require('./painted'), { createCanvas } = require('@napi-rs/canvas'), Y = '14-yard3.png', I = '15-icons.png';
// 칸에서 옆 그림이 걸친 데를 지우고(wipe, 시트 좌표) 그림만 꼭 맞게 잘라요
const pick = async (f, [x, y, w, h], wipe = [], keep) => { const im = await cut(f, [x, y, w, h], false, true), q = im.getContext('2d'); wipe.forEach(([a, b, c, d]) => q.clearRect(a - x, b - y, c, d)); if (keep) { q.globalCompositeOperation = 'destination-in'; q.beginPath(); keep.forEach(([a, b], i) => (i ? q.lineTo(a - x, b - y) : q.moveTo(a - x, b - y))); q.closePath(); q.fill(); }
  const d = q.getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); } const o = createCanvas(r - l + 1, b - t + 1); o.getContext('2d').drawImage(im, l, t, o.width, o.height, 0, 0, o.width, o.height); return o; };
const fit = (f, r, x0, y0, w, h, o = {}) => async (box, s) => { const im = await pick(f, r, o.wipe, o.keep), H = h || w * im.height / im.width; return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; x.drawImage(im, x0, y0, w, H); }); };
const ic = (name, r, o) => ({ name, box: [-40, -40, 40, 40], s: 2.4, make: async (box, s) => { const im = await pick(I, r, o && o.wipe), k = 76 / Math.max(im.width, im.height); return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; x.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }); } });
module.exports = [
  { name: 'persimmon', box: [-142, -312, 146, 12], s: 1.6, make: fit(Y, [20, 50, 345, 380], -138, -306, 280, 0, { wipe: [[300, 262, 70, 170]] }) },
  { name: 'jars', box: [-134, -156, 134, 14], s: 1.6, make: fit(Y, [300, 215, 318, 205], -130, -154, 260, 0, { wipe: [[300, 215, 64, 54]] }) },
  { name: 'reed', box: [-70, -128, 78, 8], s: 2, make: fit(Y, [608, 90, 252, 326], -47, -124, 100, 0, { wipe: [[608, 280, 9, 136], [848, 300, 12, 116]] }) },
  { name: 'rock', box: [-66, -84, 66, 12], s: 2, make: fit(Y, [848, 222, 272, 204], -60, -80, 120, 0) },
  ...[50, 228, 406, 584, 763, 942].map((x, k) => ({ name: 'step_' + k, box: [-52, -20, 52, 22], s: 1.8, make: fit(Y, [x, 500, 164, 100], -50, -19, 100, 39) })),
  ...[38, 405, 772].map((x, k) => ({ name: 'drift_' + k, box: [-100, -22, 100, 24], s: 1.7, make: fit(Y, [x, 680, 344, 112], -98, -20, 196, 43) })),
  { name: 'palm', box: [-40, -46, 36, 50], s: 2.2, make: fit(I, [80, 70, 170, 262], -34, -43, 64, 0, { keep: [[70, 60], [250, 60], [250, 200], [204, 230], [166, 264], [146, 278], [70, 250]] }) },
  ic('ic_hand', [80, 70, 170, 262]), ic('ic_clap', [315, 85, 238, 240]), ic('ic_bow', [600, 80, 235, 245]),
  ic('ic_home', [28, 540, 268, 212]), ic('ic_gate', [324, 502, 230, 264]), ic('ic_one', [610, 478, 220, 320]),
];
