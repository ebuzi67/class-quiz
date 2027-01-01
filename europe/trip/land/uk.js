// 영국: 버킹엄 궁전, 빅벤, 타워 브리지, 근위병과 발 맞추기
(() => {
A.palaceBack = [[-16, -9.2, 16, 0], (P, r) => {       // 뒤쪽 지붕과 굴뚝
  for (const [x, w] of [[-12.6, 1.1], [-8.9, 1.3], [-5.4, 1], [5.6, 1], [9, 1.3], [12.5, 1.1]]) { P.L(box(x - w / 2, -8.5, w, 1.6), C.stone2, { g: [-8.5, -7, .1] }); P.L(box(x - w / 2 - .1, -8.55, w + .2, .22), lit(C.stone, .2)); for (let k = 0; k < 3; k++) P.L(box(x - w / 2 + .1 + k * (w - .2) / 3, -8.98, (w - .2) / 3 - .08, .5), C.brick, { d: .6 }); }
  const body = poly([[-15.4, 0], [-15.4, -6.7], [-14.4, -7.9], [14.4, -7.9], [15.4, -6.7], [15.4, 0]]);
  P.L(body, C.slate, { in: () => { for (let y = -7.8, i = 0; y < -5.5; y += .34, i++) for (let x = -15.6 + (i % 2) * .3; x < 15.6; x += .6) { P.L(round(x, y, .57, .42, .17), mix(C.slate, r() < .5 ? C.slate2 : lit(C.slate, .2), r()), { d: .35, e: .02 }); } } });
}];

A.palace = [[-15.6, -7.6, 15.6, 0], (P, r, o) => {     // 가운데 긴 벽
  const X = 15;
  P.L(box(-X, -6.7, 2 * X, 6.7), C.stone, { g: [-6.7, 0, .08], e: .05 });
  P.fleck(-X, -6.6, 2 * X, 6.5, [C.stone2, lit(C.stone, .3), C.stone3], 260, r, .03, .12);
  P.L(box(-X, -1.95, 2 * X, 1.95), lit(C.stone2, .12), { d: .6 }); blocks(P, -X, X, -1.9, 0, r);
  P.L(box(-X - .05, -2.12, 2 * X + .1, .22), lit(C.stone, .3), { d: 1 });
  const xs = [-9.4, -8, -6.6, -5.2, 5.2, 6.6, 8, 9.4];
  for (const [i, x] of xs.entries()) { win(P, x, -4.35, .72, 1.75, i % 2 ? 2 : 1, o.lamp); win(P, x, -5.95, .6, .62, 0, o.lamp); win(P, x, -1.5, .6, 1, 0, o.lamp); }
  for (const x of [-10.15, -8.7, -7.3, -5.9, -4.5, 4.5, 5.9, 7.3, 8.7, 10.15]) pilaster(P, x, -5.15, .32, 2.98);
  cornice(P, -X, X, -6.75); balustrade(P, -X, X, -7.3, .55); for (const x of [-10.3, -7.3, -4.6, 4.6, 7.3, 10.3]) urn(P, x, -7.25);
}];

A.pavilion = [[-3, -9.4, 3, 0], (P, r, o) => {         // 양쪽 끝 건물
  P.L(box(-2.5, -7.2, 5, 7.2), lit(C.stone, .1), { g: [-7.2, 0, .08], e: .05, d: 1.4 }); P.fleck(-2.4, -7, 4.8, 6.9, [C.stone2, C.stone3], 60, r, .03, .1);
  P.L(box(-2.55, -2.05, 5.1, 2.05), lit(C.stone2, .15), { d: .7 }); blocks(P, -2.5, 2.5, -1.95, 0, r); P.L(box(-2.62, -2.22, 5.24, .24), lit(C.stone, .32), { d: 1 });
  win(P, 0, -4.5, 1, 1.9, 1, o.lamp); win(P, 0, -6.2, .8, .7, 0, o.lamp); for (const s of [-1, 1]) { win(P, s * 1.28, -1.5, .5, .9, 0, o.lamp); }
  P.L(arch(-.5, -1.65, 1, 1.65), C.ink, { d: .6 }).ink(arch(-.38, -1.5, .76, 1.5), C.navy);
  for (const s of [-1, 1]) for (const x of [1.15, 1.95]) pilaster(P, s * x, -6.2, .42, 4);
  cornice(P, -2.5, 2.5, -7.25); pediment(P, 0, -7.25, 4.9, 1.5); urn(P, -2.2, -7.5); urn(P, 2.2, -7.5); urn(P, 0, -8.7, .9);
}];

A.portico = [[-4.6, -9.8, 4.6, 0], (P, r, o) => {      // 발코니가 있는 가운데
  P.L(box(-4, -7.35, 8, 7.35), lit(C.stone, .14), { g: [-7.35, 0, .08], e: .05, d: 1.6 }); P.fleck(-3.9, -7.2, 7.8, 7, [C.stone2, C.stone3], 90, r, .03, .1);
  P.L(box(-4.05, -2.2, 8.1, 2.2), lit(C.stone2, .15), { d: .7 }); blocks(P, -4, 4, -2.05, 0, r);
  for (const x of [-2.5, 0, 2.5]) { P.L(arch(x - .78, -2, 1.56, 2), lit(C.stone, .3), { d: .8 }); P.ink(arch(x - .6, -1.8, 1.2, 1.8), '#3c3347'); P.ink(arch(x - .6, -1.8, 1.2, .5), '#54485c', .6); for (let k = -2; k < 3; k++) P.way((p) => { p.moveTo(x + k * .21, 0); p.lineTo(x + k * .21, -1.2 - (k ? 0 : .12)); }, C.gold, .045); P.way((p) => { p.moveTo(x - .55, -.8); p.lineTo(x + .55, -.8); }, C.gold, .05); }
  for (const x of [-2.9, -1.45, 1.45, 2.9]) { win(P, x, -6.55, .62, .72, 0, o.lamp); win(P, x, -4.7, .72, 1.8, x % 2 > 1 || x % 2 < -1 ? 1 : 2, o.lamp); }
  win(P, 0, -6.55, .7, .72, 0, o.lamp); win(P, 0, -4.85, 1, 2, 1, o.lamp);
  for (const x of [-3.62, -2.18, -.78, .78, 2.18, 3.62]) pilaster(P, x, -5.6, .44, 3.25);
  P.L(box(-2.5, -2.6, 5, .22), lit(C.stone, .35), { d: 1.6 }); balustrade(P, -2.4, 2.4, -3.16, .58);       // 발코니
  { const p = new Path2D(); p.moveTo(-1.55, -3.1); p.lineTo(1.55, -3.1); p.lineTo(1.55, -2.1); for (let k = 0; k < 4; k++) { const x = 1.55 - k * .775; p.quadraticCurveTo(x - .39, -1.72, x - .775, -2.1); } p.closePath(); P.L(p, C.brick, { d: 1.2, g: [-3.1, -1.9, .16] }); for (let k = 0; k < 4; k++) P.L(oval(-1.16 + k * .775, -2.02, .07, .09), C.gold, { d: .4 }); P.L(box(-1.58, -3.16, 3.16, .2), C.gold, { d: .6 }); crownMark(P, 0, -2.45, .5); }
  cornice(P, -4, 4, -7.4); pediment(P, 0, -7.4, 7.9, 1.9, true); urn(P, -3.7, -7.7); urn(P, 3.7, -7.7);
}];

A.fence = [[-2.6, -2, 2.6, 0], (P) => {
  for (const y of [-1.45, -.35]) P.L(box(-2.6, y, 5.2, .1, 0), C.ink, { d: .5, e: .02 });
  for (let x = -2.35; x < 2.5; x += .39) { P.L(box(x - .04, -1.62, .08, 1.62, 0), C.ink, { d: .4, e: .018 }); P.L(poly([[x - .1, -1.58], [x, -1.9], [x + .1, -1.58]], 0), C.gold, { d: .4, e: .02 }); }
  P.L(box(-2.6, -.16, 5.2, .16, 0), C.stone2, { d: .5 });
}];

A.memorial = [[-3.6, -7.4, 3.6, 0], (P, r) => {
  const tier = (w, y, h, c) => { P.L(round(-w / 2, y, w, h, .12), c, { d: 1, g: [y, y + h, .1] }); P.L(round(-w / 2 - .1, y - .08, w + .2, .2, .08), lit(C.stone, .45), { d: .8 }); };
  tier(7, -.5, .5, C.stone2); tier(5.4, -1, .5, C.stone);
  for (const s of [-1, 1]) P.at(s * 2.1, -1, () => { P.L(soft([[-.3, 0], [-.14, -.16], [-.2, -.3], [-.52, -.62], [-.5, -.86], [.5, -.86], [.52, -.62], [.2, -.3], [.14, -.16], [.3, 0]]), lit(C.stone, .22), { d: 1 }); P.L(round(-.58, -.96, 1.16, .18, .07), lit(C.stone, .42), { d: .6 }); for (const k of [-.3, 0, .3]) P.way((p) => { p.moveTo(k, -.78); p.lineTo(k * .55, -.42); }, C.stone3, .05, .8); for (let i = 0; i < 7; i++) leafAt(P, (i - 3) * .12, -.95, .6 + r() * .2, -2.6 + i * .35, i % 2 ? C.leaf : C.leaf3); for (const [x, y, c] of [[-.34, -1.14, C.brick], [0, -1.32, C.cream], [.34, -1.14, C.brick], [-.14, -1.06, '#e9b94f'], [.18, -1.02, '#e0a0a0']]) flower(P, x, y, .25, c, c === C.cream ? C.gold : C.cream); });
  P.L(poly([[-1.35, -1], [-1.1, -3.4], [1.1, -3.4], [1.35, -1]]), lit(C.stone, .2), { d: 1.4, g: [-3.4, -1, .12] });
  P.L(arch(-.72, -3.05, 1.44, 2.05), C.stone2, { d: .6 }).ink(arch(-.58, -2.88, 1.16, 1.88), C.stone3);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = Math.PI / 2 + s * (.25 + i * .46); leafAt(P, Math.cos(t) * .36, -1.98 + Math.sin(t) * .44, .34, t + s * 1.15, i % 2 ? C.gold : lit(C.gold, .22)); } crownMark(P, 0, -1.95, .42); P.L(soft([[-.2, -1.4], [0, -1.5], [.2, -1.4], [.3, -1.12], [.1, -1.24], [0, -1.3], [-.1, -1.24], [-.3, -1.12]]), C.brick, { d: .5 });
  P.L(box(-1.35, -3.62, 2.7, .28), lit(C.stone, .45), { d: 1 }); P.L(oval(0, -3.85, .62, .3), C.gold2, { d: .8 }); P.L(oval(0, -3.95, .5, .24), C.gold, { d: .6 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.42 + i * .2; leafAt(P, s * (.2 + i * .03), -5 + i * .13, 2.15 - i * .24, s > 0 ? a : Math.PI - a, i % 2 ? C.gold : lit(C.gold, .2)); }
  P.L(soft([[-.62, -3.98], [-.36, -4.6], [-.34, -5.35], [-.16, -5.6], [.16, -5.6], [.34, -5.35], [.36, -4.6], [.62, -3.98], [0, -3.88]]), lit(C.gold, .34), { d: 1.1 }); for (const s of [-.3, -.1, .12, .3]) P.way((p) => { p.moveTo(s * .6, -4.75); p.quadraticCurveTo(s * .9, -4.4, s * 1.5, -4.05); }, C.gold2, .05, .95); P.L(box(-.36, -4.86, .72, .13), C.gold2, { d: .4 });
  P.L(soft([[.16, -5.45], [.42, -5.75], [.44, -6.5], [.62, -6.55], [.66, -5.7], [.36, -5.1]]), lit(C.gold, .4), { d: .8 }); P.L(soft([[-.18, -5.45], [-.5, -5.1], [-.56, -4.55], [-.38, -4.5], [-.3, -5]]), lit(C.gold, .4), { d: .7 }); P.L(oval(0, -5.86, .26, .3), lit(C.gold, .48), { d: .9 }); P.L(soft([[-.3, -5.8], [-.28, -6.14], [0, -6.26], [.28, -6.14], [.3, -5.8], [0, -6]]), C.gold2, { d: .5 }); for (let i = 0; i < 5; i++) leafAt(P, .54, -6.55, .24, i * 1.25, lit(C.gold, .3));
  for (let k = 0; k < 9; k++) { const x = -3 + k * .75; P.at(x, -.06, () => { flower(P, 0, -.12, .24, k % 2 ? C.brick : lit(C.gold, .2), k % 2 ? C.gold : C.brick2); }); }
}];

A.phone = [[-1, -4.4, 1, 0], (P) => {
  P.L(box(-.82, -3.75, 1.64, 3.75), C.brick, { g: [-3.75, 0, .1], e: .045 }); P.L(soft([[-.95, -3.68], [-.8, -4.15], [0, -4.3], [.8, -4.15], [.95, -3.68]]), C.brick, { d: 1 }); P.L(box(-.92, -3.78, 1.84, .2), lit(C.brick, .12), { d: .8 });
  P.L(box(-.62, -3.52, 1.24, .3), C.cream, { d: .5 }); P.ink(box(-.45, -3.42, .9, .1, 0), C.ink, .8); crownMark(P, 0, -3.98, .28);
  P.L(box(-.62, -3.05, 1.24, 2.55), C.brick2, { d: .5 }); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const x = -.52 + k * .36, y = -2.95 + i * .4; P.ink(box(x, y, .31, .33, 0), k === 1 ? '#b9d5da' : '#94b9c4'); P.ink(poly([[x, y], [x + .31, y], [x, y + .28]], 0), '#e8f2ee', .55); }
  P.L(box(-.9, -.3, 1.8, .3), C.brick2, { d: .6 }); P.L(box(.42, -1.9, .1, .34), C.gold, { d: .4 });
}];

A.cab = [[-2.7, -2.9, 2.7, 0], (P) => {                // 까만 런던 택시
  for (const x of [-1.45, 1.5]) { P.L(oval(x, -.44, .46, .44), '#2a2231', { d: .7 }); P.L(oval(x, -.44, .21, .2), C.stone2, { d: .4 }); }
  P.L(soft([[-2.5, -.45], [-2.52, -1.15], [-1.9, -1.45], [-1.35, -1.55], [-.95, -2.4], [-.5, -2.55], [.9, -2.55], [1.5, -2.35], [1.85, -1.55], [2.4, -1.4], [2.5, -.5], [1.9, -.38], [-1.9, -.38]]), '#403a52', { d: 1.2, g: [-2.5, -.4, .14] });
  const g1 = (p) => { P.L(p, '#2a2231', { d: .3 }); P.at(0, 0, () => 0); }; g1(soft([[-1.05, -1.5], [-.75, -2.22], [-.15, -2.32], [-.1, -1.48]])); g1(soft([[.08, -1.48], [.08, -2.32], [1, -2.3], [1.42, -1.5]])); P.ink(soft([[-.94, -1.55], [-.7, -2.14], [-.22, -2.22], [-.18, -1.54]]), '#9cc5cf'); P.ink(soft([[.16, -1.54], [.16, -2.22], [.95, -2.2], [1.28, -1.56]]), '#9cc5cf'); P.ink(poly([[.3, -2.16], [.62, -2.18], [.3, -1.66]], 0), '#e4f0ec', .7);
  P.L(round(-.42, -2.84, .95, .32, .1), '#f0b93f', { d: .6 }); P.L(oval(-2.36, -.98, .16, .2), '#f6e2a4', { d: .5 }); P.L(box(-2.58, -.62, 5.1, .14), C.stone2, { d: .5 }); P.way((p) => { p.moveTo(0, -1.42); p.lineTo(0, -.66); }, '#2a2231', .05); for (const x of [-.3, .22]) P.ink(box(x, -1.22, .22, .06, 0), C.stone2); P.L(box(-1.1, -1.12, .62, .32), C.cream, { d: .4 }); P.ink(box(-1, -1, .42, .05, 0), C.navy);
}];

A.bus = [[-4.1, -5.6, 4.1, 0], (P) => {                // 빨간 이층 버스
  for (const x of [-2.35, 2.25]) { P.L(oval(x, -.5, .62, .5), C.ink, { d: .8 }); P.L(oval(x, -.5, .28, .23), lit(C.stone2, .2), { d: .5 }); }
  const b = round(-3.9, -5.25, 7.7, 4.7, .55); P.L(b, C.brick, { d: 1.4, e: .055, g: [-5.25, -.5, .1] });
  P.L(box(-3.9, -2.95, 7.7, .34), C.cream, { d: .7 }); P.L(box(-3.9, -.95, 7.7, .2), C.gold, { d: .5 }); P.L(round(-3.7, -5.48, 7.3, .36, .16), lit(C.brick, .22), { d: .8 });
  const pane = (x, y, w, h) => { P.L(round(x - .07, y - .07, w + .14, h + .14, .14), C.brick2, { d: .4 }); P.ink(round(x, y, w, h, .1), '#8fb9c6'); P.ink(poly([[x + .1, y], [x + w * .55, y], [x + .1, y + h * .9]], 0), '#dcebe6', .6); };
  for (let i = 0; i < 6; i++) pane(-3.55 + i * 1.22, -4.75, 1.02, 1.1); for (let i = 1; i < 5; i++) pane(-3.55 + i * 1.22, -2.4, 1.02, 1.05); pane(-3.72, -2.4, 1.05, 1.2);
  const face = (x, y, s, h, k) => { P.L(oval(x, y, .27 * s, .29 * s), k, { d: .4 }); P.ink(soft([[x - .3 * s, y - .02], [x - .24 * s, y - .34 * s], [x + .24 * s, y - .34 * s], [x + .3 * s, y - .02], [x, y - .16 * s]]), h); for (const e of [-.1, .1]) P.ink(oval(x + e * s, y + .04, .032, .042), C.ink); };
  face(-.52, -4.02, 1.05, C.hair, C.skin); face(1.9, -4.02, 1.05, '#d9a548', '#e7b58a'); face(-1.72, -1.78, 1, '#3d3040', '#c98e63'); P.ink(box(-3.5, -3.68, 7, .05, 0), C.brick2, .8);
  P.L(box(2.72, -2.55, .86, 1.75), C.brick2, { d: .6 }); for (const y of [-2.42, -1.62]) P.ink(round(2.82, y, .66, .66, .07), '#8fb9c6'); P.L(oval(-3.72, -1.15, .14, .14), lit(C.gold, .4), { d: .4 }); P.L(box(-.9, -3.5, 1.9, .42), C.navy, { d: .5 }); crownMark(P, 0, -3.27, .24); for (const s of [-.58, .68]) P.ink(box(s - .2, -3.32, .34, .07, 0), C.cream);
}];

A.royal = [[0, 0, 3.4, 2], (P) => {                     // 왕실 깃발 (네 칸)
  const lion = (x, y, s, c) => P.at(x, y, () => { P.ink(soft([[-.3, .02], [-.16, -.1], [.14, -.08], [.26, .06], [.2, .16], [-.24, .16]]), c); P.ink(crown(.27, -.1, .15, .15, 7, rng(3), .3), c); P.ink(box(.36, -.08, .1, .07, 0), c); P.way((p) => { p.moveTo(.2, .02); p.lineTo(.42, .1); }, c, .07); for (const a of [-.24, -.06, .12, .24]) P.ink(box(a - .03, .1, .07, .16, 0), c); P.way((p) => { p.moveTo(-.28, .02); p.quadraticCurveTo(-.5, -.1, -.34, -.24); }, c, .05); }, 0, s);
  P.L(box(0, 0, 3.4, 2, .01), C.brick, { d: .8 }); P.L(box(1.7, 0, 1.7, 1, .005), C.gold, { d: .3, e: .02 }); P.L(box(0, 1, 1.7, 1, .005), C.navy, { d: .3, e: .02 });
  for (const [x, y] of [[.85, .22], [.85, .5], [.85, .78], [2.55, 1.22], [2.55, 1.5], [2.55, 1.78]]) lion(x, y, .62, lit(C.gold, .15)); P.at(2.55, .5, () => { P.line(round(-.58, -.38, 1.16, .76, .04), C.brick, .04); lion(0, 0, 1.15, C.brick); });
  P.at(.85, 1.5, () => { P.way((p) => { p.moveTo(-.22, .36); p.quadraticCurveTo(-.4, -.3, .02, -.34); p.quadraticCurveTo(.3, -.36, .3, -.1); p.lineTo(-.22, .36); }, lit(C.gold, .2), .08); for (const k of [0, .12, .24]) P.way((p) => { p.moveTo(-.1 + k, -.3); p.lineTo(-.12 + k, .28 - k); }, lit(C.gold, .4), .025); });
}];

A.union = [[0, 0, 3.4, 2], (P) => {                     // 유니언 잭
  const W = 3.4, H = 2, { c } = P, k = H / 2; P.L(box(0, 0, W, H, .01), '#2f4373', { d: .8 }); c.save(); c.clip(box(0, 0, W, H, 0));
  P.way((p) => { p.moveTo(0, 0); p.lineTo(W, H); p.moveTo(W, 0); p.lineTo(0, H); }, C.cream, .4);
  const q = (x0, y0, x1, y1, ox, oy) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d * .067, ny = (x1 - x0) / d * .067; P.ink(poly([[x0, y0], [x1, y1], [x1 + ox * nx * 2, y1 + oy * ny * 2], [x0 + ox * nx * 2, y0 + oy * ny * 2]], 0), C.brick); };
  q(0, 0, W / 2, k, 1, 1); q(W / 2, k, W, H, -1, -1); q(W, 0, W / 2, k, 1, 1); q(W / 2, k, 0, H, -1, -1);
  for (const [t, k2] of [[.66, C.cream], [.4, C.brick]]) { P.ink(box(W / 2 - t / 2, 0, t, H, 0), k2); P.ink(box(0, H / 2 - t / 2, W, t, 0), k2); } c.restore();
}];



