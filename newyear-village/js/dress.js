// 옷방: 한복을 누르면 바로 갈아입어요
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, C = NY.C, PP = NY.people;
  const TABS = [['f', '얼굴'], ['j', '저고리'], ['b', '아래옷'], ['c', '겉옷'], ['h', '머리']], AT = { f: 0, j: 1, g: 2, b: 3, c: 4, h: 5 };
  const d = NY.dress = {
    name: 'dress', tab: 'j', look: '', tip: '', done: null,
    enter(o = {}) { d.look = NY.save.look; d.tab = o.tab || 'j'; d.done = o.done || null; d.tip = ''; d.wear = 0; if (NY.net) NY.net.me({ a: 'dress' }, true); },
    key(k) { if (k === 'Enter' || k === ' ') end(); else if (k === 'Escape') end(); else if (k === 'ArrowRight' || k === 'ArrowLeft') { const i = TABS.findIndex((t) => t[0] === d.tab); d.tab = TABS[(i + (k === 'ArrowRight' ? 1 : 4)) % 5][0]; } },
    draw,
  };
  const val = (k) => +d.look[AT[k]];
  const set = (k, v) => { const a = [...d.look]; a[AT[k]] = v; d.look = a.join(''); d.wear = G.t; NY.snd.paper(); d.tip = k === 'c' ? W.coatTip[v] : k === 'h' ? W.hatTip[v] : k === 'j' ? (v === 0 || v === 1 || v === 5 ? '색동은 여러 색 천을 이어 붙인 소매예요' : '저고리는 한복 윗옷이에요') : k === 'g' ? W.part.goreum : k === 'b' ? (v < 3 ? '치마는 허리에 둘러 입는 아래옷이에요' : '바지는 품이 넉넉해서 뛰어놀기 좋아요') : ''; };
  d.set = set;
  function rnd() { const n = (k) => Math.floor(Math.random() * k); let l; do { l = d.look[0] + n(6) + n(6) + n(6) + (Math.random() < .5 ? 0 : 1 + n(4)) + n(5); } while (l === d.look); d.look = l; d.wear = G.t; NY.snd.good(); d.tip = '복실이가 골라 줬어요!'; }
  function end() { NY.save.look = d.look; NY.keep(); NY.prog.dress = true; NY.snd.good(); if (NY.net) NY.net.me({ o: d.look, a: '' }, true); if (d.done) d.done(); else G.go(NY.world); }
  d.end = end;
  function room(ctx, hor) { const w = ctx.createLinearGradient(0, 0, 0, hor); w.addColorStop(0, '#F3EBDD'); w.addColorStop(1, '#E9DCC6'); ctx.fillStyle = w; ctx.fillRect(0, 0, G.W, hor); NY.floor(ctx, hor); }
  // 마루: 앞으로 올수록 넓어지는 널
  NY.floor = (ctx, hor) => { const g = ctx.createLinearGradient(0, hor, 0, G.H); g.addColorStop(0, '#C79A6B'); g.addColorStop(1, '#DDB583'); ctx.fillStyle = g; ctx.fillRect(0, hor, G.W, G.H - hor); ctx.strokeStyle = 'rgba(122,78,44,.45)'; ctx.lineWidth = 2; const cx = G.W / 2; for (let i = -16; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 84, hor); ctx.lineTo(cx + i * 190, G.H); ctx.stroke(); } for (let k = 0, y = hor; k < 6; k++) { y += 26 + k * 30; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(G.W, y); ctx.globalAlpha = .5; ctx.stroke(); ctx.globalAlpha = 1; } ctx.fillStyle = 'rgba(74,48,34,.2)'; ctx.fillRect(0, hor, G.W, 7); ctx.fillStyle = '#8F5E40'; ctx.fillRect(0, hor - 9, G.W, 10); };
  function draw(ctx) {
    const port = G.port, pw = port ? G.W - 32 : Math.min(600, G.W * .47), px = port ? 16 : G.W - pw - G.Rt, py = port ? G.H * .5 : G.T, ph = port ? G.H * .5 - G.B : G.H - G.T - G.B;
    const cx = port ? G.W / 2 : (px + G.L) / 2, hor = port ? G.H * .36 : G.H * .7, by = port ? G.H * .455 : G.H * .88, k = port ? Math.min(2.3, G.H * .4 / 236) : Math.min(2.55, G.H * .76 / 236);
    room(ctx, hor); G.spr('screen', cx, hor + 12, port ? .62 : .98);
    ctx.fillStyle = 'rgba(58,36,26,.18)'; ctx.beginPath(); ctx.ellipse(cx, by + 2, 72 * k, 13 * k, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,253,248,.5)'; ctx.beginPath(); ctx.ellipse(cx, by, 84 * k, 14 * k, 0, 0, 7); ctx.fill();
    const t = G.t - d.wear, pop = d.wear && t < .35 ? 1 + Math.sin(t / .35 * Math.PI) * .035 : 1, happy = d.wear && t < 1.1;
    G.person(d.look, happy ? 'up' : 'front', cx, by, k, { sy: pop, q: 3 }) || G.person(NY.save.look, 'front', cx, by, k, { q: 3 });
    // 부분 이름표
    if (!happy && !port) { const coat = +d.look[4], lab = [['깃', 5, -85, 1, .52, W.part.git], coat === 2 ? null : ['고름', 13, -44, 1, .68, W.part.goreum], ['끝동', -52, -31, -1, .72, W.part.kkeut]].filter(Boolean); for (const [s, lx, ly, side, yy, tip] of lab) { const X = cx + side * Math.min(215, cx - G.L - 60), Y = G.H * yy; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(cx + lx * k, by + ly * k); ctx.stroke(); ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(cx + lx * k, by + ly * k, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); U.btn('part-' + s, X - 50, Y - 24, 100, 48, s, () => { d.tip = tip; }, { size: 26 }); } }
    if (d.tip) U.hint(d.tip, port ? G.T : G.T, { x: cx, pad: port ? 40 : G.W - (px - 30), size: 23 });
    // 옷장
    U.card(px, py, pw, ph, { n: 16 }); const tw = (pw - 40 - 4 * 8) / 5; TABS.forEach(([id, n], i) => U.btn('tab-' + id, px + 20 + i * (tw + 8), py + 20, tw, 52, n, () => { d.tab = id; d.tip = ''; }, { kind: d.tab === id ? 'dark' : 'light', size: 23, r: 26 }));
    const items = { f: 7, j: 6, b: 6, c: 5, h: 5 }[d.tab], names = { f: W.faces, j: W.jeogori, b: W.bottom, c: W.coat, h: W.hat }[d.tab], gor = d.tab === 'j', foot = 92, cols = items > 6 ? 4 : 3, rows = Math.ceil(items / cols), gx = 12, areaH = ph - 92 - foot - (gor ? 88 : 0) - 14, cw = (pw - 44 - (cols - 1) * gx) / cols, ch = Math.min(214, (areaH - (rows - 1) * gx) / rows);
    for (let i = 0; i < items; i++) {
      const x = px + 22 + (i % cols) * (cw + gx), y = py + 88 + Math.floor(i / cols) * (ch + gx), on = val(d.tab) === i; U.btn('it-' + i, x, y, cw, ch, '', () => set(d.tab, i), { kind: on ? 'sel' : 'light', r: 14 });
      const mx = x + cw / 2, my = y + ch * .42, sz = Math.min(cw / 160, (ch - 34) / 122);
      if (d.tab === 'f' || d.tab === 'h') { const l = [...d.look]; if (d.tab === 'f') { l[0] = i; l[5] = 0; } else l[5] = i; const hs = Math.min((cw - 14) / 150, (ch - 46) / 158); G.person(l.join(''), 'head', mx, y + 8 + 40 * hs + Math.max(0, (ch - 46 - 158 * hs) / 2), hs, { q: 1.6 }); }
      else { const g = d.look[2]; G.dsvg(G.svg('g' + d.tab + i + (gor ? g : ''), () => PP.garment(d.tab, i, +g), [-84, -56, 84, 76], 1.6), mx, my, sz * (d.tab === 'b' ? 1.05 : .98)); }
      U.fitText(names[i], mx, y + ch - 13, 20, cw - 12, { body: 1, c: on ? C.main : C.soft });
    }
    if (gor) { const y = py + ph - foot - 92; U.text('고름 색', px + 26, y + 44, 23, { align: 'left', body: 1 }); PP.GOREUM.forEach((c, i) => { const gap = (pw - 170) / 6, x = px + 138 + gap * (i + .5), r = Math.min(25, gap * .4), on = val('g') === i; ctx.beginPath(); ctx.arc(x, y + 36, r, 0, 7); ctx.fillStyle = c; ctx.fill(); if (on) { ctx.beginPath(); ctx.arc(x, y + 36, r + 6, 0, 7); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); } U.hit('go-' + i, x - r - 6, y + 4, r * 2 + 12, 66, () => set('g', i), { name: '고름 색' }); }); }
    const y = py + ph - foot + 4; U.btn('rnd', px + 22, y, pw * .33, 66, '골라 줘', rnd, { icon: 'dice', size: 25 }); U.btn('ok', px + 34 + pw * .33, y, pw - 56 - pw * .33, 66, '다 입었어요', end, { kind: 'main', size: 29 });
  }
})();
