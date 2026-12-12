// 한자 데이터 JSON → 더블클릭으로도 열리는 .js 파일 만들기
//
// 쓰는 법 (class-quiz 폴더에서):  node tools/hanja/make_data_js.js
//
// hanja/data/hanja-8.json 을 고친 뒤에는 꼭 이 명령을 다시 돌려요.
// 그러면 빠진 칸이 없는지 검사하고 hanja/data/hanja-8.js 를 새로 만들어요.
// (브라우저는 파일을 더블클릭해서 열면 JSON을 못 읽게 막아서 .js 복사본이 필요해요.)

const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "..", "hanja", "data");
const SETS = [{ file: "hanja-8", level: 8, count: 50, global: "HANJA_8" }];

const TYPES = ["pictograph", "indicative", "compound", "phonetic", "borrowed"];
const GROUPS = ["숫자", "자연", "사람", "크기·방향", "생활·나라"];

let problems = 0;
function bad(msg) { console.error("  ✗ " + msg); problems++; }

for (const set of SETS) {
  const jsonPath = path.join(DATA, set.file + ".json");
  let list;
  try {
    list = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  } catch (e) {
    console.error(`${set.file}.json 을 읽지 못했어요. 쉼표나 따옴표가 빠졌는지 봐 주세요.\n  ${e.message}`);
    process.exit(1);
  }
  console.log(`${set.file}.json 검사 중…`);
  if (!Array.isArray(list)) { bad("맨 바깥이 [ ] 배열이 아니에요."); continue; }
  if (list.length !== set.count) bad(`글자가 ${set.count}개여야 하는데 ${list.length}개예요.`);

  const seenId = new Set(), seenChar = new Set();
  list.forEach((h, i) => {
    const at = `${i + 1}번째(${h && h.char || "?"})`;
    for (const k of ["id", "char", "hun", "eum", "meaning", "group", "story", "svg"])
      if (typeof h[k] !== "string" || !h[k].trim()) bad(`${at}: "${k}" 칸이 비었어요.`);
    if (h.level !== set.level) bad(`${at}: "level"은 ${set.level}이어야 해요.`);
    if (!Number.isInteger(h.strokes) || h.strokes < 1) bad(`${at}: "strokes"(획수)는 1 이상의 숫자여야 해요.`);
    if (!TYPES.includes(h.type)) bad(`${at}: "type"은 ${TYPES.join(", ")} 중 하나여야 해요.`);
    if (!GROUPS.includes(h.group)) bad(`${at}: "group"은 ${GROUPS.join(", ")} 중 하나여야 해요.`);
    const ex = h.example || {};
    for (const k of ["word", "reading", "meaning"])
      if (typeof ex[k] !== "string" || !ex[k].trim()) bad(`${at}: "example"의 "${k}" 칸이 비었어요.`);
    if (seenId.has(h.id)) bad(`${at}: id "${h.id}"가 겹쳐요.`);
    if (seenChar.has(h.char)) bad(`${at}: 글자 "${h.char}"가 두 번 나와요.`);
    seenId.add(h.id); seenChar.add(h.char);
    if (/<script|on\w+=/i.test(h.svg || "")) bad(`${at}: 그림(svg)에 넣으면 안 되는 내용이 있어요.`);
  });

  if (problems) continue;
  const js =
    "// 이 파일은 자동으로 만들어져요. 직접 고치지 마세요.\n" +
    `// ${set.file}.json 을 고친 뒤 class-quiz 폴더에서: node tools/hanja/make_data_js.js\n` +
    `window.${set.global} = ${JSON.stringify(list, null, 1)};\n`;
  fs.writeFileSync(path.join(DATA, set.file + ".js"), js);
  console.log(`  ✓ ${list.length}자 확인, ${set.file}.js 를 새로 만들었어요.`);
}

if (problems) {
  console.error(`\n고칠 곳이 ${problems}군데 있어요. .js 파일은 만들지 않았어요.`);
  process.exit(1);
}
