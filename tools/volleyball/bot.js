/* 아이 대신 누르는 손. 시험할 때만 써요. err: 얼마나 어긋나게 누를지(초). sd: 손이 흔들리는 만큼(진짜 초), jerr: 점프가 어긋난 만큼 */
module.exports = function (VB) {
  const C = VB.CFG, J = C.JUMP;
  return function bot(o) {
    o = o || {}; let cur = null, e = 0, j = 0, pw = 0, tgt = 0; const g = () => VB.gauss(r), r = VB.rng(o.seed || 5), draw = k => { e = (o.err || 0) + g() * (o.sd || 0) * k; j = (o.jerr || 0) + g() * (o.jsd != null ? o.jsd : o.sd || 0) * k; };
    return function (m) {
      const i = { left: false, right: false, jump: false, ballPress: false, ballHeld: false, aim: o.aim || 'hard' }, nx = m.next, me = m.me;
      if (m.phase === 'serve' && m.server && m.mine(m.sv.team, 'serve')) { if (cur !== 's') { cur = 's'; tgt = (o.dist ? o.dist(m) : 4.6) + g() * (o.ssd || 0); pw = 0; } if (m.power < 0) { if (!pw && m.pt > 0.8) { i.ballPress = i.ballHeld = true; pw = 1; } } else i.ballHeld = VB.Match.serveX(m.power) < tgt; return i; }
      if (m.phase !== 'rally') { cur = null; return i; }
      if (nx && nx.human && !nx.done) {
        if (cur !== nx) { cur = nx; draw(m.sp.time); nx.jd = nx.bd = false; }
        const x = m.standX(nx.c, nx.skill, nx.team), d = x - me.x; if (o.walk && me.jt < 0 && Math.abs(d) > 0.3 && !(nx.skill === 'atk' && m.bt < nx.tc - 1)) { if (d > 0) i.right = true; else i.left = true; }
        if (nx.skill === 'atk' && !o.nojump && !nx.jd && m.bt >= nx.tc - 0.38 + j) { i.jump = true; nx.jd = true; }
        if (!nx.bd && m.bt >= nx.tc + e) { i.ballPress = i.ballHeld = true; nx.bd = true; }
      } else if (m.mine(0, 'block') && m.atkInfo && m.atkInfo.team === 1 && nx && nx.skill === 'atk' && me === m.blocker) {
        if (cur !== nx) { cur = nx; draw(m.sp.time); nx.jd = false; } const d = -0.6 - me.x; if (o.walk && me.jt < 0 && Math.abs(d) > 0.3) { if (d > 0) i.right = true; else i.left = true; }
        if (!nx.jd && !o.nojump && m.bt >= nx.tc - 0.27 + j) { i.jump = true; nx.jd = true; }
      }
      return i;
    };
  };
};
