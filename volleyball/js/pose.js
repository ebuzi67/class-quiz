/* 관절 인형의 자세. 각도는 0이 아래, 90이 앞, 180이 위예요.
   차례: 몸통, 머리, 먼 팔(위, 아래), 가까운 팔(위, 아래), 먼 다리(위, 아래), 가까운 다리(위, 아래), 먼 발, 가까운 발 */
(function (VB) {
  'use strict';
  var A = {
    stand:  [3, 0, 10, 24, -8, 12, 6, 0, -5, -3, 0, 0],
    sad:    [16, 18, 6, 10, -2, 6, 8, -4, -5, -8, 0, 0],
    ready:  [24, -12, 34, 82, 26, 78, 48, -14, 20, -40, 0, 6],
    hold:   [6, 2, 40, 88, 30, 84, 10, -2, -8, -8, 0, 0],
    back:   [20, -8, -52, -30, -60, -36, 42, -26, -8, -50, 0, 14],
    bump:   [27, -16, 62, 66, 58, 65, 54, -12, 24, -40, 0, 4],
    bumpUp: [18, -20, 84, 88, 80, 87, 34, -8, 10, -22, 0, 4],
    dig:    [44, -34, 62, 68, 57, 66, 80, -8, 16, -76, 0, 26],
    set:    [2, -24, 122, 172, 114, 166, 26, -14, 4, -22, 0, 6],
    setUp:  [0, -20, 150, 172, 146, 170, 10, -6, -4, -12, 0, 6],
    windup: [-14, -4, 126, 150, 224, 118, 14, -52, -20, -84, 26, 44],
    spike:  [14, -12, 44, 22, 158, 160, 20, -28, -14, -60, 22, 36],
    follow: [24, -6, 20, 12, 62, 50, 22, -20, -10, -46, 14, 26],
    block:  [2, -20, 164, 172, 170, 175, 6, -8, -6, -20, 30, 32],
    cheer:  [0, -10, 146, 166, 214, 192, 10, 2, -12, -4, 0, 0],
    cheer2: [-3, -12, 164, 176, 196, 184, 14, -10, -10, -22, 8, 12],
    // 쉬는 시간
    drink:  [-6, -16, 8, 26, 74, 166, 6, 0, -5, -3, 0, 0],
    wipe:   [8, 6, 8, 22, 88, 160, 6, 0, -5, -3, 0, 0],
    listen: [8, -4, 14, 34, -10, 16, 8, -2, -5, -8, 0, 0],
    sit:    [8, -2, 30, 58, 12, 52, 84, 2, 80, -4, 0, 0],
    sitDrink: [2, -14, 30, 72, 74, 166, 84, 2, 80, -4, 0, 0],
    hands:  [16, -10, 78, 96, 74, 92, 12, -6, -6, -14, 0, 2],
    serve:  [-5, -14, 108, 124, 216, 138, 22, 4, -14, -12, 0, 8]
  };
  var HIT = { windup: 1, spike: 1, serve: 1, follow: 1 };
  var RATE = { spike: 34, follow: 16, windup: 20, serve: 14, bump: 22, bumpUp: 24, dig: 24, set: 20, setUp: 26, block: 22, cheer: 10, cheer2: 10, back: 16 };
  var JAPEX = VB.CFG.JUMP.rise;

  function want(m, p) {
    var nx = m.next, sp = Math.sqrt(p.vx * p.vx + p.vz * p.vz), left;
    if (p.demo) return p.demo;
    if (m.phase === 'point' || m.phase === 'end') {
      if (p.actT > 0 && p.act) return p.act;
      if (p.mood > 0) return m.pt < p.wait * 0.6 ? 'ready' : Math.sin(m.pt * 7 + p.i) > 0 ? 'cheer' : 'cheer2';
      return m.pt > 0.5 ? 'sad' : 'stand';
    }
    if (p.actT > 0 && p.act) {
      if (p.act === 'spike') return p.actT > 0.2 ? 'spike' : 'follow';
      if (p.act === 'bump') return p.actT > 0.24 ? 'bumpUp' : 'bump';
      if (p.act === 'set') return p.actT > 0.18 ? 'setUp' : 'set';
      return p.act;
    }
    if (m.ball.held === p) return m.power >= 0 ? 'serve' : sp > 1 ? 'run' : 'hold';
    if (nx && nx.p === p && !nx.done && !nx.leave) {
      left = nx.tc - m.bt;
      if (p.jt >= 0) return nx.key === 'atk' ? 'windup' : 'set';
      if ((nx.skill === 'rec' || nx.save) && left < 0.34) return 'bump';
      if (nx.skill === 'dig' && left < 0.3) return 'dig';
      if ((nx.skill === 'set' || nx.skill === 'over') && left < 0.42) return 'set';
      if (nx.skill === 'atk' && left < 0.62 && left > 0.2 && sp > 0.8) return 'back';
    }
    if (p.jt >= 0) return m.atkInfo && m.atkInfo.team !== p.t || p.jt > JAPEX && Math.abs(p.x) < 1.2 && m.last && m.last.team !== p.t ? 'block' : 'windup';
    if (sp > 0.9) return 'run';
    return m.phase === 'rally' || p.t !== m.sv.team ? 'ready' : 'stand';
  }
  function step(m, p, dt) {
    var a = p.a || (p.a = A.stand.slice()), n = want(m, p), g, k = 1 - Math.exp(-dt * (RATE[n] || 13)), i;
    if (n === 'run') {
      var w = p.run * 2.5, s = Math.sin(w), c = Math.cos(w), fw = p.vx * p.face >= -0.4 ? 1 : -0.7;
      g = [16 * fw, -6, -40 * s, 40 - 30 * s, 40 * s, 40 + 30 * s, 46 * s * fw + 8, 46 * s * fw + 8 - 34 - 34 * c, -46 * s * fw + 8, -46 * s * fw + 8 - 34 + 34 * c, 6, 6]; k = 1 - Math.exp(-dt * 22);
    } else g = A[n];
    var swap = HIT[n] && ((p.info.left ? 1 : 0) ^ (p.face < 0 ? 1 : 0)); // 오른손잡이인지, 어느 쪽을 보는지에 따라 치는 팔이 달라요
    for (i = 0; i < 12; i++) {
      var t = g[swap && i > 1 && i < 6 ? (i < 4 ? i + 2 : i - 2) : i];
      if (n === 'ready' && (i === 0 || i === 6 || i === 8)) t += Math.sin(m.time * 5 + p.i * 1.7) * 3;
      if (n === 'stand' && i === 0) t += Math.sin(m.time * 2.2 + p.i) * 1.2;
      a[i] += (t - a[i]) * k;
    }
    p.pose = n;
  }
  VB.Pose = { A: A, step: step, want: want, FIST: { bump: 1, bumpUp: 1, dig: 1 } };
})(this.VB = this.VB || {});
