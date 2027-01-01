// 팝업 무대: 장소 한 곳을 종이 조각으로 세우고, 걷고, 이야기를 여는 일을 해요.
// 좌표: x 오른쪽, y 위, z 앞쪽(보는 사람 쪽). 단위는 칸.
const PITCH = 36 * Math.PI / 180, sinP = Math.sin(PITCH), cosP = Math.cos(PITCH), DIST = 92, HZ = -19, UP = .9;   // UP: 세운 종이의 높이가 화면에서 보이는 비율

// 여행하는 어린이 둘
const KIDS = [
  { k: 'c', top: ['coat', C.teal], hs: 'bob', hat: ['beret', C.cream], scarf: '#e0a24a', pack: C.brick, pants: '#4a5f86', shoe: C.brick2 },
  { k: 'c', top: ['coat', '#dba544'], hs: 'short', hair: HAIR[0], hat: ['cap', C.brick], scarf: C.cream, pack: C.navy, pants: '#5f6f58', shoe: C.ink },
];

class Stage {
  constructor() { this.kid = 0; this.still = false; this.w = 0; this.clock = 0; this.def = null; this.onflap = null; }
  size(w, h, dpr) {
    this.w = this.vw = w; this.h = h; this.dpr = dpr; const wide = w / h;
    this.S = Math.min(w / (wide > 1 ? 42 : 27), h / (wide > 1 ? 26 : 31)); this.S = Math.max(this.S, w / 62);
    this.cx = w / 2; this.cy = h * (wide > 1 ? .6 : .55); this.bakes = null; this.groundC = null; this.lightC = null; this.span(this.def);
  }
  // 세로 화면에서는 장면을 옆으로 넓게 만들어 두고, 이야기를 열거나 손가락으로 밀면 그쪽을 보여 줘요
  span(def) { const ok = def && !def.strip && def.tags.length && this.vw <= this.h; this.w = ok ? Math.max(this.vw, this.S * 43) : this.vw; this.cx = this.w / 2; this.pan = this.want = 0; }
  get side() { return (this.vw - this.w) / 2 - (this.pan || 0) * this.S; }
  get room() { return (this.w - this.vw) / 2 / this.S; }
  look(x) { this.want = clamp(x > 7 ? x - 7 : x < -7 ? x + 7 : 0, -this.room, this.room); }
  slide(px) { this.pan = this.want = clamp(this.pan - px / this.S, -this.room, this.room); }
  proj(x, y, z) { x -= this.cam || 0; const k = DIST / (DIST - z * cosP), s = this.S * k; return [this.cx + x * s, this.cy + (z * sinP - y * UP) * s, s]; }
  free() { this.pieces = []; this.bakes = null; this.groundC = null; this.spare = null; this.ready = false; }     // 떠난 장소는 비워요