A.gate = [[-1.9, -3.6, 1.9, 0], (P) => {
  const top = (x) => -2.1 - Math.cos(x / 1.8 * 1.45) * .55;
  for (let x = -1.7; x <= 1.71; x += .34) { P.L(box(x - .045, top(x), .09, -top(x), 0), C.ink, { d: .4, e: .018 }); P.L(poly([[x - .11, top(x) + .04], [x, top(x) - .28], [x + .11, top(x) + .04]], 0), C.gold, { d: .4, e: .02 }); }
  for (const y of [-.3, -1.5]) P.L(box(-1.8, y, 3.6, .11, 0), C.ink, { d: .5, e: .02 });
  for (const s of [-1, 1]) { P.L(oval(s * .9, -.95, .46, .46), C.gold, { d: .7 }); P.ink(oval(s * .9, -.95, .33, .33), C.navy); crownMark(P, s * .9, -.92, .42); }
}];

A.pier = [[-.6, -3.1, .6, 0], (P) => { P.L(box(-.42, -2.2, .84, 2.2), lit(C.stone, .15), { g: [-2.2, 0, .1] }); for (const y of [-.55, -1.1, -1.65]) P.way((p) => { p.moveTo(-.4, y); p.lineTo(.4, y); }, C.stone3, .04); P.L(box(-.55, -2.36, 1.1, .22), lit(C.stone, .35)); P.L(box(-.52, -.24, 1.04, .24), C.stone2, { d: .6 }); P.L(soft([[-.25, -2.36], [-.34, -2.65], [0, -3.02], [.34, -2.65], [.25, -2.36]]), C.gold); P.ink(oval(-.08, -2.72, .09, .14, .4), lit(C.gold, .5)); }];

A.sentry = [[-.95, -3.7, .95, 0], (P) => { P.L(box(-.7, -2.7, 1.4, 2.7), C.navy, { g: [-2.7, 0, .12] }); P.L(arch(-.46, -2.35, .92, 2.35), C.cream, { d: .6 }); P.ink(arch(-.36, -2.22, .72, 2.22), '#3d3348'); P.L(poly([[-.88, -2.66], [0, -3.55], [.88, -2.66]]), C.slate, { d: 1.2 }); P.ink(poly([[-.5, -2.78], [0, -3.3], [.5, -2.78]], 0), lit(C.slate, .2), .6); P.L(oval(0, -3.56, .1, .1), C.gold, { d: .4 }); P.L(box(-.8, -.16, 1.6, .16), C.stone2, { d: .5 }); }];

A.post = [[-.7, -2.5, .7, 0], (P) => { P.L(box(-.48, -2, .96, 1.9), C.brick, { g: [-2, 0, .12] }); P.L(soft([[-.62, -1.92], [-.5, -2.24], [0, -2.4], [.5, -2.24], [.62, -1.92]]), lit(C.brick, .1), { d: .9 }); P.L(box(-.36, -1.66, .72, .16), C.ink, { d: .3 }); P.L(box(-.3, -1.3, .6, .5), C.cream, { d: .5 }); for (const y of [-1.18, -1.06, -.94]) P.way((p) => { p.moveTo(-.2, y); p.lineTo(.2, y); }, C.slate, .035); P.L(box(-.6, -.28, 1.2, .28), C.ink, { d: .6 }); crownMark(P, 0, -.58, .28); }];

