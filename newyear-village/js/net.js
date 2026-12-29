// 함께 쓰는 자료의 모양. 혼자 하기(local)와 함께 하기(firebase)가 똑같이 생겼어요.
//  st.room { code, mode: solo|family|class, host, sunAt }   st.me 내 번호   st.players { 번호: { n 이름, o 옷, x, z, d 방향, a 하는 일, e 인사, et 인사한 때, b 절한 때 } }
//  st.pot { 번호: 떡 개수 }   st.wishes { 번호: { k 모양, c 색, w 문장 번호 | t 쓴 글 | p 나만 간직 } }   st.seats { l, r }   st.gifts [ { id, n 이름, d 덕담 번호, s 자리, at } ] 내가 받은 것
(function () {
  const NY = window.NY, CFG = NY.CFG;
  NY.now = () => Date.now() + (NY.net ? NY.net.st.offset || 0 : 0);
  NY.newState = () => ({ room: null, me: 'me', players: {}, pot: {}, wishes: {}, seats: {}, best: {}, tab: {}, gifts: [], offset: 0, link: 'on' });
  NY.meData = () => ({ n: '나', o: NY.save.look, x: 300, z: 230, d: 1, a: '', e: '', et: 0, b: 0 });
  NY.localNet = () => {
    const st = NY.newState(), ev = {}; const emit = (k, v) => (ev[k] || []).forEach((f) => f(v));
    const me = () => st.players.me;
    return {
      kind: 'local', st, on: (k, f) => { (ev[k] = ev[k] || []).push(f); },
      open(data) { st.room = { code: '', mode: 'solo', host: 'me', sunAt: 0 }; st.players = { me: data }; return Promise.resolve({ ok: true }); },
      me: (d) => Object.assign(me(), d), pot: (n) => { st.pot.me = n; }, sun: (at) => { st.room.sunAt = at || 0; }, wish: (w) => { if (w) st.wishes.me = w; else delete st.wishes.me; }, wishDown: (id) => { delete st.wishes[id]; },
      sit: (s) => { for (const k of ['l', 'r']) if (st.seats[k] === 'me') delete st.seats[k]; if (s) st.seats[s] = 'me'; return Promise.resolve(true); }, score: (g, v) => { (st.best.me = st.best.me || {})[g] = v; }, take: async (id, k) => { const t = st.tab[id] = st.tab[id] || { seat: {} }; if (t.seat[k] && t.seat[k] !== st.me) return false; t.seat[k] = st.me; return true; }, off(id, k) { if (st.tab[id] && st.tab[id].seat[k] === st.me) delete st.tab[id].seat[k]; }, turn: async (id, n, v) => { const t = st.tab[id] = st.tab[id] || { seat: {} }; if (n !== (t.s ? t.s.n : 0) + 1) return false; t.s = { n, v }; return true; }, gift() {}, giftDone() {}, kick() {}, close() { emit('gone', 'closed'); }, leave() {},
    };
  };
  // 자주 쓰는 셈
  const st = () => NY.net.st;
  NY.is = {
    online: () => NY.net.kind !== 'local', family: () => st().room.mode === 'family', klass: () => st().room.mode === 'class',
    host: () => st().room.host === st().me, hostHere: () => !!st().players[st().room.host],
    canSun: () => NY.is.host() || (NY.is.family() && !NY.is.hostHere()),
    canSit: () => !NY.is.klass() || NY.is.host(),
    count: () => Object.keys(st().players).length,
    potNeed: () => Math.min(60, CFG.cutEach * Math.max(1, NY.is.count())), potHave: () => Object.values(st().pot).reduce((s, v) => s + v, 0),
    sunT: () => (st().room.sunAt ? (NY.now() - st().room.sunAt) / 1000 : -9999), // 해 뜬 뒤 흐른 시간(초), 음수면 세는 중
    risen: () => NY.is.sunT() >= 0,
  };
})();
