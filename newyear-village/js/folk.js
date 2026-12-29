// 놀이마당의 공통 바탕: 마당 풍경, 준비 → 놀기 → 끝 카드, 기록과 순위, 옆에서 노는 친구
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, C = NY.C, CFG = NY.CFG, W = NY.W, S = () => NY.net.st, { clamp, lerp } = G;
  const F = NY.folk = {}; const PLAY = F.PLAY = ['jegi', 'top', 'neol', 'tuho', 'yut'];
  // ---------- 마당 풍경 ----------
  const strip = (n, x0, y, s, a = 1) => { const b = NY.ART[n], w = (b[2] - b[0]) * s; let x = -(((x0 % w) + w) % w); for (x += w / 2; x < G.W + w; x += w - 1.5) G.spr(n, x, y, s, { a }); };
  // hor: 담 아래 줄, up: 보는 눈이 올라간 만큼(널뛰기)
  F.yard = (ctx, hor, o = {}) => {
    const up = o.up || 0, H = G.H, p = NY.dawn(), z = o.z || (G.port ? .86 : 1), y0 = hor + up; ctx.clearRect(0, 0, G.W, H);
    strip('hill3', 300, y0 - up * .72 - 60, .8); strip('hill2', 900, y0 - up * .64 - 48, .76); strip('hill1', 200, y0 - up * .55 - 34, .74);
    strip('roofs2', 260, y0 - up * .42 - 40, .72 * z); strip('roofs1', 620, y0 - up * .28 - 18, .98 * z);
    G.spr('pine_big', G.W * (G.port ? .04 : .07), y0 + 4, 1.02 * z, { rot: Math.sin(G.t * .8) * .006 }); G.spr('persimmon', G.W * (G.port ? .97 : .945), y0 + 6, 1.05 * z, { rot: Math.sin(G.t * .7 + 1) * .006 });
    const w = 316 * z; for (let x = G.W / 2 % w - w / 2; x < G.W + w; x += w) G.spr('wall', x, y0 + 8, z);
    const g = ctx.createLinearGradient(0, y0, 0, Math.max(y0 + 80, H)); g.addColorStop(0, '#E4D5BC'); g.addColorStop(.25, '#EDE0CA'); g.addColorStop(1, '#DBC6A4'); ctx.fillStyle = g; ctx.fillRect(0, y0 + 4, G.W, H + 60 - y0); ctx.fillStyle = 'rgba(58,36,26,.16)'; ctx.fillRect(0, y0 + 4, G.W, 5);
    // 빗자루로 쓴 자국과 남은 눈
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(150,112,74,.2)'; const D = H - hor; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const q = (r + .6) / 4, X = ((i * 1.0 + (r % 2) * .5) / 8) * G.W * 1.06 - 20, Y = y0 + 24 + q * q * D * .92; ctx.lineWidth = 1.4 + q * 2; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse(X + j * 3, Y + j * (3 + q * 5), (54 - j * 5) * (.6 + q), (13 - j * 1.6) * (.6 + q), 0, Math.PI * 1.06, Math.PI * 1.88); ctx.stroke(); } }
    for (const [u, v, a] of [[.13, .1, 96], [.86, .13, 120], [.04, .55, 130], [.97, .62, 120]]) { const X = u * G.W, Y = y0 + v * D + 14, k = .6 + v; G.spr('drift_' + (a > 125 ? 2 : a > 110 ? 1 : 0), X, Y, a * .0112 * k, { sx: u > .5 ? -1 : 1 }); }
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(46,44,92,${.44 * (1 - clamp((p - .1) / .6, 0, 1))})`; ctx.fillRect(0, 0, G.W, H); if (p > .3 && p < 1) { ctx.fillStyle = `rgba(228,120,80,${.18 * Math.sin((p - .3) / .7 * Math.PI)})`; ctx.fillRect(0, 0, G.W, H); } ctx.restore();
    NY.drawSky(ctx, { p, hor: y0 - 90, sunX: G.W * .72, up: 120, r: 74 });
  };
  // 삐뚤빼뚤 녹은 눈 가장자리
  const snow = (ctx, x, y, a, b) => { ctx.beginPath(); for (let i = 0; i <= 22; i++) { const t = i / 22 * Math.PI * 2, k = 1 + Math.sin(i * 2.3 + x) * .09 + Math.sin(i * 1.1 + y) * .07; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); } ctx.closePath(); ctx.fill(); };
  F.shadow = (ctx, x, y, a, b, k = .24) => { const g = ctx.createRadialGradient(0, 0, a * .2, 0, 0, a); g.addColorStop(0, `rgba(58,36,26,${k})`); g.addColorStop(1, 'rgba(58,36,26,0)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, b / a); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, a, 0, 7); ctx.fill(); ctx.restore(); };
  // 튀는 눈가루와 종이 부스러기
  let bits = []; F.puff = (x, y, n = 8, o = {}) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * (o.w || 260), vy: -Math.random() * (o.h || 220) - 30, t: 0, r: (o.r || 5) * (.5 + Math.random()), c: (o.c || ['#FFFDF8', '#E4D5BC'])[i % (o.c || [0, 0]).length], q: Math.random() * 6 }); if (bits.length > 90) bits = bits.slice(-90); };
  // 눈먼지 한 덩이(손그림): 부딪친 자리에서 잠깐 퍼졌다 사라져요
  let dust = []; F.dust = (x, y, s = 1, flip = false) => { dust.push({ x, y, s, flip, t: 0 }); if (dust.length > 4) dust.shift(); };
  // 그림이 들어간 큰 둥근 버튼
  F.pic = (id, x, y, r, t, n, fn, o) => F.pad(id, x, y, r, t, (q, c) => { const b = NY.ART[n], w = b[2] - b[0], h = b[3] - b[1]; if (w > h * 2.6) { const k = r * 1.5 / w, a = -.62, u = -(b[0] + b[2]) / 2 * k, v = -(b[1] + b[3]) / 2 * k; G.spr(n, q + u * Math.cos(a) - v * Math.sin(a), c - r * .1 + u * Math.sin(a) + v * Math.cos(a), k, { rot: a }); return; } const k = Math.min(r * 1.25 / w, r * 1.02 / h); G.spr(n, q - (b[0] + b[2]) / 2 * k, c - r * .02 - (b[1] + b[3]) / 2 * k, k); }, fn, o);
  F.bits = (ctx) => { dust = dust.filter((d) => (d.t += G.dt) < .5); for (const d of dust) { const u = d.t / .5; G.spr('puff', d.x + (d.flip ? -1 : 1) * u * 34 * d.s, d.y - u * 8 * d.s, d.s * (.55 + u * .6), { flip: d.flip, a: Math.min(1, (1 - u) * 1.8) }); } bits = bits.filter((b) => (b.t += G.dt) < .75); for (const b of bits) { b.x += b.vx * G.dt; b.y += b.vy * G.dt; b.vy += 620 * G.dt; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.q + b.t * 7); ctx.globalAlpha = 1 - b.t / .75; ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(-b.r, -b.r * .4); ctx.lineTo(b.r * .3, -b.r); ctx.lineTo(b.r, b.r * .3); ctx.lineTo(-b.r * .2, b.r); ctx.closePath(); ctx.fill(); ctx.restore(); } };
  // 잠깐 떠오르는 말("딱!", "좋아!")
  let pops = []; F.pop = (s, x, y, c = C.main, size = 44) => { pops.push({ s, x, y, c, size, t: 0 }); if (pops.length > 5) pops.shift(); };
  F.pops = () => { pops = pops.filter((q) => (q.t += G.dt) < .9); for (const q of pops) { const k = q.t / .9, s = q.size * (k < .15 ? .7 + k * 2 : 1); G.ctx.save(); G.ctx.globalAlpha = Math.min(1, (1 - k) * 2.4); U.text(q.s, q.x, q.y - k * 56, s, { c: q.c, halo: '#FFFDF8' }); G.ctx.restore(); } };

  // ---------- 기록과 순위 ----------
  F.unit = { jegi: '번', top: '초', neol: 'cm', tuho: '점', yut: '번' };
  F.record = (g, v) => { const old = NY.save.best[g] || 0, mine = (S().best[S().me] || {})[g] || 0; if (v > old) { NY.save.best[g] = v; NY.keep(); } if (v > mine) NY.net.score(g, v); return v > old; };
  F.ranks = (g) => Object.keys(S().best).filter((id) => S().players[id] && S().best[id][g]).map((id) => ({ id, n: S().players[id].n, o: S().players[id].o, v: S().best[id][g] })).sort((a, b) => b.v - a.v);
  F.friends = (g) => Object.keys(S().players).filter((id) => id !== S().me && S().players[id].a === g);

  // ---------- 놀이 한 가지의 틀 ----------
  // g: { id, reset(), start(), update(dt), draw(ctx, st), key(k), keyUp(k), down, move, up, value() 지금 점수, own 끝 카드를 스스로 그릴 때 }
  F.game = (id, g) => {
    const s = {
      arrows: () => s.st === 'play' && !g.menuKeys, name: id, st: 'ready', at: 0, val: 0, fresh: false, g,
      enter() { s.st = 'ready'; s.at = G.t; s.val = 0; bits = []; pops = []; g.reset(s); NY.net.me({ a: id, v: 0 }, true); if (g.enter) g.enter(s); },
      leave() { if (g.leave) g.leave(s); },
      start() { if (s.st === 'end' && G.t - s.at < .6) return; s.st = 'play'; s.at = G.t; g.reset(s); g.start(s); NY.net.me({ v: 0 }); NY.snd.good(); },
      end(v) { if (s.st !== 'play') return; s.st = 'end'; s.at = G.t; s.val = v; s.fresh = v > 0 && F.record(id, v); s.tip = W.folk[id].tip[Math.floor(Math.random() * W.folk[id].tip.length)]; NY.prog.play = true; NY.net.me({ v }); (s.fresh ? NY.snd.good : NY.snd.miss)(); },
      out() { NY.net.me({ a: '', v: 0 }, true); G.go(NY.world); },
      hill() { s.out(); NY.world.go('hill'); },
      key(k) { if (k === 'Escape') s.out(); else if (s.st !== 'play') { if (k === ' ' || k === 'Enter') s.start(); } else if (g.key) g.key(k); },
      keyUp(k) { if (s.st === 'play' && g.keyUp) g.keyUp(k); },
      down(x, y, p) { if (s.st === 'play' && g.down) g.down(x, y, p); }, move(x, y, p) { if (s.st === 'play' && g.move) g.move(x, y, p); }, up(x, y, p, c) { if (s.st === 'play' && g.up) g.up(x, y, p, c); },
      update(dt) { if (g.update && (s.st === 'play' || g.always)) g.update(dt); if (s.st === 'play' && g.value) { const v = Math.floor(g.value()); if (v !== s.shown) { s.shown = v; NY.net.me({ v }); } } },
      draw(ctx) { g.draw(ctx, s); F.bits(ctx); F.pops(); F.head(s, g); if (s.st === 'ready' && !g.ownReady) F.ready(ctx, s); if (s.st === 'end' && !g.ownEnd) F.done(ctx, s); },
    };
    NY[id] = g.scene = s; return s;
  };
  // 위: 마당으로, 점수, 해돋이 알림
  F.head = (s, g) => {
    if (s.name === 'yut') { const T0 = NY.is.sunT(); if (T0 > -CFG.count - .5 && T0 < 8) U.btn('hill', G.L, G.T, 300, 62, '언덕으로 해 보러 가기', s.hill, { kind: 'main', icon: 'sun', size: 23 }); return; } const port = G.port, T = NY.is.sunT(), soon = T > -CFG.count - .5 && T < 8; U.btn('out', G.L, G.T, port ? 150 : 168, 58, '마당으로', s.out, { icon: 'back', size: port ? 22 : 24 });
    if (!g.noScore) { const v = s.st === 'end' ? s.val : s.st === 'play' ? Math.floor(g.value()) : 0, u = F.unit[s.name], best = NY.save.best[s.name] || 0, w = port ? 250 : 300, x = port ? G.W - G.Rt - w : G.W / 2 - w / 2; U.card(x, G.T, w, 78); U.text(v + u, x + w * .32, G.T + 53, 40, { c: C.main }); U.text('내 최고', x + w * .76, G.T + 33, 18, { body: 1, c: C.soft }); U.text(best + u, x + w * .76, G.T + 60, 24, { body: 1 }); }
    if (soon) U.btn('hill', port ? 16 : G.L, G.T + (port ? 92 : 72), port ? G.W - 32 : 260, 62, '언덕으로 해 보러 가기', s.hill, { kind: 'main', icon: 'sun', size: 23 });
  };
  F.ready = (ctx, s, extra) => {
    const q = W.folk[s.name], port = G.port, key = G.touch ? '' : q.key, bw = port ? 260 : 236, w = port ? G.W - 32 : Math.min(860, G.W - 40), tw = port ? w - 60 : w - bw - 84, x = G.W / 2 - w / 2, y = G.T + (port ? 100 : 90), L = U.wrap(q.how, 24, tw, 1), th = 62 + L.length * 32 + (key ? 28 : 0), h = th + (port ? 96 : 26), cx = port ? x + w / 2 : x + 32 + tw / 2; U.card(x, y, w, h, { n: 15 });
    U.text(q.n, cx, y + 50, 38); L.forEach((l, i) => U.text(l, cx, y + 84 + i * 32, 24, { body: 1 })); if (key) U.text(key, cx, y + 82 + L.length * 32, 19, { body: 1, c: C.soft });
    U.btn('start', port ? x + w / 2 - bw / 2 : x + w - bw - 28, port ? y + h - 82 : y + h / 2 - 34, bw, 66, extra || '시작', s.start, { kind: 'main', size: extra ? 25 : 31 }); U.live(q.n + '. ' + q.how);
  };
  F.done = (ctx, s) => {
    const k = clamp((G.t - s.at - .35) * 4, 0, 1); if (k <= 0) return; const id = s.name, u = F.unit[id], R = NY.is.online() ? F.ranks(id) : [], port = G.port, rows = Math.min(R.length, 5), i0 = R.findIndex((r) => r.id === S().me), more = i0 >= 5 ? 1 : 0, w = Math.min(600, G.W - 32), h = 268 + (rows + more) * 44 + (rows ? 20 : 0), x = G.W / 2 - w / 2, y = Math.max(8, G.H / 2 - h / 2 + (1 - k) * 24);
    U.shade(.34 * k); ctx.save(); ctx.globalAlpha = k; U.card(x, y, w, h, { n: 17 }); if (s.fresh) { G.spr('p_medal', x + w - 62, y + 62, .5, { rot: Math.sin(G.t * 2) * .06 }); }
    U.text(s.val + u, x + w / 2, y + 74, 60, { c: C.main }); U.text(s.fresh ? '새 기록이에요!' : s.val ? '잘했어요! 한 번 더 해 볼까요?' : '괜찮아요, 다시 해 봐요', x + w / 2, y + 112, 25);
    let yy = y + 130; if (rows) { const row = (r, i) => { const me = r.id === S().me; U.round(x + 34, yy, w - 68, 40, 10); ctx.fillStyle = me ? '#FBEFE2' : C.paper2; ctx.fill(); U.text(String(i + 1), x + 60, yy + 29, 25, { c: i < 3 ? C.main : C.soft }); G.person(r.o, 'head', x + 100, yy + 12, .26); U.fitText(r.n, x + 130, yy + 28, 22, w - 300, { align: 'left', body: 1 }); U.text(r.v + u, x + w - 54, yy + 28, 23, { align: 'right', body: 1 }); yy += 44; }; for (let i = 0; i < rows; i++) row(R[i], i); if (more) row(R[i0], i0); yy += 6; }
    const L = U.wrap(s.tip || '', 21, w - 70, 1).slice(0, 2); L.forEach((l, i) => U.text(l, x + w / 2, yy + 22 + i * 28, 21, { body: 1, c: C.soft }));
    U.btn('home', x + 30, y + h - 82, w * .4 - 30, 64, '마당으로', s.out, { size: 25, icon: 'back' }); U.btn('again', x + w * .4 + 14, y + h - 82, w * .6 - 44, 64, '한 번 더', s.start, { kind: 'main', size: 29, icon: 'replay' }); ctx.restore();
  };
  // 옆에서 같은 놀이를 하는 친구들: 지금 점수까지 보여요
  F.side = (ctx, id, y, s, skip, fn) => {
    const L = F.friends(id).filter((q) => q !== skip), port = G.port, n = Math.min(L.length, port ? 2 : 4); for (let i = 0; i < n; i++) { const p = S().players[L[i]], sd = i % 2 ? 1 : -1, x = G.W / 2 + (port ? sd * G.W * .37 : id === 'tuho' ? sd * (80 + Math.floor(i / 2) * 150) : id === 'top' ? [250, 400, -Math.min(G.W * .44, 540), Math.min(G.W * .44, 550)][i] : id === 'neol' ? sd * (G.W * .5 - 84 - Math.floor(i / 2) * 120) : sd * (Math.min(G.W * .3, 420) + Math.floor(i / 2) * 150)), yy = y - Math.floor(i / 2) * 14; F.shadow(ctx, x, yy, 52 * s, 11 * s); (fn || ((q, X, Y) => G.person(q.o, 'front', X, Y, s, { flip: sd > 0 })))(p, x, yy, s, i, sd); U.tag(p.n, x, yy - 212 * s, false, 18); if (p.v) U.text(p.v + F.unit[id], x, yy + 26, 22, { halo: '#FFFDF8', c: C.main }); }
    if (L.length > n) U.text('함께 노는 친구 ' + L.length + '명', port ? G.W / 2 : G.W - G.Rt - 120, y + (port ? 54 : 56), 20, { body: 1, halo: '#FFFDF8' });
  };
})();
