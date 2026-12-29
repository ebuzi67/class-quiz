// 초록 바탕에 그려 받은 손그림(painted/*.png)에서 조각을 오려요. 초록만 걷어 내고 가장자리의 초록 물도 빼요.
const fs = require('fs'), path = require('path'); const { createCanvas, loadImage } = require('@napi-rs/canvas');
const cache = {}, sheet = async (n, leaf) => cache[n + leaf] || (cache[n + leaf] = await (async () => { // leaf: 파처럼 조금 푸른 것은 푸른빛을 남겨요
  const im = await loadImage(fs.readFileSync(path.join(__dirname, 'painted', n))), c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const D = x.getImageData(0, 0, im.width, im.height), d = D.data;
  for (let i = 0; i < d.length; i += 4) {
    let [r, g, b] = [d[i], d[i + 1], d[i + 2]]; const m = Math.max(r, b), e = g - m, a = leaf === 'pine' ? Math.max(0, Math.min(1, 1 - (e - 92) / 120)) : e > 104 ? 0 : Math.max(0, Math.min(1, 1 - (e - 22) / 82)); if (leaf === 'pine') { if (a > 0 && a < 1) { const A = Math.max(.12, a); r = r / A; g = (g - 252 * (1 - A)) / A; b = b / A; } d[i] = Math.max(0, Math.min(255, r)); d[i + 1] = Math.max(0, Math.min(255, g)); d[i + 2] = Math.max(0, Math.min(255, b)); d[i + 3] = a * 255; continue; }
    if (a < .98 && a > 0) { const A = Math.max(.05, a); r = (r - 14 * (1 - A)) / A; g = (g - 246 * (1 - A)) / A; b = (b - 14 * (1 - A)) / A; }
    d[i] = Math.max(0, Math.min(255, r)); d[i + 2] = Math.max(0, Math.min(255, b)); d[i + 1] = Math.max(0, Math.min(255, g, Math.max(d[i], d[i + 2]) * (leaf ? 1.16 : 1.02) + 2)); d[i + 3] = a * 255;
  }
  // 가장자리 세 칸은 초록 기운을 한 번 더 빼요
  const W = im.width, H = im.height, near = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] < 128) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = i + u, Y = j + v; if (X >= 0 && Y >= 0 && X < W && Y < H) near[Y * W + X] = 1; }
  for (let k = 0; k < W * H; k++) if (!leaf && near[k] && d[k * 4 + 3]) { const i = k * 4, m = (d[i] + d[i + 2]) / 2; if (d[i + 1] > m * 1.02) d[i + 1] = m * 1.02; const top = d[i + 1] * 1.32 + 14; if (d[i + 1] > 140 && d[i] > top) d[i] = top; if (d[i + 2] > d[i + 1] * 1.05 + 6) d[i + 2] = d[i + 1] * 1.05 + 6; }
  x.putImageData(D, 0, 0); return c;
})());
// 칸 하나: 그 안에서 그림이 있는 데만 꼭 맞게. ink = [왼쪽, 위, 너비, 높이]
exports.cut = async (n, [x, y, w, h], leaf = false, whole = false) => { // whole: 빈 데를 잘라 내지 않고 칸 그대로
  const s = await sheet(n, leaf), c = createCanvas(w, h), q = c.getContext('2d'); q.drawImage(s, x, y, w, h, 0, 0, w, h); if (whole) return c;
  const d = q.getImageData(0, 0, w, h).data; let l = w, t = h, r = 0, b = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 40) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); }
  const o = createCanvas(r - l + 1, b - t + 1); o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height); return o;
};
// 조각을 box(왼쪽, 위, 오른쪽, 아래)에 배율 s로 그린 판. f(ctx) 는 box 좌표로 그려요
exports.board = ([l, t, r, b], s, f) => { const c = createCanvas(Math.round((r - l) * s), Math.round((b - t) * s)), x = c.getContext('2d'); x.scale(s, s); x.translate(-l, -t); f(x); return c; };
// 걷어 내지 않은 원본 그대로
exports.raw = async (n) => cache['raw' + n] || (cache['raw' + n] = await (async () => { const im = await loadImage(fs.readFileSync(path.join(__dirname, 'painted', n))), c = createCanvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return c; })());
// 옥비녀처럼 푸른 물건은 초록을 걷을 때 빛깔이 빠져요. 그 자리만 원본의 옥색을 되돌려요
exports.jade = async (c, n, [x, y], areas) => { const R = (await exports.raw(n)).getContext('2d'), q = c.getContext('2d'); for (const [l, t, w, h, z] of areas) { const a = R.getImageData(x + l, y + t, w, h).data, D = q.getImageData(l, t, w, h), d = D.data; for (let i = 0; i < d.length; i += 4) if (z ? a[i + 1] - Math.max(a[i], a[i + 2]) < 58 && a[i + 1] > a[i] * 1.1 && a[i] > 66 : a[i + 1] - Math.max(a[i], a[i + 2]) < 105 && a[i + 1] > a[i] * 1.12 && a[i + 2] > a[i] * 1.02 && a[i + 1] > 50) { if (z) { a[i] *= .86; a[i + 2] = Math.min(255, a[i + 2] * 1.1 + 6); } d[i] = a[i]; d[i + 1] = a[i + 1]; d[i + 2] = a[i + 2]; d[i + 3] = 255; } q.putImageData(D, l, t); } return c; };
