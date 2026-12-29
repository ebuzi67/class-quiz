// 놀이마당 조각: 손그림(painted)을 오려서 놀이에 맞는 크기와 자리로 놓아요. 아래 가운데가 (0,0)
const { createCanvas, loadImage } = require('@napi-rs/canvas'); const { cut, board } = require('./painted'), { render } = require('./raster'), P = require('./pieces');
const S1 = '1-props.png', R = { jegi: [30, 20, 260, 290], top: [330, 40, 210, 265], whip: [590, 40, 240, 265], jar: [860, 30, 260, 280], arrow_r: [30, 360, 530, 76], arrow_b: [30, 460, 530, 76], straw: [570, 355, 285, 195], paper: [860, 330, 270, 240], yut_flat: [110, 580, 110, 260], yut_back: [385, 580, 110, 260], plank: [565, 645, 580, 145] };
const S2 = '2-mix.png', R2 = { y_pig: [50, 40, 230, 210], y_dog: [340, 30, 200, 225], y_sheep: [600, 35, 225, 220], y_ox: [865, 30, 250, 230], y_horse: [50, 255, 240, 225], mal_r: [340, 275, 200, 192], mal_b: [615, 275, 200, 192], seal: [890, 275, 205, 195], egg: [50, 490, 230, 125], meat: [330, 485, 225, 130], gim: [605, 485, 220, 130], pa: [880, 490, 220, 130], foot: [50, 635, 230, 190], medal: [390, 620, 95, 222], sign: [585, 630, 260, 205] };
const get = (n) => (R2[n] ? cut(S2, R2[n], n === 'pa') : cut(S1, R[n])); // 그림 한 조각
const put = (x, im, l, t, w) => x.drawImage(im, l, t, w, w * im.height / im.width);
const solo = (n, l, t, w) => async (box, s) => { const im = await get(n); return board(box, s, (x) => put(x, im, l, t, w)); };
// 코드로 그린 조각(얼음, 멍석, 간판)을 함께 쓸 때
const code = async (svg, box, s, print) => loadImage(render(svg, box, s, print));

// 항아리: 뒤(전체)와 앞(입구 안쪽을 뺀 것). 화살은 그 사이로 들어가요
const jar = (front) => async (box, s) => { const im = await get('jar'); return board(box, s, (x) => { x.save(); x.scale(.8, .8); x.translate(-94.7, -239); x.drawImage(im, 0, 0); if (front) { x.globalCompositeOperation = 'destination-out'; for (const [cx, cy, rx, ry, o] of [[94.7, 17.5, 45, 12.6, 56], [19.7, 43.7, 13.6, 4.2, 19], [169.3, 43.7, 13.6, 4.2, 19]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.fillRect(cx - o, cy - 40, o * 2, 40); } } x.restore(); }); };
// 널: 짧게 그려 받은 널을 이어서 길게. 오른쪽 끝은 왼쪽을 뒤집고 천을 쪽빛으로
async function longPlank() {
  const im = await get('plank'), h = im.height, E = 150, M = 245, W = E * 2 + M * 3, c = createCanvas(W, h), x = c.getContext('2d'), flip = (sx, w, dx) => { x.save(); x.translate(dx + w, 0); x.scale(-1, 1); x.drawImage(im, sx, 0, w, h, 0, 0, w, h); x.restore(); };
  x.drawImage(im, 0, 0, E, h, 0, 0, E, h); x.drawImage(im, E, 0, M, h, E, 0, M, h); flip(E, M, E + M); x.drawImage(im, E, 0, M, h, E + M * 2, 0, M, h); flip(0, E, W - E);
  const D = x.getImageData(W - E, 0, E, h), d = D.data; for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [d[i], d[i + 1], d[i + 2]]; if (r > g * 1.55 && r > 60) { d[i] = b * .82; d[i + 1] = g * 1.12 + 10; d[i + 2] = r * .84; } } x.putImageData(D, W - E, 0); return c;
}
const plank = async (box, s) => { const im = await longPlank(); return board(box, s, (x) => put(x, im, -310, -57, 620)); };
// 윷판 종이: 네 귀퉁이 꽃은 그대로, 사이를 늘려요
const paper = async (box, s) => { const im = await get('paper'), w = im.width, h = im.height, a = 76, A = 170, Z = 304; return board(box, s, (x) => { const X = [[0, a, -Z, A], [a, w - 2 * a, -Z + A, 2 * (Z - A)], [w - a, a, Z - A, A]], Y = [[0, a, -Z, A], [a, h - 2 * a, -Z + A, 2 * (Z - A)], [h - a, a, Z - A, A]]; for (const [sx, sw, dx, dw] of X) for (const [sy, sh, dy, dh] of Y) x.drawImage(im, sx, sy, sw, sh, dx - .3, dy - .3, dw + .6, dh + .6); }); };
const at = (x, im, X, Y, w, rot = 0, sx = 1, sy = 1) => { x.save(); x.translate(X, Y); x.rotate(rot); x.scale(sx, sy); x.drawImage(im, -w / 2, -w * im.height / im.width / 2, w, w * im.height / im.width); x.restore(); };
const shadow = (x, X, Y, a, b) => { x.fillStyle = 'rgba(58,36,26,.22)'; x.beginPath(); x.ellipse(X, Y, a, b, 0, 0, 7); x.fill(); };

