// 마을 위에 펼치는 종이: 소원 쓰기, 복주머니, 메뉴, 마을 번호
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, W = NY.W, C = NY.C, CFG = NY.CFG, S = () => NY.net.st;
  const close = () => { NY.sheet = null; U.keyHold = null; };
  NY.closeSheet = close;
  const box = (w, h, title, o = {}) => { w = Math.min(w, G.W - 28); h = Math.min(h, G.H - 24); const x = G.W / 2 - w / 2, y = G.H / 2 - h / 2; U.card(x, y, w, h, { n: 17 }); if (title) { U.fitText(title, G.W / 2, y + 56, 38, w - 200); U.lattice(x + 48, y + 44, 22); } if (o.x !== false) U.round_('close', x + w - 44, y + 44, 26, '', 'close', o.close || close, { name: '닫기' }); return [x, y, w, h]; };

  // ---------- 소원 쓰기 ----------
  const q = NY.wish = {
    open() { const w = S().wishes[S().me]; Object.assign(q, { page: 0, k: w ? w.k : 0, c: w ? w.c : Math.floor(Math.random() * 6), w: w && w.w != null ? w.w : null, t: NY.save.wish && w && w.w == null ? NY.save.wish : '', hide: !!(w && w.p) }); NY.sheet = q; NY.snd.paper(); NY.net.me({ a: 'wish' }, true); },
    shut() { NY.net.me({ a: '' }, true); close(); },
    key(k) { if (k === 'Escape') q.shut(); },
    write() { U.ask({ title: '내 소원을 써요', max: CFG.wishMax, value: q.t, place: '올해는 자전거를 꼭 배울래요', help: NY.is.klass() ? '직접 쓴 소원은 내 기기에서만 보여요' : '이름, 전화번호, 학교는 쓰지 않아요' }, (v) => { if (v) { q.t = v; q.w = null; } }); },
    fly() { const w = { k: q.k, c: q.c }; if (q.t) { NY.save.wish = q.t; w.t = q.t; } else w.w = q.w; if (q.hide) { w.p = true; NY.save.wish = q.t || W.wish[q.w]; } NY.keep(); q.shut(); NY.world.pull = { n: 0, w }; NY.snd.good(); },
    draw(ctx) {
      const port = G.port, [x, y, w, h] = box(port ? 610 : 980, port ? (NY.is.online() ? 860 : 790) : 640, '소원 연 만들기', { close: q.shut }), lw = port ? w : 300, kx = port ? G.W / 2 : x + 176;
      // 연 고르기
      const ky = port ? y + 166 : y + 218; NY.kite(q.k, q.c, kx - (port ? 130 : 0), ky, port ? .88 : 1.3, { rot: Math.sin(G.t * 1.6) * .06 });
      const bx = port ? kx + 10 : x + 40, by = port ? y + 92 : y + 412, bw = port ? 126 : 132; ['가오리연', '방패연'].forEach((n, i) => U.btn('k-' + i, bx + i * (bw + 10), by, bw, 54, n, () => { q.k = i; NY.snd.paper(); }, { kind: q.k === i ? 'dark' : 'light', size: 24 }));
      NY.KC.forEach((c, i) => { const r = 19, X = port ? bx + 22 + i * 45 : x + 56 + i * 48, Y = by + 92; ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); if (q.c === i) { ctx.beginPath(); ctx.arc(X, Y, r + 5, 0, 7); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); } U.hit('kc-' + i, X - 22, Y - 30, 44, 60, () => { q.c = i; }, { name: '연 색' }); });
      // 문장 고르기
      const lx = port ? x + 28 : x + 356, ly = port ? y + 300 : y + 96, ww = port ? w - 56 : w - 388, n = 5; for (let i = 0; i < n; i++) { const j = (q.page * n + i) % 16; U.btn('w-' + i, lx, ly + i * 62, ww, 54, W.wish[j], () => { q.w = j; q.t = ''; }, { kind: q.w === j ? 'sel' : 'light', size: 24 }); }
      const yy = ly + n * 62 + 4; U.btn('w-more', lx, yy, ww * .36, 54, '다른 소원', () => { q.page++; if (q.page * n >= 16) q.page = 0; }, { icon: 'replay', size: 22 }); U.btn('w-own', lx + ww * .36 + 12, yy, ww * .64 - 12, 54, q.t || '직접 쓰기', q.write, { icon: 'pen', kind: q.t ? 'sel' : 'light', size: 24 });
      // 보여 주기
      const own = NY.is.klass() && q.t, y2 = yy + 72; if (NY.is.online()) { if (own) U.fitText('직접 쓴 소원은 내 기기에서만 보여요', lx + ww / 2, y2 + 36, 23, ww, { body: 1, c: C.soft }); else ['모두에게 보여 주기', '나만 간직하기'].forEach((t, i) => U.btn('hide-' + i, lx + i * (ww / 2 + 5), y2, ww / 2 - 5, 54, t, () => { q.hide = !!i; }, { kind: !!i === q.hide ? 'dark' : 'light', icon: i ? 'lock' : 'people', size: 22 })); }
      const ok = q.t || q.w != null; U.btn('fly', port ? x + 28 : lx, y + h - 92, port ? w - 56 : ww, 68, '연 날리기', q.fly, { kind: 'main', icon: 'kite', size: 30, off: !ok });
    },
  };
  // 세 번 당겨서 올리기
  NY.pullKite = () => { const p = NY.world.pull; if (!p) return; NY.snd.pull(p.n); p.n++; p.at = G.t; if (p.n >= 3) { NY.net.wish(p.w); NY.world.flew = NY.world.flew || {}; NY.world.flew[S().me] = G.t; NY.world.pull = null; NY.prog.wish = true; NY.net.me({ e: 'wave', et: NY.now() }, true); setTimeout(NY.snd.good, 700); U.toast('소원 연이 하늘로 올라가요!', 3, .7); } };

  // ---------- 복주머니 ----------
  NY.putBag = (n, d) => { NY.save.bags.push({ n, d, at: Date.now() }); NY.keep(); NY.newBag = true; };
  const b = NY.bag = {
    open() { b.page = 0; b.show = null; NY.newBag = false; NY.sheet = b; NY.snd.pop(); }, key(k) { if (k === 'Escape') { if (b.show) b.show = null; else close(); } },
    draw(ctx) {
      const L = [...NY.save.bags].reverse(); if (b.show) { NY.envelope(ctx, b.show, b.t0, b.t0 - 9, null, () => { b.show = null; }); return; }
      const port = G.port, [x, y, w, h] = box(port ? 600 : 900, port ? 900 : 610, '복주머니'); const cols = port ? 3 : 5, rows = 2 + (port ? 1 : 0), n = cols * rows;
      if (!L.length) { G.spr('pouch', G.W / 2, y + h * .56, 2); U.text('세배를 하면 봉투가 모여요', G.W / 2, y + h * .56 + 90, 28); return; }
      U.text('받은 봉투 ' + L.length + '개', G.W / 2, y + 94, 23, { body: 1, c: C.soft });
      const cw = (w - 60) / cols, ch = (h - 210) / rows; L.slice(b.page * n, b.page * n + n).forEach((g, i) => { const X = x + 30 + (i % cols + .5) * cw, Y = y + 112 + Math.floor(i / cols) * ch, s = Math.min(1.02, (ch - 40) / 190); G.spr('envelope', X, Y + ch - 36, s); U.fitText(g.n, X, Y + ch - 8, 21, cw - 12, { body: 1 }); U.hit('bag-' + i, X - cw / 2 + 6, Y, cw - 12, ch, () => { b.show = g; b.t0 = G.t; NY.snd.paper(); }, { name: g.n + ' 봉투' }); });
      if (L.length > n) { U.btn('prev', x + w / 2 - 130, y + h - 78, 110, 54, '', () => { b.page = Math.max(0, b.page - 1); }, { icon: 'back', size: 26, off: !b.page }); U.btn('nxt', x + w / 2 + 20, y + h - 78, 110, 54, '', () => { b.page++; }, { icon: 'next', size: 26, off: (b.page + 1) * n >= L.length }); }
    },
  };

  // ---------- 메뉴 ----------
  const m = NY.menu = {
    open(v = 'main') { m.view = v; m.sure = null; m.page = 0; NY.sheet = m; NY.snd.pop(); }, key(k) { if (k === 'Escape') { if (m.sure) m.sure = null; else if (m.view !== 'main') m.view = 'main'; else close(); } },
    draw(ctx) {
      const port = G.port, host = NY.is.host(), on = NY.is.online();
      if (m.sure) { const [x, y, w] = box(560, 300, '', { x: false }); const L = U.wrap(m.sure.t, 30, w - 80); L.forEach((l, i) => U.text(l, G.W / 2, y + 80 + i * 42, 30)); U.btn('no', x + 30, y + 206, w / 2 - 42, 68, '아니요', () => { m.sure = null; }, { size: 27 }); U.btn('yes', x + w / 2 + 12, y + 206, w / 2 - 42, 68, m.sure.y, () => { const f = m.sure.f; m.sure = null; f(); }, { kind: 'main', size: 27 }); return; }
      if (m.view === 'code') return NY.codeCard(ctx, close, '마을로 돌아가기');
      if (m.view === 'folk') { // 함께 온 사람
        const ids = Object.keys(S().players), n = port ? 8 : 10, cols = port ? 1 : 2, [x, y, w, h] = box(port ? 580 : 900, port ? 900 : 620, '함께 온 사람 ' + ids.length + '명', { close: () => { m.view = 'main'; } }), cw = (w - 60 - (cols - 1) * 14) / cols;
        ids.slice(m.page * n, m.page * n + n).forEach((id, i) => { const p = S().players[id], X = x + 30 + (i % cols) * (cw + 14), Y = y + 96 + Math.floor(i / cols) * 84; U.round(X, Y, cw, 74, 14); ctx.fillStyle = C.paper2; ctx.fill(); G.person(p.o, 'head', X + 44, Y + 20, .42); U.fitText(p.n + (id === S().room.host ? ' (방장)' : ''), X + 88, Y + 46, 25, cw - 240, { align: 'left', body: 1 }); if (host && id !== S().me) U.btn('kick-' + i, X + cw - 128, Y + 13, 116, 48, '내보내기', () => { m.sure = { t: p.n + NY.josa(p.n, '을', '를') + ' 마을에서 내보낼까요?', y: '내보내기', f: () => NY.net.kick(id) }; }, { size: 21 }); });
        if (ids.length > n) U.btn('folk-more', G.W / 2 - 80, y + h - 70, 160, 52, '더 보기', () => { m.page = (m.page + 1) * n >= ids.length ? 0 : m.page + 1; }, { size: 23 }); return;
      }
      if (m.view === 'kites') { const ids = Object.keys(S().wishes), [x, y, w] = box(port ? 590 : 760, port ? 900 : 610, '하늘에 뜬 연', { close: () => { m.view = 'main'; } }); if (!ids.length) U.text('아직 연이 없어요', G.W / 2, y + 260, 28); ids.slice(m.page * 6, m.page * 6 + 6).forEach((id, i) => { const v = S().wishes[id], p = S().players[id], Y = y + 92 + i * 78; U.round(x + 26, Y, w - 52, 70, 12); ctx.fillStyle = C.paper2; ctx.fill(); NY.kite(v.k, v.c, x + 66, Y + 28, .34); U.fitText((p ? p.n + ': ' : '') + (v.p ? '마음속 소원' : v.t || W.wish[v.w]), x + 108, Y + 43, 23, w - 270, { align: 'left', body: 1 }); U.btn('kd-' + i, x + w - 138, Y + 11, 100, 48, '내리기', () => NY.net.wishDown(id), { size: 21 }); }); if (ids.length > 6) U.btn('kites-more', G.W / 2 - 80, y + 556, 160, 44, '더 보기', () => { m.page = (m.page + 1) * 6 >= ids.length ? 0 : m.page + 1; }, { size: 21 }); return; }
      const it = [['m-play', '놀이마당 가기', 'jegi', () => { close(); NY.world.go('play'); }], ['m-look', '옷 입으러 가기', 'cloth', () => { close(); G.go(NY.dress); }], ['m-snd', NY.save.sound ? '소리 끄기' : '소리 켜기', NY.save.sound ? 'mute' : 'sound', () => NY.snd.toggle()]];
      if (NY.is.risen()) it.push(['m-again', '해돋이 다시 보기', 'replay', () => { close(); NY.replay = G.t; const me = NY.world.me(); if (me.x < 3500) NY.net.me({ x: 3760, z: 190, a: 'b' }, true); NY.world.enter(); NY.snd.sunrise(); }]);
      if (on) { it.push(['m-code', '마을 번호와 QR', 'link', () => { m.view = 'code'; }], ['m-folk', '함께 온 사람', 'people', () => { m.view = 'folk'; m.page = 0; }]); if (host) it.push(['m-kite', '소원 연 내리기', 'kite', () => { m.view = 'kites'; m.page = 0; }]); if (host && NY.is.risen()) it.push(['m-night', '새벽으로 돌리기', 'star', () => { m.sure = { t: '다시 새벽으로 돌릴까요? 해를 또 띄울 수 있어요', y: '돌리기', f: () => { NY.net.sun(0); close(); } }; }]); }
      it.push(['m-out', '첫 화면으로', 'door', () => { m.sure = { t: on ? '마을에서 나갈까요? 번호로 다시 들어올 수 있어요' : '첫 화면으로 갈까요?', y: '나가기', f: () => NY.quit() }; }]); if (on && host) it.push(['m-end', '마을 닫기', 'close', () => { m.sure = { t: '마을을 닫으면 모두 나가고, 소원과 덕담이 지워져요. 닫을까요?', y: '닫기', f: () => { close(); NY.net.close(); } }; }]);
      const cols = port ? 1 : 2, rows = Math.ceil(it.length / cols), rh = 76, [x, y, w] = box(port ? 540 : 800, 116 + rows * rh + 24, '메뉴'); it.forEach(([id, t, ic, f], i) => { const cw = (w - 60 - (cols - 1) * 16) / cols; U.btn(id, x + 30 + (i % cols) * (cw + 16), y + 96 + Math.floor(i / cols) * rh, cw, 62, t, f, { icon: ic, size: 26 }); });
    },
  };
  // ---------- 마을 번호, 링크, QR ----------
  let qr = null, qrFor = ''; const link = () => location.origin.replace(/^null$/, '') + location.pathname + '?v=' + S().room.code;
  function makeQr() { if (qrFor === S().room.code) return qr; qrFor = S().room.code; qr = null; try { const d = document.createElement('div'); new window.QRCode(d, { text: link(), width: 360, height: 360, colorDark: '#3E2F2A', colorLight: '#FFFDF8', correctLevel: window.QRCode.CorrectLevel.M }); qr = d.querySelector('canvas'); } catch (_) { qr = null; } return qr; }
  NY.codeCard = (ctx, fn, label) => {
    const port = G.port, code = S().room.code, k = makeQr(), [x, y, w, h] = box(port ? 600 : 960, port ? 960 : 560, S().room.mode === 'family' ? '가족을 불러요' : '친구들을 불러요', { x: false }), q0 = 270, qx = port ? G.W / 2 - q0 / 2 : x + 56, qy = port ? y + 330 : y + 124; const nx = port ? G.W / 2 : x + 360 + (w - 400) / 2;
    U.text('마을 번호', nx, y + 134, 25, { body: 1, c: C.soft }); [...code].forEach((c, i) => { const X = nx + (i - 2.5) * 74 + (i > 2 ? 10 : -10); U.oct(X, y + 196, 36, C.paper); U.text(c, X, y + 213, 48); });
    ctx.fillStyle = C.paper; U.round(qx - 12, qy - 12, q0 + 24, q0 + 24, 12); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke(); if (k && k.width) ctx.drawImage(k, qx, qy, q0, q0); else U.text('QR을 만들지 못했어요', qx + q0 / 2, qy + q0 / 2, 22, { body: 1 });
    const by = port ? qy + q0 + 40 : y + 262, bw = port ? w - 90 : w - 440, bx = nx - bw / 2; U.btn('copy', bx, by, bw, 64, '초대 링크 복사하기', () => { const t = link(), ok = () => U.toast('링크를 복사했어요. 대화방에 붙여 넣어요'), no = () => U.ask({ title: '이 주소를 복사해서 보내요', max: 200, value: t, help: '글자를 길게 누르면 복사할 수 있어요' }, () => {}); try { navigator.clipboard.writeText(t).then(ok, no); } catch (_) { no(); } }, { icon: 'link', size: 27 });
    const L = U.wrap(S().room.mode === 'family' ? '링크를 누르거나 번호를 넣으면 바로 들어와요' : '집에서 초대할 때는 보호자에게 먼저 알려 주세요', 23, bw, 1); L.forEach((l, i) => U.text(l, nx, by + 100 + i * 32, 23, { body: 1, c: C.soft })); U.btn('enter', bx, y + h - 100, bw, 74, label, fn, { kind: 'main', size: 31 });
  };
  // 이름 뒤에 붙는 말
  NY.josa = (s, a, b2) => { const c = String(s).trim().slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b2) : b2; };
})();
