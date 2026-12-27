/* 컴퓨터 선수의 판단. 아이가 누르는 버튼과 같은 것(어디로 갈지, 언제 뛸지, 언제 칠지, 어디로 칠지)만 정해요.
   공과 규칙은 match.js가 똑같이 계산하고, 점수를 미리 정하지 않아요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, B = VB.Ball, J = C.JUMP;
  function side(t) { return t ? 1 : -1; }
  function ease(m, t) { return m.human && !m.hu[t] ? m.ease : 0; }
  // 이번에 얼마나 잘할까요(0~1). 능력과 운이 함께 정해요.
  function skill(m, t, base, stat, k) { return VB.clamp(base + k * (stat - 3) + VB.gauss(m.r) * 0.15 - ease(m, t), 0.08, 1); }
  // 잘한 정도를 '때가 얼마나 어긋났나'로 바꿔요. 아이 손과 같은 자로 재기 위해서예요.
  function toErr(m, q) { var w = C.WIN, e = q >= 1 ? w.perfect * m.r() : w.perfect + (1 - q) / 0.55 * (w.ok - w.perfect); return e * (m.r() < 0.5 ? -1 : 1); }

  function touch(m, nx) {
    var p = nx.p, i = p.info, q, t = nx.team;
    if (m.drill && m.drill.perfect) { q = 1; }
    else if (nx.skill === 'rec' || nx.skill === 'dig') q = skill(m, t, 0.76, i.수비, C.STAT.dig);
    else if (nx.skill === 'set') q = skill(m, t, 0.8, i.눈치, C.STAT.set);
    else if (nx.skill === 'atk') q = skill(m, t, 0.76, (i.힘 + i.눈치) / 2, C.STAT.atk);
    else q = skill(m, t, 0.8, 3, 0);
    nx.q = q; nx.ai = toErr(m, q); if (nx.skill !== 'rec') nx.ai *= 0.35; nx.jit = VB.gauss(m.r) * 0.03;
    p.wait = nx.skill === 'dig' ? Math.max(0.02, C.FLOW.react - C.FLOW.quick * (i.눈치 - 3) + ease(m, t) * 0.25) : nx.skill === 'rec' ? 0.12 : 0;
    // 나갈 것 같은 공은 건드리지 않아요
    if (nx.out && nx.team !== undefined && m.count[t] === 0) { var a = B.at(m.f, m.tLand), far = Math.max(Math.abs(a.x) - C.COURT, a.z - C.DEPTH, -a.z); nx.leave = far > 0.45 - 0.05 * i.눈치 + m.r() * 0.35; }
    if (nx.skill === 'atk') {
      var k = m.r(), kinds = ['hard', 'deep', 'tip'];
      nx.aim = m.drill && m.drill.aim ? m.drill.aim : k < 0.5 ? i.habit : k < 0.76 ? 'hard' : k < 0.92 ? 'deep' : 'tip';
      nx.plan = kinds.indexOf(nx.aim);
    }
    note(m, nx);
  }
  // 작전 한 줄: 정말로 정한 것만 알려요
  function note(m, nx) {
    if (m.headless || nx.skill !== 'atk') return;
    var a = m.aim[nx.team], n = a.hard + a.deep + a.tip, best = a.hard >= a.deep && a.hard >= a.tip ? 'hard' : a.deep >= a.tip ? 'deep' : 'tip';
    if (n >= 3 && a[best] / n >= 0.5 && n % 3 === 0) m.emit('note', { kind: 'often', team: nx.team, aim: best, n: a[best], of: n });
    else m.emit('note', { kind: 'spike', team: nx.team, p: nx.p });
  }

  function step(m, nx) {
    var t = m.bt, p = nx.p;
    if (nx.leave) { if (t > nx.tc) nx.done = true; return; }
    if (nx.skill === 'atk' && p.jt < 0 && !nx.jumped && t >= nx.tc - J.rise + 0.02 + nx.jit) { nx.jumped = true; p.jt = 0; p.act = null; p.actT = 0; m.emit('jump', { p: p }); }
    var e = nx.ai || 0, when = nx.tc + VB.clamp(e, -0.05, 0.05);
    if (t >= when) { nx.done = true; m.touch(nx, nx.save ? 0.05 : e / (nx.skill !== 'rec' && !nx.save ? 0.35 : 1), nx.aim, false); }
  }

  // 상대가 때리려고 할 때 지키는 쪽의 생각
  function defend(m, t) {
    var a = m.atkInfo, b = m.blocker, i = b.info, n = m.aim[1 - t], tot = n.hard + n.deep + n.tip;
    b.bj = m.next.tc - J.rise + 0.13 + VB.gauss(m.r) * (0.15 - 0.018 * i.높이 - 0.006 * i.눈치) + ease(m, t) * 0.3 * (m.r() - 0.2);
    if (m.drill && m.drill.noBlock) b.bj = 99;
    if (m.r() < 0.06) b.bj = 99;
    if (m.pair) m.pair.bj = b.bj === 99 ? 99 : b.bj + VB.gauss(m.r) * 0.05; // 벽 세우기: 세터도 함께 뛰어요
    // 수비수는 상대가 자주 노린 곳으로 한 발 옮겨 있어요
    var d = m.p[t][3], g = d.info.눈치, x = 5.0;
    if (tot >= 3 && m.r() < 0.25 + 0.12 * g) { if (n.deep / tot > 0.45) x = 5.7; else if (n.tip / tot > 0.4) x = 3.2; else if (n.hard / tot > 0.55) x = 4.4; }
    a.cover = d; a.cx = x;
    if (!m.headless && !m.human) {
      if (x !== 5.0) m.emit('note', { kind: x > 5.5 ? 'coverBack' : x < 3.5 ? 'coverFront' : 'coverMid', team: t, p: d });
      else m.emit('note', { kind: 'toBlock', team: t, p: b });
    }
  }
  function block(m) {
    var a = m.atkInfo, b = m.blocker, nx = m.next; if (!a || !b || !nx || nx.skill !== 'atk') return;
    if (m.pair) up(m, m.pair);
    if (m.mine(b.t, 'block') && b === m.mes[b.t]) return; up(m, b);
  }
  function up(m, b) {
    if (b.jt < 0 && b.bj !== undefined && m.bt >= b.bj && Math.abs(b.x) < 1.6) { b.jt = 0; b.bj = 99; b.act = null; b.actT = 0; m.emit('jump', { p: b }); }
  }
  // 빈 곳 찾기: 눈치가 좋을수록 지키는 선수에게서 먼 곳을 골라요
  function gap(m, t, smart) {
    var best = 0, bz = 3, n = m.r() < smart ? 4 : 1;
    for (var k = 0; k < n; k++) { var z = 0.7 + m.r() * 5.1, d = 9; m.p[t].forEach(function (p) { if (!p.off && Math.abs(p.x) > 1.5) d = Math.min(d, Math.abs(p.z - z)); }); if (d > best) { best = d; bz = z; } }
    return bz;
  }
  // 떨어진 자리가 어디였나요: 뒤쪽, 앞쪽, 가운데. 가장 가까운 선수까지의 거리도 함께
  function hole(m, t, at) {
    var x = Math.abs(at.x), d = 99, who = null;
    m.p[t].forEach(function (p) { if (p.off) return; var q = Math.sqrt((p.x - at.x) * (p.x - at.x) + (p.z - at.z) * (p.z - at.z)); if (q < d) { d = q; who = p; } });
    return { where: x > 4.7 ? 'back' : x < 2.6 ? 'front' : 'mid', d: d, near: who };
  }
  function serve(m) {
    var s = m.server, i = s.info, q = m.drill && m.drill.perfect ? 1 : skill(m, s.t, 0.78, (i.힘 + 2 * i.눈치) / 3, C.STAT.wit), d = 4.7 + VB.gauss(m.r) * (0.35 + (1 - q) * 1.5);
    if (q > 0.85) d = 5.4 + m.r() * 0.7;
    if (m.r() < 0.035) d = m.r() < 0.5 ? 0.3 : 7.4;
    m.serveZ = m.drill && m.drill.perfect ? 3.2 : gap(m, 1 - s.t, 0.3 + 0.08 * i.눈치); m.serve(m.drill && m.drill.dist ? m.drill.dist() : d, q, false);
  }
  VB.Brain = { touch: touch, step: step, defend: defend, block: block, gap: gap, hole: hole, serve: serve };
})(this.VB = this.VB || {});
