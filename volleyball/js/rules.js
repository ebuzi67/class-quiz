/* 배구 규칙. 화면이나 선수와 상관없이 숫자만 보고 판정해요. 괄호 안은 국제배구연맹 규칙 번호예요. */
(function (VB) {
  'use strict';
  var C = VB.CFG;
  // 몇 점 경기인가요? 11점(짧은 경기)과 25점(실제 배구의 한 세트)만 있어요.
  function goal(n) { return n === 25 ? 25 : 11; }
  // 경기가 끝났나요? 11점이나 25점 이상이면서 2점 앞서면 끝(6.2).
  // 11점 경기는 14 대 14에서 15점을 먼저 딴 팀이 이겨요. 25점 경기는 실제 규칙대로 2점 차가 날 때까지 해요.
  function winner(s, g) {
    var hi = Math.max(s[0], s[1]), lead = Math.abs(s[0] - s[1]), G = C.GOAL[goal(g)];
    if ((hi >= G.at && lead >= C.LEAD) || (hi >= G.cap && lead > 0)) return s[0] > s[1] ? 0 : 1;
    return -1;
  }
  // 한 점만 더 따면 이기나요?
  function matchPoint(s, t, g) { var n = [s[0], s[1]]; n[t]++; return winner(s, g) < 0 && winner(n, g) === t; }
  // 선에 조금이라도 닿으면 들어온 공이에요 (8.3)
  function isIn(x, z) { var r = C.BALL; return Math.abs(x) <= C.COURT + r && z >= -r && z <= C.DEPTH + r; }
  function sideOf(x) { return x < 0 ? 0 : 1; }
  // 바닥에 떨어진 공: 누구 점수인가요?
  function landing(x, z, lastTeam) {
    if (isIn(x, z)) { var own = sideOf(x); return { win: 1 - own, inn: true }; }
    return { win: 1 - lastTeam, inn: false };
  }
  // 세 번 안에 넘겨야 해요. 막기는 세지 않아요 (9.1, 14.4.1)
  function tooMany(touches) { return touches > 3; }
  // 한 사람이 이어서 두 번 치면 안 돼요 (9.1.1). 막은 사람은 바로 다시 쳐도 돼요 (14.4.2)
  function canTouch(p, last) { return !(last && last.p === p && last.skill !== 'block'); }
  // 상대 서브는 막을 수 없어요 (14.5)
  function canBlock(lastSkill) { return lastSkill !== 'serve'; }
  // 이긴 팀이 다음 서브를 넣어요 (6.1.3). 서브권을 새로 얻으면 넣는 사람이 바뀌어요.
  function nextServe(sv, win) {
    var o = { team: win, idx: [sv.idx[0], sv.idx[1]] };
    if (win !== sv.team) o.idx[win] = (o.idx[win] + 1) % 4;
    return o;
  }
  VB.Rules = { goal: goal, winner: winner, matchPoint: matchPoint, isIn: isIn, sideOf: sideOf, landing: landing, tooMany: tooMany, canTouch: canTouch, canBlock: canBlock, nextServe: nextServe };
})(this.VB = this.VB || {});
