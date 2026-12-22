// 낱말 규칙 검사: node tools/hangul-town/check_words.js
const H = require("../../hangul-town/js/hangul.js");
const { SHOPS } = require("../../hangul-town/js/words.js");
const fs = require("fs"), path = require("path");
const BASIC = new Set([..."ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ"]);
const DOUBLE = new Set([..."ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ"]);
const NO_ART = process.argv.includes("--no-art");
let bad = 0; const seen = new Map(), used = new Set();
const fail = (w, m) => { bad++; console.log("✗", w, m); };
let max = 0, maxCon = 0, maxVow = 0;
SHOPS.forEach((shop) => shop.stages.forEach((stage, si) => {
  if (stage.length !== 4) fail(shop.name, `${si + 1}단계 낱말이 4개가 아니에요`);
  stage.forEach((x) => {
    if (seen.has(x.w)) fail(x.w, "겹치는 낱말"); seen.set(x.w, 1);
    const syl = H.splitWord(x.w), need = new Set(H.pieces(x.w)), wrong = new Set(H.pieces(x.wrong));
    syl.forEach((s) => { if (!BASIC.has(s.jung)) fail(x.w, "기본 모음이 아니에요: " + s.jung); if (DOUBLE.has(s.jong)) fail(x.w, "겹받침"); });
    const hasJong = syl.some((s) => s.jong);
    if (si === 0 && hasJong) fail(x.w, "1단계인데 받침이 있어요");
    if (si > 0 && !hasJong) fail(x.w, "받침이 없어요");
    if (x.w.length !== x.wrong.length || x.w === x.wrong) fail(x.w, "틀린 글자가 이상해요");
    if (x.extra.length !== (si ? 3 : 2)) fail(x.w, "섞을 조각 수");
    x.extra.forEach((e) => { if (need.has(e)) fail(x.w, "섞을 조각이 정답 조각과 같아요: " + e); if (H.isVowel(e) && !BASIC.has(e)) fail(x.w, "섞을 모음"); });
    if (new Set(x.extra).size !== x.extra.length) fail(x.w, "섞을 조각이 겹쳐요");
    const tray = new Set([...need, ...x.extra]);
    if (tray.size > 10) fail(x.w, "조각이 10개를 넘어요: " + tray.size);
    max = Math.max(max, tray.size);
    maxCon = Math.max(maxCon, [...tray].filter((p) => !H.isVowel(p)).length);
    maxVow = Math.max(maxVow, [...tray].filter(H.isVowel).length);
    // 틀린 글자 고치기: 바른 조각이 쟁반에 다 있어야 하고, 틀린 조각도 보여야 해요
    [...wrong].forEach((p) => { if (!tray.has(p)) console.log("  참고", x.w, "틀린 글자의 조각이 쟁반에 없어요:", p), bad++; });
    const n = H.diff(x.w, x.wrong).length;
    if (n < 1 || n > 2) fail(x.w, "고칠 곳 " + n);
    if (si === 2 && !x.hint) fail(x.w, "숨은 소리가 없어요");
    if (!NO_ART && !fs.existsSync(path.join(__dirname, "../../hangul-town/img/things", x.art + ".webp"))) fail(x.w, "그림 파일이 없어요: " + x.art);
    if (used.has(x.art)) fail(x.w, "그림이 겹쳐요"); used.add(x.art);
    if (H.splitWord(x.w).map(H.compose).join("") !== x.w) fail(x.w, "합치기 오류");
  });
}));
console.log(`낱말 ${seen.size}개, 조각 최대 ${max}개 (자음 ${maxCon}, 모음 ${maxVow})`);
if (seen.size !== 48) fail("전체", "48개가 아니에요");
console.log(bad ? `문제 ${bad}개` : "모두 통과"); process.exit(bad ? 1 : 0);
