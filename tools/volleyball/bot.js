/* 아이 대신 누르는 손. 시험할 때만 써요. err: 얼마나 어긋나게 누를지(초). sd: 손이 흔들리는 만큼(진짜 초), jerr: 점프가 어긋난 만큼 */
// 맞대결에서는 엔진이 장면마다 새로 베껴지므로, 같은 공인지는 때와 자리로 알아봐요
const id = n => n.tc + ' ' + n.c.x + ' ' + n.c.z;
module.exports = function (VB) {
  const C = VB.CFG, J = C.JUMP;
  return function bot(o) {
    o = o || {}; let cur = null, jd = false, bd = false, e = 0, j = 0, pw = 0, tgt = 0; const g = () => VB.gauss(r), r = VB.rng(o.seed || 5), draw = k => { e = (o.err || 0) + g() * (o.sd || 0) * k; j = (o.jerr || 0) + g() * (o.jsd != null ? o.jsd : o.sd || 0) * k; };
    return function (m) {
      const i = { left: false, right: false, jump: false, ballPress: false, ballHeld: false, aim: o.aim || 'hard' }, nx = m.next, me = m.me;
      if (m.phase === 'serve' && m.server && m.sv.team === m.my && m.mine(m.my, 'serve')) { if (cur !== 's') { cur = 's'; tgt = (o.dist ? o.dist(m) : 4.6) + g() * (o.ssd || 0); pw = 0; } if (m.power < 0) { if (!pw && m.pt > 0.8) { i.ballPress = i.ballHeld = true; pw = 1; } } else i.ballHeld = VB.Match.serveX(m.power) < tgt; return i; }
      if (m.phase !== 'rally') { cur = null; return i; }
      if (nx && nx.human && nx.team === m.my && !nx.done) {
        if (cur !== id(nx)) { cur = id(nx); draw(m.sp.time); jd = bd = false; }
        const x = m.standX(nx.c, nx.skill, nx.team), d = x - me.x; if (o.walk && me.jt < 0 && Math.abs(d) > 0.3 && !(nx.skill === 'atk' && m.bt < nx.tc - 1)) { if (d > 0) i.right = true; else i.left = true; }
        if (nx.skill === 'atk' && !o.nojump && !jd && m.bt >= nx.tc - 0.38 + j) { i.jump = true; jd = true; }
        if (!bd && m.bt >= nx.tc + e) { i.ballPress = i.ballHeld = true; bd = true; }
      } else if (m.mine(m.my, 'block') && m.atkInfo && m.atkInfo.team !== m.my && nx && nx.skill === 'atk' && me === m.blocker) {
        if (cur !== id(nx)) { cur = id(nx); draw(m.sp.time); jd = false; } const d = (m.my ? 0.6 : -0.6) - me.x; if (o.walk && me.jt < 0 && Math.abs(d) > 0.3) { if (d > 0) i.right = true; else i.left = true; }
        if (!jd && !o.nojump && m.bt >= nx.tc - 0.27 + j) { i.jump = true; jd = true; }
      }
      return i;
    };
  };
};
