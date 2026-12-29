// 놀이마당의 네 가지 놀이: 제기차기, 팽이치기, 널뛰기, 투호
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, C = NY.C, F = NY.folk, S = () => NY.net.st, { clamp, lerp, ease } = G;
  const mine = () => NY.save.look, say = (s, t = 2.4) => ({ s, end: G.t + t });
  // 큰 놀이 단추: 놀잇감 그림을 얹어요
  const pad = (id, x, y, r, label, pic, fn, o = {}) => { U.round_(id, x, y, r, '', null, fn, { main: o.main, off: o.off, name: label }); const dy = U.hot(id) ? 3 : 0; G.ctx.save(); if (o.off) G.ctx.globalAlpha = .5; if (pic) pic(x, y - r * .1 + dy); U.fitText(label, x, y + r * .66 + dy, r * .3, r * 1.45, { c: o.main ? '#FFF9EC' : C.ink, halo: o.main ? C.mainLo : C.paper }); G.ctx.restore(); };
  F.pad = pad;

  // ---------- 제기차기 ----------
  // 제기가 왼쪽이나 오른쪽으로 떨어져요. 발에 닿을 때 그쪽 발을 눌러요.
  const J = {
    reset() { Object.assign(J, { n: 0, side: 1, t: 0, T: 1.5, fly: false, foot: 0, footT: -9, fall: null, h: 1, from: 0, tip: null, miss: 0 }); },
    start() { J.fly = true; J.t = 0; J.T = 1.45; J.side = Math.random() < .5 ? 1 : -1; J.from = 0; NY.snd.whoosh(); }, value: () => J.n,
    win: () => Math.max(.13, .25 - J.n * .004), // 눌러도 되는 틈(초)
    kick(d) { if (NY.jegi.st !== 'play' || J.fall || G.t - J.footT < .16) return; J.foot = d; J.footT = G.t; const e = J.t - J.T, w = J.win(); if (Math.abs(e) > w) { NY.snd.whoosh(); J.tip = say(e < 0 ? '조금만 더 기다려요' : '조금 늦었어요', 1); return; } if (d !== J.side) { NY.snd.whoosh(); J.tip = say('반대쪽 발이에요', 1); return; }
      J.n++; const good = Math.abs(e) < w * .42; NY.snd.kick(); const [x, y, k] = J.spot(); F.puff(x + d * 84 * k, y - 34 * k, good ? 9 : 5, { c: ['#C8503F', '#FFF6E2', '#E5B04A'], r: 5 * k }); F.pop(good ? '딱!' : '톡', x + d * 96 * k, y - 120 * k, good ? C.main : C.soft, 40); J.from = d; J.side = Math.random() < .62 ? -d : d; J.t = 0; J.T = Math.max(.82, 1.38 - J.n * .014) * (good ? 1.05 : .95); J.h = good ? 1.12 : .92; if (J.n % 10 === 0) { NY.snd.good(); F.pop(J.n + '번!', x, y - 330 * k, C.main, 60); } },
    update(dt) { if (J.fall) { J.fall.t += dt; if (J.fall.t > .7) NY.jegi.end(J.n); return; } if (!J.fly) return; J.t += dt; if (J.t > J.T + J.win()) { J.fall = { t: 0, x: J.side * 96 }; NY.snd.miss(); } },
    key(k) { if (k === 'ArrowLeft' || k === 'a') J.kick(-1); else if (k === 'ArrowRight' || k === 'd') J.kick(1); else if (k === ' ' || k === 'Enter') J.kick(J.side); },
    down(x) { J.kick(x < G.W / 2 ? -1 : 1); },
    spot: () => { const port = G.port; return [G.W / 2, port ? G.H * .77 : G.H * .9, port ? 1.62 : 1.66]; },
    draw(ctx, s) {
      const [x, y, k] = J.spot(), hor = G.port ? G.H * .5 : G.H * .6; F.yard(ctx, hor); F.side(ctx, 'jegi', hor + (y - hor) * .36, .84, 0, (p, X, Y, q, i, sd) => { const a = (G.t * 1.1 + i * .4) % 1, up = Math.sin(a * Math.PI); G.person(p.o, a < .12 ? 'kick' : 'front', X, Y, q, { flip: sd > 0 }); G.spr('jegi', X + sd * -50 * q, Y - (40 + up * 150) * q, .5 * q, { rot: Math.sin(a * 6) * .2 }); });
      const kick = G.t - J.footT < .2, d = J.foot || 1, bob = Math.sin(G.t * 2.4) * 2; F.shadow(ctx, x, y, 92 * k, 17 * k);
      G.person(mine(), kick ? 'kick' : s.st === 'end' && s.val >= 10 ? 'up' : 'front', x, y - (kick ? 5 : bob), k, { flip: kick && d < 0, rot: kick ? -d * .05 : 0, q: 2.4 });
      // 제기
      let jx = x + 74 * k, jy = y - 40 * k, r = .12; if (s.st === 'play') { if (J.fall) { const u = Math.min(1, J.fall.t / .22); jx = x + J.fall.x * k; jy = lerp(y - 44 * k, y + 6, u * u); r = u * 1.35 * J.side; } else { const u = J.t / J.T, X0 = J.from ? J.from * 92 : 30, Y0 = J.from ? -40 : -110; jx = x + lerp(X0, J.side * 92, ease(clamp(u, 0, 1))) * k; const top = (G.port ? 330 : 262) * J.h; jy = y + (lerp(Y0, -40, u) - 4 * top * u * (1 - Math.min(u, 1.2))) * k; r = Math.sin(J.t * 5) * .16 + (u < .2 ? J.from * .3 * (1 - u * 5) : 0); } }
      if (s.st === 'play') { const hgt = clamp((y - jy) / 400, 0, 1); F.shadow(ctx, jx, y + 12, (26 + 26 * hgt) * k * .7, 7 * k, .34 - .2 * hgt); }
      if (s.st === 'play' && !J.fall) { const near = clamp(1 - Math.abs(J.t - J.T) / .45, 0, 1); if (near > 0) NY.glow(ctx, x + J.side * 84 * k, y - 18 * k, 46 * k, .4 * near, '255,206,110'); }
      G.spr('jegi', jx, jy, .82 * k, { rot: r, sx: 1 + Math.sin(G.t * 30) * .02, sy: s.st === 'play' && !J.fall ? 1 + clamp((J.t / J.T - .5) * .3, -.1, .12) : 1 });
      if (s.st !== 'play') return; const b = G.port ? 78 : 80, by = G.H - G.B - b - 8; [[-1, '왼발', G.L + b + 4], [1, '오른발', G.W - G.Rt - b - 4]].forEach(([q, t, X]) => pad('foot' + q, X, by, b, t, (a, c) => foot(a, c, b, q), () => J.kick(q), { main: J.side === q && !J.fall }));
      if (J.tip && J.tip.end > G.t) F.tip(J.tip.s); else if (J.n < 3) F.tip('제기가 내려오는 쪽 발을 눌러요');
    },
  };
  const foot = (x, y, r, q) => { const c = G.ctx; c.save(); c.beginPath(); c.arc(x, y + r * .1, r - 8, 0, 7); c.clip(); if (NY.ART.p_foot) G.spr('p_foot', x - q * r * .05, y + r * .34, r / 92, { flip: q < 0 }); else G.person(mine(), 'kick', x - q * r * .5, y + r * .42, r / 84, { flip: q < 0 }); c.restore(); };
  F.tip = (s) => { const port = G.port; U.hint(s, G.T + (port ? 96 : 92), { pad: port ? 40 : 300, size: 24 }); };
  F.game('jegi', J);

  // ---------- 팽이치기 ----------
  // 화살표 쪽으로 채를 휘두르면 팽이가 힘을 얻어요. 힘이 다 떨어지면 쓰러져요.
  const T = {
    reset() { Object.assign(T, { v: 62, sec: 0, d: 1, lash: -9, ld: 1, wob: 0, ph: 0, x: 0, vx: 0, fall: null, tip: null, sw: null, hits: 0 }); }, start() { T.v = 66; NY.snd.lash(); }, value: () => T.sec,
    hit(d) { if (NY.top.st !== 'play' || T.fall || G.t - T.lash < .28) return; T.lash = G.t; T.ld = d; T.hits++; const [x, y, k] = T.spot(); NY.snd.lash(); if (d !== T.d) { T.v -= 9; T.wob = 1; T.tip = say('반대쪽이에요. 화살표를 봐요', 1.4); return; }
      if (T.v > 88) { T.v = 58; T.wob = 1.3; T.tip = say('너무 세요! 초록 칸일 때는 쉬어요', 1.8); F.pop('휘청', x + T.x, y - 210 * k, C.soft, 40); } else { const low = T.v < 40; T.v = Math.min(100, T.v + (low ? 34 : 27)); F.pop(low ? '살렸다!' : '착!', x + T.x + d * 120 * k, y - 60 * k, C.main, 44); }
      T.vx += d * 150; F.dust(x + T.x, y + 8, 1, d < 0); F.puff(x + T.x, y - 6, 6, { c: ['#FFFFFF', '#DDEBF2', '#BFD9E6'], w: 340, h: 130 }); T.d = Math.random() < .5 ? 1 : -1; },
    update(dt) { if (T.fall) { T.fall.t += dt; if (T.fall.t > 1.1) NY.top.end(Math.floor(T.sec)); return; } T.sec += dt; T.v -= dt * (9.5 + Math.min(15, T.sec * .16)); T.ph += dt * (6 + T.v * .32); T.wob = Math.max(0, T.wob - dt * 1.1); T.vx -= T.x * 3 * dt; T.vx *= 1 - 1.6 * dt; T.x += T.vx * dt; if (T.v <= 8) { T.fall = { t: 0, d: T.vx < 0 ? -1 : 1 }; NY.snd.clay(); } },
    key(k) { if (k === 'ArrowLeft' || k === 'a') T.hit(-1); else if (k === 'ArrowRight' || k === 'd') T.hit(1); else if (k === ' ' || k === 'Enter') T.hit(T.d); },
    down(x, y, p) { T.sw = { p, x, y }; }, move(x, y, p) { const w = T.sw; if (!w || w.p !== p) return; const dx = x - w.x; if (Math.abs(dx) > 64) { T.sw = null; T.hit(dx > 0 ? 1 : -1); } }, up(x, y, p) { if (T.sw && T.sw.p === p) { T.sw = null; T.tip = say('손가락을 옆으로 휙 밀어요', 1.6); } },
    spot: () => { const port = G.port; return [G.W / 2, port ? G.H * .72 : G.H * .8, port ? 1.18 : 1.24]; },
    draw(ctx, s) {
      const [x, y, k] = T.spot(), port = G.port, hor = port ? G.H * .47 : G.H * .5; F.yard(ctx, hor); G.spr('ice', x, y + 74 * k, (port ? 1.12 : 1.6) * k, { sy: port ? 1.25 : 1.1 });
      F.side(ctx, 'top', hor + (y - hor) * .3, .72, 0, (p, X, Y, q, i, sd) => { G.person(p.o, 'front', X, Y, q, { flip: sd > 0, rot: Math.sin(G.t * 3 + i) * .03 }); G.spr('top', X - sd * 70 * q, Y + 18, .42 * q, { rot: Math.sin(G.t * 9 + i) * .06, flip: Math.floor(G.t * 16 + i) % 2 }); });
      // 채를 든 나
      const px = x - (port ? 210 : 330) * (port ? 1 : 1), py = y + (port ? 0 : 18), a = clamp((G.t - T.lash) / .26, 0, 1), sw = a < 1 ? Math.sin(a * Math.PI) : 0; F.shadow(ctx, px, py, 62 * k, 12 * k); G.person(mine(), sw ? 'up' : 'front', px, py, (port ? 1.08 : 1.3), { rot: sw * .06, q: 2 });
      const X = x + T.x, w = (1 - T.v / 100) * .2 + T.wob * .16, f = T.fall ? Math.min(1, T.fall.t / .5) : 0, rot = T.fall ? T.fall.d * (f * f * 1.32) : s.st === 'end' ? 1.32 * (T.fall ? T.fall.d : 1) : Math.sin(T.ph * .42) * w; F.shadow(ctx, X, y + 4, 62 * k, 13 * k, .34);
      const live = s.st === 'play' && !T.fall, flip = live && Math.floor(T.ph * 2.1) % 2; ctx.save(); ctx.translate(X, y - (T.fall || s.st === 'end' ? 26 * f * k : 0)); if (live && T.v > 24) { ctx.globalAlpha = .4; G.spr('top', 3, 0, 1.24 * k, { rot: rot + .02, flip: !flip }); ctx.globalAlpha = 1; } G.spr('top', 0, 0, 1.24 * k, { rot, flip }); ctx.restore();
      if (live) { ctx.save(); ctx.translate(X, y); ctx.rotate(rot); ctx.scale(k * 1.24, k * 1.24); ctx.lineCap = 'round'; const m = T.v / 100; for (let i = 0; i < 5; i++) { const u = (T.ph * .36 + i / 5) % 1, yy = [-104, -88, -70, -54, -118][i], r = [50, 50, 46, 40, 48][i]; ctx.globalAlpha = m * .55 * Math.sin(u * Math.PI); ctx.strokeStyle = i % 2 ? '#FFF3DC' : '#5E3B22'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(0, yy, r, r * .2, 0, Math.PI * (1 - u) - .34, Math.PI * (1 - u) + .34); ctx.stroke(); } ctx.restore(); }
      // 채: 휘두르면 끈이 팽이를 스쳐요
      const hx = px + (port ? 62 : 74), hy = py - (port ? 96 : 112); if (sw) { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#8A6A45'; ctx.lineWidth = 6; const tx = lerp(hx + 90, X + T.ld * 60, Math.min(1, a * 1.8)), ty = lerp(hy - 170, y - 70 * k, Math.min(1, a * 1.8)); ctx.beginPath(); ctx.moveTo(hx + 66, hy - 92); ctx.quadraticCurveTo(lerp(hx, X, .55), hy - 190 * (1 - a), tx, ty); ctx.stroke(); ctx.strokeStyle = '#D8BE92'; ctx.lineWidth = 3; ctx.setLineDash([7, 4]); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(sw * .7 - .1); ctx.scale(port ? .56 : .62, port ? .56 : .62); if (sw) { ctx.beginPath(); ctx.moveTo(-60, 30); ctx.lineTo(60, 30); ctx.lineTo(190, -290); ctx.lineTo(92, -290); ctx.closePath(); ctx.clip(); } G.spr('whip', 0, 0, 1); ctx.restore();
      if (s.st !== 'play') return;
      // 힘 막대
      const bw = port ? G.W - 60 : 430, bx = G.W / 2 - bw / 2, by = G.T + (port ? 96 : 92); U.card(bx, by, bw, 52, { plain: 1 }); const X0 = bx + 74, W0 = bw - 98; U.text('힘', bx + 40, by + 35, 24); U.round(X0, by + 16, W0, 20, 10); ctx.fillStyle = '#E8DCC8'; ctx.fill(); U.round(X0 + W0 * .45, by + 16, W0 * .4, 20, 6); ctx.fillStyle = 'rgba(63,111,85,.34)'; ctx.fill(); U.round(X0, by + 16, Math.max(20, W0 * T.v / 100), 20, 10); ctx.fillStyle = T.v < 30 ? C.main : T.v > 88 ? C.gold : C.pine; ctx.fill();
      // 휘두를 쪽 화살표와 단추
      if (!T.fall) { const q = Math.sin(G.t * 6) * 8, ax = X + T.d * (150 * k + q), ay = y - 88 * k, hot = T.v < 60; ctx.save(); ctx.globalAlpha = hot ? 1 : .5; U.oct(ax, ay, 40, hot ? C.main : C.paper, hot ? C.mainLo : C.line); U.icon(T.d > 0 ? 'right' : 'left', ax, ay, 50, hot ? '#FFF6E6' : C.ink); ctx.restore(); }
      const b = port ? 72 : 70, yb = G.H - G.B - b - 8; [[-1, '왼쪽으로', G.L + b + 4], [1, '오른쪽으로', G.W - G.Rt - b - 4]].forEach(([q, t, Xb]) => pad('whip' + q, Xb, yb, b, t, (m, n) => G.spr('whip', m + q * 10, n + b * .5, b / 185, { flip: q < 0 }), () => T.hit(q), { main: T.d === q && T.v < 60 }));
      if (T.tip && T.tip.end > G.t) U.hint(T.tip.s, by + 62, { pad: port ? 40 : 340, size: 23 }); else if (T.hits < 2) U.hint('화살표 쪽으로 화면을 휙 밀어요', by + 62, { pad: port ? 40 : 340, size: 23 });
    },
  };
  F.game('top', T);

  // ---------- 널뛰기 ----------
  // 둘이 번갈아 뛰어요. 내가 내려앉을 때 구르면 짝이 높이 올라가요. 짝도 나를 올려 줘요.
  // 함께 할 때는 tab/n번호 에 "누가,언제,높이,실수,최고" 를 차례로 적어요. 누가 = 방금 구른 자리
  const KID = [{ n: '연이', o: '201001' }, { n: '돌이', o: '134000' }], TH = (h) => .86 + Math.sqrt(h) * .062; // 높이(cm)로 떠 있는 시간
  const B = {
    always: 1, ownEnd: 0, id: null, seat: 0,
    enter(s) { B.pick(); }, leave() { if (B.id) { NY.net.off(B.id, B.seat); B.id = null; } },
    async pick() { // 짝을 기다리는 널이 있으면 그리로, 없으면 빈 널로
      if (!NY.is.online()) { B.id = null; B.seat = 0; return; } const n = (NY.CFG.tables[S().room.mode] || NY.CFG.tables.class).n, tb = (i) => S().tab['n' + i] || { seat: {} }, here = (id) => id && id !== S().me && S().players[id] && S().players[id].a === 'neol'; const want = []; for (let i = 0; i < n; i++) for (const k of [0, 1]) if (here(tb(i).seat[1 - k]) && !here(tb(i).seat[k])) want.push([i, k]); for (let i = 0; i < n; i++) if (!here(tb(i).seat[0]) && !here(tb(i).seat[1])) want.push([i, 0]);
      for (const [i, k] of want.slice(0, 6)) { if (await NY.net.take('n' + i, k)) { if (G.scene !== NY.neol) { NY.net.off('n' + i, k); return; } B.id = 'n' + i; B.seat = k; B.seen = B.sn(); return; } }
    },
    sn: () => { const t = B.id && S().tab[B.id]; return t && t.s ? t.s.n : 0; },
    mate() { const t = B.id && S().tab[B.id], id = t && t.seat[1 - B.seat]; return id && id !== S().me && S().players[id] && S().players[id].a === 'neol' && !(NY.isBot && NY.isBot(id)) ? id : null; },
    // 옆에 보이는 짝(시험판의 흉내 친구도)
    pal: () => { const t = B.id && S().tab[B.id], id = t && t.seat[1 - B.seat]; return id && id !== S().me && S().players[id] && S().players[id].a === 'neol' ? id : null; },
    reset() { Object.assign(B, { h: 50, max: 0, miss: 0, up: 0, t: 0, T: 0, last: -9, plan: 0, tip: null, view: B.view || 0, two: false, wait: false, land: 0, my: false, press: 0 }); },
    // up: 지금 떠 있는 사람(0 나, 1 짝)
    start() { const m = B.mate(); B.two = !!m; B.h = 50; B.max = 0; B.miss = 0; B.launch(0, 50, 0); if (m) B.send(true); }, value: () => B.max,
    launch(who, h, late = 0) { B.up = who; B.h = h; B.t = late; B.T = TH(h); B.done = false; B.early = false; B.max = Math.max(B.max, Math.round(h)); B.last = G.t; NY.snd.board(); const [x, y, k] = B.spot(); F.dust(x + (who === 0 ? 1 : -1) * 250 * k, y + 14 * k, .8 * k, who !== 0); F.puff(x + (who === 0 ? 1 : -1) * 236 * k, y - 20, 4, { w: 180, h: 110 }); if (who === 1) B.ai = Math.random() < .86 ? (Math.random() - .5) * .16 : .4; },
    send(first) { const n = B.sn() + 1; B.seen = n; NY.net.turn(B.id, n, [B.seat, Math.round(NY.now()), Math.round(B.h), B.miss, B.max, first ? 1 : 0].join(',')).then((ok) => { if (!ok) B.seen = Math.min(B.seen, n - 1); }); },
    // 내가 구르기
    push() { if (NY.neol.st !== 'play' || B.up !== 0 || B.done) return; const e = B.t - B.T, w = .2; if (e < -w) { if (e > -.62 && !B.early) { B.early = true; B.tip = say('널에 닿을 때 눌러요', 1); } return; } B.done = true; const good = Math.abs(e) < .085; const [x, y, k] = B.spot(), h = Math.min(300, B.h + (good ? 16 : 9)); F.pop(good ? '쿵덕!' : '콩덕', x - 236 * k, y - 300 * k, good ? C.main : C.soft, 48); B.launch(1, h); if (B.two) B.send(); },
    slip(who) { B.miss++; const [x, y, k] = B.spot(); F.pop('어이쿠', x + (who ? 1 : -1) * 236 * k, y - 300 * k, C.soft, 44); NY.snd.miss(); if (B.miss >= 3) { if (B.two && who === 0) B.send(); NY.neol.end(B.max); return; } B.launch(1 - who, Math.max(46, B.h * .55)); if (B.two && who === 0) B.send(); },
    update(dt) {
      const st = NY.neol.st, m = B.mate(), t = B.id && S().tab[B.id], sn = B.sn();
      if (t && t.s && sn > (B.seen || 0) && m) { B.seen = sn; const [by, at, h, miss, max, first] = String(t.s.v).split(',').map(Number); if (by !== B.seat) { if (first && st !== 'play') { NY.neol.st = 'play'; NY.neol.at = G.t; B.reset(); B.two = true; NY.net.me({ v: 0 }); } if (NY.neol.st === 'play' && (B.two || first)) { B.two = true; B.miss = miss; B.max = Math.max(B.max, max); if (miss >= 3) { NY.neol.end(B.max); return; } const late = clamp((NY.now() - at) / 1000, 0, .6); if (first) B.launch(1, h, late); else { if (Math.abs(h - B.h) > 1 && h > B.h) F.pop('쿵덕!', B.spot()[0] + 236 * B.spot()[2], B.spot()[1] - 150 * B.spot()[2], C.main, 44); B.launch(0, h, late); } } } }
      if (st !== 'play') { B.view += (0 - B.view) * Math.min(1, dt * 3); return; }
      B.t += dt; if (B.two && !m) { B.two = false; B.tip = say('짝이 떠나서 마을 아이가 왔어요', 3); }
      if (B.up === 0) { if (!B.done && B.t > B.T + .2) { B.done = true; B.slip(0); } }
      else if (B.two) { if (B.t > B.T + 2.6) { B.tip = say('짝이 멈췄어요. 마을 아이와 이어서 뛰어요', 3); B.two = false; B.ai = 0; } }
      else if (B.t > B.T + Math.max(0, Math.min(.18, B.ai + .06))) { if (B.ai > .3) B.slip(1); else B.launch(0, Math.min(300, B.h + (Math.abs(B.ai) < .05 ? 14 : 8))); }
      const a = B.alt(0); B.view += (Math.max(0, a - 64) - B.view) * Math.min(1, dt * 9);
    },
    // 떠 있는 높이(화면 단위)
    alt(who) { if (NY.neol.st !== 'play' || B.up !== who) return 0; const u = clamp(B.t / B.T, 0, 1); return 4 * u * (1 - u) * (34 + B.h * 1.12); },
    key(k) { if (k === ' ' || k === 'Enter' || k === 'ArrowDown') B.push(); }, down() { B.push(); },
    spot: () => { const port = G.port; return [G.W / 2, port ? G.H * .76 : G.H * (NY.neol.st === 'ready' ? .91 : .84), port ? Math.min(.98, G.W / 660) : NY.neol.st === 'ready' ? .95 : 1.24]; },
    draw(ctx, s) {
      const [x, y0, k] = B.spot(), port = G.port, hor = port ? G.H * .55 : G.H * .6, up = B.view * k * .9, y = y0 + up; F.yard(ctx, hor, { up }); const m = B.pal(), mp = m && S().players[m], kid = KID[+NY.save.look[0] === 1 ? 0 : 1];
      F.side(ctx, 'neol', hor + (y0 - hor) * .3 + up, .6, m, (p, X, Y, q) => { const a = Math.abs(Math.sin(G.t * 2.2 + X)); G.person(p.o, a > .5 ? 'up' : 'front', X, Y - a * 60, q); });
      const play = s.st === 'play', u = play ? clamp(B.t / B.T, 0, 1) : 0, dn = play ? (B.up === 0 ? 1 : -1) : -1, land = play && u > .86 ? (u - .86) / .14 : 0, tl = play ? lerp(Math.min(1, B.t / .09) * 2 - 1, 1, 0) : 1, tilt = .15 * dn * tl; // 짝이 내려앉은 쪽이 내려가요
      F.shadow(ctx, x, y + 4, 330 * k, 26 * k, .3); G.spr('straw', x, y + 8 * k, .92 * k); ctx.save(); ctx.translate(x, y - 84 * k); ctx.rotate(tilt); G.spr('plank', 0, 14 * k, .9 * k); ctx.restore();
      const seat = (sd) => [x + sd * 236 * k * Math.cos(tilt), y - 84 * k + sd * 236 * k * Math.sin(tilt) - 14 * k], pp = 1.02 * k;
      [[0, -1, mine(), S().players[S().me] ? S().players[S().me].n : '나'], [1, 1, mp ? mp.o : kid.o, mp ? mp.n : kid.n]].forEach(([who, sd, o, n]) => { const [X, Y] = seat(sd), a = B.alt(who) * k, air = play && B.up === who, bend = air && land ? 1 - land * .06 : !air && play && B.t < .16 ? .93 : 1, pose = air && u > .08 && u < .82 ? 'up' : s.st === 'end' ? 'smile' : 'front'; if (!air) F.shadow(ctx, X, Y + 2, 44 * k, 8 * k, .3); G.person(o, pose, X, Y - a, pp, { sy: bend, flip: sd > 0, q: 2 }); U.tag(who === 0 && !NY.is.online() ? '나' : n, X, Y - a - 212 * pp, who === 0, 20); });
      // 담장 너머 구경: 높이 뛰면 말이 나와요
      if (play && B.up === 0 && B.h > 150 && u > .4 && u < .6 && !B.saw) { B.saw = true; F.pop('담 너머가 보여요!', x, 250, C.pine, 38); }
      if (!play) return; const b = port ? 88 : 84; const near = B.up === 0 ? clamp(1 - Math.abs(B.t - B.T) / .4, 0, 1) : 0; if (near) { const [X, Y] = seat(-1); NY.glow(ctx, X, Y, 110 * k, near * .6, '255,206,110'); }
      pad('push', G.W - G.Rt - b - 4, G.H - G.B - b - 8, b, '구르기', (a, c) => G.spr('p_neol', a, c + b * .36, b / 250), B.push, { main: B.up === 0 });
      const mw = 150, mx = port ? G.L : G.W - G.Rt - mw - 90, my = port ? G.T + 92 : G.T; U.card(mx, my, mw, 58, { plain: 1 }); for (let i = 0; i < 3; i++) G.spr('straw', mx + 34 + i * 41, my + 44, .19, { a: i < 3 - B.miss ? 1 : .22 });
      if (B.tip && B.tip.end > G.t) U.hint(B.tip.s, G.T + (port ? 160 : 92), { pad: port ? 40 : 300, size: 24 }); else if (B.max < 100) U.hint(B.up === 0 ? '내려앉는 순간에 눌러요' : '짝이 뛰는 차례예요', G.T + (port ? 160 : 92), { pad: port ? 40 : 300, size: 24 });
    },
    ownReady: 1,
  };
  const neol = F.game('neol', B), nd = neol.draw; neol.draw = (ctx) => { nd(ctx); if (neol.st === 'ready') { const m = B.pal(); F.ready(ctx, neol, m ? S().players[m].n + NY.josa(S().players[m].n, '과', '와') + ' 뛰기' : '시작'); if (NY.is.online() && !m) U.text('친구가 널뛰기에 오면 짝이 돼요', G.W / 2, G.H - G.B - 20, 23, { body: 1, halo: '#FFFDF8' }); } };

  // ---------- 투호 ----------
  // 뒤로 당겼다 놓으면 날아가요. 입구에 들어가면 10점, 귀에 들어가면 20점. 화살은 다섯 개
  const GR = 1500, H = {
    reset() { Object.assign(H, { n: 5, pt: 0, a: .86, p: 0, drag: null, hold: 0, fly: null, stuck: [], tip: null, wait: 0, far: 560 + Math.random() * 110, last: null, sh: 0 }); }, start() {}, value: () => H.pt,
    geo: () => { const port = G.port, z = port ? G.W / 930 : 1.12; return { z, x0: port ? 84 : G.W / 2 - 400, y: port ? G.H * .72 : G.H * .84, jx: (port ? 84 : G.W / 2 - 400) + H.far * z }; }, // 던지는 손과 항아리
    hand: (g) => [g.x0 + 62 * g.z, g.y - 150 * g.z],
    vel: (p, a) => { const v = 560 + p * 620; return [Math.cos(a) * v, -Math.sin(a) * v]; },
    throw_(p, a) { if (H.fly || H.n <= 0 || H.wait > 0) return; const g = H.geo(), [x, y] = H.hand(g), [vx, vy] = H.vel(p, a); H.last = { p, a }; H.fly = { x, y, vx: vx * g.z, vy: vy * g.z, t: 0 }; H.n--; H.thr = G.t; NY.snd.whoosh(); },
    update(dt) {
      if (H.wait > 0) { H.wait -= dt; if (H.wait <= 0 && H.n <= 0) NY.tuho.end(H.pt); return; }
      if (H.hold) H.p = Math.abs(((G.t - H.hold) * .85 + 1) % 2 - 1); const K = G.keys; if (!H.drag) { if (K.ArrowUp || K.w) H.a = Math.min(1.36, H.a + dt * .7); if (K.ArrowDown || K.s) H.a = Math.max(.4, H.a - dt * .7); }
      const f = H.fly; if (!f) return; const g = H.geo(), z = g.z;
      for (let i = 0; i < 4; i++) { const q = dt / 4, py = f.y; f.vy += GR * z * q; f.x += f.vx * q; f.y += f.vy * q; f.t += q; const tipx = f.x + Math.cos(Math.atan2(f.vy, f.vx)) * 70 * z, tipy = f.y + Math.sin(Math.atan2(f.vy, f.vx)) * 70 * z, dx = (tipx - g.jx) / z; f.r = Math.atan2(f.vy, f.vx);
        if (f.vy > 0 && !f.hit) { const My = g.y - 177 * z, Ey = g.y - 156 * z; if (tipy >= My && (f.py == null || f.py < My) && Math.abs(dx) < 41) return H.in_(10, dx * .5, g); if (tipy >= Ey && (f.py == null || f.py < Ey) && Math.abs(Math.abs(dx) - 60) < 15.5) return H.in_(20, Math.sign(dx) * 60, g); if (tipy > g.y - 176 * z && tipy < g.y - 6 * z && Math.abs(dx) < (tipy < g.y - 130 * z ? 46 : 70)) { f.hit = 1; f.vx = -Math.abs(f.vx) * .24 * Math.sign(f.vx); f.vy *= .3; H.sh = G.t; NY.snd.clay(); F.pop('댕!', g.jx, g.y - 230 * z, C.soft, 40); } }
        f.py = tipy; if (f.y > g.y - 4) { H.out_(g); return; } if (f.x > G.W + 200) { H.out_(g); return; } }
    },
    in_(pt, dx, g) { H.pt += pt; H.stuck.push({ dx, r: 1.45 + (Math.random() - .5) * .22, c: H.n % 2, pt }); H.fly = null; H.wait = .9; H.sh = G.t; NY.snd.clay(); NY.snd.good(); F.pop(pt === 20 ? '귀에 쏙! 20점' : '쏙! 10점', g.jx, g.y - 250 * g.z, C.main, 46); F.puff(g.jx + dx * g.z, g.y - 190 * g.z, 12, { c: ['#C8503F', '#E5B04A', '#FFF6E2'] }); },
    out_(g) { const f = H.fly, d = (f.x + 60 * g.z - g.jx) / g.z; H.ground = (H.ground || []).slice(-3); H.ground.push({ x: f.x, r: f.vx < 0 ? .1 : .16, c: H.n % 2 }); H.fly = null; H.wait = .7; NY.snd.step(); H.tip = say(f.hit ? '아깝다! 거의 들어갔어요' : d < 0 ? '조금 더 세게 던져요' : '조금 더 살살 던져요', 2.6); F.puff(f.x, g.y, 5); },
    key(k) { if ((k === ' ' || k === 'Enter') && !H.hold && !H.fly && H.wait <= 0) { H.hold = G.t; H.p = 0; } }, keyUp(k) { if ((k === ' ' || k === 'Enter') && H.hold) { const p = H.p; H.hold = 0; H.throw_(p, H.a); H.p = 0; } },
    down(x, y, p) { if (!H.fly && H.wait <= 0) H.drag = { p, x, y }; }, move(x, y, p) { const d = H.drag; if (!d || d.p !== p) return; const dx = d.x - x, dy = y - d.y, L = Math.hypot(dx, dy); H.p = clamp((L - 14) / 190, 0, 1); if (L > 14) H.a = clamp(Math.atan2(Math.max(0, dy), Math.max(1, dx)), .4, 1.36); }, up(x, y, p, c) { const d = H.drag; if (!d || d.p !== p) return; H.drag = null; const w = H.p; H.p = 0; if (c) return; if (w > .04) H.throw_(w, H.a); else H.tip = say('화살을 뒤로 쭉 당겼다가 놓아요', 2); },
    draw(ctx, s) {
      const g = H.geo(), z = g.z, port = G.port, hor = port ? G.H * .5 : G.H * .58; F.yard(ctx, hor); F.side(ctx, 'tuho', hor + (g.y - hor) * .3, .66);
      const thr = H.thr && G.t - H.thr < .3, aim = H.drag || H.hold, [hx, hy] = H.hand(g); F.shadow(ctx, g.x0, g.y + 4, 74 * z, 13 * z); G.person(mine(), aim || thr ? 'up' : 'front', g.x0, g.y, 1.24 * z, { rot: aim ? -H.p * .1 : thr ? .08 : 0, q: 2 });
      // 항아리: 뒤 → 화살 → 앞
      const sh = H.sh && G.t - H.sh < .4 ? Math.sin((G.t - H.sh) * 50) * 3 * (1 - (G.t - H.sh) / .4) : 0, jx = g.jx + sh; for (const q of H.ground || []) if (s.st !== 'ready') { F.shadow(ctx, q.x + 10, g.y + 4, 100 * z, 6 * z, .24); G.spr(q.c ? 'arrow_b' : 'arrow_r', q.x, g.y, z, { rot: q.r }); }
      F.shadow(ctx, jx, g.y + 2, 96 * z, 17 * z, .36); G.spr('tuho_back', jx, g.y, z); for (const q of H.stuck) G.spr(q.c ? 'arrow_b' : 'arrow_r', jx + (q.dx + Math.cos(q.r) * -52) * z, g.y - (160 + 52) * z, z, { rot: q.r }); G.spr('tuho_front', jx, g.y, z);
      if (H.fly) G.spr(H.n % 2 ? 'arrow_b' : 'arrow_r', H.fly.x, H.fly.y, z, { rot: H.fly.r });
      if (s.st !== 'play') return;
      if (!H.fly && H.n > 0 && H.wait <= 0) { const back = H.p * 46 * z, a = H.a; G.spr((H.n - 1) % 2 ? 'arrow_b' : 'arrow_r', hx + (Math.cos(a) * 40 - back) * z, hy - Math.sin(a) * 40 * z + back * .5, z, { rot: -a }); if (aim) { const [vx, vy] = H.vel(H.p, a); for (let i = 1; i < 9; i++) { const t = i * .055, X = hx + (vx * t) * z, Y = hy + (vy * t + GR * t * t / 2) * z; ctx.save(); ctx.globalAlpha = .9 - i * .09; G.spr('g_pa', X, Y, .28 * (1 - i * .05)); ctx.restore(); } } }
      const bx = port ? 24 : G.W / 2 - 150, by = G.H - G.B - 50; if (aim) { U.card(bx, by - 8, 300, 52, { plain: 1 }); U.text('세기', bx + 44, by + 26, 22); U.round(bx + 84, by + 8, 192, 20, 10); ctx.fillStyle = '#E8DCC8'; ctx.fill(); U.round(bx + 84, by + 8, Math.max(20, 192 * H.p), 20, 10); ctx.fillStyle = C.main; ctx.fill(); }
      // 남은 화살
      for (let i = 0; i < H.n; i++) G.spr(i % 2 ? 'arrow_b' : 'arrow_r', (port ? G.W - 74 : G.W - G.Rt - 190), G.T + (port ? 178 : 14) + i * 18, .5);
      if (H.tip && H.tip.end > G.t) F.tip(H.tip.s); else if (H.n === 5) F.tip(G.touch ? '손가락으로 뒤로 당겼다가 놓아요' : '뒤로 당겼다 놓거나, 스페이스를 눌렀다 떼요');
    },
  };
  F.game('tuho', H);
})();
