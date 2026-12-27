/* 작전 셋이 고른지 재요. node tools/volleyball/tactic_check.js [판 수] [ai|kid] [작전 번호]
   ai: 컴퓨터끼리. 한 팀만 처음부터 끝까지 그 작전으로 해요(0은 작전 없음).
   kid: 아이가 뛴다고 치고, 쉬는 때마다 늘 그 작전을 골라요(0은 감독님께 맡김). 상대는 자기 감독님 생각대로 해요. */
const { run, VB } = require('./balance.js'), mkbot = require('./bot.js')(VB), C = VB.CFG, N = +process.argv[2] || 400, how = process.argv[3] || 'ai', only = process.argv[4], NM = ['없음/맡김', '뒤', '앞', '벽'], plans = VB.Match.prototype.plans;
for (const a of only ? [+only] : [0, 1, 2, 3]) for (const [nm, sk, speed, sd] of how === 'ai' ? [['', 0, 0, 0]] : [['때리기만 천천히', { atk: 1 }, 'slow', 0.12], ['때리기만 보통', { atk: 1 }, 'normal', 0.09], ['모두 보통', { serve: 1, rec: 1, set: 1, atk: 1, block: 1, dig: 1 }, 'normal', 0.08]]) {
  let w = 0, d = 0, n = 0, kind = {}, ok = 0, rests = 0;
  VB.Match.prototype.plans = how === 'ai' ? function () { } : function () { rests++; if (a) { this.tac[0] = a; this.picked[0] = true; } plans.call(this); kind[this.tac[0]] = (kind[this.tac[0]] || 0) + 1; };
  for (let i = 0; i < N; i++) {
    const L = VB.Teams.league(3000 + i), A = L[i % 4], B = L[(i + 1 + (i >> 3) % 3) % 4], o = how === 'ai' && i & 2 ? 1 : 0; let m;
    if (how === 'ai') { m = new VB.Match({ teams: o ? [B, A] : [A, B], seed: i * 7 + 5, headless: true, serve: i & 1, tac: o ? [0, a] : [a, 0] }); run(m); }
    else { m = new VB.Match({ teams: [A, B], seed: i * 11 + 3, human: { skills: sk, speed }, serve: i & 1, headless: true, goal: 25 }); const b = mkbot({ sd, ssd: 0.5, walk: speed !== 'slow', seed: i + 1 }), dt = m.sp.time / 60; let k = 0; while (m.phase !== 'end' && k++ < 400000) m.step(b(m), dt); if (m.phase !== 'end') throw Error('끝나지 않아요'); }
    n++; if (m.winner === o) w++; d += m.score[o] - m.score[1 - o]; ok += m.tacN[o];
  }
  console.log(how, NM[a], nm, '이김', (w / n * 100).toFixed(1) + '%', '점수 차', (d / n).toFixed(2), '작전 성공', (ok / n).toFixed(1) + '번', how === 'kid' && !a ? '감독님이 고른 작전 ' + JSON.stringify(kind) : '');
}
