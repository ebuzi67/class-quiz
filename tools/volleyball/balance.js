/* 컴퓨터끼리 많이 겨뤄 보고 한 판 길이와 공평함을 재요. node tools/volleyball/balance.js [판 수] */
const VB = require('./load.js')(['config', 'teams', 'ball', 'rules', 'match', 'brain', 'call']);
const N = +process.argv[2] || 600, C = VB.CFG;
function run(m, max) { let n = 0; const lim = (max || 40) * 60 * 60; while (m.phase !== 'end' && n++ < lim) m.step(); if (m.phase !== 'end') throw new Error('끝나지 않는 판 ' + m.seed + ' ' + m.score + ' ' + m.phase); return n * C.DT; }
module.exports = { run, VB };
if (require.main === module) {
  const st = {}, why = {}, mins = [], tch = []; let close = 0, first = 0, t0 = Date.now(); const pts = [];
  for (let i = 0; i < N; i++) {
    const L = VB.Teams.league(1000 + i), a = L[i % 4], b = L[(i + 1 + (i >> 2) % 3) % 4]; if (a === b) continue;
    const m = new VB.Match({ teams: [a, b], seed: i * 7 + 1, headless: true, serve: i & 1 }); const sec = run(m) / C.WATCH.time; mins.push(sec / 60);
    for (const [t, k] of [[a, 0], [b, 1]]) { const s = st[t.style] = st[t.style] || [0, 0]; s[1]++; if (m.winner === k) s[0]++; }
    if (m.winner === (i & 1)) first++; if (Math.abs(m.score[0] - m.score[1]) <= 3) close++; m.log.forEach(l => { why[l.why] = (why[l.why] || 0) + 1; tch.push(l.touches); }); pts.push(m.score[0] + m.score[1]);
  }
  mins.sort((a, b) => a - b); tch.sort((a, b) => a - b); const q = (a, k) => a[Math.floor(a.length * k)], W = Object.values(why).reduce((a, b) => a + b, 0);
  console.log('판', mins.length, '걸린 시간', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  console.log('한 판(분) 가운데', q(mins, .5).toFixed(1), '10%', q(mins, .1).toFixed(1), '90%', q(mins, .9).toFixed(1), '| 랠리 가운데', q(tch, .5), '90%', q(tch, .9));
  console.log('까닭', Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / W * 100).toFixed(0) + '%').join(', '));
  console.log('세 점 차 안', (close / mins.length * 100).toFixed(0) + '%', '먼저 서브 승률', (first / mins.length * 100).toFixed(0) + '%');
  console.log('성격별', Object.entries(st).map(([k, v]) => k + ' ' + (v[0] / v[1] * 100).toFixed(1) + '%').join(', '));
}