A.pole = [[-.2, -3.9, .2, 0], (P) => { P.L(box(-.06, -3.6, .12, 3.6), C.cream, { d: .5, e: .02 }); P.L(oval(0, -3.7, .13, .13), C.gold, { d: .5 }); }];
// 근위병과 음악대
const RED = { top: ['coat', C.brick], hat: ['bear'], chin: 1, pants: C.navy, hs: 'short', belt: C.cream, glove: '#fbf4e4' };
const snare = (P) => { P.L(round(-.42, -.28, .84, .58, .08), C.brick, { d: .8, e: .026 }); for (const y of [-.3, .2]) P.L(round(-.46, y, .92, .13, .05), C.gold, { d: .5, e: .02 }); for (let i = -2; i < 3; i++) P.way((p) => { p.moveTo(i * .16 - .06, -.18); p.lineTo(i * .16 + .06, .2); }, C.cream, .03); P.L(oval(0, -.32, .42, .11), C.cream, { d: .4, e: .018 }); };
HOLD.drum = (P) => P.at(.2, .05, () => snare(P));
HOLD.colour = (P) => { P.L(tube([[-.05, .4, .03], [0, -1.2, .03], [.05, -2.3, .025]]), '#c9a877', { d: .4, e: .014 }); P.at(-1.34, -2.25, () => A.union[1](P), 0, .4); P.L(oval(.05, -2.38, .08, .1), C.gold, { d: .3 }); };
HOLD.horn = (P) => { P.L(tube([[-.1, .02, .035], [.35, -.1, .045], [.55, -.16, .07]]), C.gold, { d: .5, e: .018 }); P.L(soft([[.52, -.24], [.86, -.44], [.94, -.14], [.84, .08], [.55, -.08]]), lit(C.gold, .15), { d: .5, e: .02 }); };
const march = (o) => walker({ ...RED, swing: .46, ...o });
const stork = (v) => [[-.9, -.9, .9, .5], (P) => { P.L(soft([[-.7, 0], [-.3, -.2], [.3, -.16], [.62, -.1], [.3, .12], [-.3, .12]]), '#8e97a8', { d: .7, e: .022 }); P.L(soft([[-.1, -.05], [-.3, -.75], [.1, -.7], [.35, -.05]]), '#b9bfca', { d: .6, e: .022 }); P.L(oval(.62, -.16, .15, .14), '#6f7d93', { d: .4, e: .016 }); P.ink(poly([[.74, -.2], [.9, -.13], [.74, -.1]], 0), C.gold); P.ink(oval(.66, -.19, .025, .03), C.ink); }];

const palace = {
  id: 'palace', name: '버킹엄 궁전', kid: [1.4, 9.1], pose: { kid: { arms: [[-.16, .05], [1.5, 2.25]] }, wing: 1.15, nod: -.14 }, tags: [[-7.3, 4.6, -11], [4.9, 9.9, -11.3], [11.6, 4.8, -6]], stand: [-4, 2.4, 6.6], hello: [-9.9, 4.9, -6.1, -6.4], base: '#c2d095',
  clouds: [[-14, -1.6, .7, 1], [9.5, -2, .55, 0], [17, -.4, .5, 2]],
  far(P, r, half) { for (let i = 0; i < 2; i++) { const a = [], y = -1.1 + i * .6; for (let k = 0; k <= 24; k++) a.push([-half + k / 24 * half * 2, y - Math.abs(Math.sin(k * 1.9 + i)) * .8]); P.ink(soft([[-half - 3, 2], ...a, [half + 3, 2]]), i ? '#a9c3a4' : '#b9cfc4', .9); } },
  ground(G) {
    const { P, r, reg, ring, quad, spot, pt } = G;
    G.lawn('#c2d095', -44, 44, -18, -3); for (const s of [-1, 1]) P.L(ring(s * 33, -11, 14, 6), '#b6c988', { d: .5 });
    P.L(reg([[-60, 6.2], [60, 6.2], [60, 30], [-60, 30]], .2), '#eadfc2', { d: .7, e: .03 });                                 // 앞쪽 산책길
    G.cobble(-44, 44, 6.6, 16, ['#d6c69e', '#f6eed8', '#dcb096', '#cdbb94'], 620);
    P.L(reg([[-60, -3.6], [60, -3.6], [60, 5.8], [-60, 5.8]], .1), '#e0a086', { d: .8, e: .035 });                                // 붉은 길(더 몰)
    spot(340, -46, 46, -3.4, 5.6, (a, b) => P.ink(oval(a, b, .3 + r() * .9, .08 + r() * .16), r() < .5 ? '#e7b29c' : '#cf8b74', .28));
    for (let wx = -46; wx < 46; wx += 2.1) P.ink(quad(wx, -3, 1.1, .15), C.cream, .8);
    P.L(ring(0, 2, 9, 4.1), '#eadfc2', { d: .9, e: .04 }); P.L(ring(0, 2, 7.9, 3.45), '#a9c67f', { d: .7 }); P.L(ring(0, 1.6, 5.2, 2.2), '#dccba9', { d: .8 }); G.water(ring(0, 1.6, 4.6, 1.85), '#8fc0c8', -5, 5, -.5, 3.6);
    P.L(reg([[-20, -13], [20, -13], [20.3, -4.1], [-20.3, -4.1]]), '#ead9bb', { d: .8, e: .04 }); G.paving(-19.5, 19, -12, -4.4, ['#e4cfa9', '#f8ecd2', '#e9c9ad'], 1.65, 1.15);
    G.edge(-30, 30, 6.2, ['#d9c9a4', '#c9b791', '#eadfc2'], 120); G.edge(-21, 21, -4, ['#d9c9a4', '#c9b791'], 40);
    for (const [x, z] of [[-26, 8.5], [25, 9.5], [-19, 13], [20, 13.4]]) { P.L(ring(x, z, 6.5, 2.6, 26, .3), '#b3c784', { d: .5 }); G.lawn('#b3c784', x - 6, x + 6, z - 2, z + 2); }
  },
  set(add, S) {
    add(A.palaceBack, 0, -11.6, { haze: .1 }); add(A.palace, 0, -11, { lampArt: 1, haze: .06 }); for (const x of [-12.7, 12.7]) add(A.pavilion, x, -10.5, { lampArt: 1, haze: .05 }); add(A.portico, 0, -10, { lampArt: 1, haze: .03 });
    add(A.pole, 0, -11.3, { y: 7.75, late: .5, shadow: false }); add(null, 0, -11.25, { y: 7.75, late: .6, h: 3, draw: (g, s) => flagDraw(g, s) });
    for (const [v, x, z, k] of [[0, -24, -13, 1.05], [1, -19.5, -15, .95], [3, -29, -11.6, 1.1], [2, 19.6, -15, 1], [1, 24, -13, 1.1], [0, 29, -11.5, 1]]) add(A.tree(v), x, z, { seed: v * 9 + x, sway: .6, big: k, blur: .2 });
    for (const [v, x, z] of [[0, -16.5, -18], [1, -12.5, -18.4], [2, 15, -18], [0, 18.6, -18.4]]) add(A.house(v), x, z, { blur: .4, seed: v + 3 });
    for (const x of [-16.6, -11.2, -5.3, 5.3, 11.2, 16.6]) add(A.fence, x, -4.2); for (const x of [-19.4, -13.9, -8.45, -2.15, 2.15, 8.45, 13.9, 19.4]) add(A.pier, x, -4.15, { late: .1 }); add(A.gate, 0, -4.2);
    for (const s of [-1, 1]) { add(A.sentry, s * 9.9, -7); const id = s > 0 ? 'guardR' : 'guardL', k = s > 0 ? 2 : 'talk'; add(person({ ...RED, arms: [[-.12, .05], 0] }), s * 9.9, -6.1, { id, seed: 4, late: .2, parts: [{ art: armCard('a', C.brick, SKIN[0], { glove: '#fbf4e4' }), x: .4, y: -2.47, a: (S2) => { const t = S2.fx[k] || 9, u = ease(clamp(t * 3)) * ease(clamp((2.6 - t) * 3)); return -.1 - 2.45 * u; } }] }); }
    for (const [v, x, z, k] of [[0, -23.5, -5, 1], [2, 23.5, -5.2, 1.05], [3, 28.5, 1, 1.1], [1, -28, 2.5, 1.1]]) add(A.tree(v), x, z, { seed: v * 7 + 40 + x, sway: .6, big: k });
    add(A.bush(2), 20.9, -3.4, { seed: 12, sway: .5 }); add(A.bush(3), -20.8, -3.3, { seed: 15, sway: .5 }); add(A.bush(1), 18.9, -4.6, { seed: 17, sway: .5, big: .8 });
    // 행진하는 새 근위병과 음악대: 두 줄이 어긋나게 겹쳐 걸어요
    const P0 = [-27, 27, 1.15]; for (let i = 0; i < 9; i++) { const back = i % 2, f = (.62 - i * .034) % 1, o = i === 0 ? { arms: [[.9, 1.1], [.7, 1.5]], hold: [0, 'colour'] } : i < 3 ? { arms: [[.5, 1.4], [.75, 1.2]], hold: [0, 'drum'] } : i < 5 ? { arms: [[1.1, 1.2], [1.3, .9]], hold: [0, 'horn'] } : {}; add(march({ ...o, skin: SKIN[i % 4] }), 0, back ? -1.9 : -1.05, { walk: [...P0, f], seed: 20 + i, big: .96 }); }
    add(A.memorial, 0, 1.5); for (const [x, z, v] of [[-6, 2.3, 0], [6.1, 2.5, 1], [-4.6, 3.9, 1], [4.7, 4, 0], [-1.7, 4.6, 0], [2, 4.65, 1]]) add(A.bed(v), x, z, { seed: v + x, sway: .4 });
    add(A.lamp(0), -12.3, -3.1); add(A.lamp(1), 14.6, -3.1); add(A.bus, -18.6, 4.3); add(A.cab, 20.5, 4.6); add(A.lamp(1), -21.8, 7.6);
    add(A.phone, 17.4, 6.9, { big: .95 }); add(A.post, 19.5, 7.5); add(A.bush(0), 22.2, 8, { seed: 6, sway: .5 }); add(A.tuft(1), 15.9, 7.2, { seed: 4 });
    // 행진을 구경하는 사람들: 서로 겹쳐 서서 같은 곳을 봐요
    add(group([[person({ v: 'b', top: ['coat', C.plum], hs: 'long', hair: HAIR[2], arms: [[-.15, .1], [1.9, .25]] }), -1.15, 0], [person({ v: 'b', top: ['shirt', '#e6c27a', 'plaid', '#a33c2e'], hair: HAIR[0], skin: SKIN[2], arms: [[-2.5, -.35], [2.5, .35]] }), .35, 0, 1.04], [person({ v: 'b', k: 'c', top: ['shirt', C.teal, 'stripe'], hs: 'pig', hair: HAIR[0], skin: SKIN[2], legs: .02, arms: [[-.2, .1], [1.7, .5]], hold: [0, 'flag'] }), .38, -2.7, .78], [person({ v: 'b', k: 'c', top: ['dress', C.rose, 'dot'], hs: 'pony', hair: HAIR[1], bare: SKIN[0], arms: [[-.1, .1], [.9, 1.3]], hold: [0, 'balloon'] }), 1.55, .04]]), -12.4, 8.2, { seed: 3, sway: .2, late: .2 });
    add(group([[person({ v: 's', top: ['coat', '#6f8fa8'], hs: 'bald', hair: HAIR[4], skin: SKIN[0], beard: HAIR[4], arms: [[.3, .2], [1.5, .1]], scarf: C.brick }), -.1, 0], [person({ v: 'b', top: ['coat', '#b0586a'], hs: 'bun', hair: HAIR[4], arms: [[-.2, .1], [-.05, 0]], hold: [0, 'bag'] }), .95, .05, .96]]), -8.1, 9.4, { seed: 5, sway: .2, late: .25 });
    add(group([[person({ v: 'b', top: ['coat', '#4b6b6f'], hair: HAIR[0], skin: SKIN[1], arms: [[-2.2, -.9], [2.2, .9]], hold: [0, 'camera'], pack: C.gold }), -.9, 0], [person({ v: 's', top: ['dress', '#8fb0a0', 'hem', C.cream], hs: 'bob', hair: HAIR[5], arms: [[.2, .2], [.5, .3]], hat: ['sun', '#ead2a0'], bare: SKIN[0] }), .75, .08, .97, -1]]), 9.4, 8.2, { seed: 7, sway: .2, late: .2 });
    add(A.corgi, 7.5, 9.7, { id: 'corgi', sway: .25, late: .4, flip: -1 });
    // 비둘기에게 모이를 주는 아이
    add(person({ v: 's', k: 'c', top: ['coat', '#83ab5d'], hat: ['beanie', C.brick], hs: 'short', hair: HAIR[3], arms: [[.4, .3], [1.25, .35]], lean: .07 }), 13.9, 9.6, { seed: 9, sway: .2, late: .3, big: .98 }); for (const [x, z, f] of [[15.6, 9.9, -1], [16.5, 9.3, -1], [15.1, 10.7, 1]]) add(A.pigeon, x, z, { id: 'pg' + x, flip: f, late: .4, move: (s, p) => { p.tilt = Math.max(0, Math.sin(s.clock * 1.4 + x * 2)) ** 6 * -.5 * p.flip; } });
    add(stork(), 0, 6, { id: 'fly1', y: 8, late: .6, cast: 0, move: (s, p) => { const t = s.clock * .9; p.x = 11 + Math.sin(t * .5) * 9; p.y = 7.6 + Math.sin(t) * .8; p.flip = Math.cos(t * .5) > 0 ? 1 : -1; p.tilt = Math.sin(t * 6) * .08; } });
    // 앞쪽 모서리의 꽃: 사진틀처럼 장면을 감싸요
    for (const [v, x, z, k] of [[2, -20.5, 12.2, 1.35], [0, -16.6, 13.6, 1.25], [3, 19.6, 12.4, 1.35], [1, 16, 13.8, 1.2], [0, 23, 13.6, 1.2]]) add(A.bush(v), x, z, { blur: .3, seed: v + 30 + x, sway: .5, big: k });
    add(A.bed(1), -12.8, 14, { blur: .3, seed: 8, big: 1.1 }); add(A.tree(1), -25, 11.5, { blur: .34, seed: 61, sway: .6 });
  },
  over(g, s, i) { if (i === 0 && s.fx[0]) { const k = ease(clamp(s.fx[0] / 1.8)); if (!s.lampB) { const keep = s.still; s.still = true; s.lampB = s.band(s.pieces.filter((p) => !p.mover && p.z <= s.bakes.bands[0].z).sort((a, b) => a.z - b.z), 1); s.still = keep; } const w = s.S * 16 * s.dpr * k; g.save(); g.beginPath(); g.rect(s.cx * s.dpr - w, 0, w * 2, s.h * s.dpr); g.clip(); g.drawImage(s.lampB.c, s.lampB.x0, s.lampB.y0); g.restore(); } },
};
// 바람에 나부끼는 깃발. 이야기를 열면 영국 국기로 바뀌어요
let FL = null;
const flagDraw = (g, s) => {
  if (!FL || FL.q !== s.q0) FL = { q: s.q0, f: [A.royal, A.union].map((a) => print(a[0], s.q0, a[1], { shadow: false, edge: false })) }; const t = s.clock, n = 14, len = 3.5, sw = s.fx[1]; let f = s.found[1] ? 1 : 0, drop = 0; if (sw) { const h = clamp(sw / 2.2); drop = Math.sin(h * Math.PI) ** .8; f = h > .5 ? 1 : 0; }
  const q = FL.f[f].img, wv = (u) => Math.sin(t * 3.2 - u * 5.5) * .17 * u; for (let i = 0; i < n; i++) { const u = i / n; g.save(); g.transform(1, (wv(u + 1 / n) - wv(u)) * n / len, 0, 1, .07 + u * len, -3.5 + wv(u) + drop * 2.2); g.drawImage(q, q.width * u, 0, q.width / n + .5, q.height, 0, 0, len / n + .03, 2.1); const sh = Math.cos(t * 3.2 - u * 5.5); g.fillStyle = sh > 0 ? `rgba(255,244,220,${sh * .2})` : `rgba(43,36,64,${-sh * .24})`; g.fillRect(0, .05, len / n + .03, 2); g.restore(); }
};
const flag = (P, w, h) => P.at(0, 0, () => A.union[1](P), 0, w / 3.4, h / 2);

