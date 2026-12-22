// audio/ 폴더에 넣은 녹음 파일을 찾아 audio/list.js 를 다시 써요. 사용법: node tools/hangul-town/link_audio.js
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../../hangul-town/audio"), map = {};
const H = require("../../hangul-town/js/hangul.js"), W = require("../../hangul-town/js/words.js"), known = new Set();
W.SHOPS.forEach((s) => s.stages.flat().forEach((x) => { known.add("word/" + x.art); if (x.hint) known.add("hint/" + x.art); }));
Object.values(W.PEOPLE).flat().forEach((p) => known.add("people/" + p.id)); Object.values(W.LINES).forEach((l) => known.add("common/" + l[0])); H.CHO.concat(H.JUNG).forEach((_, i) => known.add("jamo/" + i));
["word", "hint", "jamo", "common", "people"].forEach((d) => { if (fs.existsSync(path.join(dir, d))) fs.readdirSync(path.join(dir, d)).sort().forEach((f) => { const m = /^(.+)\.(wav|mp3|m4a|ogg)$/.exec(f); if (!m) return; const k = d + "/" + m[1]; if (known.has(k)) map[k] = d + "/" + f; else console.log("모르는 이름:", d + "/" + f); }); });
fs.writeFileSync(path.join(dir, "list.js"), "// 녹음 파일 목록. 녹음을 audio/ 폴더에 넣은 뒤 node tools/hangul-town/link_audio.js 를 돌리면 저절로 채워져요.\n// 여기에 없는 말은 태블릿의 읽어 주기로 읽어요.\nwindow.AUDIO_FILES = " + JSON.stringify(map, null, 2) + ";\n");
console.log(`녹음 ${Object.keys(map).length}개를 연결했어요. sw.js 의 CACHE 숫자도 하나 올려요.`);
