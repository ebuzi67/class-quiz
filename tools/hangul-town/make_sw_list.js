// hangul-town/sw.js 의 파일 목록을 폴더에 있는 그대로 다시 써요. 사용법: node tools/hangul-town/make_sw_list.js
const fs = require("fs"), path = require("path"), app = path.join(__dirname, "../../hangul-town"), out = [];
(function walk(dir) { fs.readdirSync(path.join(app, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach((e) => { const p = path.posix.join(dir, e.name); if (e.isDirectory()) walk(p); else out.push(p); }); })("");
const files = ["./"].concat(out.filter((f) => !/^(sw\.js|README\.md|recorder\.html)$|\.txt$|^audio\/(?!list\.js)/.test(f)).map((f) => "./" + f));
const sw = path.join(app, "sw.js"), s = fs.readFileSync(sw, "utf8");
fs.writeFileSync(sw, s.replace(/\/\/ \[목록 시작\][\s\S]*?\/\/ \[목록 끝\]/, `// [목록 시작]\nconst FILES = [\n${files.map((f) => "  " + JSON.stringify(f)).join(",\n")}\n];\n// [목록 끝]`));
console.log(`파일 ${files.length}개, ${(files.slice(1).reduce((a, f) => a + fs.statSync(path.join(app, f)).size, 0) / 1048576).toFixed(1)}MB`);
