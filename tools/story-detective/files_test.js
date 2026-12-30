// 파일 빠짐, 오프라인 저장, 글꼴 빠짐, 소리, 자료가 같은지를 확인해요. 사용법: JSDOM=<jsdom 폴더> node tools/story-detective/files_test.js
const fs = require("fs"), path = require("path"), vm = require("vm"), { execFileSync } = require("child_process"), boot = require("./harness.js");
const app = path.join(__dirname, "../../story-detective"), at = (f) => path.join(app, f), read = (f) => fs.readFileSync(at(f), "utf8"); let good = 0, bad = 0;
const ok = (v, name) => { if (v) good++; else { bad++; console.log("✗", name); } };
(async () => {
  // 1. 앱을 끝까지 돌아다니며 부르는 그림을 모두 모아요
  const need = new Set(["./", "index.html", "manifest.json"]), css = read("css/app.css"), index = read("index.html"), errs = [];
  [...index.matchAll(/(?:src|href)="([^"]+)"/g)].forEach((m) => need.add(m[1])); [...css.matchAll(/url\(["']?\.\.\/([^"')]+)["']?\)/g)].forEach((m) => need.add(m[1]));
  for (const [w, h] of [[1280, 800], [601, 962]]) for (const mode of ["new", "all"]) {
    const T = await boot(w, h, { save: { intro: mode === "all", teacher: { openAll: true, help: "normal" } } }), W = T.W, look = async () => { await T.settle(3); [...T.html().matchAll(/img\/[a-z0-9_/-]+\.webp/g)].forEach((m) => need.add(m[0])); };
    await look(); W.Screens.shelf(); await look(); if (W.UI.sheet) T.click(T.by("좋아요"));
    for (let i = 0; i < 3; i++) {
      T.click(T.$$(".volume")[i]); await look(); T.click(T.by("읽으러 가기")); await look();
      for (const n of ["3문단", "1문단"]) { T.click(T.by(n)); await look(); }
      for (const r of W.CASES.cases[i].rounds) { const P = W.Case.P; if (P.s.step === "lead") { await look(); T.click(T.by("도움")); await look(); P.ask(r.lead.answer[0]); W.UI.redraw(); await look(); T.click(T.by("다음")); }
        for (const k of [...r.claims].sort((a) => (a.kind === "false" ? 1 : -1))) { if (P.who !== k.by) T.click(T.by(k.by)); await look(); const b = T.$$(".bubble").find((x) => x.box === W.Case.hits[k.id]); if (k.evidence.length) P.held = [...k.evidence[0]]; else P.seal = k.kind; T.click(b); await look(); if (T.has("알겠어요")) { T.click(T.by("알겠어요")); await look(); } } T.click(T.by("다음")); await look(); }
      for (const b of W.CASES.cases[i].ending.blanks) { T.click(T.by(b.wrong[0][0])); await look(); T.click(T.by(b.answer)); await look(); } T.click(T.by("서가로")); await look();
    }
    W.Teacher.open(); await look(); for (const n of [0, 1, 2]) { const v = T.$$("button").filter((b) => b.getAttribute("aria-label") === "보기"); T.click(v[n]); await look(); W.Teacher.open(); } errs.push(...T.errors); T.close();
  }
  ok(!errs.length, "돌아다니다 난 오류 " + errs[0]);
  // 2. 오프라인 저장
  const store = new Map(), HOME = "/class-quiz/story-detective/", BASE = "https://x.test" + HOME, on = {}; let online = true, asked = 0;
  const res = (u) => { const f = decodeURIComponent(new URL(u).pathname.replace(HOME, "")) || "index.html"; return fs.existsSync(at(f)) ? new Response(fs.readFileSync(at(f)), { status: 200 }) : new Response("", { status: 404 }); };
  const url = (r) => { const u = new URL(typeof r === "string" ? r : r.url, BASE); u.search = ""; return u.href; };
  const cache = { addAll: async (l) => { for (const r of l) { const x = res(url(r)); if (!x.ok) throw new Error("없는 파일 " + url(r)); store.set(url(r), x); } }, match: async (r) => { const x = store.get(url(r)); return x && x.clone(); }, put: async (r, x) => { store.set(url(r), x); } };
  class Req { constructor(u, o = {}) { this.url = new URL(u, BASE).href; this.method = "GET"; this.mode = o.mode || "no-cors"; } }
  const names = new Set(["circuit-workshop-v2", "story-detective-v0", "home-v34"]);
  const box = { URL, Response, Set, Object, Promise, String, Math, Request: Req, registration: { scope: BASE }, clients: { claim() {} }, skipWaiting() {}, addEventListener: (n, f) => { on[n] = f; }, caches: { open: async () => cache, keys: async () => [...names], delete: async (k) => names.delete(k) }, fetch: async (r) => { asked++; if (!online) throw new Error("끊김"); return res(url(r)); } };
  box.self = box; vm.createContext(box); vm.runInContext(read("sw.js"), box); let wait;
  on.install({ waitUntil: (p) => { wait = p; } }); try { await wait; ok(true); } catch (e) { ok(false, "설치: " + e.message); } on.activate({ waitUntil: (p) => { wait = p; } }); await wait; ok(names.size === 2 && !names.has("story-detective-v0"), "옛 버전만 지우기");
  const ask = async (u, o) => { let p = null; on.fetch({ request: new Req(u, o), respondWith: (x) => { p = x; } }); return p && await p; };
  online = false; for (const f of need) { const r = await ask(f); ok(r && r.ok, "인터넷 없이 " + f); } const page = await ask("./?x=1", { mode: "navigate" }); ok(page && (await page.text()).includes("이야기 탐정단"), "인터넷 없이 첫 화면"); ok(await ask("../village/index.html") === null, "다른 앱은 건드리지 않기");
  online = true; asked = 0; await ask("img/scene/room.webp"); ok(asked === 0, "그림은 저장한 것 먼저"); await ask("css/app.css"); ok(asked === 1, "화면 파일은 새것 먼저");
  const files = []; (function walk(d) { fs.readdirSync(at(d), { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name))); })("img"); files.forEach((f) => { ok(store.has(BASE + f), "목록에 없는 그림 " + f); ok(need.has(f), "쓰지 않는 그림 " + f); });
  const M = JSON.parse(read("manifest.json")); ok(M.id === HOME && M.start_url === "./" && M.scope === "./", "설치 주소"); M.icons.forEach((i) => { const b = fs.readFileSync(at(i.src)); ok(b.readUInt32BE(16) + "x" + b.readUInt32BE(20) === i.sizes, i.src); });
  const top = path.join(app, ".."), hubsw = fs.readFileSync(path.join(top, "sw.js"), "utf8"), hub = fs.readFileSync(path.join(top, "index.html"), "utf8"); ok(hub.includes('href="story-detective/"') && hubsw.includes("./story-detective/icons/icon-192.png"), "첫 화면 카드"); [...hubsw.matchAll(/"(\.\/[^"]+\.[a-z]+)"/g)].forEach((m) => ok(fs.existsSync(path.join(top, m[1])), "첫 화면 " + m[1]));
  // 3. 바깥 주소, 이모지, 글 적는 칸, 글꼴에 없는 글자
  const code = [index, ...fs.readdirSync(at("js")).map((f) => read("js/" + f))].join("\n"), txt = code + css; ok(!/https?:\/\/(?!www\.w3\.org)/.test(txt), "바깥 주소를 부르지 않기"); ok(!/\p{Extended_Pictographic}/u.test(txt.replace(/↔/g, "")), "이모지 없음"); ok(!/<input|"input"|<textarea/.test(code), "글 적는 칸 없음");
  const chars = [...new Set(code.replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "").replace(/\/\*.*?\*\//g, "").match(/[가-힣]/g))].join(""), miss = execFileSync(process.env.PY || "python3", ["-c", "import sys\nfrom fontTools.ttLib import TTFont\nfor f in sys.argv[2:]:\n c=TTFont(f).getBestCmap(); print(f.split('/')[-1], ''.join(x for x in sys.argv[1] if ord(x) not in c))", chars, at("fonts/title.woff2"), at("fonts/text-bold.woff2"), at("fonts/text-extrabold.woff2")]).toString().trim(); ok(miss.split("\n").every((l) => !/[가-힣]/.test(l)), "글꼴에 없는 글자 " + miss);
  // 4. 소리: 한국어로 읽는지, 끄면 정말 조용한지, 소리가 막혀도 단추가 되는지
  const T = await boot(1280, 800, { save: { intro: true } }), W = T.W, said = []; let made = 0; const node = () => new Proxy(function () {}, { get: (t, k) => (k === "gain" || k === "frequency" || k === "Q" || k === "playbackRate" || k === "detune" ? { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} } : k === "connect" ? (x) => x : k === "getChannelData" ? () => new Float32Array(8) : () => {}), set: () => true });
  W.AudioContext = class { constructor() { this.state = "running"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; } createGain() { return node(); } createBiquadFilter() { return node(); } createBuffer() { return node(); } createBufferSource() { made++; return node(); } createOscillator() { made++; return node(); } resume() {} suspend() {} };
  W.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; W.speechSynthesis = { getVoices: () => [{ lang: "en-US" }, { lang: "ko-KR", localService: true }], cancel() {}, speak(u) { said.push(u); setTimeout(() => { u.onstart(); u.onend(); }, 1); } };
  T.click(T.by("책 펼치기")); ok(made > 0, "누르는 소리"); await T.settle(); W.Case.start(0, true); await T.settle(); for (const n of ["듣기", "말 듣기"]) { said.length = 0; T.click(T.by(n)); await T.settle(20); ok(said.length === 1 && said[0].lang === "ko-KR" && said[0].voice.lang === "ko-KR" && /[가-힣]/.test(said[0].text) && !/undefined|<|\n/.test(said[0].text), n + " 한국어로 읽기 " + (said[0] && said[0].text)); }
  const used = [...new Set([...code.matchAll(/sfx\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([a-z]+)"/g)].map((x) => x[1])).concat([...read("js/ending.js").match(/const PLAN = .*/)[0].matchAll(/\["([a-z]+)", \d/g)].map((m) => m[1])))]; used.filter((n) => n !== "hold").forEach((n) => { made = 0; W.Sound.sfx(n); ok(made > 0, "없는 소리 " + n); });
  T.click(T.by("소리 끄기")); made = 0; W.Case.start(1, true); W.Sound.sfx("found"); ok(made === 0 && W.Save.data.mute, "소리 끄기"); W.AudioContext = undefined; W.speechSynthesis = undefined; T.click(T.by("소리 켜기")); T.click(T.by("듣기")); await T.settle(); ok(!T.errors.length, "소리 오류 " + T.errors[0]); T.close();
  console.log(`확인 ${good}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
})();
