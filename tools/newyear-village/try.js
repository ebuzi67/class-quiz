// 비공개 시험판에만 들어가는 것(build_try.js): 시험판은 다른 기기와 이을 수 없어서, 흉내 가족과 흉내 반 친구가 함께 놀아 줘요. 진짜 앱에는 들어가지 않아요.
(function () {
  const NY = window.NY, W = NY.W, CFG = NY.CFG, R = (a, b) => a + Math.random() * (b - a); NY.noSW = true; NY.fireWarm = () => {};
  const FAM = [['할머니', '535202'], ['아빠', '144330'], ['동생', '004001']];
  NY.fireNet = () => {
    const net = NY.localNet(), st = net.st; let bots = [], timer = 0, last = 0, bowed = 0; net.kind = 'demo';
    const say = () => NY.U.toast('시험판에서는 다른 기기와 이을 수 없어요', 5);
    const add = (id, n, o, i) => { st.players[id] = { n, o, x: 470 + i * 130 % 700, z: R(120, 250), d: 1, a: '', e: '', et: 0, b: 0 }; bots.push({ id, i, wait: R(1, 4), tx: null }); };
    const plan = (b, p) => {
      const sun = st.room.sunAt, up = NY.is.risen();
      if (sun && NY.is.sunT() < CFG.rise + 8) return Math.abs(p.x - 3700) < 420 ? null : { x: R(3520, 3960), z: R(110, 260), a: 'b', s: 6 };
      const all = [{ x: R(560, 840), z: R(170, 280), a: '', s: 3 }, { x: R(1150, 1900), z: R(150, 290), a: '', s: 3 }, { x: R(2200, 2300) + (b.i % 2) * 330, z: R(170, 230), a: 'cook', s: 5 }, { x: R(-1450, -300), z: R(150, 270), a: '', s: 4 }]; if (up) all.push({ x: R(3450, 4000), z: R(120, 270), a: 'b', s: 5 }); return all[Math.floor(Math.random() * all.length)];
    };
    // 놀이마당에 가면 흉내 친구 두어 명이 와서 같이 놀아요
    const LV = { jegi: [9, 24], top: [22, 48], neol: [120, 230], tuho: [20, 60], yut: [1, 3] }; NY.isBot = (id) => bots.some((b) => b.id === id);
    const yard = (b, p, dt) => { const g = NY.G.scene && NY.G.scene.name, on = st.players.me && st.players.me.a === g && LV[g] && b.i < (st.room.mode === 'family' ? 3 : 5); if (!on) { if (b.g) { b.g = ''; p.a = ''; p.v = 0; } return false; }
      if (b.g !== g) { b.g = g; b.to = null; p.x = NY.SPOT[g][0] + (b.i - 1) * 90; p.z = 170 + b.i * 14; p.a = g; b.v = 0; b.goal = R(...LV[g]); const q = st.best[b.id] = st.best[b.id] || {}; if (!q[g]) q[g] = Math.floor(R(...LV[g])); }
      if (g !== 'yut') { b.v += dt * b.goal / 16 * R(.4, 1.6); if (b.v > b.goal) { const q = st.best[b.id]; q[g] = Math.max(q[g], Math.floor(b.goal)); b.v = 0; b.goal = R(...LV[g]); } p.v = Math.floor(b.v); }
      const seat = (k) => { const t = st.tab[k]; if (t && b.i < (g === 'yut' ? 2 : 1) && !t.seat[b.i + 1]) t.seat[b.i + 1] = b.id; }; if (g === 'yut' && NY.yutGame.id) seat(NY.yutGame.id); if (g === 'neol' && NY.neol.g.id) seat(NY.neol.g.id); return true; };
    const tick = () => {
      const now = Date.now(), dt = Math.min(.3, (now - last) / 1000); last = now; if (!st.players.me) return; const home = NY.G.scene === NY.sebae, mine = ['l', 'r'].find((k) => st.seats[k] === 'me');
      for (const b of bots) {
        const p = st.players[b.id]; if (!p) continue; if (yard(b, p, dt)) continue;
        // 세배방에 들어오면 할머니는 어른 자리에 앉고, 내가 어른 자리에 앉으면 아빠와 동생이 절해요
        if (st.room.mode === 'family' && home && b.i === 0 && !mine) { if (st.seats.l !== b.id) st.seats.l = b.id; p.a = 'sit'; if (st.players.me.b && st.players.me.b !== bowed) { bowed = st.players.me.b; setTimeout(() => st.gifts.push({ id: 'g' + Date.now(), n: '할머니', d: Math.floor(Math.random() * 20), s: 'l', at: Date.now() }), 1800); } continue; }
        if (b.i === 0 && st.seats.l === b.id) { delete st.seats.l; p.a = ''; }
        if (home && mine && b.i > 0 && b.i < 3) { b.bow = (b.bow || 0) + dt; p.a = b.bow > 2 + b.i * 2 && b.bow < 5 + b.i * 2 ? 'down' : 'bow'; if (b.bow > 4 + b.i * 2 && !b.done) { b.done = true; p.b = now; } continue; } if (b.bow) { b.bow = 0; b.done = false; p.a = ''; }
        if (b.to) { const dx = b.to.x - p.x, dz = b.to.z - p.z, L = Math.hypot(dx, dz), v = CFG.walk * .8 * dt; if (L <= v) { p.x = b.to.x; p.z = b.to.z; p.a = b.to.a; b.wait = b.to.s + R(0, 3); if (p.a === 'cook') b.cut = 5; if (NY.is.risen() && p.x > 3400 && !st.wishes[b.id]) st.wishes[b.id] = { k: b.i % 2, c: (b.i * 2 + 1) % 6, w: (b.i * 3) % 16 }; b.to = null; } else { p.x += dx / L * v; p.z += dz / L * v; p.d = dx < 0 ? -1 : 1; p.a = ''; } continue; }
        b.wait -= dt; if (p.a === 'cook' && (st.pot[b.id] || 0) < 5 && Math.random() < dt * 1.4) st.pot[b.id] = (st.pot[b.id] || 0) + 1; if (Math.random() < dt * .05) { p.e = W.emote[Math.floor(Math.random() * 4)][0]; p.et = now; } if (b.wait < 0) b.to = plan(b, p);
      }
    };
    return Object.assign(net, {
      async create(mode, data) { st.room = { code: '202701', mode, host: 'me', sunAt: 0 }; st.players = { me: data }; bots = []; if (mode === 'family') FAM.forEach(([n, o], i) => add('b' + i, n, o, i)); else for (let i = 0; i < 9; i++) add('b' + i, NY.nick(), '' + (i % 5) + ((i * 5) % 6) + ((i * 3) % 6) + (i % 6) + [0, 0, 1, 2, 3][i % 5] + ((i * 2) % 5), i); last = Date.now(); clearInterval(timer); timer = setInterval(tick, 100); setTimeout(() => NY.U.toast('시험판이라 함께 온 사람은 흉내예요', 6), 200); return { ok: true, code: '202701' }; },
      async check() { say(); return { ok: false, why: 'offline' }; }, async join() { say(); return { ok: false, why: 'offline' }; },
      wish(w) { if (w) { const o = { ...w }; if (o.p) { delete o.t; delete o.w; } if (st.room.mode === 'class') delete o.t; if (o.t == null && o.w == null) o.p = true; st.wishes.me = o; } else delete st.wishes.me; },
      sit: async (s) => { for (const k of ['l', 'r']) if (st.seats[k] === 'me') delete st.seats[k]; if (s && st.seats[s] && st.seats[s] !== 'me') return false; if (s) st.seats[s] = 'me'; return true; },
      gift(to) { const p = st.players[to]; if (p) { p.e = 'bok'; p.et = Date.now(); } }, giftDone(id) { st.gifts = st.gifts.filter((g) => g.id !== id); }, kick(id) { delete st.players[id]; delete st.wishes[id]; }, leave() { clearInterval(timer); }, close() { clearInterval(timer); net.gone(); },
    });
  };
  // 닫기 알림을 부를 수 있게
  const make = NY.localNet; NY.localNet = () => { const n = make(), c = n.close, on = n.on; n.gone = () => c(); n.on = on; return n; };
})();
