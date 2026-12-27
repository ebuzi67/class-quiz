/* 아이가 뛴다고 치고 많이 겨뤄 봐요. node tools/volleyball/human_check.js [판 수] [빠르기] */
const VB = require('./load.js')(['config', 'teams', 'ball', 'rules', 'match', 'brain', 'call']), bot = require('./bot.js')(VB); const N = +process.argv[2] || 40, only = process.argv[3];
const all = {}; VB.SKILLS.forEach(s => all[s] = 1);
for (const speed of only ? [only] : VB.CFG.SPEEDS) for (const [nm, sk] of [['때리기만', { atk: 1 }], ['모두', all]]) for (const [h, sd] of [['처음', 0.16], ['보통', 0.1], ['잘함', 0.05]]) {
  let w = 0, sec = 0, pts = 0, st = {}, mx = 0;
  for (let i = 0; i < N; i++) { const L = VB.Teams.league(500 + i), m = new VB.Match({ teams: [L[0], L[1 + i % 3]], seed: i * 11 + 3, human: { skills: sk, speed }, serve: i & 1, headless: true }), b = bot({ sd, ssd: sd * 6, walk: speed !== 'slow', seed: i + 1 }), dt = m.sp.time / 60; let n = 0; while (m.phase !== 'end' && n++ < 150000) m.step(b(m), dt); if (m.phase !== 'end') throw Error('끝나지 않아요 ' + speed + nm + i + m.score); if (m.winner === 0) w++; sec += n / 60; mx = Math.max(mx, n / 60); for (const k in m.stat) { st[k] = st[k] || [0, 0]; st[k][0] += m.stat[k][0]; st[k][1] += m.stat[k][1]; } }
  console.log(speed.padEnd(6), nm, h, '이김', (w / N * 100).toFixed(0) + '%', '한 판', (sec / N / 60).toFixed(1) + '분', '가장 긴 판', (mx / 60).toFixed(1), Object.entries(st).filter(e => e[1][0]).map(([k, v]) => k + ' ' + (v[0] / N).toFixed(0) + '번 ' + (v[1] / v[0] * 100).toFixed(0) + '%').join(', '));
}
