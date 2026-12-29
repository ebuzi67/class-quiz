// 세배 물건과 소원 연: 손그림(6-sebae.png). 연은 크림빛으로 두고, 고른 빛깔은 앱에서 입혀요
const { cut, board } = require('./painted'); const S = '6-sebae.png';
const R = { envelope: [80, 50, 170, 245], envelope_open: [355, 30, 170, 285], coin: [600, 60, 230, 225], cushion_r: [25, 385, 275, 140], cushion_n: [300, 385, 275, 140], cushion_g: [578, 385, 270, 140], kite_0: [65, 580, 200, 260], kite_1: [350, 585, 180, 250], reel: [590, 605, 245, 220] };
const fit = (name, x, y, w, h, box, s) => ({ name, box, s, make: async (b, q) => { const im = await cut(S, R[name]); return board(b, q, (c) => c.drawImage(im, x, y, w, h)); } });
module.exports = [
  fit('envelope', -59, -192, 118, 194, [-63, -196, 63, 6], 2.2), fit('envelope_open', -59, -232, 118, 234, [-63, -236, 63, 6], 2.2), fit('coin', -59, -59, 118, 118, [-62, -62, 62, 62], 2),
  ...['r', 'n', 'g'].map((k) => fit('cushion_' + k, -112, -52, 224, 68, [-116, -56, 116, 20], 1.7)),
  fit('kite_0', -68, -62, 136, 200, [-71, -65, 71, 141], 1.8), fit('kite_1', -52, -62, 104, 164, [-55, -65, 55, 105], 1.8), fit('reel', -56, -50, 112, 102, [-59, -53, 59, 55], 1.8),
];
