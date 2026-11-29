// 역사 탐험대 콘텐츠 검사
// 실행: node tools/history/check_data.js
// 시대별 문항 수, 그림 연결, 인물 연결, 문항 형식을 확인해요. 문제가 있으면 ✗로 알려 줘요.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const APP = path.resolve(__dirname, "../../history");
const ctx = { window: {}, console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
const run = (f) => vm.runInContext(fs.readFileSync(path.join(APP, f), "utf8"), ctx, { filename: f });
run("data/core.js");
ctx.HISTORY = ctx.window.HISTORY;
fs.readdirSync(path.join(APP, "data/eras")).sort().forEach((f) => run("data/eras/" + f));
run("art.js");
run("config.js");
const ERAS = ctx.window.HISTORY.eras;
const ART = ctx.window.ART;
const CFG = ctx.window.APP_CONFIG;

let problems = 0;
const bad = (msg) => { problems++; console.log("  ✗ " + msg); };
const allPeople = {};
ERAS.forEach((e) => (e.people || []).forEach((p) => { allPeople[p.id] = p; }));
const allArts = {};
ERAS.forEach((e) => (e.artifacts || []).forEach((a) => { allArts[a.id] = a; }));

console.log("시대 | 이야기 | 유물 | 인물 | 퀴즈 (유형별)");
ERAS.forEach((e) => {
  const types = {};
  e.quiz.forEach((q) => { types[q.type] = (types[q.type] || 0) + 1; });
  console.log(`${e.no}. ${e.name} | ${e.story.length}장면 | ${e.artifacts.length}개 | ${e.people.length}명 | ${e.quiz.length}문항 ${JSON.stringify(types)}`);
  if (e.story.length < 3 || e.story.length > 4) bad(`${e.name}: 이야기는 3~4장면`);
  e.story.forEach((s, i) => { if (s.text.length < 3 || s.text.length > 4) bad(`${e.name} 이야기 ${i + 1}: 문장 3~4개 (${s.text.length})`); (s.art.items || []).forEach((id) => { if (!ART.has(id)) bad(`장면 그림 없음 ${id}`); }); (s.art.people || []).forEach((l) => { if (!ART.looks.includes(l)) bad(`사람 모양 없음 ${l}`); }); });
  if (e.artifacts.length < 4) bad(`${e.name}: 유물 4개 이상 필요`);
  if (e.quiz.length < 12) bad(`${e.name}: 퀴즈 12문항 이상 필요`);
  if (e.people.length < 3 || e.people.length > 4) bad(`${e.name}: 인물 3~4명`);
  if (!ART.has(e.cover)) bad(`${e.name}: 표지 그림 없음 ${e.cover}`);
  e.artifacts.forEach((a) => {
    if (!ART.has(a.id)) bad(`유물 그림 없음 ${a.id}`);
    ["name", "when", "use", "life", "cat"].forEach((k) => { if (!a[k]) bad(`${a.id}: ${k} 없음`); });
    if (!a.inquiry || a.inquiry.choices.length < 2 || !a.inquiry.why) bad(`${a.id}: 탐구 질문 형식`);
  });
  e.people.forEach((p) => {
    if (!ART.looks.includes(p.look)) bad(`${p.id}: 사람 모양 없음 ${p.look}`);
    if (p.artifact && !allArts[p.artifact]) bad(`${p.id}: 관련 유물 없음 ${p.artifact}`);
    if (!e.quiz.some((q) => q.person === p.id)) bad(`${p.id}: 이 인물을 모을 수 있는 문항이 없음`);
  });
  e.quiz.forEach((q, i) => {
    const where = `${e.name} ${i + 1}번`;
    if (!q.q || !q.why || !q.wrong) bad(`${where}: 문제/정답 이유/오답 풀이 중 빠진 것`);
    if (q.person && !allPeople[q.person]) bad(`${where}: 인물 없음 ${q.person}`);
    if (["mc", "pic", "picpick"].includes(q.type) && (!q.choices || q.choices.length < 3)) bad(`${where}: 보기 3개 이상`);
    if (q.choices && new Set(q.choices).size !== q.choices.length) bad(`${where}: 같은 보기가 있음`);
    if (q.type === "pic" && !ART.has(q.art)) bad(`${where}: 그림 없음 ${q.art}`);
    if (q.type === "picpick") q.choices.forEach((id) => { if (!ART.has(id) || !allArts[id]) bad(`${where}: 유물 그림 없음 ${id}`); });
    if (q.type === "ox" && typeof q.answer !== "boolean") bad(`${where}: answer는 true/false`);
    if (q.type === "order" && (!q.items || q.items.length < 3)) bad(`${where}: 순서 항목 3개 이상`);
    if (q.type === "match" && (!q.pairs || q.pairs.length < 3 || q.pairs.length > 5)) bad(`${where}: 짝 3~5쌍`);
    if (!["mc", "ox", "order", "match", "pic", "picpick"].includes(q.type)) bad(`${where}: 알 수 없는 유형 ${q.type}`);
  });
  (e.events || []).forEach((ev) => { if (typeof ev.sort !== "number") bad(`${e.name} 사건 sort 숫자 아님`); });
});
const ids = new Set(ERAS.map((e) => e.id));
(CFG.units || []).forEach((u) => u.lessons.forEach((l) => l.eras.forEach((id) => { if (!ids.has(id)) bad(`config.js 단원 연결: 없는 시대 ${id}`); })));
const sorts = ERAS.flatMap((e) => e.events.map((ev) => ev.sort));
if (new Set(sorts).size !== sorts.length) bad("연표 사건 sort 값이 겹침 (순서 게임에서 헷갈려요)");
const total = ERAS.reduce((s, e) => s + e.quiz.length, 0);
console.log(`\n전체: 시대 ${ERAS.length}개, 퀴즈 ${total}문항, 유물 ${Object.keys(allArts).length}개, 인물 ${Object.keys(allPeople).length}명`);
console.log(problems ? `\n문제 ${problems}개를 찾았어요.` : "\n✓ 문제 없음");
process.exit(problems ? 1 : 0);