// 도장 한 개의 붉은 먹을 붓점으로도 써요: 큰 자리(꽃 도장), 작은 자리(점), 이음 붓길
async function yutBoard(box, s) {
  const base = await paper(box, s), x = base.getContext('2d'), seal = await get('seal'), Q = 216 * 1.06, at0 = (i, j) => [i * Q, j * Q], K = '#A93A30';
  x.save(); let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  // 붓으로 그은 길: 굵기가 고르지 않고 군데군데 말라요
  const brush = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.6); for (let i = 0; i <= n; i++) { const t = i / n, w = 2.6 + Math.sin(t * 9 + a[0]) * .7 + rnd() * .9; if (rnd() < .1) continue; x.globalAlpha = .34 + rnd() * .3; x.fillStyle = K; x.beginPath(); x.ellipse(a[0] + (b[0] - a[0]) * t + (rnd() - .5) * 1.3, a[1] + (b[1] - a[1]) * t + (rnd() - .5) * 1.3, w, w * (.7 + rnd() * .5), rnd() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
  const C4 = [at0(1, 1), at0(1, -1), at0(-1, -1), at0(-1, 1)]; for (let i = 0; i < 4; i++) brush(C4[i], C4[(i + 1) % 4]); brush(C4[0], C4[2]); brush(C4[1], C4[3]);
  const N = []; for (let i = 1; i < 5; i++) for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) N.push([C4[a][0] + (C4[b][0] - C4[a][0]) * i / 5, C4[a][1] + (C4[b][1] - C4[a][1]) * i / 5]); for (const c of C4) for (const k of [.66, .33]) N.push([c[0] * k, c[1] * k]);
  const clean = (X, Y, q) => { x.save(); x.beginPath(); x.arc(X, Y, q, 0, 7); x.clip(); x.fillStyle = '#F3E6CC'; x.fillRect(X - q, Y - q, q * 2, q * 2); for (let i = 0; i < 26; i++) { x.globalAlpha = .1; x.fillStyle = rnd() < .5 ? '#FFF8E8' : '#D9C39B'; x.fillRect(X + (rnd() - .5) * q * 2, Y + (rnd() - .5) * q * 2, 5, 1.2); } x.restore(); };
  // 작은 자리: 꽃 도장의 가운데만 오려 붉은 점으로
  for (const [X, Y] of N) { clean(X, Y, 15); x.save(); x.translate(X, Y); x.rotate(rnd() * 6); x.drawImage(seal, 0, 0, seal.width, seal.height, -16, -16, 32, 32); x.restore(); for (let i = 0; i < 70; i++) { const t = rnd() * 6.3, q = Math.sqrt(rnd()) * 8.4; x.globalAlpha = .5; x.fillStyle = K; x.beginPath(); x.ellipse(X + Math.cos(t) * q, Y + Math.sin(t) * q, 1.6 + rnd(), 1.4 + rnd(), rnd() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; }
  for (const [X, Y] of [...C4, [0, 0]]) { clean(X, Y, 31); x.save(); x.translate(X, Y); x.drawImage(seal, -34, -34, 68, 68 * seal.height / seal.width); x.restore(); }
  x.restore(); return base;
}
const center = (n, w, dy = 0) => async (box, s) => { const im = await get(n), h = w * im.height / im.width; return board(box, s, (x) => put(x, im, -w / 2, -h + dy, w)); };
// 간판: 비어 있는 널에 놀이마당을 새겨요
const sign = async (box, s) => { const im = await get('sign'), t = await code('<text x="0" y="0" text-anchor="middle" font-family="Song Myung" font-size="54" stroke="#2A130A" stroke-width="7" stroke-linejoin="round" fill="#2A130A">놀이마당</text><text x="0" y="0" text-anchor="middle" font-family="Song Myung" font-size="54" stroke="#FFF1CF" stroke-width="1.6" fill="#FFF1CF">놀이마당</text>', [-110, -44, 110, 14], 2, false); return board(box, s, (x) => { put(x, im, -118, -188, 236); x.drawImage(t, -62, -92, 124, 32.7); }); };

// 제기 걸이: 같은 기와 틀에서 널을 떼고 제기를 걸어요
const rack = async (box, s) => { const im = await get('sign'), j = await get('jegi'), W = im.width, H = im.height, k = 236 / W, c = createCanvas(W, H), q = c.getContext('2d'); q.drawImage(im, 0, 0); q.clearRect(W * .222, H * .372, W * .548, H * .395); return board(box, s, (x) => { put(x, c, -118, -188, 236); for (const i of [-1, 0, 1]) { x.strokeStyle = '#6B4A2E'; x.lineWidth = 2; x.beginPath(); x.moveTo(i * 38, -120); x.lineTo(i * 38, -98); x.stroke(); at(x, j, i * 38, -72, 50, i * .05); } }); };

module.exports = [
  ...['egg', 'meat', 'gim', 'pa'].map((n) => ({ name: 'g_' + n, make: async (box, s) => { const im = await get(n), w = 84; return board(box, s, (x) => put(x, im, -w / 2, 6 - w * im.height / im.width / 2, w)); }, box: [-44, -22, 44, 34], s: 2.4 })),
  { name: 'y_pig', make: center('y_pig', 130), box: [-70, -122, 70, 4], s: 1.5 }, { name: 'y_dog', make: center('y_dog', 104), box: [-70, -138, 70, 4], s: 1.5 }, { name: 'y_sheep', make: center('y_sheep', 122), box: [-70, -128, 70, 4], s: 1.5 }, { name: 'y_ox', make: center('y_ox', 134), box: [-70, -128, 70, 4], s: 1.5 }, { name: 'y_horse', make: center('y_horse', 130), box: [-70, -124, 70, 4], s: 1.5 },
  { name: 'mal_r', make: center('mal_r', 74, 5), box: [-42, -76, 42, 8], s: 2.2 }, { name: 'mal_b', make: center('mal_b', 74, 5), box: [-42, -76, 42, 8], s: 2.2 },
  { name: 'p_medal', make: async (box, s) => { const im = await get('medal'); return board(box, s, (x) => put(x, im, -30, -90, 60)); }, box: [-36, -94, 36, 114], s: 2 },
  { name: 'p_foot', make: async (box, s) => { const im = await get('foot'); return board(box, s, (x) => put(x, im, -70, -92, 140)); }, box: [-74, -96, 74, 34], s: 1.5 },
  { name: 'foot', make: async (box, s) => { const im = await get('foot'); return board(box, s, (x) => { x.translate(56, -34); x.rotate(-.12); put(x, im, -44, -42, 82); }); }, box: [6, -82, 100, 12], s: 2.4 },
  { name: 'jegi', make: solo('jegi', -60, -105, 114), box: [-64, -110, 60, 24], s: 2 },
  { name: 'top', make: solo('top', -52, -146, 104), box: [-58, -150, 58, 6], s: 1.8 },
  { name: 'whip', make: solo('whip', -92, -262, 254), box: [-100, -270, 168, 20], s: 1.3 },
  { name: 'tuho_back', make: jar(false), box: [-84, -198, 84, 8], s: 1.7 },
  { name: 'tuho_front', make: jar(true), box: [-84, -198, 84, 8], s: 1.7 },
  { name: 'arrow_r', make: solo('arrow_r', -120, -15.5, 240), box: [-126, -20, 126, 20], s: 2 },
  { name: 'arrow_b', make: solo('arrow_b', -120, -15.5, 240), box: [-126, -20, 126, 20], s: 2 },
  { name: 'plank', make: plank, box: [-316, -62, 316, 10], s: 1.6 },
  { name: 'straw', make: solo('straw', -92, -118, 184), box: [-98, -124, 98, 12], s: 1.5 },
  { name: 'yut_flat', make: solo('yut_flat', -26, -110, 52), box: [-32, -114, 32, 114], s: 1.6 },
  { name: 'yut_back', make: solo('yut_back', -25, -111, 50), box: [-32, -114, 32, 114], s: 1.6 },
  { name: 'yutpan', make: yutBoard, box: [-312, -312, 312, 312], s: 1.4 },
  { name: 'p_sign', make: sign, box: [-126, -196, 126, 8], s: 1.5 },
  { name: 'p_jegi', make: rack, box: [-126, -196, 126, 8], s: 1.4 },
  { name: 'p_top', make: async (box, s) => { const ice = await code(P.icePatch(), [-280, -100, 280, 26], 1.4), t = await get('top'), w = await get('whip'); return board(box, s, (x) => { x.drawImage(ice, -188, -68, 376, 85); shadow(x, -30, -30, 26, 6); at(x, t, -30, -66, 54, .1); at(x, w, 84, -38, 92, 1.1); }); }, box: [-190, -110, 190, 22], s: 1.4 },
  { name: 'p_tuho', make: async (box, s) => { const back = await jar(false)([-84, -198, 84, 8], 1.5), front = await jar(true)([-84, -198, 84, 8], 1.5), r = await get('arrow_r'), b = await get('arrow_b'); return board(box, s, (x) => { shadow(x, 0, -2, 64, 9); x.drawImage(back, -70, -165, 140, 171.7); at(x, r, -14, -190, 150, 1.42); at(x, b, 16, -200, 150, 1.68); at(x, r, 50, -176, 130, 1.62); x.drawImage(front, -70, -165, 140, 171.7); at(x, b, 76, -6, 130, .1); }); }, box: [-90, -290, 150, 14], s: 1.4 },
  { name: 'p_neol', make: async (box, s) => { const p = await longPlank(), st = await get('straw'); return board(box, s, (x) => { shadow(x, 0, -4, 70, 10); put(x, st, -50, -66, 100); at(x, p, 0, -62, 390, -.13); }); }, box: [-204, -116, 204, 14], s: 1.4 },
  { name: 'p_yut', make: async (box, s) => { const m = await code(P.strawMat(), [-276, -96, 276, 14], 1.4), pp = await yutBoard([-312, -312, 312, 312], .6), f = await get('yut_flat'), b = await get('yut_back'); return board(box, s, (x) => { x.drawImage(m, -230, -80, 460, 92); x.save(); x.translate(-60, -36); x.transform(1, 0, -.35, .34, 0, 0); x.drawImage(pp, -78, -78, 156, 156); x.restore(); [[f, 70, -40, 1.2], [b, 108, -30, 1.9], [f, 138, -46, 1.4], [f, 96, -52, 2.3]].forEach(([im, X, Y, q]) => at(x, im, X, Y, 14, q)); }); }, box: [-234, -90, 234, 16], s: 1.4 },
];
