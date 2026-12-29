// newyear-village/sw.js 의 파일 목록을 폴더에 있는 그대로 다시 써요. 사용법: node tools/newyear-village/make_sw_list.js
const fs = require("fs"), path = require("path"), app = path.join(__dirname, "../../newyear-village"), out = [];
(function walk(dir) { fs.readdirSync(path.join(app, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach((e) => { const p = path.posix.join(dir, e.name); if (e.isDirectory()) walk(p); else out.push(p); }); })("");
const files = ["./"].concat(out.filter((f) => !/^(sw\.js|README\.md|database\.rules\.json)$|\.txt$|LICENSE$/.test(f)).map((f) => "./" + f));
const sw = path.join(app, "sw.js"), s = fs.readFileSync(sw, "utf8");
fs.writeFileSync(sw, s.replace(/\/\/ \[목록 시작\][\s\S]*?\/\/ \[목록 끝\]/, `// [목록 시작]\nconst FILES = [\n${files.map((f) => "  " + JSON.stringify(f)).join(",\n")}\n];\n// [목록 끝]`));
console.log(`파일 ${files.length}개, ${(files.slice(1).reduce((a, f) => a + fs.statSync(path.join(app, f)).size, 0) / 1048576).toFixed(1)}MB`);
// 그림과 글꼴은 기기에 저장해 둔 것을 먼저 써요. 한 번 내보낸 이름은 내용을 바꾸면 안 되니, 이름마다 내용 표시를 적어 두고 files_test.js가 견줘요
const memo = path.join(__dirname, "stills.json"), old = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, "utf8")) : {}, hash = (f) => require("crypto").createHash("sha256").update(fs.readFileSync(path.join(app, f))).digest("hex").slice(0, 12);
files.filter((f) => /\.(webp|png|woff2)$/.test(f)).forEach((f) => { const k = f.slice(2), h = hash(k); if (!old[k]) old[k] = h; else if (old[k] !== h) console.log("내용이 바뀐 그림이에요. 새 이름을 붙여 주세요: " + k); });
fs.writeFileSync(memo, JSON.stringify(old, Object.keys(old).sort(), 0).replace(/,/g, ",\n") + "\n");
