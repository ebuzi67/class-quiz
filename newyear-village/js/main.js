// 시작: 그림과 글꼴을 다 받으면 첫 화면을 열어요
(function () {
  const NY = window.NY, G = NY.G, U = NY.U, C = NY.C, CFG = NY.CFG, W = NY.W, S = () => NY.net.st;
  NY.prog = {}; NY.sheet = null; NY.replay = null;
  const progKey = () => 'newyear-village.p.' + (S().room.code || 'solo');
  NY.start = (net, back) => {
    NY.net = net; NY.sheet = null; NY.potOk = false; NY.potAt = 0; NY.replay = null; NY.world.pull = null; NY.world.flew = {}; NY.world.vis.clear(); G.risenAt = null; lastSun = null; NY.prog = {}; if (back) try { NY.prog = JSON.parse(sessionStorage.getItem(progKey()) || '{}') || {}; } catch (_) { NY.prog = {}; }
    net.on('gone', (why) => { if (NY.net !== net) return; NY.here.set(null); NY.net = NY.localNet(); NY.net.open(NY.meData()); NY.sheet = null; G.go(NY.title); U.toast(why === 'kicked' ? '마을에서 나왔어요' : '오늘 마을은 여기까지! 또 만나요', 5); });
    if (net.kind !== 'local') NY.here.set({ code: S().room.code, n: S().players[S().me].n }); G.go(NY.world, { pop: true });
  };
  NY.quit = () => { const n = NY.net; NY.here.set(null); NY.sheet = null; NY.net = NY.localNet(); NY.net.open(NY.meData()); n.leave(); G.go(NY.title); };
  let lastSun = null, lastN = null, saveAt = 0;
  // 어느 화면에서나 돌아가는 일: 해돋이 소리, 도장, 늦게 온 봉투
  G.tick = () => {
    if (!NY.net || !S().room || G.scene === NY.title) return; const t = NY.is.sunT(), at = S().room.sunAt;
    if (at !== lastSun) { const was = lastSun; lastSun = at; lastN = null; if (at && t > 1) { NY.sunOld = true; NY.prog.sun = NY.prog.sun || t < CFG.rise; } else NY.sunOld = false; if (was && !at) { NY.prog.sun = false; } }
    if (at && t < 0) { const n = Math.ceil(-t); if (n !== lastN && n <= CFG.count) { lastN = n; NY.snd.count(n); if (n === CFG.count && G.scene === NY.world && NY.world.me().x < 3400) NY.world.go('hill'); } }
    if (at && t >= 0 && !NY.sunOld && lastN !== 0) { lastN = 0; NY.snd.count(0); NY.snd.sunrise(); NY.prog.sun = true; }
    for (const id in S().wishes) if (NY.world.flew[id] == null) NY.world.flew[id] = NY.seenWish ? G.t : -9; NY.seenWish = true; for (const id in NY.world.flew) if (!S().wishes[id]) delete NY.world.flew[id];
    const g = S().gifts[0]; if (g && !(G.scene === NY.sebae && /wait|bow|hands/.test(NY.sebae.step)) && !(G.scene === NY.sebae && NY.sebae.step === 'idle' && false)) { NY.net.giftDone(g.id); NY.putBag(g.n, g.d); U.toast(g.n + NY.josa(g.n, '이', '가') + ' 덕담 봉투를 줬어요'); NY.snd.good(); }
    if (NY.replay != null && G.t - NY.replay > CFG.rise + 1) NY.replay = null;
    if (G.t - saveAt > 1.5) { saveAt = G.t; try { sessionStorage.setItem(progKey(), JSON.stringify(NY.prog)); } catch (_) { /* 괜찮아요 */ } }
  };
  // 모든 화면 위에: 함께 세는 숫자, 새해 인사, 끊김 알림, 펼친 종이
  NY.over = (ctx) => {
    if (!NY.net || !S().room) return; const inGame = G.scene !== NY.title, W0 = G.W, H = G.H;
    if (inGame) {
      const t = NY.is.sunT(); if (t > -CFG.count && t < 0) { const n = Math.ceil(-t), q = n + t, s = (G.port ? 190 : 210) * (1 + (1 - q) * .0) * (1.25 - .25 * Math.min(1, q * 4)); ctx.save(); ctx.globalAlpha = Math.min(1, (1 - q) * 5, 1); U.oct(W0 / 2, H * .36, s * .52, 'rgba(255,253,248,.88)'); U.text(String(n), W0 / 2, H * .36 + s * .24, s * .66, { c: C.main }); U.text('다 같이 세요', W0 / 2, H * .36 - s * .27, 23, { body: 1, c: C.soft }); ctx.restore(); }
      const rt = NY.replay != null ? G.t - NY.replay : NY.sunOld ? 999 : t; if (rt > 5 && rt < 13 && G.scene === NY.world && !NY.sheet) { const a = Math.min(1, (rt - 5) * 1.2, (13 - rt) * 1.2), w = Math.min(620, W0 - 60); ctx.save(); ctx.globalAlpha = a; const y = G.port ? H * .16 : 24; U.card(W0 / 2 - w / 2, y, w, 104); U.lattice(W0 / 2 - w / 2 + 50, y + 52, 23); U.lattice(W0 / 2 + w / 2 - 50, y + 52, 23); U.fitText('새해 첫 해가 떠올랐어요!', W0 / 2, y + 66, 42, w - 160); ctx.restore(); }
      if (NY.net.kind !== 'local' && S().link === 'off') { const w = 330; U.card(W0 / 2 - w / 2, H * .13, w, 56); U.text('다시 잇는 중이에요', W0 / 2, H * .13 + 37, 25, { body: 1 }); }
    }
    if (NY.sheet) { U.shade(NY.sheet.dim || .42); NY.sheet.draw(ctx); }
  };
  NY.overKey = (k) => { if (!NY.sheet) return false; if (NY.sheet.key) NY.sheet.key(k); return true; };
  // 앱으로 설치하기
  let ask = null; window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; NY.canInstall = true; }); window.addEventListener('appinstalled', () => { NY.canInstall = false; }); NY.install = () => { if (ask) { ask.prompt(); ask = null; NY.canInstall = false; } };

  NY.boot = async () => {
    G.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0; G.boot(document.getElementById('cv')); NY.net = NY.localNet(); NY.net.open(NY.meData());
    const bar = document.getElementById('bar'), tm = setInterval(() => { if (bar) bar.style.width = Math.round(G.progress() * 100) + '%'; }, 80);
    const font = document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('30px HanokVillageTitle', '가'), document.fonts.load('30px HanokVillageText', '가')]), new Promise((ok) => setTimeout(ok, 6000))]).catch(() => {}) : 0;
    await Promise.all([G.load(), font]); clearInterval(tm); const ld = document.getElementById('load'); if (ld) ld.remove(); G.go(NY.title);
    const v = (new URLSearchParams(location.search).get('v') || '').replace(/\D/g, ''), in_ = NY.here.get();
    if (in_ && in_.code && (!v || v === in_.code)) { NY.title.v = 'wait'; NY.title.msg = '마을로 돌아가고 있어요'; const n = NY.fireNet(); n.join(in_.code, { ...NY.meData(), n: in_.n, x: 300 + Math.random() * 100 }).then((r) => { if (r.ok) NY.start(n, true); else { NY.here.set(null); NY.title.v = 'home'; U.toast('아까 그 마을에는 들어갈 수 없어요'); } }); } else if (v.length === 6) NY.title.invite(v);
    let prev = 0; const loop = (now) => { requestAnimationFrame(loop); const raw = (now - prev) / 1000; prev = now; if (raw < .5) G.watch(raw); G.frame(now); }; requestAnimationFrame(loop); NY.on = true;
  };
  // 오프라인용 저장은 그림을 다 받은 다음에 시작해요(같은 때 두 번 받지 않게)
  const keep = () => { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !NY.noSW) navigator.serviceWorker.register('sw.js').catch(() => {}); };
  if (!NY.manual) NY.boot().finally(keep);
})();
