// 사람 만들기: 나이, 머리, 옷, 보는 쪽, 팔 모양, 든 물건을 골라 종이 인형을 오려요.
// 보는 쪽 v: f 앞, b 뒤, s 옆(오른쪽을 봐요. 왼쪽은 붙일 때 뒤집어요)
const C = {
  stone: '#f5e8cc', stone2: '#e6d3ac', stone3: '#cdb68c', slate: '#5f7488', slate2: '#4b5d72', glass: '#6b93ad', sash: '#fbf4e4',
  brick: '#cf4f37', brick2: '#a33c2e', navy: '#2c3d5c', gold: '#dba544', gold2: '#b98329', cream: '#f8efdc', ink: '#33293a',
  leaf: '#83ab5d', leaf2: '#a8c26d', leaf3: '#5b8a5c', bark: '#8a6a52', sky: '#9cc8d6', teal: '#2f8f9a', skin: '#f4cfa9', blush: '#e99a80', hair: '#6d4331',
  plum: '#7d6a97', rose: '#dd8f88', mint: '#9cc3ad', water: '#7fb6c2', water2: '#5f9fb0', sand: '#ead9bb', grass: '#bccb8c',
};
const LANDS = {};
const SKIN = ['#f6d6b4', '#eebd92', '#cf9468', '#9a6444', '#f9dfc4'], HAIR = ['#3b2d38', '#6d4331', '#b9793f', '#dcae5c', '#cfc6bd', '#8c3f2c'];
const eye = (P, x, y, s = 1) => { P.ink(oval(x, y, .062 * s, .085 * s), C.ink); P.ink(oval(x - .02 * s, y - .032 * s, .022 * s, .027 * s), '#fff'); };
const cheek = (P, x, y, s = 1) => P.ink(oval(x, y, .12 * s, .08 * s), C.blush, .65);
const smile = (P, x, y, w, s = 1) => P.way((p) => { p.moveTo(x - w, y); p.quadraticCurveTo(x, y + w * 1.05 * s, x + w, y); }, '#7a3b33', .042);

// 키와 몸 치수. 어른 3.9칸, 어린이 3칸
const BODY = { a: { leg: 1.42, hip: 1.32, sho: 2.62, w: .46, R: .45, arm: 1.12, t: .125 }, c: { leg: .92, hip: .84, sho: 1.72, w: .4, R: .5, arm: .8, t: .115 }, t: { leg: .6, hip: .54, sho: 1.16, w: .32, R: .44, arm: .55, t: .1 } };
const LEN = (k) => { const b = BODY[k || 'a']; return b.sho + b.R * 2.3; };

// 옷무늬
const PAT = {
  stripe: (P, b, c) => { for (let y = -b.sho; y < 0; y += .2) P.ink(box(-1, y, 2, .085, 0), c, .85); },
  dot: (P, b, c) => { for (let y = -b.sho, i = 0; y < 0; y += .19, i++) for (let x = -1 + (i % 2) * .12; x < 1; x += .24) P.ink(oval(x, y, .045, .045), c, .9); },
  plaid: (P, b, c) => { for (let y = -b.sho; y < 0; y += .27) P.ink(box(-1, y, 2, .07, 0), c, .6); for (let x = -.9; x < 1; x += .25) P.ink(box(x, -b.sho, .06, b.sho, 0), c, .5); },
  leaf: (P, b, c) => { for (let y = -b.sho, i = 0; y < 0; y += .24, i++) for (let x = -.9 + (i % 2) * .15; x < 1; x += .3) P.at(x, y, () => P.ink(oval(0, 0, .09, .04), c, .9), i + x * 3); },
  hem: (P, b, c, y) => P.ink(box(-1.4, y - .2, 2.8, .09, 0), c, .95),
};

// 다리 한 짝: 허리가 (0,0). 걷는 사람은 두 짝을 따로 흔들어요.
const legCard = (k, pants, shoe, o = {}) => { const b = BODY[k], L = b.hip; return [[-.35, -.15, .5, L + .12], (P) => { const w = b.t * 1.12; if (o.bare) P.L(tube([[0, 0, w * .8], [.01, L * .5, w * .72], [0, L - .12, w * .62]]), o.bare, { d: .5, e: .022 }); P.L(tube([[0, 0, w * 1.12], [.01, L * .45, w], [0, o.bare ? L * .36 : L - .14, w * .96]]), pants, { d: .6, e: .025 }); if (o.sock) P.L(box(-w * .8, L - .36, w * 1.6, .22, .01), o.sock, { d: .3, e: .018 }); P.L(soft([[-w * 1.15, L - .2], [w * .9, L - .22], [w * 1.5, L - .1], [w * 2.9, L - .05], [w * 2.9, L + .05], [-w * 1.15, L + .05]]), shoe, { d: .5, e: .025 }); }]; };
// 팔: 어깨가 (0,0), 아래로 늘어져요. bend는 팔꿈치가 굽은 정도
const armPts = (b, a, bend) => { const u = b.arm * .5, x1 = Math.sin(a) * u, y1 = Math.cos(a) * u, a2 = a + bend; return [[0, 0], [x1, y1], [x1 + Math.sin(a2) * u, y1 + Math.cos(a2) * u]]; };
const armAt = (P, b, a, bend, col, skin, o = {}) => { const [p0, p1, p2] = armPts(b, a, bend), w = b.t; if (o.short) { const m = [(p0[0] + p1[0] * 1.5) / 2.5, (p0[1] + p1[1] * 1.5) / 2.5]; P.L(tube([[...p0, w * .8], [...p1, w * .74], [...p2, w * .64]]), skin, { d: .6, e: .022 }); P.L(tube([[...p0, w * 1.15], [...m, w * 1.1], [m[0] + (p1[0] - p0[0]) * .1, m[1] + (p1[1] - p0[1]) * .1, w * 1.12]]), col, { d: .6, e: .024 }); } else P.L(tube([[...p0, w * 1.1], [...p1, w], [...p2, w * .92]]), col, { d: .75, e: .026 }); const d = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), h = [p2[0] + Math.cos(d) * w * .75, p2[1] + Math.sin(d) * w * .75]; P.L(oval(h[0], h[1], w * .98, w * .92), o.glove || skin, { d: .4, e: .02 }); return h; };
const armCard = (k, col, skin, o = {}) => { const b = BODY[k]; return [[-.75, -.4, .95, b.arm + .4], (P) => { armAt(P, b, 0, o.bend || .12, col, skin, o); }]; };

