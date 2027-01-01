// 건물을 짓는 종이 조각: 창문, 기둥, 벽돌, 난간, 처마, 세모 지붕. 마지막 값으로 돌 색을 바꿔요.

function win(P, x, y, w, h, kind, lamp, S = C.stone) {
  P.L(box(x - w * .72, y - h * .09, w * 1.44, h * 1.12), lit(S, .28), { d: .7 });
  if (kind === 1) P.L(poly([[x - w * .92, y - h * .1], [x, y - h * .36], [x + w * .92, y - h * .1]]), lit(S, .2), { d: .9 }).ink(poly([[x - w * .5, y - h * .135], [x, y - h * .27], [x + w * .5, y - h * .135]], 0), lit(S, -.24), .7);
  if (kind === 2) { const p = new Path2D(); p.moveTo(x - w * .9, y - h * .1); p.quadraticCurveTo(x, y - h * .5, x + w * .9, y - h * .1); p.closePath(); P.L(p, lit(S, .2), { d: .9 }); }
  P.ink(box(x - w / 2, y, w, h, .006), lamp ? '#eb9b2c' : lit(C.glass, -.28));
  P.ink(poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h * .22], [x - w / 2, y + h * .66]], 0), lamp ? '#ffcf5e' : lit(C.glass, .22), .8);
  const p = new Path2D(), t = .045; p.rect(x - t / 2, y, t, h); for (const k of [.34, .67]) p.rect(x - w / 2, y + h * k, w, t); p.rect(x - w / 2, y, t, h); p.rect(x + w / 2 - t, y, t, h); P.ink(p, C.sash);
  P.L(box(x - w * .82, y + h, w * 1.64, .1, .008), lit(S, .3), { d: .8 });
}

const pilaster = (P, x, y, w, h, S = C.stone) => { P.L(box(x - w / 2, y, w, h), lit(S, .18), { d: 1 }); for (const k of [-.24, 0, .24]) P.way((p) => { p.moveTo(x + w * k, y + .32); p.lineTo(x + w * k, y + h - .25); }, lit(S, -.24), w * .07, .55); P.L(box(x - w * .72, y - .04, w * 1.44, .16, .008), lit(S, .34), { d: .8 }); P.L(box(x - w * .62, y + .12, w * 1.24, .14, .008), lit(S, -.1), { d: .5 }); for (const s of [-1, 1]) P.ink(oval(x + s * w * .48, y + .2, .07, .07), lit(S, .4)); P.L(box(x - w * .68, y + h - .18, w * 1.36, .2, .008), lit(S, .25), { d: .7 }); };

const blocks = (P, x0, x1, y0, y1, r, n = 4, S = C.stone) => { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { P.way((p) => { p.moveTo(x0, y0 + i * h); p.lineTo(x1, y0 + i * h); }, lit(S, -.24), .035, .8); for (let x = x0 + (i % 2) * .55 + .2; x < x1 - .1; x += 1.1) { P.way((p) => { p.moveTo(x, y0 + i * h); p.lineTo(x, y0 + i * h + h); }, lit(S, -.24), .03, .6); if (r() < .4) P.ink(box(x + .03, y0 + i * h + .03, Math.min(1.04, x1 - x - .05), h - .05, 0), r() < .5 ? lit(lit(S, -.1), .18) : lit(S, -.1), .7); } } };

const balustrade = (P, x0, x1, y, h, S = C.stone) => { P.L(box(x0, y + h * .8, x1 - x0, h * .22, .008), lit(S, .25), { d: .6 }); const p = new Path2D(); for (let x = x0 + .12; x < x1 - .05; x += .21) p.ellipse(x, y + h * .5, .062, h * .32, 0, 0, 7); P.ink(box(x0, y + h * .12, x1 - x0, h * .72, 0), lit(S, -.24)); P.ink(p, lit(S, .35)); P.L(box(x0 - .04, y, x1 - x0 + .08, h * .2, .008), lit(S, .4), { d: .7 }); };

