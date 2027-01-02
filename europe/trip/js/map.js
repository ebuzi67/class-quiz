// 유럽 지도와 비행. 나라를 고르면 탑승권이 나오고, 비행기를 끌어 그 나라까지 데려가요.
const Chart = {
  base: null, key: '',
  // 어떤 창에서든 열 나라의 핀과 이름표가 다 보이게: 가장 위(노르웨이)와 가장 아래(스페인)를 화면 안에 넣고, 남는 자리가 있으면 나래 말풍선 몫으로 아래를 비워요
  fit() {
    const w = UI.w, h = UI.h, u = UI.u, T = UI.tall, ys = ORDER.map((id) => MAP.city[id][1]), up = Math.min(...ys), dn = Math.max(...ys), top = (T ? 150 : 82) * u, low = (T ? 240 : 44) * u;
    this.m = Math.min(T ? Math.max(w / 560, h / 1020) : Math.max(w / 860, h / 560), (h - top - low) / (dn - up)); const hw = w / 2 / this.m, free = h - top - low - (dn - up) * this.m;
    this.cx = T ? -22 : Math.min(Math.max(-4, hw - 449), 560 - hw); this.cy = up + (h / 2 - top - Math.max(0, free - (T ? 0 : 84 * u)) / 2) / this.m;
  },
  at(x, y) { return [UI.w / 2 + (x - this.cx) * this.m, UI.h / 2 + (y - this.cy) * this.m]; },
  city(id) { return id === 'home' ? [UI.w + 60 * UI.u, UI.h * .46] : this.at(...MAP.city[id]); },
  draw(g) {
    const k = UI.w + 'x' + UI.h + 'x' + UI.D; if (this.key !== k) { this.key = k; this.fit(); this.make(); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.base, 0, 0); g.setTransform(UI.D, 0, 0, UI.D, 0, 0);
  },
  make() {
    const D = UI.D, c = mk(UI.w * D, UI.h * D), x = c.getContext('2d'), m = this.m, [ox, oy] = this.at(0, 0); J = rng(5); const r = rng(6); x.fillStyle = '#9cc9d2'; x.fillRect(0, 0, c.width, c.height); const s = m * D; x.setTransform(s, 0, 0, s, ox * D, oy * D); const P = new Paper(x, s);
    const X0 = this.cx - UI.w / 2 / m, X1 = this.cx + UI.w / 2 / m, Y0 = this.cy - UI.h / 2 / m, Y1 = this.cy + UI.h / 2 / m, rx = () => X0 + r() * (X1 - X0), ry = () => Y0 + r() * (Y1 - Y0);
    for (let i = 0; i < 300; i++) { const a = rx(), b = ry(); if (i % 3) P.ink(oval(a, b, 6 + r() * 20, 2 + r() * 6), r() < .5 ? '#8fc0cb' : '#aed5da', .3); else P.way((p) => { p.moveTo(a, b); p.quadraticCurveTo(a + 2.5, b - 2.5, a + 5, b); p.quadraticCurveTo(a + 7.5, b - 2.5, a + 10, b); }, '#dceeee', 1, .8); }
    const H = (d) => new Path2D(d); x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = 'rgba(214,236,236,.55)'; x.stroke(H(MAP.land)); for (const id of ORDER) x.stroke(H(MAP.ten[id]));
    P.L(H(MAP.land), '#eadfc4', { d: 12, e: .6, sa: .38 });
    for (const id of ORDER) { const col = NATION[id].open ? NATION[id].col : mix(NATION[id].col, '#eadfc4', .55); P.L(H(MAP.ten[id]), col, { d: 9, e: .7, sa: .42, in: () => { const [a, b] = MAP.city[id]; for (let i = 0; i < 70; i++) P.ink(oval(a + (r() - .5) * 190, b + (r() - .5) * 200, 3 + r() * 8, 1.5 + r() * 3), r() < .5 ? lit(col, .12) : lit(col, -.1), .45); } }); }
    // 산과 숲, 물고기 같은 지도 위의 작은 장식
    const hill = (a, b, s2, c1) => P.at(a, b, () => { P.L(poly([[-7, 0], [-1, -11], [4, 0]], .3), c1, { d: 5, e: .5 }); P.ink(poly([[-3.2, -7], [-1, -11], [.9, -6.6], [-.6, -7.6], [-1.8, -6.2]], .1), '#fbf6ea'); P.L(poly([[0, 0], [5, -8], [10, 0]], .3), lit(c1, -.12), { d: 5, e: .5 }); P.ink(poly([[3.2, -5.2], [5, -8], [6.6, -5.4], [5, -4.6]], .1), '#fbf6ea'); }, 0, s2), fir = (a, b) => P.at(a, b, () => { P.L(poly([[-2.8, 0], [0, -7], [2.8, 0]], .2), '#7b9a6c', { d: 3, e: .4 }); P.L(poly([[-2.1, -3], [0, -9], [2.1, -3]], .2), '#8dab78', { d: 3, e: .4 }); });
    for (const [a, b, s2] of [[-8, 101, 1], [6, 97, .9], [22, 94, 1.05], [41, 91, .9], [-122, 196, .9], [-136, 192, .8], [-4, -196, 1], [-16, -176, .9], [18, -240, 1], [30, -262, .8], [128, 14, .8], [142, 20, .9]]) hill(a, b, s2, '#a59a90');
    for (const [a, b] of [[24, 62], [31, 65], [14, 60], [52, -184], [60, -176], [48, -168], [66, -192], [78, -210], [110, -20], [118, -14], [-128, -84], [-134, -92], [150, 60], [-62, 120], [-54, 126]]) fir(a, b);
    for (const [a, b, f] of [[-236, 70, 1], [-60, -52, -1], [-262, -90, 1], [-10, 214, 1]]) P.at(a, b, () => { P.L(soft([[-7, 0], [-2, -4], [5, -3], [8, 0], [5, 3], [-2, 4]]), '#7fb0bd', { d: 4, e: .5 }); P.L(poly([[-6, 0], [-11, -4], [-11, 4]], .2), '#7fb0bd', { d: 3, e: .5 }); P.ink(oval(5, -.8, .7, .7), C.ink); }, 0, f, 1);
    x.setTransform(1, 0, 0, 1, 0, 0); Stage.prototype.paperOver.call({ dpr: D }, c);
    const v = x.createRadialGradient(c.width / 2, c.height * .48, c.height * .45, c.width / 2, c.height / 2, Math.max(c.width, c.height) * .72); v.addColorStop(0, 'rgba(64,52,104,0)'); v.addColorStop(1, 'rgba(64,52,104,.22)'); x.fillStyle = v; x.fillRect(0, 0, c.width, c.height); this.base = c;
  },
};
// 비행기, 구름, 나래 얼굴: 여러 화면에서 쓰는 작은 그림
const Bits = {
  q: 0, set: {}, get(k, f) { const key = k + '@' + Math.round(UI.u * UI.D * 40); let s = this.set[key]; if (!s) { const ks = Object.keys(this.set); if (ks.length > 150) for (const a of ks.slice(0, 40)) delete this.set[a]; s = this.set[key] = f(Math.max(14, UI.u * UI.D * 40)); } return s; },
  // art를 크기 k(칸 하나의 픽셀)로 그려 두고 붙여요
  put(g, key, art, x, y, k, o = {}) { const s = this.get(key + '/' + Math.round(k * 2), () => print([art[0][0] - .25, art[0][1] - .25, art[0][2] + .35, art[0][3] + .35], k * UI.D, art[1], { shadow: o.sh !== false, glow: 0, seed: o.seed || 5, edge: o.edge })); g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.flip || 1) * k * (o.s || 1), k * (o.s || 1)); if (o.a != null) g.globalAlpha = o.a; if (o.sh !== false && s.sh) { const a = g.globalAlpha; g.globalAlpha = a * .36; g.drawImage(s.sh, s.x + (o.lift || .1) * (o.flip || 1), s.y + (o.lift || .1), s.w, s.h); g.globalAlpha = a; } g.drawImage(s.img, s.x, s.y, s.w, s.h); o.over?.(g, k); g.restore(); },
  plane(g, x, y, k, rot, flip, t, high = 1) { const s = this.get('plane/' + Math.round(k * 2), () => print(A.plane[0], k * UI.D, A.plane[1], { glow: 0 })); g.save(); g.translate(x + 26 * high * UI.u, y + 46 * high * UI.u); g.rotate(rot); g.scale(k * flip * .92, k * .92); g.globalAlpha = .34; g.drawImage(s.sh, s.x, s.y + 1.4, s.w, s.h); g.restore(); g.save(); g.translate(x, y); g.rotate(rot); g.scale(k * flip, k); g.drawImage(s.img, s.x, s.y + 1.4, s.w, s.h); g.translate(3.5, -.1); g.rotate(t * 26); const p = this.get('prop/' + Math.round(k * 2), () => print(A.prop[0], k * UI.D, A.prop[1], { shadow: false })); g.drawImage(p.img, p.x, p.y, p.w, p.h); g.restore(); },
  clouds(g, t, list) { for (const [i, [x, y, k, v]] of list.entries()) { const X = ((x * UI.w + t * v * UI.u) % (UI.w + 360 * UI.u)) - 120 * UI.u; this.put(g, 'cloud' + i % 3, A.cloud(i % 3), X, y * UI.h, 26 * UI.u * k, { lift: 1.1 }); } },
  narae(g, x, y, k, o = {}) { this.put(g, 'naraeL', A.naraeLeg, x - .25 * k * (o.flip || 1), y - 1.42 * k, k, { ...o, sh: false }); this.put(g, 'naraeL', A.naraeLeg, x + .2 * k * (o.flip || 1), y - 1.42 * k, k, { ...o, sh: false }); this.put(g, 'narae', A.narae, x, y, k, o); this.put(g, 'naraeW', A.naraeWing, x - .35 * k * (o.flip || 1), y - 2.35 * k, k, { ...o, rot: (o.wing ?? Math.sin(App.clock * 1.7) * .05 - .05) * (o.flip || 1), sh: false }); },
};
// 나래가 알려 주는 말: 얼굴 동그라미와 종이 말풍선. 그림 아래쪽에만 놓아서 장면을 가리지 않아요.
const naraeSays = (g, lines, x, y, w, o = {}) => {
  const u = UI.u, px = (o.px || 23) * u, ls = (Array.isArray(lines) ? lines : [lines]).flatMap((t) => UI.wrap(t, px, w - 118 * u, 'TripTitle')), h = Math.max(74 * u, (26 + ls.length * 31) * u), y0 = y - h;
  UI.keep('say' + ls.join('/') + w, x, y0, w, h, (q, P) => { UI.sheet(P, 44 * u, 0, w - 44 * u, h, C.cream, 1); const c = [44 * u, h / 2], R = 41 * u; P.L(oval(c[0], c[1], R, R), C.gold, { d: 40 * u, e: 1.4 }); P.ink(oval(c[0], c[1], R * .88, R * .88), '#a9d0da'); q.save(); q.clip(oval(c[0], c[1], R * .88, R * .88)); q.translate(c[0] - 17 * u, c[1] + 100 * u); q.scale(27 * u, 27 * u); A.narae[1](new Paper(q, 27 * u * UI.D), rng(3)); q.restore(); ls.forEach((t, i) => UI.text(q, t, 100 * u, h / 2 + (i - (ls.length - 1) / 2) * 31 * u, px, i && o.two ? C.ink : o.two ? C.brick2 : C.navy)); });
  return [y0, h];
};