// 든 물건: 손이 (0,0)
const HOLD = {
  ball: (P) => { P.L(oval(0, -.2, .24, .24), '#efe6d2', { d: .6, e: .022 }); },
  camera: (P) => { P.L(round(-.2, -.15, .42, .28, .05), C.ink, { d: .6, e: .022 }); P.L(oval(.04, -.01, .1, .1), '#6f7d93', { d: .4, e: .016 }); P.ink(oval(.02, -.03, .04, .04), '#dfeef0'); P.L(box(-.14, -.2, .14, .07, 0), C.gold, { d: .3, e: .014 }); },
  phone: (P) => { P.L(round(-.11, -.25, .24, .38, .05), C.ink, { d: .6, e: .02 }); P.ink(round(-.07, -.2, .16, .28, .03), '#a9d3dc'); },
  map: (P) => { for (let i = 0; i < 3; i++) P.L(poly([[-.42 + i * .28, -.26 + (i % 2) * .05], [-.14 + i * .28, -.21 - (i % 2) * .05], [-.14 + i * .28, .2 - (i % 2) * .05], [-.42 + i * .28, .15 + (i % 2) * .05]]), i % 2 ? C.cream : lit(C.cream, -.08), { d: .5, e: .018 }); P.ink(soft([[-.3, -.1], [-.1, -.15], [0, 0], [-.2, .08]]), C.leaf2); P.way((p) => { p.moveTo(.05, -.1); p.quadraticCurveTo(.2, 0, .3, -.1); }, C.brick, .035); },
  ice: (P) => { P.L(poly([[-.1, -.06], [.1, -.06], [0, .24]]), '#d79f5a', { d: .5, e: .018 }); for (const [x, y, c] of [[-.07, -.14, '#f3b9ae'], [.08, -.15, '#fbf0d2'], [0, -.28, '#a9d0b4']]) P.L(oval(x, y, .12, .11), c, { d: .5, e: .02 }); },
  cone: (P) => HOLD.ice(P),
  balloon: (P) => { P.way((p) => { p.moveTo(0, 0); p.quadraticCurveTo(.18, -.7, .05, -1.45); }, '#8a7a72', .025); P.L(soft([[-.38, -1.95], [-.24, -2.36], [.24, -2.4], [.46, -1.98], [.22, -1.55], [.06, -1.44], [-.14, -1.54]]), C.brick, { d: 1, e: .03, g: [-2.4, -1.4, .16] }); P.ink(oval(-.14, -2.1, .07, .13, .4), '#f6b8a4', .9); },
  flag: (P) => { P.L(tube([[0, .22, .025], [.06, -.3, .024], [.1, -.85, .02]]), '#c9a877', { d: .4, e: .014 }); P.at(.1, -.86, () => miniFlag(P, .62, .4), .08); },
  umbrella: (P) => { P.L(tube([[0, .25, .03], [0, -.6, .03], [0, -1.35, .03]]), C.bark, { d: .4, e: .014 }); P.L(soft([[-.95, -1.05], [-.72, -1.6], [0, -1.92], [.72, -1.6], [.95, -1.05], [.6, -1.18], [.32, -1.05], [0, -1.18], [-.32, -1.05], [-.6, -1.18]]), C.teal, { d: 1.1, e: .03 }); for (const s of [-.5, 0, .5]) P.way((p) => { p.moveTo(0, -1.86); p.quadraticCurveTo(s * .9, -1.6, s * 1.22, -1.14); }, lit(C.teal, .4), .03, .8); },
  bag: (P) => { P.way((p) => { p.moveTo(-.12, .3); p.quadraticCurveTo(0, -.12, .12, .3); }, C.brick2, .04); P.L(soft([[-.3, .26], [.3, .26], [.34, .66], [-.34, .66]]), C.brick, { d: .7, e: .022 }); P.ink(oval(0, .44, .05, .05), C.gold); },
  basket: (P) => { P.way((p) => { p.moveTo(-.26, .34); p.quadraticCurveTo(0, -.2, .26, .34); }, '#a8794a', .05); P.L(soft([[-.36, .28], [.36, .28], [.28, .66], [-.28, .66]]), '#c9965a', { d: .7, e: .022 }); for (const y of [.38, .5]) P.way((p) => { p.moveTo(-.28, y); p.lineTo(.28, y); }, '#9a6a3c', .03); P.L(tube([[-.14, .3, .06], [-.2, 0, .065], [-.24, -.2, .04]]), '#dba35c', { d: .4, e: .018 }); },
  book: (P) => { P.L(poly([[-.3, -.16], [0, -.1], [.3, -.16], [.3, .18], [0, .24], [-.3, .18]]), C.teal, { d: .6, e: .02 }); P.L(poly([[-.26, -.2], [0, -.13], [.26, -.2], [.26, .12], [0, .19], [-.26, .12]]), C.cream, { d: .3, e: .014 }); P.way((p) => { p.moveTo(0, -.13); p.lineTo(0, .19); }, C.stone3, .02); },
  loaf: (P) => { P.L(tube([[-.06, .4, .07], [0, 0, .1], [.1, -.55, .07]]), '#d99a4e', { d: .6, e: .022 }); for (const y of [-.3, -.1, .1]) P.way((p) => { p.moveTo(-.05 - y * .1, y); p.lineTo(.08 - y * .1, y - .08); }, '#f3cf92', .035); },
  brush: (P) => { P.L(tube([[-.1, .25, .03], [.05, -.1, .03], [.16, -.36, .02]]), C.bark, { d: .4, e: .012 }); P.L(tube([[.15, -.34, .04], [.2, -.5, .02]]), C.teal, { d: .3, e: .012 }); },
  wrench: (P) => { P.L(tube([[0, .3, .05], [.02, -.1, .045], [.05, -.38, .05]]), '#8f9fb0', { d: .5, e: .018 }); P.L(soft([[-.1, -.42], [-.06, -.62], [.05, -.5], [.18, -.62], [.2, -.4], [.06, -.3]]), '#a9b6c3', { d: .5, e: .018 }); },
  binoc: (P) => { for (const y of [-.13, .1]) { P.L(tube([[-.24, y, .09], [.2, y, .12]]), y < 0 ? '#4b4456' : C.ink, { d: .5, e: .018 }); P.L(oval(.29, y, .06, .125), '#a9d3dc', { d: .3, e: .014 }); } P.ink(box(-.08, -.08, .1, .14, 0), C.gold); },
  lens: (P) => { P.L(tube([[0, .2, .05], [.12, -.2, .045]]), '#8a5f48', { d: .4, e: .014 }); P.L(oval(.24, -.54, .36, .37), C.gold, { d: .6, e: .02 }); P.L(oval(.24, -.54, .28, .29), '#d3e9ea', { d: .3, e: .014 }); P.ink(oval(.14, -.66, .09, .05, -.7), '#ffffff', .9); },
  seed: (P) => { for (const [x, y] of [[.05, .1], [.14, .2], [0, .24], [.16, .05]]) P.ink(oval(x, y, .035, .025), '#d9a548'); },
  oar: (P) => { P.L(tube([[-.25, -.9, .035], [.1, .6, .04], [.5, 2.3, .04]]), '#a8794a', { d: .5, e: .014 }); P.L(tube([[.44, 2.1, .07], [.6, 2.75, .12]]), '#a8794a', { d: .4, e: .014 }); },
};
// 손에 든 작은 국기: 지금 있는 나라의 것 (나라 파일의 flag)
let FLAG_OF = null;
const miniFlag = (P, w, h) => { const f = LANDS[FLAG_OF]?.flag; if (f) return f(P, w, h); P.L(poly([[0, 0], [w, .03], [w, h], [0, h - .03]]), C.brick, { d: .5, e: .018 }); P.ink(box(.02, h * .36, w - .04, h * .28, 0), C.cream); };

