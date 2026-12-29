// 함께 하기: Firebase Realtime Database. 우리 자리는 newyear/rooms/{여섯 자리} 아래뿐이에요.
//   info { at 만든 때, host, mode, sunAt }  players/{번호}  pot/{번호}  wishes/{번호}  seats/{l|r}  gifts/{받는 사람}/{글}  kicked/{번호}
(function () {
  const NY = window.NY, CFG = NY.CFG, FB = NY.FIREBASE;
  const q = () => new URLSearchParams(location.search);
  let boot = null, ident = null;
  const late = (p, ms = CFG.timeout) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  // Firebase 도구는 함께 할 때만 불러와요. 시험할 때는 window.NY_FB 로 바꿔 끼워요.
  const tools = () => {
    if (boot) return boot;
    boot = (async () => {
      const get = NY.loadFB || ((n) => import(`${FB.sdk}/firebase-${n}.js`));
      const [A, U, D] = await Promise.all([get('app'), get('auth'), get('database')]);
      const app = A.initializeApp(FB.config, 'newyear-village' + (NY.fbName || '')), auth = U.getAuth(app), db = D.getDatabase(app);
      if (q().get('emu') === '1' || NY.fbEmu) { U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(db, '127.0.0.1', 9000); }
      return { U, D, auth, db };
    })();
    boot.catch(() => { boot = null; }); return boot;
  };
  const login = async (f) => { // 새로 고쳐도 같은 번호를 써요
    if (f.auth.authStateReady) await f.auth.authStateReady();
    if (f.auth.currentUser) return f.auth.currentUser.uid;
    ident = ident || f.U.signInAnonymously(f.auth).then((c) => c.user.uid); ident.catch(() => { ident = null; }); return ident;
  };
  NY.fireWarm = () => tools().then(login).catch(() => {});
  const r1 = Math.round;
  const clean = (p) => { const o = { n: p.n, o: p.o, x: r1(p.x), z: r1(p.z), d: p.d < 0 ? -1 : 1, a: p.a || '' }; if (p.e) { o.e = p.e; o.et = p.et; } if (p.b) o.b = p.b; if (p.v) o.v = p.v; return o; };

  NY.fireNet = () => {
    const st = NY.newState(), ev = {}; const emit = (k, v) => (ev[k] || []).forEach((f) => f(v));
    let f = null, base = '', offs = [], mine = null, sent = {}, timer = 0, lastAt = 0, live = false;
    const ref = (p) => f.D.ref(f.db, base + (p ? '/' + p : '')), quiet = (p) => { if (p && p.catch) p.catch((e) => { net.err = String(e && e.message || e); }); return p; };
    const start = async () => { f = await late(tools()); st.me = await late(login(f)); };
    const writeMe = async () => { const m = ref('players/' + st.me); await f.D.onDisconnect(m).remove(); const d = clean(mine); await f.D.set(m, { ...d, at: f.D.serverTimestamp() }); sent = d; };
    const push = () => { timer = 0; if (!live) return; const d = clean(mine), up = {}; let any = false; for (const k in d) if (d[k] !== sent[k]) { up[k] = d[k]; any = true; } for (const k in sent) if (!(k in d)) { up[k] = null; any = true; } if (!any) return; lastAt = Date.now(); sent = d; up.at = f.D.serverTimestamp(); quiet(f.D.update(ref('players/' + st.me), up)); };
    const soon = (now) => { if (now) { clearTimeout(timer); timer = 0; push(); return; } if (!timer) timer = setTimeout(push, Math.max(0, lastAt + 1000 / CFG.sendPerSec - Date.now())); };
    const stop = (why) => { if (!live) return; live = false; clearTimeout(timer); timer = 0; offs.forEach((x) => x()); offs = []; if (why) emit('gone', why); };
    const listen = (code) => {
      const D = f.D, on = (p, fn) => offs.push(D.onValue(ref(p), (s) => { if (live) fn(s.val()); }, () => {}));
      live = true; st.players = { [st.me]: mine };
      let best = 400; offs.push(D.onValue(D.ref(f.db, '.info/serverTimeOffset'), (s) => { st.offset = s.val() || 0; best = 400; }));
      // 들어올 때 그림을 푸느라 바쁘면 시계가 어긋나게 재져요. 한가해진 뒤 오간 시간이 가장 짧은 때로 다시 맞춰요
      const clock = async () => { const t0 = Date.now(), m = ref('players/' + st.me); await D.update(m, { at: D.serverTimestamp() }); const t1 = Date.now(), v = (await D.get(D.child(m, 'at'))).val(); if (live && v && t1 - t0 < best) { best = t1 - t0; st.offset = v - (t0 + t1) / 2; } };
      for (const t of [1200, 4000, 9000]) { const q = setTimeout(() => { if (live && st.link === 'on') quiet(clock()); }, t); offs.push(() => clearTimeout(q)); }
      offs.push(D.onValue(D.ref(f.db, '.info/connected'), (s) => { const ok = !!s.val(), was = st.link; st.link = ok ? 'on' : 'off'; if (ok && was === 'off' && live) { quiet(writeMe()); for (const k of ['l', 'r']) if (net.seat === k) quiet(net.sit(k)); if (net.at) quiet(net.take(...net.at)); } }));
      on('info', (v) => { if (!v) return stop('closed'); st.room = { code, mode: v.mode, host: v.host, sunAt: v.sunAt || 0, at: v.at }; });
      on('players', async (v) => {
        const all = { ...v }; if (all[st.me]) all[st.me] = { ...all[st.me], ...mine }; else if (mine) all[st.me] = mine; st.players = all;
        if (!(v && v[st.me]) && st.link === 'on') { const k = await D.get(ref('kicked/' + st.me)).catch(() => null); if (!live) return; if (k && k.val()) stop('kicked'); else quiet(writeMe()); }
      });
      on('pot', (v) => { st.pot = v || {}; }); on('wishes', (v) => { st.wishes = v || {}; });
      on('seats', (v) => { st.seats = v || {}; });
      on('best', (v) => { st.best = v || {}; }); on('tab', (v) => { const o = v || {}; for (const id in o) { const q = o[id]; o[id] = { seat: { ...(q.seat || {}) }, s: q.s }; } st.tab = o; });
      on('gifts/' + st.me, (v) => { const a = Object.entries(v || {}).map(([id, g]) => ({ id, ...g })).sort((x, y) => x.at - y.at); st.gifts = a; });
    };
    const look = async (code) => { base = `${FB.root}/${code}`; const s = await late(f.D.get(ref('info'))); return s.val(); };
    const net = {
      kind: 'firebase', st, seat: null, on: (k, fn) => { (ev[k] = ev[k] || []).push(fn); },
      // 마을 열기
      async create(mode, data) {
        try { await start(); } catch (_) { return { ok: false, why: 'offline' }; }
        try {
          for (let i = 0; i < 6; i++) {
            const code = String(Math.floor(100000 + Math.random() * 900000)), old = await look(code);
            if (old) { if (Date.now() - old.at > CFG.keepDays * 864e5) quiet(f.D.remove(ref(''))); continue; }
            await late(f.D.set(ref('info'), { at: f.D.serverTimestamp(), host: st.me, mode })); st.room = { code, mode, host: st.me, sunAt: 0 };
            mine = data; await late(writeMe()); listen(code); net.tidy(code); return { ok: true, code };
          }
        } catch (e) { return { ok: false, why: /timeout/.test(e.message) ? 'offline' : 'rules' }; }
        return { ok: false, why: 'offline' };
      },
      // 번호로 찾아보기
      async check(code) {
        try { await start(); } catch (_) { return { ok: false, why: 'offline' }; }
        try {
          const v = await look(code); if (!v || Date.now() - v.at > CFG.keepDays * 864e5) return { ok: false, why: 'none' };
          const [k, p] = await late(Promise.all([f.D.get(ref('kicked/' + st.me)), f.D.get(ref('players'))]));
          if (k.val()) return { ok: false, why: 'kicked' };
          const n = Object.keys(p.val() || {}).filter((x) => x !== st.me).length; if (n >= CFG.max[v.mode]) return { ok: false, why: 'full' };
          return { ok: true, mode: v.mode, host: v.host === st.me, count: n };
        } catch (e) { return { ok: false, why: /timeout/.test(e.message) ? 'offline' : 'none' }; }
      },
      async join(code, data) { const c = await net.check(code); if (!c.ok) return c; try { st.room = { code, mode: c.mode, host: '', sunAt: 0 }; const v = await late(f.D.get(ref('info'))); Object.assign(st.room, v.val()); mine = data; await late(writeMe()); listen(code); return { ok: true, mode: c.mode }; } catch (_) { return { ok: false, why: 'offline' }; } },
      me(d, now) { Object.assign(mine, d); st.players[st.me] = mine; soon(now); },
      pot(n) { st.pot[st.me] = n; quiet(f.D.set(ref('pot/' + st.me), n)); },
      sun(at) { st.room.sunAt = at || 0; quiet(f.D.set(ref('info/sunAt'), at || null)); },
      wish(w) { if (w) { const o = { ...w }; if (o.p) { delete o.t; delete o.w; } if (st.room.mode === 'class') delete o.t; if (o.t == null && o.w == null) o.p = true; st.wishes[st.me] = o; quiet(f.D.set(ref('wishes/' + st.me), { ...o, at: f.D.serverTimestamp() })); } else { delete st.wishes[st.me]; quiet(f.D.remove(ref('wishes/' + st.me))); } },
      wishDown(id) { delete st.wishes[id]; quiet(f.D.remove(ref('wishes/' + id))); },
      async sit(s) {
        for (const k of ['l', 'r']) if (st.seats[k] === st.me && k !== s) { delete st.seats[k]; const x = ref('seats/' + k); quiet(f.D.onDisconnect(x).cancel()); quiet(f.D.remove(x)); }
        net.seat = s || null; if (!s) return true;
        try { const x = ref('seats/' + s), t = await f.D.runTransaction(x, (v) => (v && v !== st.me ? undefined : st.me)); if (!t.committed) { net.seat = null; return false; } quiet(f.D.onDisconnect(x).remove()); st.seats[s] = st.me; return true; } catch (_) { net.seat = null; return false; }
      },
      score(g, v) { (st.best[st.me] = st.best[st.me] || {})[g] = v; quiet(f.D.set(ref(`best/${st.me}/${g}`), v)); },
      // 윷판과 널의 자리, 차례(번호가 바로 다음일 때만 적혀서 두 사람이 겹쳐도 하나만 남아요)
      async take(id, k) { try { const x = ref(`tab/${id}/seat/${k}`), t = await f.D.runTransaction(x, (v) => (v && v !== st.me && st.players[v] ? undefined : st.me)); if (!t.committed) return false; quiet(f.D.onDisconnect(x).remove()); const q = st.tab[id] = st.tab[id] || { seat: {} }; q.seat[k] = st.me; net.at = [id, k]; return true; } catch (_) { return false; } },
      off(id, k) { const x = ref(`tab/${id}/seat/${k}`); if (st.tab[id] && st.tab[id].seat[k] === st.me) delete st.tab[id].seat[k]; net.at = null; quiet(f.D.onDisconnect(x).cancel()); quiet(f.D.remove(x)); },
      async turn(id, n, v) { try { const t = await f.D.runTransaction(ref(`tab/${id}/s`), (c) => ((c ? c.n : 0) + 1 === n || !c ? { n, v } : undefined), { applyLocally: false }); return t.committed; } catch (_) { return false; } },
      gift(to, g) { quiet(f.D.push(ref('gifts/' + to), { ...g, f: st.me, at: f.D.serverTimestamp() })); },
      giftDone(id) { st.gifts = st.gifts.filter((g) => g.id !== id); quiet(f.D.remove(ref(`gifts/${st.me}/${id}`))); },
      kick(id) { quiet(f.D.set(ref('kicked/' + id), true)); for (const p of ['players/', 'wishes/', 'best/']) quiet(f.D.remove(ref(p + id))); for (const k of ['l', 'r']) if (st.seats[k] === id) quiet(f.D.remove(ref('seats/' + k))); },
      async close() { const x = ref(''); stop(); await quiet(f.D.remove(x)); emit('gone', 'closed'); },
      leave() { if (!live) return; const m = ref('players/' + st.me); if (net.seat) quiet(f.D.remove(ref('seats/' + net.seat))); if (net.at) net.off(...net.at); stop(); quiet(f.D.remove(m)); quiet(f.D.onDisconnect(m).cancel()); },
      // 내가 열었던 오래된 마을 지우기
      tidy(code) { const s = NY.save, old = (s.mine || []).filter((m) => m.c !== code); s.mine = [...old.filter((m) => Date.now() - m.at < CFG.keepDays * 864e5), { c: code, at: Date.now() }]; NY.keep(); for (const m of old) if (Date.now() - m.at >= CFG.keepDays * 864e5) quiet(f.D.remove(f.D.ref(f.db, `${FB.root}/${m.c}`))); },
    };
    return net;
  };
})();
