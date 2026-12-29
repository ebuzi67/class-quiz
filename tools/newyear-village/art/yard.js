// 마당 물건과 복실이: 손그림(7-yard.png)
const { cut, board } = require('./painted'); const S = '7-yard.png';
const R = { ice: [18, 90, 350, 170], mat: [380, 95, 390, 150], fire: [835, 30, 255, 272], sheep_0: [70, 318, 240, 262], sheep_1: [475, 318, 205, 262], puff: [800, 340, 300, 225] };
const fit = (name, x, y, w, h, box, s) => ({ name, box, s, make: async (b, q) => { const im = await cut(S, R[name]); return board(b, q, (c) => c.drawImage(im, x, y, w, h)); } });
module.exports = [
  fit('ice', -286, -112, 572, 146, [-290, -116, 290, 38], 1.6), fit('mat', -274, -104, 548, 122, [-278, -108, 278, 22], 1.5),
  fit('fire', -40, -76, 80, 80, [-43, -79, 43, 7], 2.4), fit('sheep_0', -53, -110, 106, 117, [-56, -113, 56, 10], 2.4), fit('sheep_1', -43, -110, 86, 117, [-46, -113, 46, 10], 2), fit('puff', -75, -100, 150, 108, [-78, -103, 78, 11], 1.6),
];