  // ── 만들기: 조각 하나마다 쉬어서 화면이 끊기지 않아요 ──
  *build(def) {
    this.free(); this.def = def; this.span(def); FLAG_OF = def.land; this.found = {}; this.fx = {}; this.phase = 'wait'; this.t = 0; this.open = null; this.face = 'f'; this.q0 = Math.min(54, Math.max(18, this.S * this.dpr * 1.08));
    const list = [], add = (art, x, z, o = {}) => { list.push([art, x, z, o]); return o; }, haze = def.haze || '#c5d9dc';
    def.set(add, this);
    const K = KIDS[this.kid], [kx, kz] = def.kid || [0, 9.4];
    this.home = kx; this.cam = 0; this.to = null; this.kidB = this.narae = null; if (!def.strip) {
    add(person({ ...K, v: 'b', arms: [[-.14, .1], [.14, -.1]] }), kx, kz, { id: 'kidB', late: 1.2, seed: 11 }); add(walker(K), kx, kz, { id: 'kidW', hide: 1, late: 1.2, seed: 11 }); const O = this.pose = def.pose || {}, pk = { ...K, v: 'f', arms: [[-.2, .1], [2.5, .3]], ...O.kid }; add((pk.crouch ? crouch : person)(pk), kx, kz, { id: 'kidF', hide: 1, late: 1.2, seed: 11, flip: pk.flip || 1, ...(O.jump && { move: (s, p) => { p.y = s.still || s.phase !== 'play' ? 0 : Math.abs(Math.sin(s.clock * 3.2)) * .42; } }) });
    this.off = O.off ?? -2.9; add(A.naraeP(O.nod, O.beak), kx + this.off, kz + (O.dz ?? .45), { id: 'narae', late: 1, seed: 6, parts: [{ art: A.naraeLeg, x: -.25, y: -1.42, back: 1, a: (s, p) => Math.sin(p.gait) * .35 * p.go }, { art: A.naraeLeg, x: .2, y: -1.42, back: 1, a: (s, p) => -Math.sin(p.gait) * .35 * p.go }, { art: A.naraeWing, x: O.fore ? .35 : -.35, y: -2.35, flip: O.fore, a: (s, p) => (p.go ? 0 : O.wing || 0) + (s.still ? 0 : Math.sin(s.clock * 2.1) * (O.wing ? .09 : .025)) }], big: .8, tilt: O.tilt || 0 }); }
    let n = 0; const done = () => { this.progress = ++n / (list.length + 2); }; this.progress = 0; this.pieces = [];
    for (const [a0, x, z, o] of list) {
      if (o.draw) { this.pieces.push({ x, z, y: o.y || 0, phi: Math.PI / 2, v: 0, wait: 0, mover: 1, w: 1, h: o.h || 3, big: 1, ...o }); if (o.id) this[o.id] = this.pieces[this.pieces.length - 1]; done(); continue; }
      let art = a0, parts = o.parts; const W = a0.legs ? a0 : null;
      if (W) { art = W.art; const hx = W.b.hip, an = (s, p, k) => Math.sin(p.gait) * W.sw * k * p.go; parts = [{ art: W.legs[0], x: -.03, y: -hx, back: 1, a: (s, p) => an(s, p, -1) }, { art: W.legs[1], x: .03, y: -hx, back: 1, a: (s, p) => an(s, p, 1) }, ...(W.armc.length ? [{ art: W.armc[0], x: .1, y: -W.b.sho + .15, back: 1, a: (s, p) => -.1 + an(s, p, .8) }, { art: W.armc[1], x: -.04, y: -W.b.sho + .15, a: (s, p) => -.1 - an(s, p, .8) }] : []), ...(o.parts || [])]; }
      const far = clamp((-5 - z) / 14), k = this.proj(0, 0, z)[2] / this.S, big = o.big || 1, q = this.q0 * k * big * (o.fine || 1), seed = Math.abs(Math.round(o.seed || x * 7 + z * 3)) + 1;
      const opt = { seed, blur: (o.blur || 0) * q * .16, shadow: o.shadow, edge: o.edge, haze: [haze, o.haze ?? far * .34], glow: o.glow === undefined ? def.glow || '#e9d5a6' : o.glow, foot: o.foot };
      const s = print(art[0], q, (P, r) => art[1](P, r, o), opt), p = { s, x, z, y: 0, phi: Math.PI / 2, v: 0, wait: 0, up: false, gait: 0, go: 0, ...o, big, flip: o.flip || 1 };
      p.h = -s.b[1] * big; p.w = (s.b[2] - s.b[0]) * big; if (o.lampArt) p.lamp = print(art[0], q, (P, r) => art[1](P, r, { ...o, lamp: 1 }), { ...opt, shadow: false });
      if (parts) p.parts = parts.map((d) => ({ ...d, s: print(d.art[0], q, (P, r) => d.art[1](P, r, o), { shadow: false, seed: seed + 3, haze: opt.haze }) }));
      p.mover = !!(o.id || o.walk || o.move || o.parts || W); if (o.walk) p.go = 1; this.pieces.push(p); if (o.id) this[o.id] = p; done(); yield;
    }
    this.ground(); yield; this.light(); this.progress = 1; this.ready = true;
  }
  // 모든 것 위에 얹는 은은한 빛: 왼쪽 위 햇살, 가장자리 그늘
  light() {
    const c = mk(160, 100), x = c.getContext('2d'), tone = this.def.tone || ['255,232,180', '64,52,104']; let g = x.createRadialGradient(26, 0, 4, 40, 20, 130); g.addColorStop(0, `rgba(${tone[0]},.17)`); g.addColorStop(.6, `rgba(${tone[0]},.05)`); g.addColorStop(1, `rgba(${tone[0]},0)`); x.fillStyle = g; x.fillRect(0, 0, 160, 100);
    g = x.createRadialGradient(72, 46, 46, 80, 50, 104); g.addColorStop(0, `rgba(${tone[1]},0)`); g.addColorStop(1, `rgba(${tone[1]},.26)`); x.fillStyle = g; x.fillRect(0, 0, 160, 100); this.lightC = c;
  }