// ── 빅벤 ──────────────────────────────────────────────────────────────
const HONEY = '#e5cb94';
const gothic = (P, x, y, w, h, lamp, S = HONEY) => { const p = (k) => { const q = new Path2D(); q.moveTo(x - w / 2 * k, y + h); q.lineTo(x - w / 2 * k, y + w * .5); q.quadraticCurveTo(x - w * .4 * k, y + w * .12, x, y - w * .32 * k); q.quadraticCurveTo(x + w * .4 * k, y + w * .12, x + w / 2 * k, y + w * .5); q.lineTo(x + w / 2 * k, y + h); q.closePath(); return q; }; P.L(p(1.34), lit(S, .3), { d: .5, e: .02 }); P.ink(p(1), lamp ? '#ffc658' : '#54728a'); P.ink(poly([[x - w / 2, y + w * .5], [x + w / 2, y + w * .5], [x - w / 2, y + h * .8]], 0), lamp ? '#ffe29a' : '#8fb3c2', .6); P.way((q) => { q.moveTo(x, y); q.lineTo(x, y + h); q.moveTo(x - w / 2, y + h * .5); q.lineTo(x + w / 2, y + h * .5); }, lit(S, .35), .04); };
const pinnacle = (P, x, y, s, S = HONEY) => P.at(x, y, () => { P.L(box(-.16, -.9, .32, .95), lit(S, .05), { d: .5, e: .02 }); P.L(poly([[-.22, -.86], [0, -1.9], [.22, -.86]]), lit(S, -.1), { d: .5, e: .02 }); P.L(oval(0, -1.92, .08, .1), C.gold, { d: .3, e: .012 }); }, 0, s);
const parliament = [[-10.6, -9.6, 10.6, 0], (P, r, o) => {
  P.L(poly([[-10.2, -5.1], [-9.7, -6.2], [9.7, -6.2], [10.2, -5.1]]), C.slate, { d: 1, in: () => tiles(P, -10.4, -6.2, 21, 1.1, C.slate, r, .5, .3) });
  for (const x of [-6.6, 2.4, 7]) { P.L(box(x - .5, -7.9, 1, 2), lit(HONEY, -.05), { d: .8 }); gothic(P, x, -7.5, .42, .8, o.lamp); P.L(poly([[x - .62, -7.9], [x, -9.4], [x + .62, -7.9]]), C.slate2, { d: .6 }); P.L(oval(x, -9.42, .08, .1), C.gold, { d: .3 }); }
  P.L(box(-10.2, -5.2, 20.4, 5.2), HONEY, { d: 1.3, g: [-5.2, 0, .12], e: .045 }); P.fleck(-10, -5, 20, 4.9, [lit(HONEY, -.14), lit(HONEY, .25)], 150, r, .03, .1);
  for (const y of [-3.55, -1.8]) P.L(box(-10.25, y, 20.5, .16), lit(HONEY, .28), { d: .6 }); P.L(box(-10.3, -5.34, 20.6, .24), lit(HONEY, .3), { d: .9 }); for (let x = -10.1; x < 10.1; x += .42) P.L(box(x, -5.58, .26, .26, .008), lit(HONEY, .18), { d: .3, e: .014 });
  for (let i = 0; i < 11; i++) { const x = -9.25 + i * 1.85; for (const d of [-.36, .36]) { gothic(P, x + d, -4.85, .44, 1.1, o.lamp); gothic(P, x + d, -3.15, .44, 1.1, o.lamp); } P.L(arch(x - .3, -1.35, .6, 1.35), lit(HONEY, .2), { d: .5, e: .02 }).ink(arch(x - .21, -1.22, .42, 1.22), '#5c5168'); }
  for (let i = 0; i < 12; i++) { const x = -10.18 + i * 1.85; P.L(box(x - .17, -5.5, .34, 5.5), lit(HONEY, .14), { d: .9, e: .026 }); P.L(box(x - .24, -2, .48, 2), lit(HONEY, .06), { d: .6, e: .022 }); pinnacle(P, x, -5.4, .72); }
}];
const victoria = [[-2.5, -13, 2.5, 0], (P, r, o) => { P.L(box(-1.9, -9.6, 3.8, 9.6), lit(HONEY, .04), { d: 1.4, g: [-9.6, 0, .12], e: .045 }); P.fleck(-1.8, -9.4, 3.6, 9.2, [lit(HONEY, -.14), lit(HONEY, .25)], 50, r, .03, .1); for (const y of [-9, -6.6, -4.2]) { for (const x of [-.72, 0, .72]) gothic(P, x, y, .5, 1.6, o.lamp); P.L(box(-1.95, y + 1.85, 3.9, .18), lit(HONEY, .3), { d: .6 }); } P.L(arch(-.8, -2, 1.6, 2), lit(HONEY, .25), { d: .8 }).ink(arch(-.6, -1.78, 1.2, 1.78), '#5c5168'); P.L(box(-2, -9.9, 4, .36), lit(HONEY, .3), { d: 1 }); for (let x = -1.9; x < 1.8; x += .44) P.L(box(x, -10.2, .28, .32), lit(HONEY, .2), { d: .4, e: .016 }); for (const x of [-1.85, 1.85]) { P.L(box(x - .3, -10.6, .6, 10.6), lit(HONEY, .12), { d: 1 }); pinnacle(P, x, -10.5, 1.15); } P.L(tube([[0, -10, .05], [0, -12.6, .04]]), C.cream, { d: .4, e: .014 }); P.at(.05, -12.5, () => A.union[1](P), 0, .42); }];
const clockTower = [[-2.9, -15.6, 2.9, 0], (P, r, o) => {
  const S = lit(HONEY, .05); P.L(box(-1.9, -9, 3.8, 9), S, { d: 1.5, g: [-9, 0, .1], e: .05 }); P.fleck(-1.8, -8.8, 3.6, 8.7, [lit(S, -.12), lit(S, .25)], 70, r, .03, .1); P.L(box(-2.1, -1.5, 4.2, 1.5), lit(S, -.06), { d: .8, in: () => bricks(P, -2.1, -1.45, 4.2, 1.45, lit(S, -.06), r, .9, .36) });
  for (const x of [-1.8, -1.08, -.36, .36, 1.08, 1.8]) P.L(box(x - .1, -8.9, .2, 7.4), lit(S, .24), { d: .6, e: .022 }); for (let i = 0; i < 4; i++) for (const x of [-1.44, -.72, 0, .72, 1.44]) { P.ink(round(x - .15, -8.4 + i * 1.72, .3, 1.05, .14), o.lamp ? '#ffc658' : '#6a7f8c'); P.ink(box(x - .2, -7.2 + i * 1.72, .4, .1, 0), lit(S, -.2), .8); }
  P.L(box(-2.3, -9.35, 4.6, .42), lit(S, .28), { d: 1.2 }); P.L(box(-2.15, -12.3, 4.3, 3), lit(S, .1), { d: 1.3, g: [-12.3, -9.3, .1], e: .045 }); for (const x of [-2.1, 2.1]) P.L(box(x - .2, -12.5, .4, 3.2), lit(S, .26), { d: .8 });
  for (let k = 0; k < 4; k++) P.at([-1.62, 1.62, -1.62, 1.62][k], [-12, -12, -9.65, -9.65][k], () => leafAt(P, -.2, .05, .45, -.4, C.gold)); P.L(oval(0, -10.8, 1.42, 1.3), C.gold, { d: 1, e: .03 }); P.L(oval(0, -10.8, 1.22, 1.12), '#2f5570', { d: .5 }); P.L(oval(0, -10.8, 1.08, .98), '#fbf3dd', { d: .4 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.way((p) => { p.moveTo(Math.sin(a) * .8, -10.8 - Math.cos(a) * .73); p.lineTo(Math.sin(a) * .98, -10.8 - Math.cos(a) * .89); }, '#2f5570', i % 3 ? .05 : .1); } for (let i = 0; i < 12; i++) P.ink(oval(Math.sin(i * .5236) * .45, -10.8 - Math.cos(i * .5236) * .41, .05, .05), C.gold, .8);
  P.L(box(-2.45, -12.72, 4.9, .44), lit(S, .32), { d: 1.1 }); P.L(box(-1.95, -13.9, 3.9, 1.25), lit(S, .06), { d: 1 }); P.ink(box(-1.7, -13.72, 3.4, 1.02, 0), '#4c4258'); for (const x of [-1.72, -.86, 0, .86, 1.72]) P.L(box(x - .11, -13.8, .22, 1.15), lit(S, .28), { d: .6, e: .022 });
}];
const towerRoof = [[-2.6, -3.3, 2.6, .1], (P, r) => { P.L(box(-2.2, -.16, 4.4, .24), lit(HONEY, .32), { d: .9 }); P.L(poly([[-2.1, -.1], [-.72, -1.55], [.72, -1.55], [2.1, -.1]]), C.slate, { d: 1, in: () => { tiles(P, -2.2, -1.5, 4.4, 1.4, C.slate, r, .36, .26); for (const x of [-1, 0, 1]) P.L(poly([[x - .2, -.35], [x, -.75], [x + .2, -.35]]), C.gold, { d: .4, e: .016 }); } }); P.L(box(-.62, -2, 1.24, .5), C.gold, { d: .7 }); for (const x of [-.4, 0, .4]) P.ink(round(x - .12, -1.92, .24, .38, .1), '#ffe7a6'); P.L(poly([[-.78, -1.96], [0, -3.1], [.78, -1.96]]), C.slate2, { d: .8 }); P.L(oval(0, -3.12, .11, .13), C.gold, { d: .4 }); for (const s of [-2, 2]) pinnacle(P, s, 0, .7); }];
const bellArt = [[-.8, -.2, .8, 1.15], (P) => { P.L(soft([[-.16, 0], [-.3, .3], [-.42, .72], [-.62, .92], [.62, .92], [.42, .72], [.3, .3], [.16, 0]]), C.gold, { d: .8, e: .026, g: [0, 1, .2] }); P.L(oval(0, .98, .12, .12), C.gold2, { d: .4, e: .016 }); }];
const wbridge = [[-8, -3.9, 8, .3], (P, r) => { const g = '#7fa48a'; P.L((() => { const p = new Path2D(); p.moveTo(-8, -2.9); p.lineTo(8, -2.9); p.lineTo(8, .2); for (let k = 0; k < 3; k++) { const x = 7.2 - k * 5.1; p.lineTo(x, .2); p.bezierCurveTo(x - .3, -2.6, x - 4, -2.6, x - 4.3, .2); } p.lineTo(-8, .2); p.closePath(); return p; })(), g, { d: 1.2, e: .045, g: [-2.9, 0, .12] }); for (let x = -7.8; x < 8; x += .42) P.L(arch(x, -3.5, .24, .55), lit(g, .2), { d: .3, e: .014 }); P.L(box(-8, -3.62, 16, .16), lit(g, .35), { d: .6 }); P.L(box(-8, -2.98, 16, .2), C.gold, { d: .5 }); for (let k = 0; k < 4; k++) { const x = 7.6 - k * 5.1; P.L(box(x - .42, -2.9, .84, 3.1), lit(C.stone2, -.05), { d: .8 }); P.L(box(x - .52, -3.66, 1.04, .8), lit(C.stone2, .1), { d: .6 }); wake(P, x - .55, x + .55, .1, r, C.water, .18); } }];
const K = .79;                                         // 시계탑 크기
const bigben = {
  id: 'bigben', name: '빅벤', kid: [2.4, 9.3], pose: { kid: { v: 's', arms: [[.4, .3], [2.35, .15]], nod: -.3, mouth: 'o' }, nod: -.5, off: -2.7 }, tags: [[4.4, 10.6, -7], [10.2, 12.3, -7], [-7.6, 6.6, -8]], stand: [4.4, 6.5, -4], hello: [-12.9, 4.9, 8.2, -9.2], base: '#bcd0a0', clouds: [[-12, -1.4, .8, 0], [-2.5, -2.8, .55, 2], [17, -1.6, .7, 1]], haze: '#c8dadb',
  far(P, r, half) { skyline(P, half, ['#a9bcc4', '#b9c6c6', '#9fb3bd'], 5, 1.8); },
  ground(G) { const { P, reg, half } = G;
    G.lawn('#bcd0a0', -44, 44, -18, -7); P.L(reg([[-60, -10.5], [60, -10.5], [60, -2], [-60, -2]]), '#e2d2ae', { d: .6 }); G.paving(-40, 40, -9, -4, ['#d6c296', '#f1e4c6'], 1.6, 1.1, .5);
    G.water(reg([[10.6, -11], [60, -11], [60, -2], [60, 6.2], [-60, 6.2], [-60, -3.3], [10, -3.3]], .06), '#7fb3bd', -46, 46, -10.6, 6);
    P.L(reg([[-60, 5.5], [60, 5.5], [60, 30], [-60, 30]], .06), '#e6d9ba', { d: 1, e: .045 }); G.paving(-44, 44, 6, 16, ['#d8c8a2', '#f4ead2', '#e3cdb0'], 1.9, 1.25, .62); for (const x of [-21, 21.5]) { P.L(G.ring(x, 11.5, 6, 2.6, 26, .3), '#b3c784', { d: .5 }); G.lawn('#b3c784', x - 5, x + 5, 10, 13.6); } G.edge(-25, -15, 9.6, ['#d9c9a4', '#c9b791'], 24); G.edge(15, 26, 9.6, ['#d9c9a4', '#c9b791'], 24); },
  cuts: [-6.95],
  set(add) {
    for (const [v, x, z, k] of [[1, -24, -13, 1], [0, 15, -12.4, .9], [3, 19, -13, 1], [2, 24.5, -12, 1.05], [0, -28, -12, 1]]) add(A.tree(v), x, z, { seed: v * 9 + x, sway: .6, big: k, blur: .2 });
    add(victoria, -17.4, -8.4, { lampArt: 1, haze: .08 }); add(parliament, -6, -8, { lampArt: 1, haze: .06 }); add(clockTower, 7.3, -7, { lampArt: 1, haze: .02, big: K });
    // 종, 시곗바늘, 지붕
    add(bellArt, 7.3, -6.98, { id: 'bell', y: 13.7 * K, late: .5, shadow: false, big: .95 * K, move: (s, p) => { const t = s.fx[0]; p.tilt = t && t < 5 ? Math.sin(t * 4.2) * .5 * Math.exp(-t * .4) : 0; } });
    add(null, 7.3, -6.97, { y: 10.8 * K, late: .5, h: 2, big: K, draw: (g, s) => { const d = s.now ? s.now() : new Date(), m = d.getMinutes() / 60 * 6.283, h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283; g.lineCap = 'round'; for (const [a, l, w] of [[h, .55, .13], [m, .88, .085]]) { g.strokeStyle = '#23394f'; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l * .92); g.stroke(); } g.fillStyle = C.gold; g.beginPath(); g.arc(0, 0, .1, 0, 7); g.fill(); } });
    add(towerRoof, 7.3, -6.9, { y: 13.85 * K, late: .55, shadow: false, haze: .02, big: K });
    add(null, 7.3, -6.88, { y: 12.9 * K, late: .6, h: 1, big: K, draw: (g, s) => { const t = s.fx[0]; if (t && t < 4.5) for (let i = 0; i < 3; i++) { const u = (t * .9 + i / 3) % 1; g.strokeStyle = `rgba(233,172,60,${(1 - u) * .8})`; g.lineWidth = .14; for (const q of [0, Math.PI]) { g.beginPath(); g.arc(0, -.4, 2.2 + u * 2.4, q - .5, q + .5); g.stroke(); } } const k = s.fx[1]; if (k) { const a = clamp(k * 1.5) * (.75 + Math.sin(k * 5) * .15), l = g.createRadialGradient(0, -2.75, .1, 0, -2.75, 2.6); l.addColorStop(0, `rgba(255,232,150,${a})`); l.addColorStop(1, 'rgba(255,232,150,0)'); g.fillStyle = l; g.fillRect(-3, -5.6, 6, 5.6); } } });
    for (const x of [-22.5, -14.8, -7.2, .4]) add(A.parapet(HONEY), x, -3.2, { big: 1.27, sway: 0 }); for (const x of [-18.6, -11, -3.4]) add(A.lamp(x < -12 ? 0 : 1), x, -3.1, { big: .8 });
    add(wbridge, 17.9, -4.4, { soft: .25, glow: 0 }); add(A.bus, 0, -4.9, { id: 'bus', y: 2.7, big: .62, late: .6, shadow: false, pool: .01, move: (s, p) => { const u = (s.clock * 1.1) % 34; p.x = 12.4 + u; p.hide = u > 15 || u < .2; } });
    add(A.boat([C.cream, C.teal]), 0, 1.4, { id: 'boat', glow: 0, late: .5, soft: .3, move: (s, p) => { p.x = -28 + (s.clock * .85 + 20) % 56; p.y = Math.sin(s.clock * 1.3) * .05; } });
    for (const [x, f] of [[-15.6, 1], [-13.9, 1], [13.5, -1]]) add(A.swim(), x, 4.1 + f * .3, { id: 'sw' + x, glow: 0, flip: f, big: .9, soft: .2, move: (s, p) => { p.y = Math.sin(s.clock * 1.6 + x) * .05; p.x = x + Math.sin(s.clock * .12 + x) * 2; } });
    for (const x of [-22.6, -16.2, -9.8, -3.4, 3, 9.4, 15.8, 22.2]) add(A.parapet(), x, 5.8, { big: 1.03 }); for (const [x, v] of [[-19.3, 0], [-6.5, 1], [12.6, 0]]) add(A.lamp(v), x, 5.95);
    // 강가의 사람들
    add(group([[person({ k: 'c', v: 'b', top: ['coat', C.brick], hs: 'bob', hair: HAIR[0], arms: [[-.5, .4], [2, .4]] }), -1, .02], [person({ v: 'b', top: ['coat', '#5f7f8c'], hs: 'short', hair: HAIR[3], arms: [[-.5, -.4], [2.3, .15]] }), .15, 0], [person({ k: 'c', v: 'b', top: ['shirt', '#e0b24e', 'stripe'], hs: 'curly', hair: HAIR[0], skin: SKIN[3], arms: [[-2.4, -.3], [2.4, .3]] }), 1.3, .03]]), 9.2, 6.9, { seed: 3, sway: .15 });
    add(sitting([[{ top: ['coat', C.plum], hs: 'bun', hair: HAIR[4], arms: [[-.2, .1], 0] }, -.5], [{ top: ['coat', '#7f8f66'], hat: ['cap', '#6a5a4c'], hair: HAIR[4], arms: [[-.95, -.2], [.2, 0]] }, .5]]), -4.2, 7.2, { seed: 5 });
    // 그림 그리는 사람
    add(A.easel((P, r) => { P.ink(box(-1, -1, 2, 2, 0), '#bcd9dd'); P.ink(box(-1, .25, 2, 1, 0), '#7fb3bd'); P.ink(box(-.8, -.05, 1, .32, 0), HONEY); P.ink(box(.2, -.55, .28, .82, 0), HONEY); P.ink(poly([[.14, -.55], [.34, -.82], [.54, -.55]], 0), C.slate); P.ink(oval(.34, -.38, .1, .1), C.cream); }), 15.6, 8.4, { flip: 1, big: 1.02 }); add(person({ v: 's', top: ['shirt', '#a9c3b4'], apron: C.navy, hat: ['beret', C.brick], hs: 'long', hair: HAIR[2], arms: [[.5, 1.2], [1.35, .15]], hold: [0, 'brush'] }), 13.6, 8.8, { seed: 9, sway: .2 });
    // 시계 고치는 사람: 커다란 톱니바퀴와 공구 상자 곁
    add(gearArt, -15.1, 8.1, { seed: 2 }); add(person({ v: 'f', top: ['shirt', '#d9a24a', 'plaid', '#a8662e'], vest: '#4f6b7c', hat: ['hard', C.gold], beard: HAIR[1], arms: [[-.35, .2], [.5, 1.5]], hold: [0, 'wrench'], belt: C.bark }), -12.9, 8.2, { id: 'talker', seed: 4, sway: .3 }); add(toolbox, -11.3, 8.8, {});
    // 비둘기에게 빵 부스러기를 주는 아이들
    add(group([[person({ v: 's', top: ['shirt', C.brick, 'hem', C.cream], hs: 'pony', hair: HAIR[1], pants: '#3d4a66', shoe: '#e9b94f', lean: .08, arms: [[.5, .5], [1, .5]], hold: [0, 'basket'] }), 0, 0], [person({ v: 's', k: 'c', top: ['coat', '#83ab5d'], hs: 'short', hair: HAIR[3], lean: .1, arms: [[.4, .3], [.9, .7]], hold: [0, 'loaf'] }), 1.35, .1]]), 4.5, 10.3, { seed: 31, sway: .2 }); add([[-1.1, -.3, 1.1, .3], (P, r) => { for (let i = 0; i < 13; i++) P.ink(oval(-1 + r() * 2, -.2 + r() * .4, .06, .04), i % 2 ? '#c98a4a' : '#f4dcae'); }], 7.7, 10.5, { glow: 0, shadow: false, pool: .01 });
    for (const [x, z, f] of [[8.3, 9.9, -1], [9.5, 10.5, -1]]) add(A.pigeon, x, z, { id: 'pg' + x, flip: f, late: .4, move: (s, p) => { p.tilt = Math.max(0, Math.sin(s.clock * 1.4 + x * 2)) ** 6 * -.5 * p.flip; } });
    bird(add, { n: 1, x: 8.6, y: 1.9, z: 2.2, r: 4 }); bird(add, { n: 2, x: -2, y: 13.9, z: -12, r: 4.6, big: .85 });
    add(A.tree(0), -23.4, 9.2, { seed: 61, sway: .6, big: 1.15 }); add(A.tree(2), 23.6, 9, { seed: 64, sway: .6, big: 1.15 });
    for (const [v, x, z, k] of [[2, -19.5, 13, 1.3], [1, 20, 13, 1.3], [0, 16.4, 14, 1.1]]) add(A.bush(v), x, z, { blur: .3, seed: v + 30 + x, sway: .5, big: k }); add(A.bed(0), -15.4, 14, { blur: .3, seed: 9, big: 1.1 });
  },
  over(g, s, i) { if (s.fx[2] && i === 0) { const k = ease(clamp(s.fx[2] / 1.6)); s.lampB ||= lampBand(s, -6.96); g.save(); g.beginPath(); const [x0] = s.proj(-20, 0, -8), [x1] = s.proj(5, 0, -8); g.rect(x0 * s.dpr, 0, (x1 - x0) * s.dpr * k, s.h * s.dpr); g.clip(); g.drawImage(s.lampB.c, s.lampB.x0, s.lampB.y0); g.restore(); } },
};
const lampBand = (s, z) => { const keep = s.still; s.still = true; const b = s.band(s.pieces.filter((p) => !p.mover && p.z <= z).sort((a, c) => a.z - c.z), 1); s.still = keep; return b; };
const gearArt = [[-1.5, -2.7, 1.5, 0], (P) => { const g = (x, y, R, n, c) => { const a = []; for (let i = 0; i < n * 4; i++) { const t = i / (n * 4) * 6.283, k = i % 4 < 2 ? 1.16 : .96; a.push([x + Math.cos(t) * R * k, y + Math.sin(t) * R * k]); } P.L(poly(a, .008), c, { d: 1, e: .032, in: () => P.line(oval(x, y, R * .72, R * .72), lit(c, -.25), .06) }); for (let i = 0; i < 5; i++) { const t = i * 1.2566; P.ink(oval(x + Math.cos(t) * R * .48, y + Math.sin(t) * R * .48, R * .16, R * .16), lit(c, -.45)); } P.L(oval(x, y, R * .2, R * .2), lit(c, .3), { d: .5 }); }; g(-.25, -1.2, 1.02, 14, C.gold); g(.9, -.62, .52, 9, '#b9825a'); }];
const toolbox = [[-.9, -1.1, .9, 0], (P) => { P.way((p) => { p.moveTo(-.4, -.6); p.lineTo(-.34, -.98); p.lineTo(.34, -.98); p.lineTo(.4, -.6); }, C.ink, .07); P.L(tube([[-.3, -.5, .05], [-.45, -.95, .05]]), '#a9b6c3', { d: .4, e: .014 }); P.L(box(-.72, -.64, 1.44, .64), C.brick, { d: .9, g: [-.6, 0, .14] }); P.L(box(-.76, -.68, 1.52, .16), lit(C.brick, .2), { d: .5 }); P.L(box(-.12, -.46, .24, .2), C.gold, { d: .4, e: .016 }); }];