// 모자
const HAT = {
  beret: (P, R, c, v) => { P.L(soft([[-R * 1.05, -R * .5], [-R * 1.35, -R * .95], [-R * .5, -R * 1.45], [R * .7, -R * 1.3], [R * 1.1, -R * .8], [R * .9, -R * .48], [0, -R * .7]]), c, { d: .9, e: .028 }); P.L(tube([[-R * .1, -R * 1.36, .03], [-R * .05, -R * 1.58, .03]]), c, { d: .3, e: .014 }); },
  cap: (P, R, c, v) => { P.L(soft([[-R * 1.06, -R * .3], [-R * 1.02, -R * .95], [-R * .35, -R * 1.32], [R * .45, -R * 1.3], [R * 1.04, -R * .85], [R * 1.04, -R * .3], [0, -R * .5]]), c, { d: .9, e: .028 }); if (v !== 'b') { const k = v === 's' ? .45 : 0; P.L(soft([[-R * .75 + k * R, -R * .42], [0 + k * R, -R * .62], [R * .9 + k * R, -R * .42], [R * (v === 's' ? 1.2 : .6) + k * R, -R * .2], [-R * .5 + k * R, -R * .26]]), lit(c, -.25), { d: .7, e: .024 }); } },
  straw: (P, R, c) => { P.L(soft([[-R * 1.75, -R * .45], [-R * 1.1, -R * .72], [0, -R * .8], [R * 1.1, -R * .72], [R * 1.75, -R * .45], [R * .9, -R * .32], [0, -R * .3], [-R * .9, -R * .32]]), c, { d: 1, e: .028 }); P.L(soft([[-R * .85, -R * .6], [-R * .72, -R * 1.25], [0, -R * 1.42], [R * .72, -R * 1.25], [R * .85, -R * .6], [0, -R * .66]]), lit(c, .1), { d: .7, e: .024 }); P.ink(soft([[-R * .84, -R * .62], [-R * .8, -R * .86], [0, -R * .94], [R * .8, -R * .86], [R * .84, -R * .62], [0, -R * .68]]), C.brick); },
  beanie: (P, R, c) => { P.L(soft([[-R * 1.1, -R * .2], [-R * 1.08, -R * .95], [-R * .4, -R * 1.42], [R * .4, -R * 1.42], [R * 1.08, -R * .95], [R * 1.1, -R * .2], [0, -R * .42]]), c, { d: .9, e: .028 }); P.L(soft([[-R * 1.14, -R * .12], [-R * 1.14, -R * .46], [0, -R * .66], [R * 1.14, -R * .46], [R * 1.14, -R * .12], [0, -R * .32]]), lit(c, .28), { d: .6, e: .022 }); P.L(crown(0, -R * 1.52, R * .3, R * .28, 8, rng(3), .2), C.cream, { d: .6, e: .02 }); },
  top: (P, R, c) => { P.L(box(-R * .78, -R * 1.95, R * 1.56, R * 1.35), c, { d: .9, e: .028 }); P.L(soft([[-R * 1.35, -R * .5], [0, -R * .76], [R * 1.35, -R * .5], [0, -R * .36]]), c, { d: .8, e: .026 }); P.ink(box(-R * .77, -R * .95, R * 1.54, R * .2, 0), C.brick); },
  hard: (P, R, c) => { P.L(soft([[-R * 1.12, -R * .32], [-R * 1.05, -R * 1.05], [-R * .4, -R * 1.42], [R * .4, -R * 1.42], [R * 1.05, -R * 1.05], [R * 1.12, -R * .32], [0, -R * .5]]), c, { d: .9, e: .028 }); P.L(soft([[-R * 1.35, -R * .22], [0, -R * .62], [R * 1.35, -R * .22], [0, -R * .34]]), lit(c, .22), { d: .6, e: .022 }); P.ink(tube([[0, -R * 1.38, .05], [0, -R * .9, .06], [0, -R * .58, .05]]), lit(c, .4)); },
  sun: (P, R, c) => { HAT.straw(P, R * 1.08, c); },
  toque: (P, R) => { P.L(crown(0, -R * 1.75, R * 1.12, R * .78, 7, rng(4), .14), '#fdf8ec', { d: .9, e: .028 }); P.L(soft([[-R * .98, -R * .3], [-R * .92, -R * 1.5], [R * .92, -R * 1.5], [R * .98, -R * .3], [0, -R * .55]]), '#fdf8ec', { d: .7, e: .026 }); for (const x of [-.5, 0, .5]) P.way((p) => { p.moveTo(x * R, -R * .55); p.lineTo(x * R * .95, -R * 1.45); }, '#d9cfbd', .035); },
  bear: (P, R) => { const h = soft([[-R * 1.1, -R * .1], [-R * 1.34, -R * .95], [-R * 1.24, -R * 2.2], [-R * .66, -R * 2.95], [R * .66, -R * 2.95], [R * 1.24, -R * 2.2], [R * 1.34, -R * .95], [R * 1.1, -R * .1], [R * .45, -R * .42], [-R * .45, -R * .42]]); P.L(h, '#3a303c', { d: 1, e: .03, in: () => { for (let i = 0; i < 34; i++) { const x = (-1.2 + (i * .37 % 1) * 2.4) * R, y = (-2.8 + (i * .23 % 1) * 2.5) * R; P.way((p) => { p.moveTo(x, y); p.quadraticCurveTo(x + .04, y + .1, x + (x > 0 ? .08 : -.08), y + .17); }, i % 3 ? '#5b4e5c' : '#241c28', .04, .9); } } }); },
};
HAT.boater = HAT.straw;
HAT.crown = (P, R, c = '#e9b43c') => { P.L(poly([[-R * .86, -R * .62], [-R * 1, -R * 1.5], [-R * .55, -R * 1.1], [-R * .3, -R * 1.72], [0, -R * 1.18], [R * .3, -R * 1.72], [R * .55, -R * 1.1], [R * 1, -R * 1.5], [R * .86, -R * .62], [0, -R * .76]]), c, { d: .9, e: .028 }); P.L(soft([[-R * .88, -R * .58], [-R * .9, -R * .84], [0, -R * .98], [R * .9, -R * .84], [R * .88, -R * .58], [0, -R * .72]]), lit(c, .3), { d: .4, e: .02 }); for (const [x, y, k] of [[-.5, -.82, C.brick], [0, -.9, C.teal], [.5, -.82, C.brick]]) P.L(oval(R * x, R * y, R * .1, R * .09), k, { d: .3, e: .012 }); for (const [x, y] of [[-1, -1.52], [-.3, -1.74], [.3, -1.74], [1, -1.52]]) P.L(oval(R * x, R * y, R * .09, R * .09), lit(c, .4), { d: .3, e: .012 }); };

