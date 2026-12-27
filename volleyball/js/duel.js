/* 친구와 맞대결: 두 기기가 같은 경기를 똑같이 계산해요.
   오가는 것은 두 아이가 누른 버튼뿐이에요. 친구가 누른 것이 아직 안 왔을 때는 그동안을 미리 그려 보고(pm),
   도착하면 확정된 경기(c)를 이어 계산해 바로잡아요. 점수와 판정은 늘 확정된 경기에서만 나와서 두 화면이 같아요. */
(function (VB) {
  'use strict';
  var AIM = ['hard', 'deep', 'tip'], AHEAD = 30, KEEP = 0.8, DEC = [];
  function pack(i) { return i.pick ? 96 | i.pick : (i.left ? 1 : 0) | (i.right ? 2 : 0) | (i.jump ? 4 : 0) | (i.ballPress ? 8 : 0) | (i.ballHeld ? 16 : 0) | (Math.max(0, AIM.indexOf(i.aim)) << 5) | (i.call ? 128 : 0); }
  // 97~99는 작전 1~3번을 골랐다는 뜻이에요
  for (var b = 0; b < 256; b++) DEC.push((b & 96) === 96 ? Object.assign({}, VB.NOINPUT || { aim: 'hard' }, { call: !!(b & 128), pick: b & 3 }) : { pick: 0, left: !!(b & 1), right: !!(b & 2), jump: !!(b & 4), ballPress: !!(b & 8), ballHeld: !!(b & 16), call: !!(b & 128), aim: AIM[b >> 5 & 3] || 'hard' });
  function held(v) { return (v & 96) === 96 ? 0 : v & ~140; }                     // 아직 모르는 동안에는 누르고 있던 것만 이어진다고 봐요
  // 확정된 경기의 모습을 숫자 하나로: 두 기기가 정말 같은지 견줘요
  var F64 = new Float64Array(30), U32 = new Uint32Array(F64.buffer);
  function mark(m) {
    var n = 0, i, h = 2166136261; F64[n++] = m.ball.x; F64[n++] = m.ball.h; F64[n++] = m.score[0] * 1000 + m.score[1]; F64[n++] = m.r.now(); F64[n++] = m.rr.now(); F64[n++] = m.left[0] * 10 + m.left[1] + m.rf * 100 + m.tac[0] * 1e6 + m.tac[1] * 1e7;
    for (i = 0; i < 8; i++) { F64[n++] = m.all[i].x; F64[n++] = m.all[i].z; F64[n++] = m.all[i].jt; }
    for (i = 0; i < 60; i++) h = Math.imul(h ^ U32[i], 16777619); return h >>> 0;
  }

  /* o: teams[왼쪽=방을 만든 아이, 오른쪽], hu[{skills}, {skills}], my, seed, serve, speed, goal, keep(이어 할 때), gen, send(o), now() */
  function Duel(o) {
    this.o = o; this.my = o.my; this.gen = o.gen || 0; this.now = o.now || function () { return Date.now(); };
    var k = o.keep, m = this.c = new VB.Match({ teams: o.teams, human: { skills: o.hu[0], speed: o.speed }, human2: { skills: o.hu[1], speed: o.speed }, my: o.my, goal: o.goal, seed: o.seed, serve: o.serve, score: k && k.score, sv: k && k.sv, left: k && k.left, tac: k && k.tac });
    if (k && k.stats) m.stats = JSON.parse(JSON.stringify(k.stats)); if (k && k.bests) m.bests = JSON.parse(JSON.stringify(k.bests));
    this.dt = m.sp.time / 60; this.keep = null; this.save();
    this.f = 0;                       // 내 화면이 그린 장면 수
    this.cf = 0;                      // 확정된 장면 수
    this.a = []; this.b = [];         // 내가 누른 것, 친구가 누른 것(장면마다 하나)
    this.ack = 0;                     // 친구가 받았다고 한 내 장면 수
    this.rf = 0; this.rAt = this.now(); this.rtt = 80; this.adv = 0; this.n = 0; this.last = -99; this.echo = 0; this.eAt = 0; this.heard = false;
    this.wait = 0; this.bad = false; this.over = false; this.marks = {}; this.theirs = {}; this.out = []; this.played = [];
    this.pose = m.all.map(function () { return { a: null, pose: null }; }); this.err = { x: 0, z: 0, h: 0, p: m.all.map(function () { return { x: 0, z: 0 }; }) }; this.shown = null;
    this.out0(m, true); this.m = m.copy();
  }
  var P = Duel.prototype;
  P.save = function () { var m = this.c; this.keep = { score: m.score.slice(), sv: { team: m.sv.team, idx: m.sv.idx.slice() }, stats: JSON.parse(JSON.stringify(m.stats)), bests: JSON.parse(JSON.stringify(m.bests)), left: m.left.slice(), tac: m.tac.slice() }; };

  // 소리와 글: 내가 한 일은 바로, 친구가 한 일과 점수는 확정된 다음에 나와요
  var MINE = { touch: 1, jump: 1, foot: 1, early: 1, miss: 1, far: 1, late: 1, save: 1, block: 1, blockmiss: 1, serve: 1, charge: 1 };
  function whose(m, e) { return e.p ? e.p.t : e.type === 'charge' ? m.sv.team : -1; }
  P.out0 = function (m, sure) {
    var me = this, now = sure ? this.cf : this.f;
    m.takeEvents().forEach(function (e) {
      var w = whose(m, e), id = e.type + w + (e.p ? e.p.i : ''), i;
      if (!sure) { if (!MINE[e.type] || (w !== me.my && !(e.type === 'touch' && !e.human))) return; me.played.push({ id: id, f: now }); if (me.played.length > 60) me.played.shift(); }
      else for (i = 0; i < me.played.length; i++) if (me.played[i].id === id && Math.abs(me.played[i].f - now) <= 8) { me.played.splice(i, 1); return; }
      if (e.human && w !== me.my) e.human = false; else if (e.type !== 'touch' && e.type !== 'jump' && e.type !== 'foot' && e.type !== 'serve' && e.type !== 'block' && w >= 0 && w !== me.my) return; // 친구의 손맛 글은 친구 화면에만
      me.out.push({ e: e, m: m });
    });
  };
  P.takeEvents = function () { var o = this.out; this.out = []; return o; };

  // 친구 기기에서 온 것
  P.hear = function (p) {
    if (!p || p.g !== this.gen || !Array.isArray(p.i) || p.i.length > 120 || !(p.s >= 0) || !(p.n >= 0) || !(p.a >= 0)) return; var t = this.now(), i, k, v;
    for (i = 0; i < p.i.length; i++) { k = p.s + i; if (k === this.b.length && k < this.f + 400) { v = p.i[i]; this.b.push(v >= 0 && v < 256 ? v & 255 : 0); } }
    if (p.a > this.ack && p.a <= this.f) this.ack = p.a;
    if (p.e > 0) { var r = t - p.e; if (r >= 0 && r < 5000) this.rtt += (r - this.rtt) * 0.1; }
    if (p.n >= this.rf) { this.rf = p.n; this.rAt = t; this.echo = p.c; this.eAt = t; this.heard = true; if (this.wait < 0.2) this.adv += (this.f - (p.n + this.rtt * 0.03) - this.adv) * 0.1; }
    if (Array.isArray(p.h)) this.theirs[p.h[0]] = p.h[1]; this.check(p.h && p.h[0]);
  };
  P.check = function (f) { if (f == null) return; var a = this.marks[f], b = this.theirs[f]; if (a !== undefined && b !== undefined && a !== b) this.bad = true; };
  P.talk = function () {
    var t = this.now(), hf = Math.floor(this.cf / 60) * 60, s = this.ack; // 친구가 아직 못 받은 내 장면을 모두 담아서, 하나쯤 늦게 가도 괜찮아요
    this.o.send({ t: 'f', g: this.gen, n: this.f, a: this.b.length, s: s, i: this.a.slice(s, s + 120), c: t, e: this.echo ? this.echo + (t - this.eAt) : 0, h: hf ? [hf, this.marks[hf]] : null });
  };

  // 1초에 60번. read()는 지금 누른 버튼. 앞으로 나아갔으면 true
  P.tick = function (read) {
    this.n++;
    if (this.f - this.b.length >= AHEAD) { this.wait += 1 / 60; this.settle(); if (this.n % 4 === 0) this.talk(); return false; }
    this.wait = 0;
    if (this.adv > 1 && this.n - this.last > 9) { this.last = this.n; this.adv -= 1; this.talk(); return false; } // 내가 조금 앞서 있으면 한 장면 쉬어요
    this.a.push(pack(read())); this.f++; this.settle(); this.guess(); this.talk(); return true;
  };
  // 두 사람 것이 모두 온 데까지 확정해요
  P.settle = function () {
    var end = Math.min(this.f, this.b.length), my = this.my, m = this.c, x, y;
    while (this.cf < end) {
      x = DEC[this.a[this.cf]]; y = DEC[this.b[this.cf]]; m.step(my ? [y, x] : [x, y], this.dt); this.cf++;
      if (this.cf % 60 === 0) { this.marks[this.cf] = mark(m); delete this.marks[this.cf - 1200]; delete this.theirs[this.cf - 1200]; this.check(this.cf); }
      var ready = m.events.some(function (e) { return e.type === 'ready'; }); if (ready) this.save();
      this.out0(m, true); if (m.phase === 'end') this.over = true;
    }
  };
  // 아직 안 온 동안을 미리 그려요
  P.guess = function () {
    var m = this.c.copy(), k = this.cf, my = this.my, x, y = DEC[held(this.b.length ? this.b[this.b.length - 1] : 0)], s = this.shown, e = this.err, i, p, q;
    if (s && k === this.f - 1) this.slip(s, m);
    for (; k < this.f; k++) { m.takeEvents(); x = DEC[this.a[k]]; var z = k < this.b.length ? DEC[this.b[k]] : y; m.step(my ? [z, x] : [x, z], this.dt); if (s && k + 1 === this.f - 1) this.slip(s, m); }
    this.out0(m, false);
    s = this.shown = { x: m.ball.x, z: m.ball.z, h: m.ball.h, p: m.all.map(function (p) { return { x: p.x, z: p.z }; }) };
    // 바로잡은 만큼은 한 번에 옮기지 않고 몇 장면에 나눠서 옮겨요
    e.x *= KEEP; e.z *= KEEP; e.h *= KEEP; m.ball.x += e.x; m.ball.z += e.z; m.ball.h = Math.max(VB.CFG.BALL, m.ball.h + e.h);
    for (i = 0; i < 8; i++) { p = m.all[i]; q = e.p[i]; q.x *= KEEP; q.z *= KEEP; p.x += q.x; p.z += q.z; }
    if (VB.Pose) for (i = 0; i < 8; i++) { p = m.all[i]; q = this.pose[i]; p.a = q.a; p.pose = q.pose; VB.Pose.step(m, p, this.dt); q.a = p.a; q.pose = p.pose; }
    this.m = m;
  };
  P.slip = function (s, m) { var e = this.err, i, p; e.x += s.x - m.ball.x; e.z += s.z - m.ball.z; e.h += s.h - m.ball.h; for (i = 0; i < 8; i++) { p = m.all[i]; e.p[i].x += s.p[i].x - p.x; e.p[i].z += s.p[i].z - p.z; } };
  Duel.pack = pack; Duel.unpack = function (v) { return DEC[v]; }; Duel.mark = mark;

  // 두 기기의 앱이 같은지 견주는 지문: 짧은 경기를 똑같이 돌려 본 결과예요
  var print = null; Duel.V = 2;
  Duel.print = function () {
    if (print) return print; var L = VB.Teams.league(5), sk = { atk: 1, rec: 1, block: 1 }, m = new VB.Match({ teams: [L[0], L[1]], human: { skills: sk, speed: 'normal' }, human2: { skills: sk, speed: 'normal' }, seed: 12345, headless: true }), h = 7, r = VB.rng(99);
    for (var i = 0; i < 4000; i++) { var a = DEC[Math.floor(r() * 128)], c = DEC[Math.floor(r() * 128)]; m.step([a, c], 0.85 / 60); if (i % 200 === 0) h = Math.imul(h ^ mark(m), 16777619); }
    return print = Duel.V + '.' + (h >>> 0).toString(36);
  };

  // ---------- 내 팀 소개: 이것만 친구 기기로 가요 ----------
  Duel.clean = function (p) { // 친구 기기에서 온 것은 하나씩 확인해요. 이름은 글자로만 써요
    if (!p || typeof p !== 'object') return null; var N = VB.Names, o = { l: Math.floor(p.l), k: Math.floor(p.k), no: Math.floor(p.no), look: Math.floor(p.look), left: !!p.left, sk: {} };
    if (!(o.l >= 1 && o.l < 1e6 && o.k >= 0 && o.k < 4 && o.no >= 1 && o.no <= 20 && o.look >= 0 && o.look < 8)) return null;
    o.tn = N.clean(p.tn, N.MAX.team); o.pn = [0, 1, 2, 3].map(function (i) { return N.clean(Array.isArray(p.pn) ? p.pn[i] : ''); }); if (!o.pn[0]) o.pn[0] = VB.NICKS[0]; o.dy = VB.dye(p.dy); // 고른 색 번호. 예전 앱은 보내지 않아서 원래 색이 돼요
    VB.SKILLS.forEach(function (s) { if (p.sk && p.sk[s]) o.sk[s] = 1; }); if (!Object.keys(o.sk).length) o.sk.atk = 1; return o;
  };
  Duel.mine = function () { var d = VB.Store.d, m = VB.Screens.meInfo(), n = d.names[VB.Screens.nkey(d.league, d.team)] || { t: '', p: ['', '', '', ''] }; return Duel.clean({ l: d.league, k: d.team, tn: n.t, pn: [m.name, n.p[1], n.p[2], n.p[3]], no: m.no, look: m.look, left: m.left, dy: m.dye, sk: d.skills }); };
  Duel.team = function (p) { var t = VB.Teams.league(p.l)[p.k], o = Object.assign({}, t); o.name = p.tn || t.name; o.players = t.players.map(function (q, i) { return p.pn[i] ? Object.assign({}, q, { name: p.pn[i] }) : q; }); return VB.Teams.join(o, { name: p.pn[0], no: p.no, look: p.look, left: p.left, dye: p.dy }); };
  // 두 팀의 이름이나 색이 같으면 친구 팀 쪽만 내 화면에서 바꿔 보여요
  Duel.apart = function (mine, other) { var o = Object.assign({}, other), C = VB.Teams.COLORS; if (o.name === mine.name) o.name = '친구네 ' + o.name; if (o.color === mine.color) o.color = mine.color === C.산호 ? C.파랑 : C.산호; return o; };
  VB.Duel = Duel;
})(this.VB = this.VB || {});
