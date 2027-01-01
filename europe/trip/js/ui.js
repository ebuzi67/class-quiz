const TALL = .71;                                       // 세로 화면에서 그림 무대가 차지하는 높이
// 종이 이름표, 단추, 카드. 화면에 그린 것 위에 투명한 단추를 얹어 손가락, 마우스, 자판 모두 쓸 수 있어요.
const UI = {
  w: 0, h: 0, D: 1, u: 1, hits: [], held: new Map(), g: null, focus: null,
  size(w, h, D) { this.w = w; this.h = h; this.D = D; this.tall = h > w * 1.08; this.u = this.tall ? clamp(Math.min(w / 700, h / 1080), .5, 1.5) : clamp(Math.min(w / 1180, h / 740), .52, 1.6); this.held.clear(); },
  begin(g) { this.g = g; this.hits = []; g.setTransform(this.D, 0, 0, this.D, 0, 0); g.globalAlpha = 1; },
  hit(id, name, x, y, w, h, fn, o = {}) { this.hits.push({ id, name, x, y, w, h, fn, ...o }); },
  // 한 번 그린 종이는 들고 있다가 그대로 다시 써요
  keep(key, x, y, w, h, fn, fib) { const D = this.D, m = 14 * this.u, g = this.g; let c = this.held.get(key); if (!c) { c = mk((w + 2 * m) * D, (h + 2 * m) * D); const q = c.getContext('2d'); q.setTransform(D, 0, 0, D, m * D, m * D); fn(q, new Paper(q, D), w, h); if (fib) fiber(c, fib); this.held.set(key, c); if (this.held.size > 90) this.held.delete(this.held.keys().next().value); } else { this.held.delete(key); this.held.set(key, c); } g.drawImage(c, x - m, y - m, w + 2 * m, h + 2 * m); },
  face: (t) => (/[¡¿\u00c0-\u024f]/.test(t) ? 'TripText' : 'TripTitle'),                   // 제목 글꼴에 없는 유럽 글자는 본문 글꼴로
  text(g, t, x, y, px, col = C.ink, al = 'left', font = UI.face(t)) { g.font = `${px}px ${font}, TripText, "Apple SD Gothic Neo", sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); },
  width(t, px, font = UI.face(t)) { const g = this.g; g.font = `${px}px ${font}, TripText, "Apple SD Gothic Neo", sans-serif`; return g.measureText(t).width; },
  wrap(t, px, w, font = 'TripText') { const out = []; for (const para of t.split('\n')) { let l = ''; for (const a of para.split(' ')) { const n = l ? l + ' ' + a : a; if (this.width(n, px, font) > w && l) { out.push(l); l = a; } else l = n; } out.push(l); } return out; },
  sheet(P, x, y, w, h, col, d = 1, seed = 1) { const u = this.u; J = rng(Math.round(w) + seed); P.L(poly([[x, y + 1], [x + w * .5, y - 1], [x + w, y + 1], [x + w - 1, y + h], [x + w * .4, y + h + 1], [x + 1, y + h - 1]], 1.2 * u), col, { d: 46 * d * u, e: 1.3 }); const { c } = P; c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .55; c.fillStyle = c.createPattern(sheet(), 'repeat'); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.fill(); c.restore(); },
  label(t, x, y, px, bg = C.cream, col = C.navy, al = 'center') { const w = this.width(t, px) + px * 1.3, h = px * 1.7, x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; this.keep('L' + t + px + bg, x0, y - h / 2, w, h, (q, P) => { this.sheet(P, 0, 0, w, h, bg); this.text(q, t, w / 2, h / 2 + px * .05, px, col, 'center'); }); return [x0, w]; },
  // 단추: o = { col, ink, icon, px, off }
  button(id, t, x, y, w, h, fn, o = {}) {
    const col = o.off ? '#cfc3ab' : o.col || C.brick, ink = o.off ? '#f6efdf' : o.ink || '#fffaf0'; let px = o.px || h * .42; if (o.stack) { this.stackBtn(id, t, x, y, w, h, fn, o, col, ink); return; } if (t) { const room = w - h * (o.icon ? 1.05 : .5); while (this.width(t, px) > room && px > 8) px *= .95; }
    const press = this.focus === id ? 1 : 0, key = ['B', t, w, h, col, o.icon || '', px, o.icoCol || ''].join('|');
    this.keep(key, x, y, w, h, (q, P) => { this.sheet(P, 0, 0, w, h, col, 1.3); const tw = t ? this.width.call({ g: q }, t, px) : 0, is = h * .56, gap = t && o.icon ? h * .16 : 0; let a = (w - tw - (o.icon ? is + gap : 0)) / 2; if (o.icon && !o.after) { q.save(); q.translate(a + is / 2, h / 2); q.scale(is, is); ICON[o.icon](new Paper(q, is * this.D), o.icoCol || ink); q.restore(); a += is + gap; } if (t) { this.text(q, t, a, h / 2 + px * .06, px, ink); a += tw + gap; } if (o.icon && o.after) { q.save(); q.translate(a + is / 2, h / 2); q.scale(is, is); ICON[o.icon](new Paper(q, is * this.D), o.icoCol || ink); q.restore(); } });
    if (press) { const g = this.g; g.strokeStyle = C.navy; g.lineWidth = 3 * this.u; g.strokeRect(x - 4 * this.u, y - 4 * this.u, w + 8 * this.u, h + 8 * this.u); }
    if (fn) this.hit(id, o.name || t || id, x, y, w, h, fn, { off: o.off });
  },
  stackBtn(id, t, x, y, w, h, fn, o, col, ink) { const px = Math.min(h * .26, w * .2), is = Math.min(h * .52, w * .5); this.keep(['S', t, w, h, col].join('|'), x, y, w, h, (q, P) => { this.sheet(P, 0, 0, w, h, col, 1.4); q.save(); q.translate(w / 2, h * .36); q.scale(is, is); ICON[o.icon](new Paper(q, is * this.D), ink); q.restore(); this.text(q, t, w / 2, h * .8, px, ink, 'center'); }); if (fn) this.hit(id, t, x, y, w, h, fn); },
  // 아래를 접은 카드가 일어서요
  rise(t, y, fn) { const g = this.g, k = t > 1 ? 1 : 1 - Math.exp(-t * 9) * Math.cos(t * 13); if (k >= .999 && k <= 1.001) { fn(); return; } g.save(); g.translate(0, y); g.scale(1, Math.max(.01, k)); g.translate(0, -y); fn(); g.restore(); },
  dim(a = .34) { const g = this.g; g.fillStyle = `rgba(51,41,58,${a})`; g.fillRect(0, 0, this.w, this.h); this.hits = this.hits.filter((q) => q.keep); },
};
// 작은 그림 단추에 쓰는 오린 모양 (가운데가 0, 크기 1)
const stroke = (P, f, col, w = .12) => P.way(f, col, w);
const ICON = {
  next: (P, c) => stroke(P, (p) => { p.moveTo(-.36, 0); p.lineTo(.34, 0); p.moveTo(.04, -.3); p.lineTo(.36, 0); p.lineTo(.04, .3); }, c, .15),
  back: (P, c) => stroke(P, (p) => { p.moveTo(.36, 0); p.lineTo(-.34, 0); p.moveTo(-.04, -.3); p.lineTo(-.36, 0); p.lineTo(-.04, .3); }, c, .15),
  close: (P, c) => stroke(P, (p) => { p.moveTo(-.28, -.28); p.lineTo(.28, .28); p.moveTo(.28, -.28); p.lineTo(-.28, .28); }, c, .16),
  check: (P, c) => stroke(P, (p) => { p.moveTo(-.36, .02); p.lineTo(-.1, .28); p.lineTo(.38, -.28); }, c, .17),
  map: (P, c) => { for (let i = 0; i < 3; i++) P.ink(poly([[-.48 + i * .33, -.34 + (i % 2) * .09], [-.17 + i * .33, -.25 - (i % 2) * .09], [-.17 + i * .33, .36 - (i % 2) * .09], [-.48 + i * .33, .27 + (i % 2) * .09]], 0), i % 2 ? lit(c, -.18) : c); P.way((p) => { p.moveTo(-.34, .1); p.quadraticCurveTo(-.1, -.2, .08, .06); p.quadraticCurveTo(.2, .2, .34, -.08); }, C.brick, .07); },
  book: (P, c) => { P.ink(round(-.36, -.46, .72, .92, .08), c); P.ink(box(-.36, -.46, .12, .92, 0), lit(c, -.2)); P.line(oval(.06, -.08, .2, .2), C.navy, .05); P.way((p) => { p.moveTo(-.14, -.08); p.lineTo(.26, -.08); p.ellipse(.06, -.08, .09, .2, 0, 0, 6.28); }, C.navy, .04); P.ink(box(-.12, .22, .36, .07, 0), C.navy); },
  sound: (P, c) => { P.ink(poly([[-.44, -.16], [-.22, -.16], [.04, -.4], [.04, .4], [-.22, .16], [-.44, .16]], 0), c); stroke(P, (p) => { p.arc(.06, 0, .24, -.8, .8); p.moveTo(.06 + .4 * Math.cos(-.85), .4 * Math.sin(-.85)); p.arc(.06, 0, .4, -.85, .85); }, c, .09); },
  mute: (P, c) => { P.ink(poly([[-.44, -.16], [-.22, -.16], [.04, -.4], [.04, .4], [-.22, .16], [-.44, .16]], 0), c); stroke(P, (p) => { p.moveTo(.18, -.16); p.lineTo(.46, .16); p.moveTo(.46, -.16); p.lineTo(.18, .16); }, c, .1); },
  plane: (P, c) => { P.ink(soft([[-.5, .02], [-.44, -.28], [-.34, -.28], [-.22, -.07], [.3, -.1], [.5, .02], [.3, .12], [-.3, .12]]), c); P.ink(poly([[-.08, 0], [.14, 0], [-.1, .4], [-.24, .4]], .005), c); P.ink(poly([[0, -.06], [.14, -.06], [-.02, -.34], [-.12, -.34]], .005), lit(c, -.15)); },
  bag: (P, c) => { stroke(P, (p) => { p.moveTo(-.16, -.24); p.lineTo(-.16, -.42); p.lineTo(.16, -.42); p.lineTo(.16, -.24); }, c, .09); P.ink(round(-.44, -.26, .88, .66, .1), c); for (const x of [-.26, .2]) P.ink(box(x, -.26, .07, .66, 0), lit(c, -.25)); },
  play: (P, c) => P.ink(poly([[-.26, -.38], [.4, 0], [-.26, .38]], .01), c),
  again: (P, c) => { stroke(P, (p) => { p.arc(0, 0, .32, -.5, 4.3); }, c, .13); P.ink(poly([[.1, -.48], [.5, -.3], [.18, .04]], .005), c); },
  left2: (P, c) => { stroke(P, (p) => { p.ellipse(0, .04, .36, .24, 0, -.6, 3.3); }, c, .12); P.ink(poly([[-.56, .04], [-.14, .04], [-.35, -.3]], .005), c); },
  right2: (P, c) => P.at(0, 0, () => ICON.left2(P, c), 0, -1, 1),
  list: (P, c) => { for (const y of [-.28, 0, .28]) { P.ink(oval(-.34, y, .08, .08), c); P.ink(box(-.16, y - .06, .6, .12, 0), c); } },
  home: (P, c) => { P.ink(poly([[-.48, -.02], [0, -.44], [.48, -.02], [.34, -.02], [.34, .4], [-.34, .4], [-.34, -.02]], .005), c); P.ink(box(-.1, .1, .2, .3, 0), lit(c, -.3)); },
  talk: (P, c) => { P.ink(round(-.46, -.38, .92, .6, .2), c); P.ink(poly([[-.2, .16], [.04, .16], [-.22, .44]], 0), c); for (const x of [-.22, 0, .22]) P.ink(oval(x, -.08, .06, .06), lit(c, -.5)); },
  left: (P, c) => foot(P, c, -1), right: (P, c) => foot(P, c, 1),
  lock: (P, c) => { stroke(P, (p) => { p.moveTo(-.2, -.04); p.lineTo(-.2, -.22); p.arc(0, -.22, .2, Math.PI, 0); p.lineTo(.2, -.04); }, c, .1); P.ink(round(-.34, -.06, .68, .48, .08), c); },
};
const foot = (P, c, s) => P.at(0, 0, () => { P.ink(soft([[-.16, -.42], [.1, -.46], [.24, -.2], [.16, .1], [-.12, .1], [-.2, -.16]]), c); P.ink(soft([[-.12, .2], [.14, .2], [.16, .42], [-.1, .46]]), c); }, s * .12, s);