/* 사람 한 명. o = { k: a 어른 | c 어린이 | t 아기, v: f|b|s, skin, hair, hs 머리 모양, hat: [모양, 색], top: [모양, 색, 무늬, 무늬색], pants, shoe,
   arms: [[각도, 굽힘], [각도, 굽힘]] (뒤쪽 팔, 앞쪽 팔. 앞모습은 왼쪽, 오른쪽), hold: [뒤손, 앞손], legs: 벌린 각도 | 'sit' | 0(따로), scarf, pack, beard, glasses, apron } */
const person = (o) => {
  const k = o.k || 'a', b = BODY[k], v = o.v || 'f', S = o.skin || SKIN[0], H = o.hair || HAIR[1], [tk, tc, pat, pc] = o.top || ['shirt', C.teal], R = b.R, pad = o.pad || (/umbrella|oar|colour/.test((o.hold || []).join()) ? 1 : 0);
  const up = (o.hat && (o.hat[0] === 'bear' || o.hat[0] === 'top' || o.hat[0] === 'toque') ? 1.6 : .55) + (o.hold && /balloon|umbrella/.test(o.hold.join()) ? 2.2 : 0);
  return [[-1.5 - pad, -(b.sho + R * 2.1 + up), 1.5 + pad, .06], (P, r) => {
    const cy = -b.sho - R * .86, lean = o.lean || 0, [A0, A1] = o.arms || [[-.18, .1], [.18, -.1]], sx = v === 's' ? b.w * .2 : b.w * .86, hipY = -b.hip, pants = o.pants || C.navy, shoe = o.shoe || C.ink, hold = o.hold || [], sleeve = o.sleeve || tc, ao = { short: o.short, glove: o.glove };
    const arm = (i) => { if (!(i ? A1 : A0)) return; const [a, bd] = i ? A1 : A0, x = v === 's' ? (i ? -.04 : .1) : (i ? sx : -sx); let h; P.at(x, -b.sho + .15, () => { h = armAt(P, b, a, bd, i || v !== 's' ? sleeve : lit(sleeve, -.18), S, ao); if (hold[i]) P.at(h[0], h[1], () => HOLD[hold[i]](P), o.tilt || 0); }); };
    P.at(0, 0, () => {
      if (o.pack && v !== 'b') P.L(round(-b.w * (v === 's' ? 1.5 : 1.15), -b.sho + .05, b.w * (v === 's' ? 1.1 : 2.3), b.sho - b.hip + .05, .2), o.pack, { d: .8, e: .026 });
      if (v === 's' || o.behind === 0) arm(0); if (o.behind === 1) arm(1);
      if (o.legs !== 0) {
        if (o.legs === 'sit') { const w = b.t * 1.15, l = b.hip * .62; for (const s of [-1, 1]) { const x = v === 's' ? .05 * s : s * b.w * .48; P.L(tube([[x, hipY + .02, w * 1.1], [x + (v === 's' ? l * .95 : s * .06), hipY + .12, w], [x + (v === 's' ? l : s * .08), hipY + .2 + l, w * .9]]), pants, { d: .6, e: .025 }); P.L(soft([[x + (v === 's' ? l - .14 : s * .08 - .15), hipY + l + .12], [x + (v === 's' ? l + .16 : s * .08 + .15), hipY + l + .12], [x + (v === 's' ? l + .36 : s * .1 + .19), hipY + l + .3], [x + (v === 's' ? l - .14 : s * .06 - .17), hipY + l + .3]]), shoe, { d: .5, e: .022 }); } }
        else for (const s of [-1, 1]) { const g = legCard(k, s < 0 && v === 's' ? lit(pants, -.15) : pants, shoe, o)[1], a = o.legs || .05; P.at(v === 's' ? 0 : s * b.w * .46, hipY - .02, () => g(P), v === 's' ? -s * a : 0, v === 's' ? 1 : s > 0 || v === 'b' ? .8 : -.8, 1); }
      }
      const W = v === 's' ? b.w * .84 : b.w, t = -b.sho, flare = tk === 'dress' ? 1.75 : tk === 'coat' ? 1.3 : 1.02, by = tk === 'dress' ? hipY + b.hip * (k === 'a' ? .52 : .42) : tk === 'coat' ? hipY + b.hip * .42 : hipY + .12;
      const body = soft([[-W * .5, t - .02], [-W * 1.06, t + .12], [-W * .98, (t + hipY) / 2], [-W * flare, by - .03], [-W * flare * .98, by + .03], [W * flare * .98, by + .03], [W * flare, by - .03], [W * .98, (t + hipY) / 2], [W * 1.06, t + .12], [W * .5, t - .02]]);
      P.L(body, tc, { d: 1, e: .03, g: [t, by, .12], in: pat ? () => PAT[pat](P, b, pc || C.cream, by) : null });
      if (tk === 'dress') for (const x of [-.5, .05, .55]) P.way((p) => { p.moveTo(x * W * .8, hipY); p.quadraticCurveTo(x * W * 1.2, (hipY + by) / 2, x * W * 1.6, by - .03); }, lit(tc, -.3), .03, .55);
      if (v === 'f') { if (tk === 'coat') { P.way((p) => { p.moveTo(0, t + .1); p.lineTo(0, by); }, lit(tc, -.4), .03); for (let y = t + .34; y < by - .12; y += .26) P.L(oval(.1, y, .045, .045), C.gold, { d: .3, e: .012 }); for (const s of [-1, 1]) P.L(poly([[0, t + .22], [s * W * .2, t - .04], [s * W * .62, t + .04], [s * W * .36, t + .32]]), lit(tc, .18), { d: .5, e: .02 }); }
        if (tk === 'shirt') { for (const s of [-1, 1]) P.L(poly([[0, t + .15], [s * W * .12, t - .02], [s * W * .46, t], [s * W * .32, t + .2]]), lit(tc, .25), { d: .4, e: .018 }); }
        if (o.vest) for (const s of [-1, 1]) P.L(poly([[s * W * .14, t + .06], [s * W * .98, t + .1], [s * W * .95, hipY + .04], [s * W * .2, hipY + .06]]), o.vest, { d: .6, e: .022 }); }
      if (v === 'b' && tk === 'coat') P.way((p) => { p.moveTo(0, hipY - .1); p.lineTo(0, by); }, lit(tc, -.35), .03);
      if (o.apron && v !== 'b') { P.L(soft([[-W * .6, t + .3], [W * .6, t + .3], [W * .86, hipY - .1], [W * .8, hipY + b.hip * .4], [-W * .8, hipY + b.hip * .4], [-W * .86, hipY - .1]]), o.apron, { d: .6, e: .024 }); P.ink(box(-W * .35, hipY - .02, W * .7, .05, 0), lit(o.apron, -.25)); }
      if (o.belt) P.L(box(-W * 1.02, hipY - .12, W * 2.04, .14, .01), o.belt, { d: .5, e: .02 });
      if (o.sash) P.L(poly([[-W * .9, t + .1], [-W * .55, t + .02], [W * .96, hipY - .12], [W * .96, hipY + .06]]), o.sash, { d: .5, e: .022 });
      if (o.pack && v === 'b') { const w = b.w * .82; P.L(round(-w, t + .1, w * 2, b.sho - b.hip - .02, .18), o.pack, { d: 1.1, e: .03, g: [t, hipY, .14] }); P.L(round(-w * .8, hipY - .46, w * 1.6, .38, .1), lit(o.pack, .15), { d: .5, e: .022 }); P.L(round(-w * .84, t + .16, w * 1.68, .2, .08), lit(o.pack, -.18), { d: .5, e: .02 }); P.ink(oval(0, t + .36, .05, .06), C.gold); }
      if (o.pack && v === 'f') for (const s of [-1, 1]) P.L(tube([[s * W * .5, t + .02, .06], [s * W * .66, t + .4, .055], [s * W * .7, t + .7, .05]]), lit(o.pack, -.15), { d: .4, e: .016 });
      if (o.pack && v === 's') P.L(tube([[-W * .1, t + .02, .06], [W * .3, t + .25, .055], [-W * .1, t + .62, .05]]), lit(o.pack, -.15), { d: .4, e: .016 });
      if (v !== 's' && v !== 'b' && o.behind !== 0) arm(0); if (v === 'b' && o.behind !== 0) arm(0);
      // 머리
      P.at((v === 's' ? .05 : 0) + (o.hx || 0), cy, () => {
        const hs = o.hs || 'short', f = v === 's' ? R * .2 : 0;
        P.L(box(-R * .26, R * .6, R * .52, R * .5), lit(S, -.12), { d: .3, e: .016 });
        if (v === 'b') { for (const s of [-1, 1]) P.L(oval(s * R * .98, R * .08, R * .16, R * .2), S, { d: .4, e: .018 }); }
        if (hs === 'long') P.L(soft([[-R * 1.1, -R * .5], [-R * 1.2, R * .8], [-R * 1.05, R * 1.75], ...(v === 'f' ? [[-R * .62, R * 1.72], [-R * .52, R * 1.1], [-R * .4, R * .6], [R * .4, R * .6], [R * .52, R * 1.1], [R * .62, R * 1.72]] : [[-R * .3, R * 1.6], [v === 's' ? R * .1 : R * .3, R * 1.6]]), [v === 's' ? R * .2 : R * 1.05, v === 's' ? R * .9 : R * 1.75], [v === 's' ? R * .6 : R * 1.2, v === 's' ? 0 : R * .8], [R * 1.05, -R * .5], [0, -R * 1.2]]), lit(H, -.12), { d: .8, e: .026 });
        if (hs === 'pony') P.L(tube([[-R * .85, -R * .5, R * .2], [-R * 1.5, -R * .1, R * .3], [-R * 1.45, R * .7, R * .1]]), H, { d: .7, e: .024 });
        if (hs === 'pig') for (const s of v === 's' ? [-1] : [-1, 1]) { P.L(tube([[s * R * .95, -R * .1, R * .18], [s * R * 1.42, R * .3, R * .27], [s * R * 1.3, R * 1.05, R * .08]]), H, { d: .6, e: .022 }); P.ink(oval(s * R * 1, 0, R * .13, R * .13), C.brick); }
        if (hs === 'bun') P.L(crown(v === 's' ? -R * .75 : 0, -R * 1.15, R * .46, R * .42, 7, rng(4), .12), H, { d: .8, e: .024 });
        if (v !== 'b') {
          const hb = hs === 'bob' ? 1.28 : hs === 'curly' ? 1.25 : 1.1; if (hs !== 'bald') P.L(hs === 'curly' ? crown(-f * .5, -R * .15, R * 1.26, R * 1.2, 11, rng(9), .1) : soft([[-R * hb, -R * .2], [-R * (hs === 'bob' ? 1.25 : 1.05), R * (hs === 'bob' ? .95 : .35)], [-R * .5, R * (hs === 'bob' ? 1.05 : .5)], [R * .5, R * (hs === 'bob' && v !== 's' ? 1.05 : .4)], [R * (hs === 'bob' ? 1.25 : 1.05), R * (hs === 'bob' && v !== 's' ? .95 : .2)], [R * hb * .98, -R * .3], [R * .6, -R * 1.18], [-R * .6, -R * 1.18]]), lit(H, -.1), { d: .8, e: .026 });
          P.L(soft([[-R * .95 + f, -R * .15], [-R * .86 + f, R * .5], [-R * .38 + f, R * .94], [R * .38 + f * .8, R * .94], [R * .84 + f * .6, R * .5], [R * .95 + f * .5, -R * .1], [R * .7, -R * .82], [-R * .6, -R * .82]]), S, { d: .7, e: .026, g: [-R, R, .05] });
          if (v === 's') { P.L(oval(R * 1.02, R * .2, R * .15, R * .13), S, { d: .35, e: .016 }); P.L(oval(-R * .42, R * .12, R * .15, R * .2), lit(S, -.04), { d: .35, e: .016 }); }
          const ex = R * .4, ey = R * .06, q = R / .46; if (o.sleep) for (const s of [-1, 1]) smile(P, f * 1.6 + s * ex, ey, .08); else for (const s of [-1, 1]) eye(P, f * 1.6 + s * ex * (v === 's' ? .78 : 1), ey, q * (v === 's' && s > 0 ? .88 : 1) * (k === 'a' ? .86 : 1));
          if (k === 'a') for (const s of [-1, 1]) P.way((p) => { const x = f * 1.6 + s * ex * (v === 's' ? .78 : 1); p.moveTo(x - .07 * q, ey - R * .32); p.quadraticCurveTo(x, ey - R * .41, x + .07 * q, ey - R * .32); }, lit(H, -.2), .032, .9);
          for (const s of [-1, 1]) cheek(P, f * 1.5 + s * R * .62 * (v === 's' ? .8 : 1), R * .4, q * .84);
          if (o.beard) P.L(soft([[-R * .84 + f, R * .25], [-R * .7 + f, R * .9], [f, R * 1.25], [R * .72 + f, R * .9], [R * .84 + f * .6, R * .25], [R * .4 + f, R * .5], [f * 1.4, R * .4], [-R * .4 + f, R * .5]]), o.beard, { d: .5, e: .02 });
          if (o.mouth === 'o') P.ink(oval(f * 1.6, R * .55, .055, .075), '#8a3b33'); else if (o.mouth === 'wow') { P.ink(soft([[f * 1.6 - .12, R * .42], [f * 1.6 + .12, R * .42], [f * 1.6 + .07, R * .68], [f * 1.6 - .07, R * .68]]), '#8a3b33'); } else smile(P, f * 1.6, R * .48, .1 * q);
          if (o.mous) P.L(soft([[f * 1.6 - R * .42, R * .46], [f * 1.6 - R * .1, R * .26], [f * 1.6 + R * .1, R * .26], [f * 1.6 + R * .42, R * .46], [f * 1.6, R * .42]]), o.mous, { d: .35, e: .014 });
          P.ink(oval(f * 1.9, R * .25, .035 * q, .025 * q), lit(C.blush, -.1), .8);
          if (o.glasses) { for (const s of [-1, 1]) P.line(oval(f * 1.6 + s * ex * (v === 's' ? .8 : 1), ey, R * .27, R * .25), C.ink, .03); P.way((p) => { p.moveTo(f * 1.6 - R * .1, ey); p.lineTo(f * 1.6 + R * .1, ey); }, C.ink, .03); }
          // 앞머리
          if (hs !== 'bald') { const fr = hs === 'curly' ? crown(-R * .05, -R * .82, R * .98, R * .42, 8, rng(5), .2) : hs === 'short' ? soft([[-R * 1.06, -R * .02], [-R * 1.08, -R * .7], [-R * .5, -R * 1.2], [R * .4, -R * 1.22], [R * 1.04, -R * .72], [R * 1.02, -R * .12], [R * .78, -R * .5], [R * .3, -R * .42], [-R * .1, -R * .62], [-R * .7, -R * .42]]) : soft([[-R * 1.1, R * .15], [-R * 1.1, -R * .7], [-R * .45, -R * 1.2], [R * .45, -R * 1.2], [R * 1.08, -R * .7], [R * 1.06, R * .05], [R * .84, -R * .4], [R * .2, -R * .34], [-R * .3, -R * .46], [-R * .82, -R * .3]]); P.L(fr, H, { d: .6, e: .026 }); for (const x of [-.55, -.1, .4]) P.way((p) => { p.moveTo(x * R * .7, -R * 1.05); p.quadraticCurveTo(x * R, -R * .8, x * R * 1.15, -R * .58); }, lit(H, .25), .025, .7); }
          else for (const s of [-1, 1]) P.L(crown(s * R * .98, R * .02, R * .2, R * .34, 6, rng(6), .12), H, { d: .4, e: .018 });
        } else if (hs === 'bald') { P.L(oval(0, -R * .05, R * .98, R), S, { d: .8, e: .026 }); P.L(soft([[-R, -R * .1], [-R * .95, R * .6], [0, R * .85], [R * .95, R * .6], [R, -R * .1], [0, R * .2]]), H, { d: .5, e: .022 }); }
        else { const lo = hs === 'bob' ? 1.05 : hs === 'long' ? 1.1 : .82; P.L(hs === 'curly' ? crown(0, -R * .1, R * 1.2, R * 1.15, 11, rng(9), .1) : soft([[-R * 1.06, -R * .2], [-R * (hs === 'bob' ? 1.16 : 1), R * .55], [-R * .5, R * lo], [R * .5, R * lo], [R * (hs === 'bob' ? 1.16 : 1), R * .55], [R * 1.06, -R * .2], [R * .6, -R * 1.18], [-R * .6, -R * 1.18]]), H, { d: .8, e: .028, g: [-R, R, .1] }); for (const x of [-.62, -.3, 0, .32, .62]) P.way((p) => { p.moveTo(x * R * .35, -R * .95); p.quadraticCurveTo(x * R * 1.3, -R * .2, x * R * 1.1, R * (lo - .18)); }, lit(H, x === 0 ? -.25 : .2), .028, .6); if (hs === 'pony') P.L(tube([[0, -R * .55, R * .14], [R * .1, R * .2, R * .3], [0, R * 1.3, R * .08]]), lit(H, .08), { d: .8, e: .024 }).ink(oval(0, -R * .5, R * .17, R * .12), C.brick); }
        if (o.hat) HAT[o.hat[0]](P, R, o.hat[1], v);
        if (o.chin) P.way((p) => { p.moveTo(-R * .9, -R * .1); p.quadraticCurveTo(-R * .7, R * .95, 0, R); p.quadraticCurveTo(R * .7, R * .95, R * .9, -R * .1); }, C.gold, .04);
      }, o.nod || 0);
      if (o.scarf) { const tail = v !== 'b'; P.L(soft([[-W * .78, t - .1], [-W * .82, t + .12], [0, t + .24], [W * .82, t + .12], [W * .78, t - .1], [0, t + .02]]), o.scarf, { d: .7, e: .024 }); if (tail) P.at(v === 's' ? -W * .5 : W * .3, t + .1, () => { P.L(tube([[0, 0, .12], [.03, .3, .11], [-.02, .62, .13]]), o.scarf, { d: .6, e: .022 }); P.ink(box(-.12, .44, .24, .06, 0), lit(o.scarf, .5)); }, v === 's' ? .5 : 0); }
      if (v === 's' && o.behind !== 1) arm(1); if (v !== 's' && o.behind !== 1) arm(1);
      if (o.extra) o.extra(P, b);
    }, lean);
  }];
};
// 쪼그려 앉은 사람(옆모습): 무릎을 굽히고 몸을 낮춰요
const crouch = (o) => { const k = o.k || 'a', b = BODY[k], h = b.hip, d = h * .46, c = o.pants || C.navy, sh = o.shoe || C.ink, a = person({ ...o, v: 's', legs: 0, lean: o.lean ?? .16 }); return [a[0], (P, r) => { const leg = (x, q) => { P.L(tube([[x - .06, -h + d, b.t * 1.25], [x + h * .44, -h * .62, b.t * 1.2], [x + h * .2, -.12, b.t]]), q, { d: .6, e: .024 }); P.L(soft([[x + h * .2 - .15, -.18], [x + h * .2 + .1, -.2], [x + h * .2 + .36, -.08], [x + h * .2 + .36, .03], [x + h * .2 - .15, .03]]), sh, { d: .5, e: .022 }); }; leg(.12, lit(c, -.16)); leg(-.08, c); P.at(-.06, d, () => a[1](P, r)); }]; };
// 걷는 사람: 다리와 팔을 따로 오려 흔들어요
const walker = (o) => { const k = o.k || 'a', b = BODY[k], tc = o.sleeve || (o.top || [0, C.teal])[1], S = o.skin || SKIN[0], sw = o.swing ?? .5; return { art: person({ ...o, v: 's', legs: 0, arms: o.arms || [0, 0] }), k, legs: [legCard(k, lit(o.pants || C.navy, -.15), o.shoe || C.ink, o), legCard(k, o.pants || C.navy, o.shoe || C.ink, o)], armc: o.arms ? [] : [armCard(k, lit(tc, -.15), S, { bend: .3, ...o }), armCard(k, tc, S, { bend: .3, ...o })], b, sw }; };