  // ── 뒷장의 하늘과 인쇄한 바닥 ──
  ground() {
    const c = mk(this.w * this.dpr, this.h * this.dpr), x = c.getContext('2d'), S = this.S * this.dpr, d = this.def, sky = d.sky || ['#9fcbd6', '#d9e6d8', '#f6ead0']; J = rng(77); const r = rng(78);
    const hy = this.proj(0, 0, HZ)[1] * this.dpr, gr = x.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, sky[0]); gr.addColorStop(.62, sky[1]); gr.addColorStop(1, sky[2]); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    x.setTransform(S, 0, 0, S, this.cx * this.dpr, this.cy * this.dpr); const P = new Paper(x, S), K = DIST / (DIST - HZ * cosP), top = -this.cy / this.S - 1, hz = HZ * sinP * K, half = this.w / this.S / 2 + 2;
    // 오려 붙인 하늘 띠와 구름
    if (!d.indoor) { for (let i = 0; i < 4; i++) { const y = hz - 1.2 - i * 2.3, a = []; for (let k = 0; k <= 18; k++) a.push([-half + k / 18 * half * 2, y + Math.sin(k * 1.3 + i * 2) * .35 + jit(.2)]); P.ink(soft([[-half - 2, top - 2], ...a, [half + 2, top - 2]]), lit(sky[0], .1 + .03 * i), .2); }
      for (const [cx, cy, s, v] of d.clouds || [[-13, -2.2, .7, 1], [4, -4.4, .55, 0], [15, -3, .8, 2], [-4, -1.2, .4, 2]]) P.at(cx, hz - 2.2 + cy, () => A.cloud(v)[1](new Paper(x, S * s), rng(v + 3)), 0, s); }
    const pt = (wx, wz) => { const k = DIST / (DIST - wz * cosP); return [wx * k, wz * sinP * k]; };
    if (d.far) P.at(0, hz, () => { d.far(P, r, half); }, 0, 1);
    const reg = (pts, wob = .12) => { const a = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); for (let k = 0; k < n; k++) a.push(pt(p[0] + (q[0] - p[0]) * k / n + jit(wob), p[1] + (q[1] - p[1]) * k / n + jit(wob))); }); return soft(a); };
    const ring = (cx, cz, rx, rz, n = 40, wob = .08) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283; a.push(pt(cx + Math.cos(t) * (rx + jit(wob)), cz + Math.sin(t) * (rz + jit(wob)))); } return soft(a); };
    const quad = (wx, wz, w, h, sk = 0) => poly([pt(wx + sk, wz), pt(wx + w + sk, wz), pt(wx + w, wz + h), pt(wx, wz + h)], .03);
    const spot = (n, x0, x1, z0, z1, f) => { for (let i = 0; i < n; i++) { const wx = x0 + r() * (x1 - x0), wz = z0 + r() * (z1 - z0), [a, b] = pt(wx, wz); f(a, b, wx, wz); } };
    const G = { P, r, pt, reg, ring, quad, spot, half: Math.max(half, 30),
      // 자주 쓰는 바닥: 잔디, 네모 돌길, 물
      lawn: (col, x0, x1, z0, z1, keep) => spot(Math.round((x1 - x0) * (z1 - z0) * .5), x0, x1, z0, z1, (a, b, wx, wz) => { if (keep && !keep(wx, wz)) return; if (r() < .55) P.ink(oval(a, b, .4 + r() * 1.3, .14 + r() * .4), r() < .5 ? lit(col, -.1) : lit(col, .18), .32); else for (let i = -1; i < 2; i++) P.way((p) => { p.moveTo(a + i * .07, b); p.quadraticCurveTo(a + i * .1, b - .16, a + i * .18, b - .26); }, lit(col, r() < .5 ? -.3 : -.18), .04, .8); }),
      paving: (x0, x1, z0, z1, cols, w = 1.5, h = 1, dens = .7) => { for (let wz = z0, i = 0; wz < z1 - .2; wz += h, i++) for (let wx = x0 + (i % 2 ? w * .5 : 0); wx < x1; wx += w) if (r() < dens) P.ink(quad(wx, wz, w - .12, h - .1), cols[r() * cols.length | 0], .62); },
      cobble: (x0, x1, z0, z1, cols, n) => spot(n, x0, x1, z0, z1, (a, b) => P.ink(oval(a, b, .16 + r() * .12, .09 + r() * .05), cols[r() * cols.length | 0], .6)),
      water: (path, col, x0, x1, z0, z1) => { P.L(path, col, { d: .9, e: .045, in: () => { spot(Math.round((x1 - x0) * (z1 - z0) * .42), x0, x1, z0, z1, (a, b) => P.ink(oval(a, b, 1 + r() * 2.4, .1 + r() * .22), r() < .5 ? lit(col, .2) : lit(col, -.14), .4)); spot(Math.round((x1 - x0) * (z1 - z0) * .16), x0, x1, z0, z1, (a, b) => P.way((p) => { p.moveTo(a - .5, b); p.quadraticCurveTo(a - .25, b - .13, a, b); p.quadraticCurveTo(a + .25, b - .13, a + .5, b); }, lit(col, .55), .05, .75)); } }); },
      // 길 가장자리의 작은 돌과 풀: 바닥끼리 자연스럽게 이어 줘요
      edge: (x0, x1, z, cols, n = 60) => { for (let i = 0; i < n; i++) { const [a, b] = pt(x0 + r() * (x1 - x0), z + jit(.22)); J(); if (r() < .5) P.L(oval(a, b, .1 + r() * .13, .06 + r() * .06), cols[i % cols.length], { d: .3, e: .014 }); else for (let k = -1; k < 2; k++) P.way((p) => { p.moveTo(a + k * .05, b + .04); p.quadraticCurveTo(a + k * .08, b - .14, a + k * .17, b - .26); }, k ? '#8ba26c' : '#6f8f58', .045, .9); } } };
    const base = d.base || '#c9d6a0'; { const a = []; for (let k = 0; k <= 30; k++) a.push([-half - 2 + k / 30 * (half * 2 + 4), hz + jit(.1)]); P.L(soft([...a, [half + 6, 40], [half + 6, 60], [-half - 6, 60], [-half - 6, 40]]), base, { d: d.indoor ? .2 : .9, e: .04 }); }
    d.ground(G); x.setTransform(1, 0, 0, 1, 0, 0); this.paperOver(c);
    { const fold = x.createLinearGradient(0, hy - S * .5, 0, hy + S * 2.4); fold.addColorStop(0, 'rgba(75,58,85,0)'); fold.addColorStop(.18, 'rgba(75,58,85,.2)'); fold.addColorStop(1, 'rgba(75,58,85,0)'); x.fillStyle = fold; x.fillRect(0, hy - S * .5, c.width, S * 3); }   // 책장이 접히는 곳
    this.groundC = c;
  }
  paperOver(c) { const x = c.getContext('2d'), k = Math.max(1, Math.round(this.dpr)); x.save(); x.globalCompositeOperation = 'multiply'; x.scale(k, k); x.fillStyle = x.createPattern(sheet(), 'repeat'); x.fillRect(0, 0, c.width / k, c.height / k); x.restore(); }

  // ── 진행 ──
  flap(v) { if (this.onflap && this.clock - (this.lastFlap || -9) > .13) { this.lastFlap = this.clock; this.onflap(v); } }
  unfold(now) { this.phase = 'rise'; this.t = 0; for (const p of this.pieces) { const far = clamp((p.z + 19) / 34); p.wait = now ? 0 : .05 + far * 1.25 + (p.late || 0); p.up = !!now; p.phi = now ? 0 : Math.PI / 2; p.v = 0; } }
  settle() { this.unfold(true); this.phase = 'play'; }
  story(i) { this.open = i; this.found[i] = 1; this.flap(.6); this.fx[i] = .001; this.look(this.def.tags[i][0]); this.goTo(this.def.stand ? this.def.stand[i] : this.home); this.def.onstory?.(this, i); }
  talk() { this.open = 'talk'; this.fx.talk = .001; this.look(this.def.hello[0]); this.goTo(this.def.hello[3] ?? this.def.hello[0]); }
  shut() { this.open = null; this.want = 0; this.flap(.4); }
  goTo(x) { this.to = x; }
  update(dt) {
    this.clock += dt; this.t += dt; const c = this.clock, s = this; if (s.phase !== 'rise' && s.phase !== 'play') return;
    for (const k in s.fx) s.fx[k] += dt; if (s.cheer) s.cheer = Math.max(0, s.cheer - dt); s.wing = -.05 + Math.sin(c * 1.7) * .05 + (s.cheer ? Math.sin(c * 15) * .45 + .3 : 0);
    let calm = true;
    for (const p of s.pieces) {
      if (!p.up) { p.wait -= dt; calm = false; if (p.wait <= 0) { p.up = true; if (!p.hide) s.flap(clamp(p.h / 9, .25, 1)); } }
      if (p.up && (p.phi || p.v)) { for (let i = 0; i < 4; i++) { p.v += (-p.phi * 150 - p.v * 11.5) * dt / 4; p.phi += p.v * dt / 4; } if (Math.abs(p.phi) < .002 && Math.abs(p.v) < .02) p.phi = p.v = 0; else calm = false; }
      if (p.walk) { const [a, b, v, f = 0, mode] = p.walk, L = Math.abs(b - a); p.gait = c * v * 4.1 / Math.max(.5, p.big) + f * 9; if (mode === 'pace') { const u = ((c * v + f * L * 2) % (L * 2)), fw = u < L; p.x = Math.min(a, b) + (fw ? u : 2 * L - u); p.flip = fw ? 1 : -1; } else { const u = (c * v + f * L) % L; p.x = a + Math.sign(b - a) * u; p.flip = b > a ? 1 : -1; } }
      p.move?.(s, p, dt);
    }
    const k = s.kidB, W = s.kidW, F = s.kidF, N = s.narae, lead = s.vw < s.h ? .8 : 1; s.pan = s.still ? s.want : s.pan + (s.want - s.pan) * Math.min(1, dt * 3.4);
    if (k && N) {
      if (s.to != null) { const d = s.to * lead - k.x, v = Math.min(Math.abs(d), dt * 4.4); if (Math.abs(d) < .04) { s.to = null; W.go = 0; s.face = s.open != null ? 'b' : 'f'; } else { k.x += Math.sign(d) * v; W.gait += dt * 10; W.go = 1; W.flip = Math.sign(d); s.face = 's'; } }
      for (const p of [W, F]) p.x = k.x; const nx = k.x + s.off, dn = nx - N.x; N.go = Math.abs(dn) > .05 ? 1 : 0; if (N.go) { N.x += Math.sign(dn) * Math.min(Math.abs(dn), dt * 4.2); N.gait += dt * 11; N.flip = Math.sign(dn); } else if (!s.to) N.flip = s.pose.face || 1;
      k.hide = s.face !== 'b'; W.hide = s.face !== 's'; F.hide = s.face !== 'f'; if (s.phase === 'rise' && s.face === 'f' && !F.up) F.hide = 0;
    }
    s.def.tick?.(s, dt); if (s.phase === 'rise' && calm) { s.phase = 'play'; s.bakeT = 0; }
    if (s.bakes) s.bakeT += dt;
  }

  // ── 그리기 ──
  sway(p) { return p.sway && !this.still ? Math.sin(this.clock * 1.5 + p.x * .6 + p.z) * .022 * p.sway * (p.phi ? 0 : 1) : 0; }
  card(g, p, shadow) {
    if (p.hide) return; const [bx, by, s] = this.proj(p.x, p.y, p.z), v = Math.cos(p.phi + this.sway(p) + PITCH) / cosP * UP, D = this.dpr, k = s * p.big * D; if (Math.abs(v) < .01) return;
    if (p.draw) { if (v > 0) { g.setTransform(k, 0, 0, k * v, bx * D, by * D); p.draw(g, this, p, k); g.globalAlpha = 1; } return; }
    g.setTransform(k * p.flip, 0, 0, k * v, bx * D, by * D); if (p.tilt) g.rotate(p.tilt);
    if (v < 0) { g.globalAlpha = 1; if (!p.back) p.back = this.kraft(p.s.img); g.drawImage(p.back, p.s.x, p.s.y, p.s.w, p.s.h); return; }
    const d = (q) => g.drawImage(q.img, q.x, q.y, q.w, q.h), part = (q) => { g.save(); g.translate(q.x, q.y); if (q.flip) g.scale(-1, 1); g.rotate(q.flip ? -q.a(this, p) : q.a(this, p)); d(q.s); g.restore(); };
    if (p.go) g.translate(0, -Math.abs(Math.sin(p.gait)) * .07);
    if (p.parts) for (const q of p.parts) if (q.back) part(q); d(p.s); if (p.parts) for (const q of p.parts) if (!q.back) part(q);
  }
  kraft(src) { const c = mk(src.width / 2, src.height / 2), x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#d3b98d'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .5; x.fillStyle = x.createPattern(sheet(), 'repeat'); x.fillRect(0, 0, c.width, c.height); return c; }
  shade(g, p) {                                         // 바닥에 지는 그림자와 발밑 그늘
    if (p.hide || p.draw && !p.pool || p.shadow === false) return; const o = clamp(1 - p.phi / (Math.PI / 2)); if (o < .03) return; const y = p.y, [bx, by, s] = this.proj(p.x, 0, p.z), D = this.dpr, k = s * p.big * D;
    const a = .62 * Math.cos(p.phi), b = .34 * Math.cos(p.phi) - .6 * Math.sin(p.phi);
    if (p.s && p.s.sh && y < 5) { g.globalAlpha = (p.soft ?? .46) * o * (y > 1 ? .5 : 1); g.setTransform(k * p.flip, 0, -k * a, k * sinP * (Math.abs(b) < .05 ? .05 : b), (bx + y * .5 * s) * D, (by - y * .15 * s) * D); g.drawImage(p.s.sh, p.s.x, p.s.y, p.s.w, p.s.h); }
    if (y < 1) { g.globalAlpha = .58 * o; const w = (p.pool || p.w) * .5; g.setTransform(k / p.big * w, 0, 0, k * .32, bx * D + k * .1, by * D); g.drawImage(this.pool(), -1, -1, 2, 2); } g.globalAlpha = 1;
  }
  pool() { if (this.poolC) return this.poolC; const c = mk(64, 64), x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(SHADOW, .85)); r.addColorStop(.6, rgba(SHADOW, .4)); r.addColorStop(1, rgba(SHADOW, 0)); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return (this.poolC = c); }
  reset(g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
  // 다 일어서면 안 움직이는 조각을 몇 장으로 합쳐 가볍게 그려요. 이때 조각끼리 서로의 그림자도 받아요.
  bake() {
    const D = this.dpr, still = this.pieces.filter((p) => !p.mover).sort((a, b) => a.z - b.z), mz = [...new Set([...(this.def.cuts || []), ...this.pieces.filter((p) => p.mover).map((p) => p.z)])].sort((a, b) => a - b), cuts = [];
    for (const z of mz) { const last = cuts.length ? cuts[cuts.length - 1] : -99; if (still.some((p) => p.z > last && p.z <= z)) cuts.push(z); } if (still.some((p) => p.z > (cuts[cuts.length - 1] ?? -99))) cuts.push(99);
    const gc = mk(this.w * D, this.h * D), g = gc.getContext('2d'); g.drawImage(this.groundC, 0, 0); for (const p of still) this.shade(g, p); this.reset(g);
    const keep = this.still; this.still = true; let lo = -99; this.bakes = { ground: gc, bands: cuts.map((z) => { const ps = still.filter((p) => p.z > lo && p.z <= z); lo = z; return { z, ...this.band(ps) }; }) }; this.still = keep;
  }
  band(ps, lamp) {
    const D = this.dpr, W = this.w * D, H = this.h * D; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const p of ps) { const [bx, by, s] = this.proj(p.x, p.y, p.z), k = s * p.big * D, q = p.s, l = p.flip > 0 ? q.x : -q.x - q.w; x0 = Math.min(x0, bx * D + l * k); x1 = Math.max(x1, bx * D + (l + q.w) * k); y0 = Math.min(y0, by * D + q.y * k * UP); y1 = Math.max(y1, by * D + (q.y + q.h) * k * UP); }
    x0 = Math.floor(clamp(x0 - 4, 0, W)); y0 = Math.floor(clamp(y0 - 4, 0, H)); x1 = Math.ceil(clamp(x1 + 4, x0 + 1, W)); y1 = Math.ceil(clamp(y1 + 4, y0 + 1, H));
    const big = mk(W, H), x = big.getContext('2d'); x.imageSmoothingQuality = 'medium';
    for (const p of ps) {
      if (p.s.sh && p.cast !== 0 && !p.hide) { const [bx, by, s] = this.proj(p.x, p.y, p.z), k = s * p.big * D, o = clamp(.1 + p.h * .04, .15, .42); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .34; x.setTransform(k * p.flip, 0, 0, k * UP, bx * D + k / p.big * o * 1.5, by * D + k / p.big * o * .5); x.drawImage(p.s.sh, p.s.x, p.s.y, p.s.w, p.s.h); x.restore(); }
      const s = p.s; if (lamp && p.lamp) p.s = p.lamp; this.card(x, p); p.s = s;
    }
    const c = mk(x1 - x0, y1 - y0); c.getContext('2d').drawImage(big, -x0, -y0); return { c, x0, y0 };
  }
  draw(g) {                                             // 넓은 장면에서 지금 보는 곳만큼 옆으로 밀어 그려요
    const o = Math.round(this.side * this.dpr); if (!o) return this.paint(g); const set = g.setTransform; g.setTransform = (a, b, c, d, e, f) => set.call(g, a, b, c, d, e + o, f); this.shift = o; try { this.paint(g); } finally { delete g.setTransform; this.shift = 0; this.reset(g); }
  }
  paint(g) {
    const s = this; s.reset(g); g.imageSmoothingQuality = 'medium'; if (!s.groundC) s.ground(); if (!s.lightC) s.light();
    if (s.phase === 'wait') { g.drawImage(s.groundC, 0, 0); s.shine(g); return; }
    if (s.def.strip) { g.drawImage(s.groundC, 0, 0); s.def.floor?.(g, s); s.reset(g); const W = s.w / 2 / s.S + 3, ps = s.pieces.filter((p) => Math.abs(p.x - s.cam) < W + p.w * p.big * .6); for (const p of ps) s.shade(g, p); s.reset(g); for (const p of ps.sort((a, b) => a.z - b.z)) s.card(g, p); s.shine(g); return; }
    if (s.phase === 'play' && !s.bakes) { s.bake(); s.bakeT = 0; }
    const B = s.bakes, movers = B ? s.pieces.filter((p) => p.mover) : s.pieces;
    if (B && s.bakeT < .35 && !s.still) { s.live(g, s.pieces, null); s.mixC ||= mk(s.w * s.dpr, s.h * s.dpr); const m = s.mixC.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); s.live(m, movers, B); s.reset(g); g.globalAlpha = clamp(s.bakeT / .35); g.drawImage(s.mixC, 0, 0); s.reset(g); } else { s.mixC = null; s.live(g, movers, B); }
    s.shine(g);
  }
  shine(g) { this.reset(g); g.drawImage(this.lightC, -(this.shift || 0), 0, this.vw * this.dpr, this.h * this.dpr); }
  live(g, ps, B) {
    const s = this; g.drawImage(B ? B.ground : s.groundC, 0, 0); for (const p of ps) s.shade(g, p); s.reset(g);
    const lying = ps.filter((p) => p.phi + PITCH > Math.PI / 2).sort((a, b) => b.z - a.z), up = ps.filter((p) => !lying.includes(p)).sort((a, b) => a.z - b.z); for (const p of lying) s.card(g, p);
    let i = 0; const lay = () => { const b = B.bands[i++]; s.reset(g); g.drawImage(b.c, b.x0, b.y0); s.def.over?.(g, s, i - 1); };
    for (const p of up) { if (B) while (i < B.bands.length && B.bands[i].z <= p.z) lay(); s.card(g, p); } if (B) while (i < B.bands.length) lay(); s.reset(g);
  }
  tagAt(i) { const [x, y, z] = this.def.tags[i], [a, b] = this.proj(x, y, z); return [a + this.side, b]; }
  helloAt() { const [x, y, z] = this.def.hello, [a, b] = this.proj(x, y, z); return [a + this.side, b]; }
}
