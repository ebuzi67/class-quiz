/* 기술 연습. 경기와 같은 엔진(match.js)에 공을 던져 주는 차례만 정해요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, B = VB.Ball, W = VB.W;
  var IDX = { serve: 0, rec: 3, set: 1, atk: 0, block: 2, dig: 3 };       // 이 기술을 하는 자리
  var ON = { serve: [[0], []], rec: [[3, 1], [3]], set: [[1, 0, 3], []], atk: [[0, 1, 3], []], block: [[2], [0, 1, 3]], dig: [[3, 1], [0, 1, 3]] };

  /* o: skill, speed, me(내 선수 정보), teams, demo */
  function Drill(o) {
    this.skill = o.skill; this.o = o; this.demo = !!o.demo; this.n = 0; this.good = 0; this.marks = []; this.count = o.count !== false && !o.demo; this.total = 10; this.over = false; this.res = null; this.wait = 0; this.k = 0;
    var t0 = JSON.parse(JSON.stringify(o.teams[0])), t1 = JSON.parse(JSON.stringify(o.teams[1])), i = IDX[o.skill], me = JSON.parse(JSON.stringify(o.me));
    t0.players[0] = Object.assign({}, t0.players[0]); if (i !== 0) { } t0.players[i] = Object.assign({}, t0.players[i], me);
    var sk = {}; if (!this.demo) sk[o.skill] = 1;
    this.m = new VB.Match({ teams: [t0, t1], seed: (o.seed || 7) * 31 + 5, human: { skills: sk, speed: o.speed }, drill: { perfect: true, aim: 'hard' }, headless: o.headless });
    this.i = i; this.next();
  }
  var P = Drill.prototype;
  P.next = function () {
    var m = this.m, sk = this.skill, s, r = m.r, i;
    this.res = null; this.wait = 0; this.k++; this.tgt = null;
    m.phase = 'rally'; m.pt = 0; m.f = null; m.next = null; m.atkInfo = null; m.last = null; m.count = [0, 0]; m.power = -1; m.point = null; m.hist = []; m.lastErr = null; m.ball.held = null; m.attacker = [m.p[0][0], m.p[1][0]]; m.freeze = 0; m.sv = { team: 0, idx: [0, 0] }; m.winner = -1; m.server = null; m.drill.noBlock = sk === 'dig' || sk === 'set'; m.drill.aim = 'hard'; m.drill.dist = null;
    for (i = 0; i < 8; i++) { var p = m.all[i]; p.off = ON[sk][p.t].indexOf(p.i) < 0; p.act = null; p.actT = 0; p.jt = -1; p.wait = 0; p.mood = 0; p.vx = p.vz = 0; p.demo = null; }
    m.star = m.p[0][this.i]; m.me = m.star; if (this.demo) m.me = null;
    function put(p, x, z) { p.x = x; p.z = z; }
    if (sk === 'serve') {
      this.tgt = this.k % 3 === 1 ? 4.2 : this.k % 3 === 2 ? 5.5 : 3.0; m.server = m.star; put(m.star, -6.95, 3.2); m.phase = 'serve'; m.ball.held = m.star; m.serveZ = 3.2; if (this.demo) { var tg = this.tgt; m.drill.dist = function () { return tg; }; }
    } else if (sk === 'rec') {
      var lx = 3.6 + r() * 2.0; m.sv = { team: 1, idx: [0, 3] }; m.server = m.p[1][3]; put(m.server, 6.95, 3.2); m.phase = 'serve'; m.ball.held = m.server; m.pt = 0.7; m.drill.dist = function () { return lx; };
      put(m.star, -4.6 + (r() - 0.5) * 1.6, 3.2); put(m.p[0][1], -1.2, 3.1);
    } else {
      var t = sk === 'block' || sk === 'dig' ? 1 : 0; s = t ? 1 : -1;
      put(m.p[t][3], s * 4.7, 3.2); put(m.p[t][1], s * 1.3, 3.1); put(m.p[t][0], s * 3.2, 4.7);
      if (sk === 'set') { put(m.star, -1.6 - r() * 0.5, 3.1); put(m.p[0][0], -3.1, 4.7); }
      if (sk === 'block') put(m.star, -0.9, 4.0);
      if (sk === 'dig') { put(m.star, -4.4 - r() * 0.8, 3.6); put(m.p[0][1], -1.5, 2.6); }
      m.ball.held = m.p[t][3]; m.ball.x = s * 4.4; m.ball.h = 0.95; m.ball.z = 3.15; this.feed = 0.75; this.ft = t;
    }
    for (i = 0; i < 8; i++) { m.all[i].tx = m.all[i].x; m.all[i].tz = m.all[i].z; }
  };
  P.step = function (inp, dt) {
    var m = this.m, me = this, off;
    if (this.feed > 0) {
      m.time += dt; this.feed -= dt; for (var i = 0; i < 8; i++) { var p = m.all[i]; if (!p.off) VB.Pose.step(m, p, dt); }
      if (this.feed <= 0) { // 친구가 공을 올려 보내요
        var a = m.p[this.ft][3], s = this.ft ? 1 : -1, c = this.ft; a.act = 'bump'; a.actT = 0.4; m.last = { p: a, team: c, skill: 'rec', kind: 'toss', q: 0.7 }; m.hist = [m.last]; m.count = [0, 0]; m.count[c] = 1; m.rally = 1;
        m.emit('touch', { p: a, skill: 'rec', q: 0.7, x: m.ball.x, z: m.ball.z, h: 0.95 });
        m.launch(B.lob({ x: s * 4.4, z: 3.15, h: 0.95 }, { x: s * (this.skill === 'set' ? 1.35 + m.r() * 0.7 : 1.2), z: 3.1, h: C.TOUCH.set }, 1.3), {});
      }
      return;
    }
    m.step(inp, dt); if (this.res && this.res.done) { this.wait += 1 / 60; return; }
    this.judge();
  };
  // 이번 공이 어땠나요? 엔진이 남긴 기록만 보고 정해요
  P.judge = function () {
    var m = this.m, sk = this.skill, pt = m.point, L = m.last, hum = null, i, r = null, e = m.lastErr;
    for (i = 0; i < m.hist.length; i++) if (m.hist[i].p === m.star && (sk !== 'serve' || m.hist[i].skill === 'serve')) hum = m.hist[i];
    if (this.demo) { if (pt || (m.phase === 'rally' && hum && m.bt > 1.0 && sk !== 'set')) this.finish({ good: true, demo: true }); return; }
    if (sk === 'serve') { if (pt) { var d = Math.abs(pt.at.x) - this.tgt, inn = pt.at.inn && pt.at.x > 0; r = { good: inn && Math.abs(d) <= 1.15, d: d, short: !!(L.net || pt.at.x < 0), long: pt.at.x > 0 && !pt.at.inn }; } }
    else if (sk === 'atk') {
      if (pt) { if (!hum) r = this.missed; else r = { good: !hum.weak && pt.at.inn && pt.at.x > 0, kind: hum.kind, err: hum.err * (hum.perfect ? 0 : 1), nojump: hum.noJump, out: !pt.at.inn, net: hum.net, perfect: hum.perfect }; r = r || { good: false, none: true }; }
    } else if (sk === 'rec' || sk === 'dig') {
      if (hum && hum.skill !== 'block' && m.bt > 0.75) r = { good: sk === 'dig' ? !hum.shank : hum.eff > 0.36 && !hum.shank, err: hum.perfect ? 0 : hum.err, perfect: hum.perfect };
      else if (pt) r = this.missed || { good: false, none: true };
    } else if (sk === 'set') {
      if (hum && (pt || (L !== hum && L.skill === 'atk' && m.bt > 0.5) || (L === hum && m.bt > 1.35))) r = { good: hum.eff > 0.62, err: hum.perfect ? 0 : hum.err, perfect: hum.perfect };
      else if (pt) r = this.missed || { good: false, none: true };
    } else if (sk === 'block') {
      var bl = null; for (i = 0; i < m.hist.length; i++) if (m.hist[i].skill === 'block') bl = m.hist[i];
      if (bl && (pt || m.bt > 0.7)) r = { good: true, perfect: bl.perfect, err: 0 }; else if (pt) r = { good: false, err: e && e.err != null ? e.err : null };
    }
    if (r) this.finish(r);
  };
  P.event = function (ev) { // 놓친 까닭을 기억해 둬요
    if (ev.type === 'far') this.missed = { good: false, far: ev.dir }; if (ev.type === 'miss') this.missed = this.missed && this.missed.err < 0 ? this.missed : { good: false, none: true }; if (ev.type === 'late') this.missed = { good: false, err: 1 }; if (ev.type === 'early') this.missed = { good: false, err: -1 };
  };
  P.finish = function (r) {
    r.done = true; r.text = r.demo ? '' : W.drill(this.skill, r); this.res = r; this.missed = null; if (this.demo) return;
    if (this.count) { this.n++; this.marks.push(!!r.good); if (r.good) this.good++; if (this.n >= this.total) this.over = true; }
  };
  Drill.stars = function (g) { return g >= 9 ? 3 : g >= 7 ? 2 : g >= 5 ? 1 : 0; };
  Drill.IDX = IDX; VB.Drill = Drill;
})(this.VB = this.VB || {});
