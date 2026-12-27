/* 연습 여섯 가지: 딱 맞게 누르면 거의 다 되고, 많이 어긋나면 안 되어야 해요. node tools/volleyball/drill_check.js */
const VB = require('./load.js')(['config', 'teams', 'ball', 'rules', 'match', 'brain', 'call', 'words', 'practice', 'parts', 'pose']), bot = require('./bot.js')(VB); const L = VB.Teams.league(1);
function play(skill, speed, o) {
  const d = new VB.Drill({ skill, speed, me: L[0].players[0], teams: [L[0], L[1]], seed: o.seed || 3 }), b = bot(Object.assign({ walk: speed !== 'slow', dist: () => d.tgt }, o)); d.total = o.n || 10; let n = 0; const T = {};
  while (!d.over && n++ < 200000) { d.step(b(d.m), d.m.sp.time / 60); d.m.takeEvents().forEach(e => d.event(e)); if (d.res && d.res.done && !d.res.k) { d.res.k = 1; T[d.res.text] = (T[d.res.text] || 0) + 1; } if (d.wait > 1.5) d.next(); }
  if (!d.over) throw Error('끝나지 않는 연습 ' + skill + ' ' + d.n); return { good: d.good, n: d.total, T, sec: n / 60 };
}
module.exports = { play, VB };
if (require.main === module) for (const sp of VB.CFG.SPEEDS) for (const s of VB.SKILLS) { const f = o => { const r = play(s, sp, Object.assign({ n: 60 }, o)); return r; }; const w = VB.CFG.SPEED[sp], ok = 0.24 * w.win * w.time; const a = f({}), e = f({ err: -ok * 1.5, jerr: -0.45, ssd: 0, dist: s === 'serve' ? () => 0.2 : undefined }), l = f({ err: ok * 1.5, jerr: 0.45, dist: s === 'serve' ? () => 7.6 : undefined }), h = f({ sd: 0.11, ssd: 0.9 }); console.log(sp.padEnd(7), s.padEnd(6), '딱', a.good, ' 일찍', e.good, ' 늦게', l.good, ' 아이 손(어긋남 0.11초)', h.good, '/60', a.sec / 60 > 0 ? (a.sec / 60).toFixed(1) + '초/번' : '', Object.keys(e.T).slice(0, 2).join(' | '), '||', Object.keys(l.T).slice(0, 2).join(' | '), a.good < 54 ? JSON.stringify(a.T) : ''); }
