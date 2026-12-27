/* 맞대결 시험: 늦게 가고, 들쭉날쭉하고, 차례가 바뀌는 인터넷을 흉내 내서 두 기기의 점수와 판정이 같은지 봐요.
   node tools/volleyball/duel_test.js [판 수] */
const load = require('./load.js'), F = ['config', 'names', 'teams', 'ball', 'rules', 'match', 'brain', 'call', 'pose', 'duel'], mkbot = require('./bot.js'), N = +process.argv[2] || 4; let bad = 0, good = 0;
const ok = (v, n) => { if (v) good++; else { bad++; console.log('✗', n); } };
// 기기마다 앱을 따로 불러요(전역이 섞이지 않게)
function pair(o) {
  let t = 0; const line = [], r = Math.random, dev = [0, 1].map(my => { const VB = load(F, { Map, Float64Array, Uint32Array, Array, Object }); VB.NICKS = ['번개손'];
    const P = [{ l: 3, k: 0, no: 7, look: 1, tn: '', pn: ['가나', '', '', ''], sk: o.sk[0] }, { l: 8, k: 2, no: 7, look: 2, tn: '우리 팀', pn: ['다라', '', '', ''], sk: o.sk[1] }].map(VB.Duel.clean);
    const d = new VB.Duel({ teams: P.map(VB.Duel.team), hu: P.map(p => p.sk), my, seed: o.seed, serve: o.seed & 1, speed: o.speed, goal: o.goal, keep: o.keep, now: () => t, send: m => { const late = o.lag + r() * o.jit + (r() < o.loss ? 2 * o.lag + 60 : 0); line.push({ at: t + late, to: 1 - my, m: JSON.parse(JSON.stringify(m)) }); } });
    return { VB, d, bot: mkbot(VB)({ sd: o.sd[my], ssd: 0.5, walk: true, seed: o.seed * 7 + my }), next: my * (o.start || 0), jumps: 0, ev: [], waits: 0, pop: 0, prev: null };
  });
  function run(ms, stop) {
    const end = t + ms; while (t < end && !(stop && stop())) {
      t += 1; for (let i = line.length - 1; i >= 0; i--) if (line[i].at <= t) { const q = line.splice(i, 1)[0]; if (!o.cut) dev[q.to].d.hear(q.m); }
      dev.forEach((D, my) => { if (t < D.next || D.off) return; D.next += 1000 / 60 * (o.clock ? o.clock[my] : 1); const w = D.d.tick(() => { const i = D.bot(D.d.m); D.last = i; return i; }); if (!w) D.waits++; D.d.takeEvents().forEach(e => D.ev.push(e.e.type + (e.e.p ? e.e.p.t + '' + e.e.p.i : ''))); const b = D.d.m.ball; if (D.prev && !b.held && !D.prev.held && D.d.m.phase === 'rally') D.pop = Math.max(D.pop, Math.hypot(b.x - D.prev.x, b.h - D.prev.h)); D.prev = { x: b.x, h: b.h, held: b.held }; });
    } return t;
  } return { dev, run, line };
}
const all = { serve: 1, rec: 1, set: 1, atk: 1, block: 1, dig: 1 }, NET = { 집: [4, 4, 0], 보통: [35, 25, 0.01], 느림: [90, 60, 0.03], 아주느림: [170, 120, 0.05] };
module.exports = { pair, all, NET };
if (require.main === module) {
for (const [nm, [lag, jit, loss]] of Object.entries(NET)) for (let g = 0; g < N; g++) {
  const speed = ['slow', 'normal', 'real'][g % 3], x = pair({ lag, jit, loss, seed: 11 + g * 13, speed, goal: g % 4 === 3 ? 25 : 11, sk: g % 2 ? [{ atk: 1 }, { atk: 1 }] : [all, all], sd: [0.09, 0.09], start: 300, clock: [1, g % 2 ? 1.0005 : 0.9995] }), [A, B] = x.dev.map(D => D.d);
  const T = x.run(5400000, () => A.over && B.over), a = A.c, b = B.c; ok(A.over && B.over, nm + ' 끝까지'); ok(a.score.join() === b.score.join() && a.winner === b.winner, nm + ' 점수 ' + a.score + ' / ' + b.score); ok(!A.bad && !B.bad, nm + ' 어긋남'); ok(JSON.stringify([a.log, a.stats, a.bests]) === JSON.stringify([b.log, b.stats, b.bests]), nm + ' 까닭과 기록');
  const st = [a.stats[0].atk, a.stats[1].atk], cnt = e => x.dev.map(D => D.ev.filter(v => v === e).length); ok(cnt('point').every(n => n === a.log.length), nm + ' 점수 소식 ' + cnt('point') + '/' + a.log.length); ok(cnt('end').every(n => n === 1), nm + ' 끝 소식');
  console.log(nm, speed, a.goal + '점', a.score.join(':'), (T / 60000).toFixed(1) + '분', '때리기', st.map(s => s[1] + '/' + s[0]).join(' '), '지연', A.rtt.toFixed(0) + 'ms', '멈칫', x.dev.map(D => (D.waits / D.d.n * 100).toFixed(1) + '%').join(' '), '공이 한 장면에 간 거리', x.dev.map(D => D.pop.toFixed(2)).join(' '));
}
console.log(`확인 ${good}개, 문제 ${bad}개`); process.exitCode = bad ? 1 : 0;
}