// ── 타워 브리지 ───────────────────────────────────────────────────────
const TB = '#dccfae', BLUE = '#5f9fb8';
const tbTower = [[-3.2, -14.2, 3.2, .4], (P, r, o) => {
  P.L(round(-2.7, -2.5, 5.4, 2.8, .3), lit(TB, -.12), { d: 1.2, g: [-2.5, .3, .1], in: () => bricks(P, -2.7, -2.4, 5.4, 2.8, lit(TB, -.12), r, .95, .4) }); wake(P, -2.8, 2.8, .08, r); P.L(box(-2.85, -2.75, 5.7, .32), lit(TB, .25), { d: .8 });
  P.L(box(-1.9, -10.2, 3.8, 7.6), TB, { d: 1.4, g: [-10.2, -2.6, .1], e: .045, in: () => bricks(P, -1.9, -10.2, 3.8, 7.6, TB, r, .7, .3, .45) });
  P.L(arch(-1.1, -5.4, 2.2, 2.8), lit(TB, .28), { d: .9 }).ink(arch(-.9, -5.15, 1.8, 2.55), '#54495f'); for (const y of [-9.5, -7.5]) { for (const x of [-.85, 0, .85]) gothic(P, x, y, .5, 1.25, o.lamp, TB); P.L(box(-1.95, y + 1.5, 3.9, .17), lit(TB, .32), { d: .6 }); }
  P.L(box(-2.05, -10.45, 4.1, .36), lit(TB, .32), { d: 1 }); P.L(poly([[-1.7, -10.4], [-.5, -12.9], [.5, -12.9], [1.7, -10.4]]), C.slate, { d: 1, in: () => tiles(P, -1.8, -12.8, 3.6, 2.4, C.slate, r, .4, .28) }); P.L(box(-.55, -13.05, 1.1, .22), C.gold, { d: .5 }); P.L(tube([[0, -13, .06], [0, -14, .03]]), C.gold, { d: .4, e: .014 }); gothic(P, 0, -11.7, .5, .95, o.lamp, TB);
  for (const s of [-1, 1]) { P.L(box(s * 1.9 - .36, -10.9, .72, 8.3), lit(TB, .1), { d: 1, g: [-10.9, -2.6, .1] }); for (const y of [-9.3, -6.9, -4.6]) P.ink(round(s * 1.9 - .1, y, .2, .75, .1), '#54728a'); P.L(box(s * 1.9 - .44, -11.05, .88, .24), lit(TB, .34), { d: .6 }); P.L(poly([[s * 1.9 - .42, -11], [s * 1.9, -12.5], [s * 1.9 + .42, -11]]), C.slate2, { d: .8 }); P.L(oval(s * 1.9, -12.55, .09, .12), C.gold, { d: .3 }); }
}];
const truss = (P, x0, x1, y, h, c) => { P.L(box(x0, y, x1 - x0, h), lit(c, .3), { d: .9 }); P.ink(box(x0 + .1, y + .14, x1 - x0 - .2, h - .28, 0), lit(c, -.06)); const n = Math.round((x1 - x0) / h); for (let i = 0; i < n; i++) { const a = x0 + i * (x1 - x0) / n, b = a + (x1 - x0) / n; P.way((p) => { p.moveTo(a, y + .1); p.lineTo(b, y + h - .1); p.moveTo(b, y + .1); p.lineTo(a, y + h - .1); }, C.cream, .07); } P.L(box(x0 - .05, y - .08, x1 - x0 + .1, .2), C.cream, { d: .5 }); P.L(box(x0 - .05, y + h - .1, x1 - x0 + .1, .2), c, { d: .5 }); };
const walkway = [[-5, -1.6, 5, 0], (P) => { truss(P, -4.8, 4.8, -1.45, 1.4, BLUE); for (const x of [-2.4, 0, 2.4]) P.L(soft([[x - .28, -1.1], [x + .28, -1.1], [x + .24, -.5], [x, -.28], [x - .24, -.5]]), C.brick, { d: .7, e: .022 }).ink(oval(x, -.76, .1, .1), C.gold); }];
const sideSpan = (f) => [[-.2, -6.2, 19, 3.1], (P, r) => { // 탑에서 강가로 내려가는 쇠줄
  const y = (x) => -5.9 + 3.9 * Math.sin(Math.min(1, x / 7.2) * 1.5); for (let x = .6; x < 7.4; x += .62) P.way((p) => { p.moveTo(x, y(x)); p.lineTo(x, -.5); }, lit(BLUE, .25), .06); const a = [], b = []; for (let x = 0; x <= 7.3; x += .5) { a.push([x, y(x) - .28, .1]); b.push([x, y(x) + .1, .07]); } P.L(tube(b), C.cream, { d: .6, e: .018 }); P.L(tube(a), BLUE, { d: .9, e: .024 }); for (let x = .3; x < 7; x += .6) P.way((p) => { p.moveTo(x, y(x) - .25); p.lineTo(x + .3, y(x + .3) + .08); p.lineTo(x + .6, y(x + .6) - .25); }, C.cream, .05);
  for (const x of [10.8, 15.2]) { const p = new Path2D(); p.moveTo(x - 2.3, -.4); p.lineTo(x + 2.3, -.4); p.lineTo(x + 2.3, 2.9); p.lineTo(x + 1.75, 2.9); p.bezierCurveTo(x + 1.6, .1, x - 1.6, .1, x - 1.75, 2.9); p.lineTo(x - 2.3, 2.9); p.closePath(); P.L(p, lit(TB, -.06), { d: 1, e: .035, in: () => bricks(P, x - 2.4, -.4, 4.8, 3.4, lit(TB, -.06), r, .8, .34, .5) }); } P.L(box(-.1, -.62, 19, .46), BLUE, { d: .9 }); P.L(box(-.1, -.72, 19, .14), C.cream, { d: .5 }); for (let x = .2; x < 18.6; x += .5) P.ink(oval(x, -.38, .1, .1), lit(BLUE, .4)); P.L(box(7, -4.2, 1.9, 7.2), TB, { d: 1.2, g: [-4.2, 0, .1], in: () => bricks(P, 7, -4.2, 1.9, 7.2, TB, r, .7, .3, .5) }); P.L(arch(7.45, -2.8, 1, 2), lit(TB, .3), { d: .6 }).ink(arch(7.57, -2.65, .76, 1.86), '#54495f'); P.L(box(6.9, -4.4, 2.1, .28), lit(TB, .3), { d: .7 }); P.L(poly([[7, -4.35], [7.95, -5.7], [8.9, -4.35]]), C.slate, { d: .8 }); P.L(oval(7.95, -5.74, .1, .12), C.gold, { d: .3 }); wake(P, 6.9, 9, 2.85, r, C.water, .2); wake(P, 12.4, 13.6, 2.85, r, C.water, .2);
}];
const leaf_ = [[-.2, -.9, 4.7, .7], (P) => { P.L(poly([[0, -.3], [4.45, -.3], [4.45, .02], [0, .55]]), BLUE, { d: .9, e: .032 }); for (let x = .3; x < 4; x += .6) P.way((p) => { p.moveTo(x, -.22); p.lineTo(x + .3, .2 - x * .05); p.lineTo(x + .6, -.22); }, C.cream, .05); P.L(box(-.05, -.42, 4.52, .16), C.cream, { d: .5 }); for (let x = .2; x < 4.4; x += .42) P.L(tube([[x, -.42, .02], [x, -.78, .02]]), C.cream, { d: .3, e: .01 }); P.L(tube([[0, -.78, .03], [4.42, -.78, .03]]), C.cream, { d: .3, e: .01 }); }];
const sailShip = [[-3, -9.2, 3, .5], (P, r) => { P.L(tube([[0, -1, .1], [0, -8.9, .06]]), C.bark, { d: .6 }); for (const [y, w, h] of [[-8.1, 1.3, 1.9], [-5.9, 1.9, 2.5]]) { P.L(soft([[-w, y], [w, y], [w * 1.18, y + h], [0, y + h + .28], [-w * 1.18, y + h]]), '#f7ead0', { d: 1.1, e: .035, g: [y, y + h, .1], in: () => { for (const k of [-.5, 0, .5]) P.ink(box(k * w - .12, y - .1, .24, h + .6, 0), lit(C.brick, .25), .55); } }); P.L(tube([[-w * 1.1, y - .04, .06], [w * 1.1, y - .04, .06]]), C.bark, { d: .5, e: .016 }); } P.L(soft([[-2.2, -2.5], [2.2, -2.5], [1.9, -.6], [.9, .3], [-.9, .3], [-1.9, -.6]]), '#8f5a3c', { d: 1.3, e: .045, in: () => { for (const y of [-2, -1.4, -.8]) P.ink(box(-2.3, y, 4.6, .1, 0), '#6f4330'); P.ink(box(-2.3, -2.5, 4.6, .34, 0), C.gold); } }); P.L(oval(0, -1.3, .5, .5), C.gold, { d: .7 }).ink(oval(0, -1.3, .32, .32), C.navy); wake(P, -1.9, 1.9, .05, r); P.at(.02, -8.95, () => A.union[1](P), 0, .32); }];
const towerBridge = {
  id: 'bridge', name: '타워 브리지', kid: [.3, 9.7], pose: { kid: { v: 's', arms: [[1.3, 1.25], [1.45, 1.2]], hold: [0, 'binoc'], flip: -1 }, off: 2.7, face: -1, wing: .9 }, tags: [[-9.6, 9.6, -5.5], [0, 4.9, -5.3], [12.1, 5.1, 7.4]], stand: [-4, 1.5, 8.6], hello: [-12.6, 4.9, 8.2, -8], base: '#b9cf9c', clouds: [[-15.5, -2, .8, 1], [-1, -2.4, .6, 2], [14, -1.2, .85, 0]], haze: '#c8dadb', cuts: [-5.6],
  far(P, r, half) { skyline(P, half, ['#a9bcc4', '#b9c6c6', '#9fb3bd'], 11, 2.2); },
  ground(G) { const { P, reg } = G; G.lawn('#b9cf9c', -44, 44, -18, -14); P.L(reg([[-60, -14.6], [60, -14.6], [60, -11.5], [-60, -11.5]], .1), '#dccba4', { d: .6 }); G.water(reg([[-60, -12.2], [60, -12.2], [60, 6], [-60, 6]], .06), '#7cb0bb', -46, 46, -12, 5.8);
    P.L(reg([[-60, 5.4], [60, 5.4], [60, 30], [-60, 30]], .06), '#e6d9ba', { d: 1, e: .045 }); G.cobble(-44, 44, 6, 16, ['#d6c69e', '#f6eed8', '#dcb096', '#cdbb94'], 620); for (const x of [-21, 20.5]) { P.L(G.ring(x, 11.6, 6.4, 2.6, 26, .3), '#b3c784', { d: .5 }); G.lawn('#b3c784', x - 5, x + 5, 10, 13.6); } },
  set(add, S) {
    for (const [v, x] of [[0, -21], [1, -16.5], [2, 17], [0, 21.5]]) add(A.house(v), x, -15, { blur: .2, seed: v + 3, big: .85 }); for (const [v, x, z, k] of [[1, -12.6, -14.6, .7], [0, 12.9, -14.6, .75], [2, 25.5, -14, .9], [3, -25.5, -14, .9]]) add(A.tree(v), x, z, { seed: v * 9 + x, sway: .6, big: k, blur: .2 });
    add(castleFar, -1.5, -14.4, { haze: .22 });
    for (const s of [-1, 1]) { add(sideSpan(), s * 7.6, -5.8, { y: 2.9, flip: s, soft: .3, pool: .01, h: 5, glow: 0 }); add(tbTower, s * 6.2, -5.7, { soft: .35, glow: 0 }); } add(walkway, 0, -5.75, { y: 7.3, shadow: false, late: .4 });
    const op = (s) => { const t = s.fx[1]; return t ? ease(clamp((t - .9) / 2)) * (1 - ease(clamp((t - 9) / 2))) : 0; };
    for (const s of [-1, 1]) add(null, s * 4.35, -5.5, { y: 2.75, late: .5, h: 1, draw: (g, S2, p, k) => { BL ||= {}; if (BL.q !== S2.q0) { BL = { q: S2.q0, s: print(leaf_[0], S2.q0, leaf_[1], { shadow: false, seed: 3 }) }; } g.scale(-s, 1); g.rotate(-op(S2) * 1.12); const q = BL.s; g.drawImage(q.img, q.x, q.y, q.w, q.h); } });
    const road = (art, n, v, k, y) => add(art, 0, -5.45, { id: 'car' + n, y: 3.15, big: k, late: .8, shadow: false, pool: .01, off: n * 15, move: (s, p, dt) => { const o = op(s); p.pos = p.pos ?? n * 15; if (!(o > 0 || (s.fx[1] && s.fx[1] < 1)) || Math.abs(-24 + p.pos % 48) > 9) p.pos += dt * v; else if (s.fx[1] < 1) p.pos += dt * 9; const x = -24 + p.pos % 48; if (o > 0 && Math.abs(x) < 9) p.pos += (x > 0 ? 1 : -1) * dt * 12; p.x = x; } }); road(A.bus, 0, 1.5, .44); road(A.cab, 1, 1.5, .42); road(A.cab, 2.2, 1.5, .42);
    add(sailShip, 0, -12, { id: 'ship', glow: 0, soft: .3, big: .72, late: .5, move: (s, p) => { const t = s.fx[1] || 0, u = ease(clamp((t - 2.2) / 6.5)); p.z = -11.5 + u * 13; p.big = .4 + .32 * ease(clamp(t / 2.4));  p.x = t > 8 ? (t - 8) * 1.6 : Math.sin(s.clock * .3) * .5; p.y = Math.sin(s.clock * 1.4) * .06; if (p.x > 26) { s.fx[1] = 0; } } });
    add(A.boat([C.cream, C.brick]), 0, 2.6, { id: 'boat', glow: 0, late: .5, soft: .3, flip: -1, big: .9, move: (s, p) => { p.x = 28 - (s.clock * .8 + 12) % 56; p.y = Math.sin(s.clock * 1.3) * .05; } });
    for (const x of [-22.6, -16.2, -9.8, -3.4, 3, 9.4, 15.8, 22.2]) add(A.parapet('#e6d6b4'), x, 5.7, { big: 1.03 }); for (const [x, v] of [[-19.3, 1], [-.2, 0], [18.9, 1]]) add(A.lamp(v), x, 5.85);
    add(A.signpost, 12.1, 7.4, { big: 1.05 }); add(group([[person({ v: 'b', top: ['coat', '#4b6b6f'], hs: 'curly', hair: HAIR[0], skin: SKIN[2], arms: [[-.4, 1.5], [1.9, .5]] }), 0, 0], [person({ v: 's', k: 'c', top: ['coat', C.rose], hs: 'pig', hair: HAIR[0], skin: SKIN[2], arms: [[.2, .1], [1.9, .2]] }), -1.25, .06]]), 14.6, 8.1, { seed: 6, sway: .15 });
    // 다리 안내원과 이야기를 듣는 사람들
    add(person({ v: 's', top: ['coat', C.navy], hs: 'bob', hair: HAIR[3], hat: ['cap', C.brick], scarf: C.gold, arms: [[.2, .2], [2.15, .2]], hold: [0, 'umbrella'] }), -11.6, 8.2, { id: 'talker', seed: 4, sway: .3, flip: 1 });
    add(group([[person({ v: 's', k: 'c', top: ['coat', '#83ab5d'], hs: 'short', hair: HAIR[1], arms: [[.3, .2], [.5, .6]], pack: C.gold }), -.9, 0, 1, -1], [person({ v: 'b', top: ['shirt', '#d98f6a', 'plaid', '#8a4a34'], hs: 'short', hair: HAIR[4], arms: [[-1.9, -.7], [1.9, .7]], hold: [0, 'map'] }), .1, 0], [person({ v: 's', k: 'c', top: ['dress', '#e9b94f', 'dot'], hs: 'long', hair: HAIR[0], bare: SKIN[1], skin: SKIN[1], arms: [[.3, .2], [.6, .4]] }), 1.15, .05, .96, -1]]), -8, 8.6, { seed: 7, sway: .15, late: .1 });
    add(A.bike({ top: ['shirt', '#e0a24a', 'stripe', C.brick], hat: ['hard', C.teal], hs: 'short', hair: HAIR[1] }, C.brick), 0, 11.1, { id: 'bike', late: .6, walk: [-27, 27, 2.4, .55], go: 0, move: (s, p) => { p.go = 0; } });
    add(sitting([[{ k: 'c', top: ['coat', C.teal], hat: ['beanie', C.gold], hair: HAIR[3], arms: [0, [.2, 0]] }, .55], [{ top: ['coat', '#b0586a'], hs: 'long', hair: HAIR[5], arms: [[-.2, .1], [.85, .5]] }, -.5]]), 5.8, 7.2, { seed: 8 });
    bird(add, { n: 1, x: -2, y: 1.8, z: .6, r: 11 }); bird(add, { n: 2, x: -13.6, y: 13.2, z: -12, r: 3.4, big: .85 }); bird(add, { n: 3, x: 13.6, y: 13.8, z: -12, r: 3.4, big: .8 });
    add(A.tree(3), -23.4, 9.2, { seed: 66, sway: .6, big: 1.15 }); add(A.tree(1), 23.8, 9.1, { seed: 69, sway: .6, big: 1.15 }); for (const [v, x, z, k] of [[1, -19.5, 13, 1.3], [3, 19.4, 13, 1.3], [2, 16, 14, 1.1]]) add(A.bush(v), x, z, { blur: .3, seed: v + 33 + x, sway: .5, big: k }); add(A.bed(1), -15.4, 14, { blur: .3, seed: 9, big: 1.1 });
  },
  over(g, s, i) { if (s.fx[0] && i === (s.bakes.bands.length > 2 ? 1 : 0)) { const a = Math.sin(clamp(s.fx[0] / 2.4) * Math.PI); if (a > 0) { s.lampB ||= lampBand(s, -5.6); g.globalAlpha = a; g.drawImage(s.lampB.c, s.lampB.x0, s.lampB.y0); g.globalAlpha = 1; } } },
};
let BL = null;
const castleFar = [[-5, -6.2, 5, 0], (P, r) => { const S = '#d9cfba'; P.L(box(-4.6, -2, 9.2, 2), lit(S, -.1), { d: .8 }); for (let x = -4.5; x < 4.5; x += .6) P.L(box(x, -2.3, .36, .34), lit(S, -.05), { d: .3, e: .014 }); P.L(box(-2, -4.2, 4, 4.2), S, { d: 1, in: () => bricks(P, -2, -4.2, 4, 4.2, S, r, .6, .28, .5) }); for (const y of [-3.5, -2.2]) for (const x of [-1, 0, 1]) P.ink(arch(x - .16, y, .32, .6), '#54728a'); for (const x of [-2, 2]) { P.L(box(x - .42, -4.9, .84, 4.9), lit(S, .1), { d: .9 }); P.L(soft([[x - .5, -4.85], [x - .36, -5.4], [x, -5.75], [x + .36, -5.4], [x + .5, -4.85]]), C.slate, { d: .6 }); P.L(oval(x, -5.85, .07, .1), C.gold, { d: .3 }); } }];

