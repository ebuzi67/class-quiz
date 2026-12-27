/* 경기 화면 하나: 직접 뛰기와 구경하기가 함께 써요. 엔진을 돌리고, 점수가 난 장면을 다시 보여 줘요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, K = VB.COLOR, V = VB.View, U = VB.UI, H = VB.Hud, W = VB.W, S = VB.Sound, I = VB.Input;

  // ---------- 되감기 기록 ----------
  function Tape() { this.f = []; this.c = []; this.on = true; this.n = 0; }
  Tape.prototype.add = function (m) { if ((this.n++ & 1) === 0) { this.f.push(V.frame(m)); if (this.f.length > 420) { this.f.shift(); this.c.forEach(function (c) { c.i--; }); } } };
  Tape.prototype.mark = function (e) { this.c.push({ i: this.f.length, x: e.x, z: e.z, h: e.h }); };
  Tape.prototype.clear = function () { this.f = []; this.c = []; };
  VB.Tape = Tape;
  function lerpFrame(a, b, k) { // 두 장면 사이를 부드럽게
    var o = { ball: { x: a.ball.x + (b.ball.x - a.ball.x) * k, z: a.ball.z + (b.ball.z - a.ball.z) * k, h: a.ball.h + (b.ball.h - a.ball.h) * k, held: a.ball.held, rot: a.ball.rot }, phase: a.phase, pl: [] };
    for (var i = 0; i < a.pl.length; i++) { var p = a.pl[i], q = b.pl[i] || p, r = {}; for (var n in p) r[n] = p[n]; r.x += (q.x - p.x) * k; r.z += (q.z - p.z) * k; r.l += (q.l - p.l) * k; r.a = p.a.map(function (v, j) { return v + (q.a[j] - v) * k; }); o.pl.push(r); } return o;
  }

  /* o: teams, human, score, sv, seed, watch, cheer, onEnd, info */
  function Game(o) {
    this.o = o; this.m = new VB.Match({ teams: o.teams, human: o.human, goal: o.goal, score: o.score, sv: o.sv, left: o.left, tac: o.tac, seed: o.seed, serve: o.serve }); this.tape = new Tape(); this.fast = false; this.cheer = o.cheer || 0; this.say = null; this.tac = null; this.rep = null; this.ended = false; this.t = 0; this.mp = -1; H.reset();
    V.banners = o.teams.map(function (t, i) { return { color: t.color, text: t.name + (i ? ' 파이팅' : ' 힘내라') }; });
  }
  var P = Game.prototype;
  P.tick = function () {
    var m = this.m, me = this, n = 1, sp = m.human ? m.sp.time : C.WATCH.time;
    this.t++; H.update(this.rep ? null : m, 1 / 60);
    if (this.rep) { this.tickReplay(); return; }
    if (m.freeze > 0) { m.freeze -= 1 / 60; return; }
    if (this.fast) n = 2;
    var inp = m.human ? I.read() : m.phase === 'rest' ? this.restKeys() : VB.NOINPUT; this.skip = false;
    while (n--) {
      m.step(inp, sp / 60); inp = m.human ? Object.assign({}, inp, { jump: false, ballPress: false, call: false, pick: 0 }) : VB.NOINPUT;
      if (m.phase === 'rally' || (m.phase === 'point' && m.pt < 0.7)) this.tape.add(m);
      m.takeEvents().forEach(function (e) { me.event(e); });
    }
  };
  P.event = function (e) {
    var m = this.m; H.event(m, e, { drill: false });
    if (e.type === 'serve') { this.tape.clear(); this.tape.mark({ x: m.last.x, z: m.last.z, h: m.last.h }); this.say = null; }
    if (e.type === 'touch' || e.type === 'block') this.tape.mark(e);
    if (e.type === 'note' && !m.human) { var s = W.tactic(m, e); if (s && (e.kind === 'often' || !this.tac || this.t - this.tac.t > 100)) { this.tac = { s: s, t: this.t, team: e.team }; if (e.kind === 'often') this.learn(e); } }
    if (e.type === 'point') { this.say = W.why(m, e.point); this.sayPt = e.point; this.tac = null; if (this.cheer === e.win && !m.human) H.confetti(m.teams[e.win].color, 12); if (this.o.onPoint) this.o.onPoint(this, e); }
    if (e.type === 'verdict') { this.say = W.why(m, e.point); this.sayPt = e.point; }
    if (e.type === 'rest') this.tips = W.coachTips(m, this.side());
    if (e.type === 'plan') VB.Show.worked(m, e, this.side());
    if (e.type === 'ready') { this.mp = VB.Rules.matchPoint(m.score, 0, m.goal) ? 0 : VB.Rules.matchPoint(m.score, 1, m.goal) ? 1 : -1; if (this.o.onServe) this.o.onServe(this); }
    if (e.type === 'end' && !this.ended) { this.ended = true; S.play(m.human && e.win !== m.my ? 'cheer' : 'win'); this.o.onEnd(this, e.win); }
  };
  // 구경할 때도 응원하는 팀의 작전은 아이가 골라요
  P.restKeys = function () { var o = [VB.NOINPUT, VB.NOINPUT], k = I.read(); o[this.side()] = Object.assign({}, VB.NOINPUT, { call: !!(this.skip || k.call), pick: k.pick }); return o; };
  P.learn = function (e) { if (this.o.onLearn) this.o.onLearn(this.m.teams[e.team], e.aim); };

  // ---------- 느리게 다시 보기 ----------
  P.canReplay = function () { return this.tape.f.length > 20 && this.tape.c.length > 0 && (this.m.phase === 'point' || this.m.phase === 'serve' && this.m.power < 0) && !this.rep; };
  P.replay = function () {
    var c = this.tape.c.slice(-3), T = this.tape, s = Math.max(0, c[0].i - 8); if (!c.length) return;
    this.rep = { t: s, from: s, end: T.f.length - 1, c: c, hold: 0 }; this.m.hold = true; H.trail.length = 0; H.pops.length = 0; if (this.say === null && this.sayPt) this.say = W.why(this.m, this.sayPt);
  };
  P.tickReplay = function () { var r = this.rep; if (r.t < r.end) r.t += 0.5 * 0.42; else if (++r.hold > 100) this.stopReplay(); };
  P.stopReplay = function () { if (!this.rep) return; this.rep = null; this.m.hold = false; I.clear(); };

  P.side = function () { return this.m.human ? this.m.my : this.cheer; }; // 쉬는 시간에 보여 줄 팀
  P.busy = function () { return this.m.phase === 'rest' || this.m.phase === 'review'; };
  // 쉬는 시간 화면. '다 쉬었어요'를 누르면 true
  P.rest = function (g, ready) { return VB.Show.rest(g, this.m, this.side(), { tips: this.tips || (this.tips = W.coachTips(this.m, this.side())), ready: ready }); };
  P.frame = function () { return V.frame(this.m); };
  P.draw = function (g) {
    var m = this.m, me = this, r = this.rep, sh = H.shake, f; g.save(); if (sh > 0.3) g.translate(Math.sin(H.t * 91) * sh * 0.6, Math.cos(H.t * 77) * sh * 0.5);
    I.plan = m.phase === 'rest'; if (I.plan) { g.restore(); return; }
    V.backdrop(g);
    if (r) { var i = Math.floor(r.t), T = this.tape.f; f = lerpFrame(T[i], T[Math.min(i + 1, T.length - 1)], r.t - i); V.scene(g, f, { trail: function (g) { me.path(g, r); } }); }
    else V.scene(g, this.frame(), { sign: VB.Show.sign(m), refDir: m.phase === 'point' && m.point ? (m.point.win === m.my ? -1 : 1) : 0, under: function (g) { H.under(g, m); me.scout(g); }, trail: H.drawTrail, over: function (g) { H.over(g, m); H.drawFx(g); } });
    g.restore();
    if (m.phase === 'review') { VB.Show.review(g, m); if (m.rf >= C.CALL.SIGN) return; }
    H.score(g, m, { left: true, mp: m.phase === 'serve' || m.phase === 'rally' ? this.mp : -1 });
  };
  // 수첩에 적힌 상대의 버릇을 머리 위에 작게
  P.scout = function (g) {
    var m = this.m, bk = this.o.book; if (!m.human || m.duel || !bk || !m.atkInfo || m.atkInfo.team !== 1) return; var p = m.atkInfo.p, b = bk[m.teams[1].seed]; if (!b || !b.p || !b.p[p.i]) return;
    var t = W.kind[p.info.habit]; U.text(g, t, V.X(p.x, p.z), V.Y(p.z, m.lift(p)) - 204 * V.kz(p.z), 25, K.coral, { font: 'title', stroke: '#FFFAF0', sw: 7 });
  };
  P.path = function (g, r) {
    var T = this.tape.f, i, b, a = Math.floor(r.t), st = r.from; g.save();
    for (i = st; i <= a; i += 2) { b = T[i].ball; if (b.held) continue; var last = i >= r.c[r.c.length - 1].i; g.fillStyle = last ? K.yellow : '#FFFAF0'; g.strokeStyle = K.navy; g.lineWidth = 1.6; g.beginPath(); g.arc(V.X(b.x, b.z), V.Y(b.z, b.h), last ? 6 : 5, 0, 6.3); g.fill(); g.stroke(); }
    r.c.forEach(function (c, k) { if (c.i > r.t) return; var x = V.X(c.x, c.z) - 24, y = V.Y(c.z, c.h) - 24; g.fillStyle = k === r.c.length - 1 ? K.yellow : '#DCE6F6'; g.strokeStyle = K.ink; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 18, 0, 6.3); g.fill(); g.stroke(); U.text(g, k + 1, x, y, 24, K.navy, { font: 'title' }); });
    g.restore();
  };
  VB.Game = Game;
})(this.VB = this.VB || {});