const urn = (P, x, y, s = 1, S = C.stone) => P.at(x, y, () => { P.L(soft([[-.2, 0], [-.1, -.14], [-.24, -.34], [-.2, -.5], [.2, -.5], [.24, -.34], [.1, -.14], [.2, 0]]), lit(S, -.1), { d: .6 }); P.L(oval(0, -.56, .13, .1), C.gold, { d: .5 }); }, 0, s);

const cornice = (P, x0, x1, y, S = C.stone) => { P.L(box(x0 - .12, y, x1 - x0 + .24, .26, .008), lit(S, .3), { d: 1.3 }); const p = new Path2D(); for (let x = x0; x < x1 - .05; x += .22) p.rect(x, y + .26, .12, .1); P.ink(p, lit(S, -.24), .9); };

const pediment = (P, x, y, w, h, crest, S = C.stone) => { P.L(poly([[x - w / 2 - .2, y], [x, y - h], [x + w / 2 + .2, y]]), lit(S, .25), { d: 1.6, e: .05 }); P.L(poly([[x - w / 2 + .35, y - .16], [x, y - h + .3], [x + w / 2 - .35, y - .16]]), lit(S, -.1), { d: .6 });
  if (crest) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.at(x + s * (.55 + i * .42), y - .3, () => leafAt(P, 0, 0, .44, s > 0 ? -.35 : Math.PI + .35, lit(S, .2))); P.L(soft([[-.3, -.95], [.3, -.95], [.34, -.5], [0, -.14], [-.34, -.5]].map(([a, b]) => [x + a, y + b * (h / 1.5)])), C.brick, { d: .9 }); P.ink(soft([[-.16, -.78], [.16, -.78], [.17, -.5], [0, -.3], [-.17, -.5]].map(([a, b]) => [x + a, y + b * (h / 1.5)])), C.gold); } };