palace.sound = [null, null, [['drumL', .7, .1], ['drumR', .7, .5], ['drumL', .7, .9]]]; bigben.sound = [[['bell', 1, .2], ['bell', 1, 1.9]], null, null]; towerBridge.sound = [null, [['ship', 1, .3], ['water', 1, 2.6]], null];

// ── 놀이: 근위병과 발 맞추기 ──────────────────────────────────────────
const drummer = (happy) => person({ ...RED, v: 'f', top: ['coat', C.brick], sash: C.cream, arms: happy ? [[-2.5, -.2], [2.5, .2]] : [[-.5, 1.3], [.5, -1.3]], extra: (P, b) => P.at(0, -1.45, () => { snare(P); if (!happy) for (const s of [-1, 1]) P.L(tube([[s * .5, -.55, .035], [s * .12, -.3, .03]]), '#a8794a', { d: .4, e: .012 }); }) });
const road = {
  id: 'road', name: '', hello: [0, 0, 0], tags: [], base: '#c2d095', clouds: [[-15, -2, .8, 1], [3, -3.2, .6, 0], [15, -1.6, .8, 2]], haze: '#cfdcd6',
  far(P, r, half) { ridge(P, half, -.6, 1.6, '#b4cbbf', 5); ridge(P, half, .1, 1.1, '#a3c09b', 8); },
  ground(G) { const { P, reg } = G; G.lawn('#c2d095', -44, 44, -18, -5); P.L(reg([[-60, -5.4], [60, -5.4], [60, 6.8], [-60, 6.8]], .05), '#e0a086', { d: .8, e: .035 }); P.L(reg([[-60, 6.6], [60, 6.6], [60, 30], [-60, 30]], .05), '#eadfc2', { d: .8, e: .035 }); },
  floor(g, s) { g.fillStyle = 'rgba(248,239,220,.85)'; const q = (x, z, w, d) => { const a = [s.proj(x, 0, z), s.proj(x + w, 0, z), s.proj(x + w, 0, z + d), s.proj(x, 0, z + d)]; g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * s.dpr, p[1] * s.dpr)); g.fill(); }; const a0 = Math.floor((s.cam - 26) / 4) * 4; for (let x = a0; x < s.cam + 26; x += 4) { q(x, -4.7, 2, .18); q(x, 6, 2, .2); } g.fillStyle = 'rgba(207,139,116,.3)'; for (let x = a0; x < s.cam + 26; x += 4) { q(x + 1, -2.2 + (x / 4 % 3 + 3) % 3, 1.9, .3); q(x + 2.6, 2.4 + (x / 4 % 2), 1.5, .34); } g.fillStyle = 'rgba(205,187,148,.7)'; for (let x = a0; x < s.cam + 26; x += 4) { q(x + .6, 8.4, .5, .22); q(x + 2.9, 9.8, .6, .26); } },
  set(add) {
    const E0 = 30; for (let i = -3; i < 7; i++) { const x = i * 6.4; if (x < E0 - 10) { add(A.tree((i + 9) % 4), x + 1.5, -9 - (i + 9) % 2 * 2.4, { seed: i + 20, big: .95 }); add(A.lamp(i & 1), x - 2, -6, {}); if (i % 2) add(A.bush(i + 9), x + 4.2, -6.4, { seed: i + 30, big: .8 }); } }
    // 길가에서 손을 흔드는 사람들
    const fans = [group([[person({ v: 'f', top: ['coat', C.teal], hs: 'bob', arms: [[-.2, .1], [2.5, .3]], hold: [0, 'flag'] }), -1, 0], [person({ v: 'f', k: 'c', top: ['dress', C.rose, 'dot'], hs: 'pig', hair: HAIR[0], bare: SKIN[0], arms: [[-2.4, -.3], [2.4, .3]] }), .1, .05], [person({ v: 'f', top: ['shirt', '#e6c27a', 'plaid', '#a33c2e'], hair: HAIR[2], beard: HAIR[2], arms: [[-.6, 1.2], [.3, .1]] }), 1.1, 0]]), group([[person({ v: 'f', top: ['coat', '#7f8f66'], hat: ['cap', '#6a5a4c'], hair: HAIR[4], glasses: 1, arms: [[-.2, .1], [2.2, .6]] }), -.6, 0], [person({ v: 'f', top: ['dress', C.plum, 'hem', C.cream], hs: 'bun', hair: HAIR[4], skin: SKIN[1], arms: [[-.4, 1.4], [.5, -1.3]] }), .55, .04]]), group([[person({ v: 'f', k: 'c', top: ['shirt', '#83ab5d', 'stripe'], hs: 'curly', hair: HAIR[0], skin: SKIN[3], arms: [[-2.5, -.2], [2.2, .5]], hold: [0, 'flag'] }), -.9, 0], [person({ v: 'f', top: ['coat', '#b0586a'], hs: 'long', hair: HAIR[3], arms: [[-.3, .2], [2.4, .2]] }), .1, 0], [person({ v: 'f', k: 'c', top: ['coat', C.navy], hat: ['beanie', C.brick], hair: HAIR[5], arms: [[-.2, .1], [2.5, .3]] }), 1.1, .05]])];
    for (let i = 0; i < 6; i++) add(fans[i % 3], -14 + i * 6.6, -5.9 - (i % 2) * .5, { seed: 3 + i % 3, id: 'fan' + i, pool: 3, move: (s, p) => { p.y = s.mv > .02 ? Math.abs(Math.sin(s.clock * 6 + i)) * .1 : 0; } });
    // 길 끝의 궁전
    for (const d of [-8.6, 8.6]) add(A.pavilion, E0 + d, -11, { haze: .05 }); add(A.portico, E0, -10.6, { haze: .03 }); for (const d of [-13.6, -8.1, -2.6 - 2.1, 4.7, 8.1, 13.6]) add(A.fence, E0 + d, -5.9); add(A.gate, E0, -5.95, {}); for (const d of [-11, -5.5, -2, 2, 5.5, 11]) add(A.pier, E0 + d, -5.85); for (const d of [-1, 1]) { add(A.sentry, E0 + d * 3.6, -5.2); add(person({ ...RED, arms: [[-.12, .05], 0] }), E0 + d * 3.6, -4.5, { id: 'gd' + d, seed: 4, parts: [{ art: armCard('a', C.brick, SKIN[0], { glove: '#fbf4e4' }), x: .4, y: -2.47, a: (s) => -.1 - 2.45 * (s.salute || 0) }] }); }
    // 행진하는 줄: 화면과 함께 움직여요
    const row = [[4.4, 1.9, { arms: [[.9, 1.1], [.7, 1.5]], hold: [0, 'colour'] }], [2, .9, { arms: [[.5, 1.4], [.75, 1.2]], hold: [0, 'drum'] }], [-.2, 2.3, { arms: [[1.1, 1.2], [1.3, .9]], hold: [0, 'horn'] }], [-2.4, .9, {}], [-4.6, 2.3, {}], [-6.8, .9, {}]];
    row.forEach(([dx, z, o], i) => add(march({ ...o, skin: SKIN[(i * 2) % 5], swing: .55 }), dx, z, { id: 'm' + i, seed: 20 + i, big: 1.18, move: (s, p, dt) => { p.x = s.cam + dx; p.go = s.mv > .02 ? 1 : 0; p.gait = (s.cam / .62) * Math.PI / 2 + .6; p.go = Math.min(1, .25 + (s.mv || 0) * 2); p.tilt = s.slip ? Math.sin(s.clock * 30) * .04 : 0; } }));
    add(A.corgi, -9.4, 3, { id: 'dog', flip: -1, big: .95, move: (s, p) => { p.x = s.cam - 9.4; p.y = Math.abs(Math.sin(s.cam * 3)) * .18; } }); for (let i = 0; i < 8; i++) add(A.bed(i), -16 + i * 7.4, 11.2, { seed: i, blur: .25, big: 1.15 });
  },
};
const N5 = { C: 523, D: 587, E: 659, F: 698, G: 784, A: 880, B: 988, c: 1047 };
const game = {
  kind: 'beat', name: '근위병과 발 맞추기', who: drummer, scene: road, steps: 16, stride: 1.9, icons: ['left', 'right'], labels: ['왼발', '오른발'], cols: [C.navy, C.brick], arrive: '궁전에 닿았어요!',
  how: ['북소리에 맞춰 왼발과 오른발을 번갈아 눌러요.', '발자국이 노란 동그라미에 들어올 때 눌러요.', '열여섯 걸음을 걸으면 궁전에 닿아요.'],
  culture: ['새 근위병은 음악대와 함께 걸어와서, 지키던 근위병과 일을 바꿔요.', '근위병의 곰털 모자는 높이가 45cm쯤 돼요. 멀리서도 키가 커 보여요.', '근위병은 나라를 지키는 진짜 군인이에요. 행진도 날마다 연습해요.'],
  levels: [{ name: '쉬운 판', T: 1.05 }, { name: '보통 판', T: .82 }, { name: '멋진 판', T: .78, pat: [0, 1, 0, 1, 0, 0, 1, 1] }],
  tune: [[N5.C, N5.E], [N5.G, 0], [N5.A, N5.G], [N5.E, 0], [N5.F, N5.E], [N5.D, 0], [N5.E, N5.D], [N5.C, 0]], tick(S, q) { S.slip = q.slip > 0; S.salute = ease(clamp(q.end * 2)); },
};
// 기념품과 도장
const gifts = [
  ['근위병 인형', [[-.9, -2, .9, 0], (P, r) => { P.L(round(-.62, -.22, 1.24, .24, .06), C.gold, { d: .8, e: .026 }); P.at(0, -.2, () => person({ ...RED, v: 'f' })[1](P, r), 0, .42); }]],
  ['종', [[-.9, -1.9, .9, 0], (P) => { P.L(tube([[-.3, -1.5, .07], [0, -1.8, .07], [.3, -1.5, .07]]), C.brick, { d: .6, e: .02 }); P.at(0, -1.55, () => bellArt[1](P), 0, 1.32); }]],
  ['우산', [[-1, -2, 1, 0], (P) => { P.at(0, -.28, () => { P.L(tube([[0, -1.2, .04], [0, 0, .04], [.06, .2, .045], [.22, .18, .04]]), C.bark, { d: .5, e: .016 }); P.at(0, -.05, () => { P.L(soft([[-.95, -.8], [-.72, -1.35], [0, -1.68], [.72, -1.35], [.95, -.8], [.6, -.94], [.32, -.8], [0, -.94], [-.32, -.8], [-.6, -.94]]), C.brick, { d: 1, e: .03, in: () => { P.ink(box(-1, -1.28, 2, .14, 0), C.cream); P.ink(box(-1, -1.04, 2, .1, 0), C.navy); } }); for (const s of [-.5, 0, .5]) P.way((p) => { p.moveTo(0, -1.62); p.quadraticCurveTo(s * .9, -1.35, s * 1.22, -.9); }, lit(C.brick, .35), .03, .8); }); }); }]],
  ['홍차 찻잔', [[-1.1, -1.7, 1.1, 0], (P) => { P.L(oval(0, -.16, .95, .17), lit(C.cream, .3), { d: .9, e: .028 }); P.line(oval(.66, -.68, .24, .24), lit(C.cream, .1), .11); P.L(soft([[-.72, -1.08], [.72, -1.08], [.62, -.5], [.34, -.2], [-.34, -.2], [-.62, -.5]]), lit(C.cream, .3), { d: .9, e: .03 }); P.L(oval(0, -1.06, .7, .13), '#a9592f', { d: .3, e: .02 }); for (const x of [-.36, 0, .36]) flower(P, x, -.62, .18, x ? C.rose : C.teal); for (const x of [-.25, .2]) P.way((p) => { p.moveTo(x, -1.24); p.quadraticCurveTo(x + .14, -1.38, x, -1.5); p.quadraticCurveTo(x - .1, -1.6, x + .03, -1.68); }, '#e9dfcc', .05, .9); }]],
  ['다리 모형', [[-1.3, -1.6, 1.3, 0], (P) => { P.L(round(-1.2, -.2, 2.4, .22, .05), C.bark, { d: .8, e: .026 }); P.L(box(-1.1, -.62, 2.2, .12), BLUE, { d: .6, e: .02 }); P.L(box(-.5, -1.06, 1, .12), BLUE, { d: .5, e: .02 }); for (const s of [-1, 1]) { P.L(tube([[s * .55, -1.05, .035], [s * .8, -.72, .035], [s * 1.1, -.62, .035]]), BLUE, { d: .4, e: .014 }); P.L(box(s * .55 - .17, -1.2, .34, 1.02), TB, { d: .7, e: .024 }); P.ink(arch(s * .55 - .08, -.58, .16, .36), '#54495f'); P.ink(arch(s * .55 - .06, -1.05, .12, .24), '#54728a'); P.L(poly([[s * .55 - .2, -1.18], [s * .55, -1.55], [s * .55 + .2, -1.18]], .005), C.slate, { d: .5, e: .02 }); } }]],
];
const stamp = (P, c) => { const b = (x, y, w, h) => P.ink(box(x, y, w, h, 0), c); b(-.3, -.5, .6, 1.5); b(-.38, -.86, .76, .5); P.ink(poly([[-.4, -.9], [0, -1.2], [.4, -.9]], 0), c); P.ink(oval(0, -.6, .2, .2), '#f7eed7'); P.way((p) => { p.moveTo(0, -.6); p.lineTo(0, -.73); p.moveTo(0, -.6); p.lineTo(.1, -.56); }, c, .05); for (const x of [-.16, .06]) for (const y of [-.1, .25, .6]) P.ink(box(x, y, .1, .22, 0), '#f7eed7'); for (const s of [-1, 1]) { P.way((p) => { p.moveTo(s * .55, 1); p.lineTo(s * 1.5, 1); }, c, .07); P.ink(poly([[s * .55, .96], [s * .55, .5], [s * .75, .3], [s * .95, .5], [s * .95, .96]], 0), c); b(s > 0 ? 1.05 : -1.35, .62, .3, .36); } };
for (const d of [palace, bigben, towerBridge, road]) d.land = 'uk';
LANDS.uk = { places: [palace, bigben, towerBridge], game, gifts, stamp, flag };
})();
