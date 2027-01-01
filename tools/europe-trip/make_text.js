// 나라마다의 이야기와 퀴즈 만들기: node tools/europe-trip/make_text.js
// 지금 있는 유럽 탐방 앱(europe/*/js/data.js)의 글을 그대로 가져오고, plan.json의 fix에 적은 곳만 고쳐요. 노르웨이와 덴마크(app이 new:로 시작)는 new_countries.js 에 새로 쓴 글이에요.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..'), plan = JSON.parse(fs.readFileSync(path.join(__dirname, 'plan.json'), 'utf8'));
const old = {}, load = (c) => (old[c] ||= c.startsWith('new:') ? require('./new_countries.js')[c.slice(4)].STOPS : vm.runInNewContext(fs.readFileSync(`${R}/europe/${c}/js/data.js`, 'utf8') + ';({ STOPS })', { window: {} }).STOPS); let bad = 0; const no = (s) => { bad++; console.log('✗', s); };
for (const [id, land] of Object.entries(plan.lands)) {
  const places = land.places.map(({ app, ko, spots, say, who }) => {
    const s = load(app).find((x) => x.ko === ko); if (!s) { no('없는 장소 ' + ko); return null; } const facts = [...s.facts]; let quiz = s.quizzes.map((q) => ({ ...q, choices: [...q.choices] }));
    for (const f of plan.fix.filter((f) => f.ko === ko)) { const sub = (t) => t.split(f.from).join(f.to); let n = 0; facts.forEach((t, i) => { if (t.includes(f.from)) { n++; facts[i] = sub(t); } }); quiz = quiz.map((q) => { const a = JSON.stringify(q), b = sub(a); if (a !== b) n++; return JSON.parse(b); }); if (!n) no('고칠 곳 없음 ' + ko + ' ' + f.from); }
    if (spots.length !== 3 || facts.length !== 3 || quiz.length !== 5) no(ko + ' 수가 달라요'); for (const q of quiz) if (q.choices.length !== 3 || !(q.answer in q.choices) || new Set(q.choices).size !== 3 || !q.why) no(ko + ' ' + q.q);
    const p = { en: s.phrase.no || s.phrase.da, ...s.phrase }; if (!p.say && !say) no('한글 발음 없음 ' + ko);
    return { name: ko, spots: spots.map((n, i) => [n, facts[i]]), hello: [who, p.en, p.say || say, p.ko], quiz: quiz.map((q) => [q.q, q.choices, q.answer, q.why]) };
  });
  const out = '// tools/europe-trip/make_text.js 가 만들어요. 직접 고치지 않아요.\nTEXT.' + id + ' = ' + JSON.stringify({ places }, null, 1) + ';\n'; fs.writeFileSync(`${R}/europe/trip/land/${id}-text.js`, out); console.log(id, places.length, Math.round(out.length / 1024) + 'KB');
}
process.exit(bad ? 1 : 0);