A.house = (v) => [[-2.4, -6.6, 2.4, 0], (P, r) => {     // 뒷골목의 벽돌집
  const w = [C.brick, '#d6b98c', '#b7695a'][v % 3]; P.L(box(-2, -4.6, 4, 4.6), w, { g: [-4.6, 0, .1], in: () => { for (let y = -4.5, i = 0; y < 0; y += .26, i++) for (let x = -2 + (i % 2) * .27; x < 2; x += .54) if (r() < .6) P.ink(box(x, y, .48, .2, .01), lit(w, r() * .34 - .17), .8); } }); P.L(box(1, -6.3, .7, 1.8), lit(w, -.1)); for (const x of [1.08, 1.38]) P.L(box(x, -6.56, .24, .34), C.stone2, { d: .5 }); const roof = poly([[-2.3, -4.5], [-1.2, -6], [1.2, -6], [2.3, -4.5]]); P.L(roof, C.slate, { d: 1.2, in: () => { for (let y = -5.95, i = 0; y < -4.4; y += .3, i++) for (let x = -2.4 + (i % 2) * .24; x < 2.4; x += .48) P.L(round(x, y - .1, .46, .4, .16), lit(C.slate, r() * .3 - .14), { d: .35, e: .02 }); } });
  for (const y of [-3.9, -2.4]) for (const x of [-1.2, 0, 1.2]) { P.L(box(x - .38, y - .08, .76, 1.06), C.cream, { d: .5 }); P.ink(box(x - .28, y, .56, .9, 0), C.glass); P.ink(box(x - .03, y, .06, .9, 0), C.cream); } P.L(arch(-.4, -1.2, .8, 1.2), [C.navy, C.brick2, C.teal][v % 3], { d: .6 });
}];
// 여러 명이나 여러 물건을 한 장으로 겹쳐 붙이기: [[그림, x, y, 크기, 뒤집기], ...] 뒤에 있는 것부터
const group = (list) => { let b = [9e9, 9e9, -9e9, -9e9]; for (const [a, x, y, s = 1, f = 1] of list) { const [l, t, r, bt] = a[0]; b = [Math.min(b[0], x + (f > 0 ? l : -r) * s), Math.min(b[1], y + t * s), Math.max(b[2], x + (f > 0 ? r : -l) * s), Math.max(b[3], y + bt * s)]; } return [b, (P, r, o) => { for (const [a, x, y, s = 1, f = 1] of list) P.at(x, y, () => a[1](P, r, o || {}), 0, s * f, s); }]; };
// 아치 창이 줄지은 벽
const arcade = (P, x0, x1, y, w, h, n, col, dark, S = C.stone) => { const g = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + g * (i + .5) - w / 2; P.L(arch(x - .1, y - h - .1, w + .2, h + .1), lit(S, .25), { d: .6, e: .022 }); P.ink(arch(x, y - h, w, h), dark); P.ink(poly([[x, y - h + w / 2], [x + w * .5, y - h], [x + w * .7, y - h + .1], [x, y - h * .35]], 0), col, .7); } };
// 벽돌 무늬
const bricks = (P, x, y, w, h, col, r, bw = .54, bh = .26, dens = .6) => { for (let b = y, i = 0; b < y + h; b += bh, i++) for (let a = x + (i % 2) * bw / 2; a < x + w; a += bw) if (r() < dens) P.ink(box(a, b, bw - .06, bh - .06, .01), lit(col, r() * .34 - .17), .75); };
// 기와와 비늘 지붕
const tiles = (P, x, y, w, h, col, r, tw = .48, th = .3) => { for (let b = y, i = 0; b < y + h; b += th, i++) for (let a = x - tw / 2 + (i % 2) * tw / 2; a < x + w; a += tw) P.L(round(a, b - .1, tw - .02, th + .12, tw * .32), lit(col, r() * .3 - .14), { d: .35, e: .02 }); };
// 나무 벤치, 길 안내판, 울타리
A.bench = [[-1.6, -1.5, 1.6, 0], (P) => { for (const s of [-1.2, 1.2]) { P.L(tube([[s, 0, .07], [s + .03, -.6, .07], [s + .1, -1.4, .06]]), C.ink, { d: .5, e: .018 }); } for (const y of [-1.38, -1.12, -.66]) P.L(round(-1.5, y, 3, .2, .06), y > -.9 ? '#b98552' : '#a87445', { d: .7, e: .024 }); }];
A.signpost = [[-1.5, -4.2, 1.5, 0], (P) => { P.L(tube([[0, 0, .1], [0, -2, .09], [0, -4, .07]]), C.bark, { d: .6 }); for (const [y, s, c] of [[-3.7, 1, C.teal], [-3.05, -1, C.brick], [-2.4, 1, C.gold]]) P.L(poly([[-.5 * s, y], [1.05 * s, y], [1.4 * s, y + .24], [1.05 * s, y + .48], [-.5 * s, y + .48]]), c, { d: .8, e: .026, in: () => P.way((p) => { p.moveTo(-.25 * s, y + .24); p.lineTo(.9 * s, y + .24); }, lit(c, .5), .07, .8) }); P.L(oval(0, -4.05, .13, .13), C.gold, { d: .4 }); }];
A.planter = (v) => [[-.9, -1.9, .9, 0], (P, r) => { for (let i = 0; i < 7; i++) leafAt(P, (i - 3) * .1, -.8, .6 + r() * .25, -2.55 + i * .33, i % 2 ? C.leaf : C.leaf3); const f = [C.brick, C.cream, '#e9b94f', '#e0a0a0'][v % 4]; for (const [x, y] of [[-.42, -1.2], [-.14, -1.45], [.2, -1.38], [.46, -1.12], [.02, -1.08]]) flower(P, x, y, .25, f, f === C.cream ? C.gold : C.cream); P.L(soft([[-.62, -.86], [.62, -.86], [.5, 0], [-.5, 0]]), ['#c9785a', C.stone2, C.teal][v % 3], { d: .9, g: [-.9, 0, .14] }); P.L(round(-.7, -.95, 1.4, .24, .08), lit(['#c9785a', C.stone2, C.teal][v % 3], .15), { d: .6, e: .024 }); }];
// 벤치에 앉은 사람들의 뒷모습: 등받이가 우리 쪽에 있어요
const sitting = (list) => group([...list.map(([o, x, f]) => [person({ v: 'b', legs: 0, ...o }), x, o.k === 'c' ? .12 : .42, 1, f || 1]), [A.bench, 0, 0]]);
