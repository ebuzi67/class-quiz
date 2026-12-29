// 세배방: 손 모으기 → 꾹 눌러 절하기 → 덕담 듣기 → 인사 → 복돈 봉투. 가족이 어른 자리에 앉을 수도 있어요.
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, C = NY.C, CFG = NY.CFG, S = () => NY.net.st;
  const b = NY.sebae = {
    name: 'sebae', step: 'idle', hold: 0,
    enter() { b.step = 'idle'; b.hold = 0; b.got = null; b.queue = []; b.seen = {}; b.sat = 0; b.page = 0; b.env = 0; b.pull = null; NY.net.me({ a: 'bow' }, true); for (const id in S().players) b.seen[id] = S().players[id].b || 0; },
    leave() { if (mySeat()) NY.net.sit(null); },
    key(k) { if (k === 'Escape') { out(); return; } if (k !== ' ' && k !== 'Enter') return; if (b.step === 'idle' && !mySeat()) begin(); else if (b.step === 'hands') hands(0); else if (b.step === 'bless') thanks(); else if (b.step === 'env') openEnv(); else if (b.step === 'end') out(); },
    down(x, y, pid) { if (b.step === 'env') b.pull = { pid, y }; }, move(x, y, pid) { if (b.pull && b.pull.pid === pid && b.pull.y - y > 60) { b.pull = null; openEnv(); } }, up() { b.pull = null; },
    update, draw,
  };
  const mySeat = () => ['l', 'r'].find((k) => S().seats[k] === S().me);
  const sitters = () => ['l', 'r'].filter((k) => S().seats[k] && S().seats[k] !== S().me && S().players[S().seats[k]]);
  function out() { NY.net.me({ a: '' }, true); G.go(NY.world); }
  function begin() { b.step = 'hands'; NY.snd.pop(); } b.begin = begin;
  function hands(i) { b.hand = i; b.step = 'bow'; b.hold = 0; b.down_ = false; U.keyHold = null; NY.snd.pop(); } b.hands = hands;
  async function sit(s) { NY.snd.pop(); const ok = await NY.net.sit(s); if (!ok) U.toast('다른 가족이 먼저 앉았어요'); else { b.queue = []; b.sat = G.t; for (const id in S().players) b.seen[id] = S().players[id].b || 0; NY.net.me({ a: 'sit' }, true); } } b.sit = sit;
  function stand() { NY.net.sit(null); NY.net.me({ a: 'bow' }, true); NY.snd.pop(); }
  function bowed() { b.step = 'wait'; b.wait = G.t; NY.net.me({ a: 'bow', b: NY.now() }, true); NY.snd.good(); b.first = S().gifts.length ? S().gifts[S().gifts.length - 1].id : ''; }
  // 덕담이 왔어요
  function give(n, d) { b.got = { n, d }; b.step = 'bless'; b.bt = G.t; NY.snd.say(W.bless[d]); }
  function thanks() { b.step = 'thanks'; b.tt = G.t; NY.net.me({ e: 'bok', et: NY.now() }, true); NY.snd.good(); NY.snd.say('새해 복 많이 받으세요'); } b.thanks = thanks;
  function openEnv() { if (b.step !== 'env' || b.env) return; b.env = G.t; NY.snd.paper(); NY.putBag(b.got.n, b.got.d); NY.prog.sebae = true; setTimeout(() => NY.snd.good(), 500); } b.openEnv = openEnv;
  function update(dt) {
    if (b.step === 'bow') {
      const on = U.held('hold') || G.keys[' '] || G.keys.Enter; if (b.lock) { if (!on) b.lock = false; } else if (on) { if (!b.hold) NY.snd.bow(); const o = b.hold; b.hold = Math.min(1, b.hold + dt / CFG.bow); if (o < .34 && b.hold >= .34) { NY.net.me({ a: 'down' }, true); NY.snd.bow(); } } else if (b.hold >= 1) bowed(); else if (b.hold > 0) { b.hold = Math.max(0, b.hold - dt * 1.6); if (!b.hold) { b.short = G.t; NY.net.me({ a: 'bow' }, true); } }
    } else b.lock = G.keys[' '] || G.keys.Enter;
    if (b.step === 'wait') { const real = sitters(), g = S().gifts[0]; if (g) { NY.net.giftDone(g.id); give(g.n, g.d); } else if (G.t - b.wait > (real.length ? CFG.blessWait : 1.3)) { const e = NY.ELDER.filter((q) => !real.includes(q.s)), q = e.length ? e[Math.floor(Math.random() * e.length)] : NY.ELDER[0]; give(real.length ? '마을 ' + q.n : q.n, Math.floor(Math.random() * W.bless.length)); } }
    if (b.step === 'thanks' && G.t - b.tt > 1.7) { b.step = 'env'; b.env = 0; b.et = G.t; NY.snd.paper(); }
    if (b.step === 'env' && b.env && G.t - b.env > 2.2) b.step = 'end';
    // 내가 어른 자리에 있으면 세배한 사람을 줄 세워요
    if (mySeat()) for (const id in S().players) { if (id === S().me) continue; const t = S().players[id].b || 0; if (t && t !== b.seen[id]) { b.seen[id] = t; if (!b.queue.includes(id)) b.queue.push(id); NY.snd.good(); } } b.queue = b.queue.filter((id) => S().players[id]);
  }
  function wish(id, d) { NY.net.gift(id, { n: S().players[S().me].n, d, s: mySeat() || 'l' }); b.queue = b.queue.filter((q) => q !== id); NY.snd.good(); U.toast(S().players[id].n + '에게 덕담과 봉투를 줬어요'); } b.wish = wish;
  function draw(ctx) {
    const port = G.port, W0 = G.W, H = G.H, hor = port ? H * .4 : H * .56, es = port ? 1.2 : 1.24, me = S().players[S().me] || NY.meData(), seat = mySeat();
    const w = ctx.createLinearGradient(0, 0, 0, hor); w.addColorStop(0, '#F3EBDD'); w.addColorStop(1, '#E8DAC2'); ctx.fillStyle = w; ctx.fillRect(0, 0, W0, hor); NY.floor(ctx, hor);
    const sc0 = port ? W0 / 960 : Math.min(1, W0 / 1180); if (!port) for (const x of [W0 / 2 - 480 * sc0 - 72, W0 / 2 + 480 * sc0 + 72]) window_(ctx, x, hor - 250); G.spr('screen', W0 / 2, hor + 16, sc0 * (port ? 1.1 : .98));
    NY.glow(ctx, W0 / 2, hor - 90, 420, .1);
    // 어른 자리
    const ex = port ? [W0 * .27, W0 * .73] : [W0 * .2, W0 * .4], ey = port ? hor + 84 : hor + 96;
    ['l', 'r'].forEach((s, i) => { const id = S().seats[s], p = id && S().players[id], x = ex[i]; G.spr(i ? 'cushion_r' : 'cushion_g', x, ey + 16, 1.12 * es); G.person(p ? p.o : NY.ELDER[i].o, 'sit', x, ey - 14, es); const bub = b.got && (b.step === 'bless') && (b.got.n === (p ? p.n : NY.ELDER[i].n) || (!p && b.got.n.endsWith(NY.ELDER[i].n))); if (!bub && b.step !== 'env' && b.step !== 'end') U.tag(p ? p.n : NY.ELDER[i].n, x, ey - 226 * es + (port ? 0 : 6), id === S().me, 22); else if (bub) b.bx = x;
      if (!p && !seat && b.step === 'idle' && NY.is.online() && NY.is.canSit()) U.btn('sit-' + s, x - 88, ey + 34, 176, 54, '여기 앉기', () => sit(s), { icon: 'stool', size: 22 }); });
    // 절하는 사람들
    const gx = port ? W0 * .5 : W0 * .73, gy = port ? H * .72 : H * .86, gs = port ? 1.45 : 1.42, others = Object.keys(S().players).filter((id) => id !== S().me && /^(bow|down)$/.test(S().players[id].a)).slice(0, 4);
    others.forEach((id, i) => { const p = S().players[id], x = port ? W0 * (.15 + (i % 2) * .7) : W0 * (.6 + (i % 2) * .27), y = port ? H * .665 + Math.floor(i / 2) * 60 : hor + 74 + Math.floor(i / 2) * 44, dn = p.a === 'down'; G.spr('cushion_g', x, y + 8, .84); if (dn) G.person(p.o, 'bow', x, y - 6, .82); else G.person(p.o, 'hold', x, y - 10, .82); U.tag(p.n, x - (dn ? 33 : 0), y - (dn ? 178 : 196), false, 19); });
    if (!seat) {
      G.spr('cushion_n', gx, gy + 14, gs * 1.18); const k = b.step === 'bow' ? b.hold : 0, kneel = G.clamp(k / .34, 0, 1);
      if (k >= .34) { const t = G.clamp((k - .34) / .2, 0, 1); G.person(me.o, 'bow', gx, gy - 6, gs, { rot: (1 - G.ease(t)) * .5, q: 2.2 }); } else if (k > .02) G.person(me.o, 'sit', gx, gy - 10 - (1 - kneel) * 26, gs, { q: 2.2 }); else G.person(me.o, b.step === 'thanks' || b.step === 'bless' || b.step === 'wait' ? (b.step === 'thanks' ? 'smile' : 'sit') : b.step === 'end' ? 'up' : 'hold', gx, gy - 10, gs, { q: 2.2 });
      if (b.step !== 'env' && b.step !== 'end') U.tag(me.n, gx - (k >= .34 ? 40 * gs : 0), gy - (k >= .34 ? 212 : 226) * gs, true, 22);
      if (b.step === 'thanks') U.bubble('새해 복 많이 받으세요!', gx, gy - 236 * gs, { size: 27, max: 420 });
    }
    if (b.step === 'bless' && b.got) U.bubble(W.bless[b.got.d], b.bx || ex[0], ey - 214 * es, { size: 29, max: port ? 380 : 420 });
    // 안내와 버튼
    const hy = port ? G.T + 74 : G.T, hx = W0 / 2, hp = port ? 40 : 460, say = (s) => U.hint(s, hy, { x: hx, pad: hp, size: 26 }); U.btn('out', G.L, G.T, port ? 168 : 168, 60, '마당으로', out, { icon: 'back', size: 24 });
    if (seat) { const id = b.queue[0]; if (!id) { say('어른 자리에 앉았어요. 세배를 기다려요'); } else { const p = S().players[id], cw = port ? W0 - 32 : 560, ch = 430, x = port ? 16 : W0 - cw - G.Rt, y = port ? H - ch - G.B : H - ch - G.B; U.card(x, y, cw, ch); U.fitText(p.n + '에게 줄 덕담을 골라요', x + cw / 2, y + 50, 28, cw - 50); for (let i = 0; i < 5; i++) { const d = (b.page * 5 + i) % 20; U.btn('d-' + i, x + 24, y + 72 + i * 56, cw - 48, 50, W.bless[d], () => wish(id, d), { size: 23 }); } U.btn('more', x + cw / 2 - 110, y + 360, 220, 50, '다른 덕담', () => { b.page = (b.page + 1) % 4; }, { icon: 'replay', size: 22 }); say(p.n + '이(가) 세배했어요'.replace('이(가)', NY.josa(p.n, '이', '가'))); }
      U.btn('stand', port ? W0 / 2 - 110 : G.L, (port ? hor + 150 : H - G.B - 66), 220, 60, '일어나기', stand, { size: 24 }); return; }
    if (b.step === 'idle') { say('방석 앞에 서서 어른께 세배해요'); U.btn('bow', port ? W0 / 2 - 170 : W0 - G.Rt - 320, H - G.B - 88, port ? 340 : 310, 78, '세배하기', begin, { kind: 'main', icon: 'bow', size: 32 }); }
    else if (b.step === 'hands') { U.shade(.4); const cw = Math.min(720, W0 - 32), ch = port ? 560 : 470, x = W0 / 2 - cw / 2, y = H / 2 - ch / 2; U.card(x, y, cw, ch, { n: 16 }); U.text('두 손을 모아요', W0 / 2, y + 62, 38); U.fitText('어느 손이 위로 갈까요?', W0 / 2, y + 100, 25, cw - 60, { body: 1, c: C.soft }); const bw = (cw - 76) / 2; ['오른손이 위', '왼손이 위'].forEach((t, i) => { const X = x + 28 + i * (bw + 20), hh = port ? 250 : 200; U.btn('hand-' + i, X, y + 124, bw, hh, '', () => hands(i), { r: 16 }); handPic(ctx, X + bw / 2, y + 124 + hh * .38, Math.min(1.15, bw / 300, hh / 215), i); U.text(t, X + bw / 2, y + 124 + hh - 22, 27); }); const L = U.wrap('옛날부터 여자는 오른손, 남자는 왼손을 위로 올렸어요. 편한 쪽을 골라도 돼요.', 23, cw - 80, 1); L.forEach((l, i) => U.text(l, W0 / 2, y + ch - 38 - (L.length - 1 - i) * 33, 23, { body: 1 })); }
    else if (b.step === 'bow') { say(b.hold >= 1 ? '이제 손을 떼고 일어나요' : b.hold > .02 ? '그대로, 천천히' : b.short && G.t - b.short < 3 ? '고리가 다 찰 때까지 눌러요' : '꾹 누르고 있으면 절을 해요'); const r = port ? 92 : 88, x = port ? W0 / 2 : W0 - G.Rt - r - 14, y = H - G.B - r - 14, on = U.held('hold'); U.shadow(() => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); }, on ? 2 : 7); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = '#EADBC5'; ctx.beginPath(); ctx.arc(x, y, r - 12, 0, 7); ctx.stroke(); ctx.strokeStyle = b.hold >= 1 ? C.pine : C.main; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, r - 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * b.hold); if (b.hold > 0) ctx.stroke(); U.icon(b.hold >= 1 ? 'up' : 'hand', x, y - 12, 62, C.ink); U.text(b.hold >= 1 ? '손 떼기' : '꾹 누르기', x, y + 44, 22, { body: 1 }); U.hit('hold', x - r, y - r, r * 2, r * 2, null, { r, name: '꾹 눌러 절하기' }); }
    else if (b.step === 'wait') say(sitters().length ? '어른이 덕담을 고르고 있어요' : '바르게 앉아 덕담을 들어요');
    else if (b.step === 'bless') { say('덕담을 듣고 인사해요'); U.btn('thanks', port ? W0 / 2 - 230 : W0 - G.Rt - 470, H - G.B - 88, 460, 78, '새해 복 많이 받으세요', thanks, { kind: 'main', size: 32 }); }
    else if (b.step === 'env' || b.step === 'end') NY.envelope(ctx, b.got, b.env, b.et, () => { openEnv(); }, b.step === 'end' ? out : null);
  }
  // 문살 창
  function window_(ctx, x, y) { ctx.fillStyle = NY.mix('#8E97B8', '#FFF1D2', NY.dawn()); ctx.fillRect(x - 60, y - 76, 120, 152); G.spr('window', x, y); ctx.save(); ctx.globalAlpha = .34 * (1 - NY.dawn()); ctx.fillStyle = '#4A527E'; ctx.fillRect(x - 67, y - 83, 134, 166); ctx.restore(); } // 새벽에는 창이 어스름해요
  // 포갠 두 손
  function handPic(ctx, x, y, s, i) { if (NY.ART.hands) { ctx.save(); ctx.translate(x, y); ctx.scale(i ? s : -s, s); G.spr('hands', 0, 0, 1); ctx.restore(); return; } const hand = (f, col) => { ctx.save(); ctx.scale(f, 1); ctx.fillStyle = '#FFFDF6'; ctx.strokeStyle = '#B9A78A'; ctx.lineWidth = 2; U.round(38, -26, 58, 52, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; U.round(84, -32, 34, 64, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = NY.people.SKIN; ctx.strokeStyle = '#C99878'; ctx.beginPath(); ctx.moveTo(42, -20); ctx.bezierCurveTo(10, -30, -22, -26, -44, -16); ctx.bezierCurveTo(-56, -10, -54, 14, -42, 18); ctx.bezierCurveTo(-18, 28, 14, 28, 42, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (const q of [-8, 1, 10]) { ctx.moveTo(-46, q); ctx.quadraticCurveTo(-28, q - 2, -12, q); } ctx.stroke(); ctx.beginPath(); ctx.moveTo(30, -22); ctx.quadraticCurveTo(12, -42, -4, -34); ctx.quadraticCurveTo(-8, -26, 8, -22); ctx.fill(); ctx.stroke(); ctx.restore(); }; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const left = () => hand(-1, C.main), right = () => hand(1, C.main); /* 내 눈으로 내려다본 두 손 */ const [under, over] = i === 0 ? [left, right] : [right, left]; ctx.save(); ctx.translate(0, 10); under(); ctx.restore(); ctx.save(); ctx.translate(0, -8); over(); ctx.restore(); ctx.restore(); }
  // 복돈 봉투(세배방과 복주머니에서 함께 써요)
  NY.envelope = (ctx, g, openAt, inAt, fn, done) => {
    const port_ = G.port; U.shade(.42); const W0 = G.W, H = G.H, s = Math.min(1.85, H / 420, W0 / 330), x = W0 / 2, base = H * .5 + 118 * s, q = G.clamp((G.t - inAt) / .5, 0, 1), y = base + (1 - G.back(q)) * 200, o = openAt ? G.t - openAt : 0;
    if (!openAt) { G.spr('envelope', x, y + Math.sin(G.t * 2.5) * 4, s, { rot: Math.sin(G.t * 1.7) * .015 }); U.text(g.n + NY.josa(g.n, '이', '가') + ' 주셨어요', x, y - 212 * s, 30, { c: '#FFF8EA', halo: 'rgba(58,36,26,.55)' }); U.hit('env', x - 76 * s, y - 190 * s, 152 * s, 200 * s, fn, { name: '봉투 열기' }); U.hint('봉투를 눌러 열어요', port_ ? G.T + 74 : G.T, { pad: port_ ? 40 : 460 }); return; }
    const up = G.ease(G.clamp((o - .25) / .8, 0, 1)); NY.confetti(ctx, G.clamp((o - .5) * 2, 0, 1)); ctx.save(); const cw = Math.min(560, W0 - 40), cy = y - 150 * s - up * 40 * s; ctx.save(); G.spr('envelope_open', x, y + up * 60 * s, s * (1 - up * .15), { a: G.clamp((1.15 - o) / .45, 0, 1) }); G.spr('coin', x, G.lerp(y - 90 * s, H * .27, up), .9 + up * .35, { sx: Math.cos(o * 5) * (up < 1 ? 1 : 0) + (up < 1 ? 0 : 1) }); ctx.restore();
    if (up >= 1) { const L = U.wrap(W.bless[g.d], 38, cw - 80), h = 78 + L.length * 50, yy = H * .27 + 96; U.card(x - cw / 2, yy, cw, h); U.text(g.n + '의 덕담', x, yy + 38, 22, { body: 1, c: C.soft }); L.forEach((l, i) => U.text(l, x, yy + 86 + i * 50, 38)); if (done) U.btn('done', x - 140, Math.min(H - G.B - 84, yy + h + 26), 280, 72, '좋아요', done, { kind: 'main', size: 30 }); } ctx.restore();
  };
})();
