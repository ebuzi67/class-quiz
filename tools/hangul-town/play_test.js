// 놀이 흐름 자동 시험 (jsdom): node tools/hangul-town/play_test.js   — jsdom이 필요해요 (npm i jsdom)
// 낱말 48개를 끌기와 누르기로 완성, 세 번 틀렸을 때 도움, 틀린 글자 고치기 48개, 저장·잠금·초기화, 소리가 없을 때를 봐요.
const path = require("path"), fs = require("fs"), { JSDOM } = require(process.env.JSDOM || "jsdom");
const root = path.join(__dirname, "../../hangul-town"); let pass = 0, bad = 0; const errs = [];
const ok = (c, m) => { if (c) pass++; else { bad++; console.log("✗", m); } };
function open(store, { speech = true, block = false } = {}) {
  const dom = new JSDOM(fs.readFileSync(root + "/index.html", "utf8").replace(/<script.*?<\/script>/g, ""), { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.test/class-quiz/hangul-town/" }), w = dom.window;
  const st = w.setTimeout.bind(w); w.setTimeout = (f, t, ...a) => st(f, (t || 0) / 60, ...a);
  w.said = []; w.addEventListener("error", (e) => errs.push(e.message)); w.process = undefined;
  if (speech) { w.SpeechSynthesisUtterance = function (t) { this.text = t; }; w.speechSynthesis = { speaking: false, getVoices: () => [{ lang: "ko-KR", localService: true }], cancel() {}, speak(u) { w.said.push(u.text); st(() => { u.onstart && u.onstart(); st(() => u.onend && u.onend(), 1); }, 1); } }; }
  Object.defineProperty(w, "innerWidth", { value: 1280 });
  w.Element.prototype.getBoundingClientRect = function () { const c = this.classList; if (c.contains("cell")) { const i = [...this.parentNode.children].indexOf(this), t = this.firstChild.getAttribute("viewBox").endsWith("132") ? 264 : 208; return { left: 300 + i * 220, right: 500 + i * 220, top: 100, bottom: 100 + t, width: 200, height: t }; } if (c.contains("tile")) { const i = [...this.ownerDocument.querySelectorAll(".tile")].indexOf(this); return { left: 100 + i * 136, right: 226 + i * 136, top: 600, bottom: 726, width: 126, height: 126 }; } return { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }; };
  if (block) Object.defineProperty(w, "localStorage", { get() { throw new Error("막힘"); } }); else if (store) w.localStorage.setItem("hangul-town.save.v1", store);
  for (const f of ["js/hangul", "js/words", "audio/list", "js/save", "js/sound", "js/art", "js/board", "js/town", "js/app"]) w.eval(fs.readFileSync(`${root}/${f}.js`, "utf8").replace(/^const /gm, "var "));
  w.sleep = (t) => new Promise((r) => st(r, t)); w.q = (s) => w.document.querySelector(s); w.qa = (s) => [...w.document.querySelectorAll(s)]; return w;
}
const ptr = (w, t, e, x, y) => { const v = new w.MouseEvent(e, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); Object.defineProperty(v, "pointerId", { value: 1 }); t.dispatchEvent(v); };
const until = async (w, f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await w.sleep(4); } return false; };
const tileOf = (w, j) => { if (w.q(".tray.off")) throw new Error("쟁반이 잠긴 채로 조각을 눌렀어요"); return w.qa(".tray .tile").find((t) => t.dataset.j === j); };
async function drag(w, j, i, part) { const t = tileOf(w, j), r = t.getBoundingClientRect(), c = w.qa(".cell")[i].getBoundingClientRect(), x = c.left + 100, y = (part === "jong" ? c.bottom - 26 : c.top + 50) + 126 * 0.28; ptr(w, t, "pointerdown", r.left + 60, r.top + 60); ptr(w, t, "pointermove", (r.left + x) / 2, 400); ptr(w, t, "pointermove", x, y); ptr(w, t, "pointerup", x, y); await w.sleep(2); }
async function tap(w, j, i, part) { const t = tileOf(w, j), r = t.getBoundingClientRect(), cell = w.qa(".cell")[i], c = cell.getBoundingClientRect(); ptr(w, t, "pointerdown", r.left + 60, r.top + 60); ptr(w, t, "pointerup", r.left + 60, r.top + 60); ptr(w, cell, "pointerup", c.left + 100, part === "jong" ? c.bottom - 26 : c.top + 50); await w.sleep(1); }
async function spell(w, word, how) { const s = w.Hangul.splitWord(word); for (let i = 0; i < s.length; i++) for (const k of ["cho", "jung", "jong"]) if (s[i][k]) await how(w, s[i][k], i, k); }
const cur = (w) => w.qa(".steps li").findIndex((x) => x.classList.contains("now"));
const ready = (w) => w.sleep(35);
async function playRound(w, shop, st, how) {
  const S = w.Words.SHOPS.find((x) => x.id === shop); w.Game.round(S, st, "make");
  for (let k = 0; k < 4; k++) {
    ok(await until(w, () => cur(w) === k && !w.q(".answer")), `${shop}${st + 1} ${k + 1}번째 손님이 안 나와요`); await ready(w); const word = S.stages[st][k].w;
    ok(w.qa(".tray .tile").length <= 10, word + " 조각 수"); ok(w.qa(".cell").length === word.length, word + " 칸 수"); ok(!w.q(".frame .thing") === (st < 2), word + " 그림이 처음에 보이는지");
    if (k === 0) ok(!w.q("#app").textContent.includes(word), word + " 낱말 글자가 미리 보여요");
    await spell(w, word, how); w.q(".go").click(); ok(await until(w, () => w.q(".answer strong")), word + " 완성이 안 돼요"); ok(w.q(".answer strong").textContent === word, word + " 완성 글자"); await until(w, () => !w.q(".answer"));
  }
}
(async () => {
  const t0 = Date.now();
  await Promise.all([["끌기", drag], ["누르기", tap]].map(async ([name, how]) => {
    const w = open(); w.Sound.unlock(); for (const s of w.Words.SHOPS) for (let st = 0; st < 3; st++) { ok(w.Save.open(s.id, st), `${s.id}${st + 1} 열림`); await playRound(w, s.id, st, how); ok(await until(w, () => w.q(".person h2")), "이웃 카드"); ok(w.Save.done(s.id, st), "저장"); }
    console.log(name + "로 낱말 48개 완성"); ok(w.Words.SHOPS.every((s) => [0, 1, 2].every((i) => w.Save.done(s.id, i))), name + " 전부 끝");
    // 이어서 틀린 글자 고치기 48개
    let n = 0; for (const s of w.Words.SHOPS) for (let st = 0; st < 3; st++) {
      w.Game.round(s, st, "fix"); for (let k = 0; k < 4; k++) { ok(await until(w, () => cur(w) === k && !w.q(".answer")), "고치기 손님"); await ready(w); const x = s.stages[st][k]; const d = w.Hangul.diff(x.w, x.wrong), g = w.Hangul.splitWord(x.w); ok(w.q(".tip").textContent.includes(["", "한", "두", "세", "네"][d.length] + " 군데"), x.w + " 고칠 곳 수"); for (const { i, k: p } of d) { if (g[i][p]) await how(w, g[i][p], i, p); else ok(false, x.w + " 빼야 하는 곳"); } w.q(".go").click(); if (await until(w, () => w.q(".answer strong"))) { n++; ok(w.q(".answer strong").textContent === x.w, x.w); } else ok(false, x.w + " 고치기 실패"); await until(w, () => !w.q(".answer")); }
      ok(await until(w, () => w.q(".star-card")), "별 카드"); ok(w.Save.fixed(s.id, st), "별 저장");
    } console.log(name + "로 고치기", n + "개");
    // 새로고침 뒤에도 남는지, 마을에 꾸밈 48개와 건물 12개
    const w2 = open(w.localStorage.getItem("hangul-town.save.v1")); w2.Game.town(false); ok(w2.qa(".it.place:not(.sketch)").length === 12, "건물 12개: " + w2.qa(".it.place:not(.sketch)").length); ok(w2.qa(".it:not(.place)").length === 48, "꾸밈 48개: " + w2.qa(".it:not(.place)").length); ok(w2.qa(".shop .star").length === 12, "별"); w2.Game.cardsScreen(); ok(w2.qa(".pcard:not(.none)").length === 12, "카드 12장");
    ok(!/이름|name/i.test(Object.keys(JSON.parse(w.localStorage.getItem("hangul-town.save.v1"))).join()), "저장 내용");
    w2.Save.reset(); ok(!w2.Save.open("veg", 1) && !w2.Save.done("veg", 0), "초기화");
  }));
  { // 세 번 틀리기
    for (const st of [0, 1, 2]) { const w = open(); w.Sound.unlock(); const s = w.Words.SHOPS[0]; w.Game.round(s, st, "make"); await until(w, () => cur(w) === 0); await ready(w); const x = s.stages[st][0]; w.q(".go").click(); await w.sleep(20); ok(!w.q(".cell.look") && !w.q(".answer"), "빈칸 배달은 틀린 횟수에 안 들어가요");
      await spell(w, x.wrong, tap); w.q(".go").click(); await w.sleep(40); ok(w.q(".frame .thing"), "1번 틀리면 그림"); ok(!w.q(".cell.look"), "1번에는 노란 테두리 없음"); w.q(".go").click(); await w.sleep(40); ok(w.qa(".cell.look").length === new Set(w.Hangul.diff(x.w, x.wrong).map((d) => d.i)).size, "2번 틀리면 노란 테두리"); ok(!w.q(".ghost"), "2번에는 흐린 조각 없음"); w.q(".go").click(); await w.sleep(40); ok(w.q(".ghost"), "3번 틀리면 흐린 조각"); for (const d of w.Hangul.diff(x.w, x.wrong)) await tap(w, w.Hangul.splitWord(x.w)[d.i][d.k], d.i, d.k); w.q(".go").click(); ok(await until(w, () => w.q(".answer")), "도움 뒤 완성 " + x.w); if (st === 2) ok(w.said.some((t) => t.includes("버섯이")), "숨은 소리"); }
  }
  { // 자리 먼저 누르고 조각 누르기, 빼기, 받침이 될 수 없는 조각
    const w = open(); w.Sound.unlock(); const s = w.Words.SHOPS[2]; w.Game.round(s, 2, "make"); await until(w, () => cur(w) === 0); await ready(w); const cell = w.qa(".cell")[0], T = (x, y) => ptr(w, cell, "pointerup", 300 + x * 2, 100 + y * 2), P = (j) => { const t = tileOf(w, j); ptr(w, t, "pointerdown", 0, 0); ptr(w, t, "pointerup", 0, 0); };
    T(30, 30); ok(w.q(".aim"), "빈자리 고르기"); P("ㅂ"); ok(cell.getAttribute("aria-label").includes("ㅂ"), "고른 자리에 들어가기"); T(30, 30); ok(cell.getAttribute("aria-label").includes("빈칸"), "눌러서 빼기");
  }
  { const w = open(null, { speech: false }); w.Sound.unlock(); w.Game.round(w.Words.SHOPS[0], 0, "make"); await until(w, () => w.q(".silent")); ok(w.q(".silent") && w.q(".frame .thing"), "소리가 없으면 그림과 안내"); await ready(w); await spell(w, "오이", drag); w.q(".go").click(); ok(await until(w, () => w.q(".answer")), "소리 없이도 완성"); }
  { const w = open(null, { block: true }); w.Sound.unlock(); await playRound(w, "veg", 0, tap); ok(await until(w, () => w.q(".person")), "저장이 막혀도 끝까지"); }
  { const w = open(); w.Sound.unlock(); for (let i = 0; i < 5; i++) w.q(".sign").click(); ok(w.q(".teacher"), "제목 5번"); const b = w.qa(".teacher .sw"); b[0].click(); ok(w.Save.open("veg", 2), "단계 모두 열기"); b[1].click(); ok(!w.Save.data.teacher.fix, "고치기 끄기"); b[2].click(); ok(w.document.body.classList.contains("big"), "크게"); b[b.length - 1].click(); ok(w.q(".teacher").textContent.includes("정말"), "한 번 더 묻기"); }
  if (errs.length) { bad += errs.length; console.log([...new Set(errs)].join("\n")); }
  console.log(`통과 ${pass}, 문제 ${bad}, ${((Date.now() - t0) / 1000).toFixed(1)}초`); process.exit(bad ? 1 : 0);
})();
