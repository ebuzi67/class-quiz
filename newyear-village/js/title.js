// 첫 화면과 들어가는 길: 마을 열기 → 가족/학급 → 이름 → 옷, 들어가기 → 번호 → 이름, 혼자 하기
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, C = NY.C, CFG = NY.CFG;
  const t = NY.title = { name: 'title', v: 'home', code: '', msg: '', mode: 'family', who: '', join: false, busy: false, enter(v) { t.v = v || 'home'; t.msg = ''; t.busy = false; t.at = G.t; }, key, draw };
  function key(k) {
    if (k === 'Escape' && t.v !== 'home') { home(); return; }
    if (t.v === 'code') { if (/^\d$/.test(k)) digit(k); else if (k === 'Backspace') digit('x'); else if (k === 'Enter') find(); }
  }
  function home() { t.v = 'home'; t.msg = ''; t.busy = false; t.join = false; if (location.search.includes('v=')) try { history.replaceState(null, '', location.pathname); } catch (_) { /* 괜찮아요 */ } }
  function digit(d) { if (t.busy) return; t.msg = ''; if (d === 'x') t.code = t.code.slice(0, -1); else if (t.code.length < 6) t.code += d; if (t.code.length === 6 && d !== 'x') find(); }
  const WHY = { offline: '인터넷이 잘 안 이어져요', none: '그 번호의 마을이 없어요. 번호를 다시 봐요', full: '마을이 꽉 찼어요', kicked: '이 마을에는 다시 들어갈 수 없어요', rules: '마을을 여는 준비가 아직 안 됐어요' };
  async function find() { if (t.code.length !== 6 || t.busy) return; t.busy = true; t.msg = '마을을 찾고 있어요'; const n = t.pre = t.pre || NY.fireNet(), r = await n.check(t.code); t.busy = false; if (!r.ok) { t.msg = WHY[r.why]; t.why = r.why; if (t.v !== 'code') t.v = 'code'; return; } t.mode = r.mode; t.isHost = r.host; t.msg = ''; t.join = true; toName(); }
  function toName() { t.v = 'name'; if (t.mode === 'class') t.who = !t.join || t.isHost ? '선생님' : NY.isNick(NY.save.nick) ? NY.save.nick : (NY.save.nick = NY.nick()); else t.who = NY.save.name || ''; }
  async function enter() {
    if (!t.who || t.busy) return; if (t.mode === 'family') NY.save.name = t.who; else if (NY.isNick(t.who)) NY.save.nick = t.who; NY.keep();
    t.busy = true; t.v = 'wait'; t.msg = t.join ? '마을로 가고 있어요' : '마을을 열고 있어요'; const n = t.pre || NY.fireNet(); t.pre = null; const me = { ...NY.meData(), n: t.who, x: 240 + Math.random() * 180, z: 190 + Math.random() * 120 };
    const r = t.join ? await n.join(t.code, me) : await n.create(t.mode, me); t.busy = false; if (!r.ok) { t.v = 'fail'; t.msg = WHY[r.why] || WHY.offline; return; }
    if (t.join) { t.join = false; NY.start(n); } else { NY.net = n; NY.prog = {}; t.v = 'opened'; }
  }
  function solo() { const n = NY.localNet(); n.open({ ...NY.meData(), n: '나' }); NY.start(n); }
  t.solo = solo; t.find = find; t.toName = toName; t.enterRoom = enter;
  // 초대 링크로 왔을 때
  t.invite = (code) => { t.code = code; t.v = 'code'; find(); };
  function back(ctx) { // 한지 바탕, 산, 기와집, 소나무
    const W0 = G.W, H = G.H, gy = H * (G.port ? .8 : .86), pt = G.port, k = pt ? .62 : 1; ctx.clearRect(0, 0, W0, H); const drift = Math.sin(G.t * .05) * 20, rise = (d) => { const q = G.clamp((G.t - (t.at || 0) - d) / .6, 0, 1); return q >= 1 ? 1 : G.back(q); };
    G.spr('hill3', W0 / 2 - drift, gy + 10, .95 * (W0 > 1500 ? W0 / 1500 : 1)); G.spr('hill2', W0 / 2 + 60 + drift, gy + 26, .9 * (W0 > 1500 ? W0 / 1500 : 1)); G.spr('hill1', W0 / 2 - 90, gy + 44, .85 * (W0 > 1500 ? W0 / 1500 : 1));
    const g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#EADDC8'); g.addColorStop(1, '#DCC9AC'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, gy + 6); ctx.quadraticCurveTo(W0 / 2, gy - 16, W0, gy + 6); ctx.lineTo(W0, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#FFF9EC'; ctx.lineWidth = 3; ctx.stroke();
    const walls = (y, s) => { for (let x = W0 / 2 - 316 * s * 6; x < W0 + 400; x += 316 * s) G.spr('wall', x, y, s, { sy: rise(.1) }); };
    if (pt) { G.spr('main_day', W0 * .5, gy + 30, .6, { sy: rise(.3) }); G.spr('pine_big', W0 * .9, gy + 66, .72, { sy: rise(.6) }); G.spr('jars', W0 * .16, gy + 64, .56, { sy: rise(.7) }); }
    else { walls(gy + 8, .62); G.spr('gate', W0 * .5 - 470, gy + 18, .66, { sy: rise(.2) }); G.spr('main_day', W0 * .5, gy + 22, .7, { sy: rise(.3) }); G.spr('kitchen_day', W0 * .5 + 470, gy + 20, .68, { sy: rise(.4) }); G.spr('pine_big', 74, H + 14, 1.12, { sy: rise(.5), rot: Math.sin(G.t * .8) * .006 }); G.spr('pine_big', W0 - 80, H + 20, 1.2, { flip: 1, sy: rise(.6), rot: Math.sin(G.t * .8 + 2) * .006 }); G.spr('jars', W0 * .5 - 268, gy + 56, .6, { sy: rise(.7) }); }
    const y = pt ? gy + 128 : H - 16, L = [['000001', -1.5], ['100343', -.5], ['532200', .55], ['641434', 1.5]], s = pt ? .64 : .56; L.forEach(([c, i], j) => { const q = rise(.8 + j * .1); if (q) { ctx.fillStyle = 'rgba(58,36,26,.18)'; ctx.beginPath(); ctx.ellipse(W0 / 2 + i * 108, y + 1, 46 * s, 9 * s, 0, 0, 7); ctx.fill(); G.person(c, j < 2 && Math.sin(G.t * .7 + j * 2) > .55 ? 'up' : 'front', W0 / 2 + i * 108, y - Math.abs(Math.sin(G.t * 2 + j)) * 2, s, { sy: q }); } }); G.sheep(W0 / 2 + 2.45 * 104, y, s, { sy: rise(1.2) });
    NY.drawSky(ctx, { p: 1, hor: gy - 40, sunX: W0 * (pt ? .5 : .3), r: pt ? 80 : 92, up: pt ? H * .56 : H * .5, crane: 1 });
  }
  function frame(ctx, w, h, y) { const x = G.W / 2 - w / 2; U.card(x, y, w, h, { n: 20 }); return x; }
  const head = (ctx, x, y, w, s) => { U.fitText(s, x + w / 2, y + 62, 40, w - 190); U.lattice(x + 52, y + 50, 24); U.lattice(x + w - 52, y + 50, 24); ctx.strokeStyle = C.line; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 40, y + 88); ctx.lineTo(x + w - 40, y + 88); ctx.stroke(); U.round_('back', G.L + 34, G.T + 34, 34, '', 'back', home, { name: '첫 화면' }); };
  function draw(ctx) {
    back(ctx); const port = G.port, W0 = G.W, H = G.H;
    U.round_('snd', W0 - G.Rt - 34, G.T + 34, 32, '', NY.save.sound ? 'sound' : 'mute', () => NY.snd.toggle(), { name: '소리' });
    if (t.v === 'home') {
      const w = Math.min(port ? 600 : 760, W0 - 30), h = port ? 640 : NY.canInstall ? 404 : 366, y = port ? H * .09 : Math.max(18, H * .07), x = frame(ctx, w, h, y), bw = port ? w - 90 : 210; U.text(W.sub, W0 / 2, y + (port ? 92 : 62), port ? 28 : 25, { body: 1, c: C.soft }); U.fitText(W.title, W0 / 2, y + (port ? 178 : 142), port ? 74 : 78, w - 90);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.6; const ly = y + (port ? 224 : 176); ctx.beginPath(); ctx.moveTo(x + 60, ly); ctx.lineTo(W0 / 2 - 34, ly); ctx.moveTo(W0 / 2 + 34, ly); ctx.lineTo(x + w - 60, ly); ctx.stroke(); U.lattice(W0 / 2, ly, 18);
      const B = [['b-open', '마을 열기', 'house', () => { t.v = 'mode'; NY.fireWarm(); }, 'main'], ['b-join', '들어가기', 'door', () => { t.v = 'code'; t.code = ''; t.msg = ''; NY.fireWarm(); }, 'light'], ['b-solo', '혼자 하기', 'one', solo, 'light']];
      B.forEach(([id, s, ic, f, kd], i) => (port ? U.btn(id, x + 45, y + 262 + i * 108, bw, 88, s, f, { kind: kd, icon: ic, size: 36 }) : U.btn(id, W0 / 2 - bw * 1.5 - 14 + i * (bw + 14), y + 208, bw, 82, s, f, { kind: kd, icon: ic, size: 31 })));
      const yy = port ? y + h - 34 : y + 334; U.fitText('마을을 열면 링크로 가족과 친구를 부를 수 있어요', W0 / 2, yy, port ? 23 : 23, w - 60, { body: 1, c: C.soft }); if (NY.canInstall && !port) U.btn('inst', W0 / 2 - 130, y + h - 50, 260, 40, '앱으로 설치하기', NY.install, { icon: 'down', size: 20 });
    } else if (t.v === 'mode') {
      const w = Math.min(port ? 600 : 860, W0 - 30), h = port ? 700 : 440, y = port ? H * .1 : Math.max(30, H * .1), x = frame(ctx, w, h, y); head(ctx, x, y, w, '누구와 놀까요?'); const M = [['family', '가족 마을', '집에서 가족과 놀아요', '이름을 직접 써요', ['532200', '000001', '641434']], ['class', '학급 마을', '반 친구들과 놀아요', '이름 대신 별명을 써요', ['100343', '200011', '400550']]], bw = port ? w - 70 : (w - 90) / 2, bh = port ? 270 : 300; M.forEach(([id, a, b, c2, P], i) => { const X = port ? x + 35 : x + 35 + i * (bw + 20), Y = y + 108 + (port ? i * (bh + 18) : 0); U.btn('mode-' + id, X, Y, bw, bh, '', () => { t.mode = id; t.join = false; t.isHost = true; toName(); }, { r: 18 }); P.forEach((p, j) => G.person(p, 'front', X + bw / 2 + (j - 1) * 92, Y + 148 + (j === 1 ? 12 : 0), .56)); U.text(a, X + bw / 2, Y + 200, 36); U.text(b, X + bw / 2, Y + 236, 22, { body: 1, c: C.soft }); U.text(c2, X + bw / 2, Y + 266, 22, { body: 1, c: C.soft }); });
    } else if (t.v === 'code') {
      const w = Math.min(port ? 600 : 760, W0 - 30), h = port ? 830 : 560, y = port ? H * .08 : Math.max(24, (H - 560) / 2 - 30), x = frame(ctx, w, h, y); head(ctx, x, y, w, '마을 번호를 눌러요'); const nx = port ? W0 / 2 : x + 200; for (let i = 0; i < 6; i++) { const X = port ? W0 / 2 + (i - 2.5) * 84 : x + 92 + (i % 3) * 86, Y = port ? y + 156 : y + 170 + Math.floor(i / 3) * 96; U.oct(X, Y, 38, i === t.code.length ? '#FBEFE2' : C.paper, i === t.code.length ? C.main : C.line); if (t.code[i]) U.text(t.code[i], X, Y + 17, 48); }
      const L = U.wrap(t.msg || '마을을 연 사람 화면에 있어요', 23, port ? w - 80 : 280, 1); L.forEach((l, i) => U.text(l, port ? W0 / 2 : x + 178, y + (port ? 236 : 352) + i * 32, 23, { body: 1, c: t.msg && !t.busy ? C.main : C.soft })); if (t.why === 'offline' && t.msg && !t.busy) U.btn('solo2', (port ? W0 / 2 : x + 178) - 110, y + (port ? 262 : 440), 220, 56, '혼자 하기', solo, { size: 24 });
      const kw = port ? 150 : 108, kh = port ? 100 : 92, gx = port ? W0 / 2 - kw * 1.5 - 10 : x + w - 3 * kw - 62, gy = y + (port ? 338 : 114); ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', 'ok'].forEach((k, i) => U.btn('n-' + k, gx + (i % 3) * (kw + 10), gy + Math.floor(i / 3) * (kh + 10), kw, kh, k === 'x' ? '' : k === 'ok' ? '가기' : k, () => (k === 'ok' ? find() : digit(k)), { size: k === 'ok' ? 28 : 42, icon: k === 'x' ? 'back' : null, kind: k === 'ok' ? 'main' : 'light', off: t.busy || (k === 'ok' && t.code.length < 6) }));
    } else if (t.v === 'name') {
      const w = Math.min(port ? 600 : 820, W0 - 30), kl = t.mode === 'class', h = port ? (kl ? 640 : 800) : (kl ? 440 : 560), y = port ? H * .09 : Math.max(20, (H - h) / 2 - 24), x = frame(ctx, w, h, y); head(ctx, x, y, w, kl ? '내 별명이에요' : '뭐라고 부를까요?');
      const px = port ? W0 / 2 - 190 : x + 130, py = y + (port ? 300 : h - 122); G.person(NY.save.look, 'front', px, py, port ? .86 : 1.02, { q: 2 }); if (t.who) U.tag(t.who, px, py - 214 * (port ? .86 : 1.02), true, 23); U.btn('face', px - 96, py + 14, 192, 50, '모습 바꾸기', () => { const go = G.scene; G.go(NY.dress, { tab: 'f', done: () => { G.go(go, 'name'); } }); }, { size: 21, icon: 'cloth' });
      if (kl) { const cx = port ? W0 / 2 + 110 : x + 262 + (w - 300) / 2, cw = port ? 330 : w - 330; U.fitText(t.who, cx, y + 178, 42, cw); if (t.who !== '선생님') U.btn('dice', cx - 120, y + 204, 240, 62, '다시 뽑기', () => { t.who = NY.nick(); NY.snd.pop(); }, { icon: 'dice', size: 26 }); else U.text('마을을 연 선생님이에요', cx, y + 226, 23, { body: 1, c: C.soft }); }
      else { const gx = port ? x + 30 : x + 262, gw = port ? w - 60 : w - 292, gy = y + (port ? 390 : 104), cols = 4, cw = (gw - (cols - 1) * 10) / cols; W.names.forEach((n, i) => U.btn('nm-' + i, gx + (i % cols) * (cw + 10), gy + Math.floor(i / cols) * 66, cw, 56, n, () => { t.who = n; }, { kind: t.who === n ? 'sel' : 'light', size: 25 })); const own = t.who && !W.names.includes(t.who); U.btn('own', gx, gy + 204, gw, 58, own ? t.who : '직접 쓰기', () => U.ask({ title: '부르는 말을 써요', max: CFG.nameMax, value: own ? t.who : '', place: '콩콩이', help: '진짜 이름 대신 부르는 말을 써요' }, (v) => { if (v) t.who = v; }), { icon: 'pen', kind: own ? 'sel' : 'light', size: 26 }); }
      U.btn('enter', port ? x + 30 : x + 262, y + h - 100, port ? w - 60 : w - 292, 74, t.join ? '들어가기' : '마을 열기', enter, { kind: 'main', size: 32, off: !t.who });
    } else if (t.v === 'wait' || t.v === 'fail') {
      const w = Math.min(620, W0 - 30), h = 300, y = H * .22, x = frame(ctx, w, h, y); if (t.v === 'wait') { G.sheep(W0 / 2, y + 138 - Math.abs(Math.sin(G.t * 5)) * 16, 1.05); U.fitText(t.msg, W0 / 2, y + 210, 32, w - 60); } else { U.fitText(t.msg, W0 / 2, y + 96, 32, w - 60); U.fitText('혼자서도 다섯 가지 놀이를 다 할 수 있어요', W0 / 2, y + 142, 23, w - 60, { body: 1, c: C.soft }); U.btn('again', x + 34, y + 190, w / 2 - 44, 76, '다시 해 보기', () => { t.v = 'name'; }, { icon: 'replay', size: 26 }); U.btn('solo3', x + w / 2 + 10, y + 190, w / 2 - 44, 76, '혼자 하기', solo, { kind: 'main', icon: 'one', size: 26 }); }
    } else if (t.v === 'opened') { U.shade(.22); NY.codeCard(ctx, () => NY.start(NY.net), '마을로 들어가기'); }
  }
})();
