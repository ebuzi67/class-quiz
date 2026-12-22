// 오프라인 저장, 파일 빠짐, 녹음실 묶음을 확인해요. 사용법: JSDOM=<jsdom 폴더> node tools/hangul-town/files_test.js
const fs = require("fs"), path = require("path"), vm = require("vm"), os = require("os"), { execFileSync } = require("child_process");
const app = path.join(__dirname, "../../hangul-town"), at = (f) => path.join(app, f), read = (f) => fs.readFileSync(at(f), "utf8"); let good = 0, bad = 0;
const ok = (v, name) => { if (v) good++; else { bad++; console.log("✗", name); } };
(async () => {
  // 1. 화면이 부르는 파일이 모두 있고, 모두 오프라인 목록에 있어요
  const store = new Map(), BASE = "https://x.test/class-quiz/hangul-town/", on = {}; let online = true, asked = 0;
  const file = (u) => { const f = decodeURIComponent(new URL(u).pathname.replace("/class-quiz/hangul-town/", "")) || "index.html"; return fs.existsSync(at(f)) ? fs.readFileSync(at(f)) : null; };
  const res = (u) => { const b = file(u); return b ? new Response(b, { status: 200 }) : new Response("", { status: 404 }); };
  const url = (r) => { const u = new URL(typeof r === "string" ? r : r.url, BASE); u.search = ""; return u.href; };
  const cache = { addAll: async (l) => { for (const r of l) { const x = res(url(r)); if (!x.ok) throw new Error("없는 파일 " + url(r)); store.set(url(r), x); } }, match: async (r) => { const x = store.get(url(r)); return x && x.clone(); }, put: async (r, x) => { store.set(url(r), x); } };
  class Req { constructor(u, o = {}) { this.url = new URL(u, BASE).href; this.method = "GET"; this.mode = o.mode || "no-cors"; this.headers = new Headers(o.headers); } }
  const names = new Set(["class-remote-v5", "hangul-town-v0", "home-v26"]);
  const box = { URL, Response, Set, Object, Promise, String, Math, console, Request: Req, registration: { scope: BASE }, clients: { claim() {} }, skipWaiting() {}, addEventListener: (n, f) => { on[n] = f; },
    caches: { open: async () => cache, keys: async () => [...names], delete: async (k) => names.delete(k) }, fetch: async (r) => { asked++; if (!online) throw new Error("끊김"); return res(url(r)); } };
  box.self = box; box.importScripts = (f) => vm.runInContext(read(f), box); vm.createContext(box); vm.runInContext(read("sw.js"), box);
  let wait; on.install({ waitUntil: (p) => { wait = p; } }); try { await wait; ok(true); } catch (e) { ok(false, "설치: " + e.message); }
  on.activate({ waitUntil: (p) => { wait = p; } }); await wait; ok(names.size === 2 && !names.has("hangul-town-v0"), "옛 버전만 지우기");
  const ask = async (u, o) => { let p = null; on.fetch({ request: new Req(u, o), respondWith: (x) => { p = x; } }); return p && await p; };
  online = false; const W = require(at("js/words.js")), need = ["./", "index.html", "manifest.json", "css/app.css", "audio/list.js", "fonts/nsr-bold.woff2", "fonts/nsr-extrabold.woff2", "fonts/sign.woff2", "icons/icon-192.png"];
  [...read("index.html").matchAll(/(?:src|href)="([^"]+)"/g)].forEach((m) => need.push(m[1]));
  W.SHOPS.forEach((s) => { need.push(`img/shops/${s.id}.webp`); s.stages.flat().forEach((x) => need.push(`img/things/${x.art}.webp`)); }); Object.values(W.PEOPLE).flat().forEach((p) => need.push(`img/people/${p.id}.webp`, `img/places/${p.place}.webp`));
  ["boy", "grandma", "girl", "woman", "father"].forEach((c) => need.push(`img/customers/${c}.webp`, `img/customers/${c}_happy.webp`)); ["town", "town_tall", "street", "table"].forEach((b) => need.push(`img/bg/${b}.webp`));
  const town = read("js/town.js"); [...new Set([...town.matchAll(/const FAR = (\[.*?\]), NEAR = (\[.*?\]);/g)].flatMap((m) => JSON.parse(m[1]).concat(JSON.parse(m[2]))))].forEach((d) => need.push(`img/deco/${d}.webp`)); need.push("img/deco/start.webp");
  for (const f of new Set(need)) { const r = await ask(f); ok(r && r.ok, "인터넷 없이 " + f); }
  const page = await ask("./?x=1", { mode: "navigate" }); ok(page && (await page.text()).includes("글자 공방 마을"), "인터넷 없이 첫 화면");
  const part = await ask("img/bg/town.webp", { headers: { range: "bytes=10-19" } }); ok(part.status === 206 && (await part.arrayBuffer()).byteLength === 10, "소리 파일 조각 주기");
  ok(await ask("../class-remote/index.html") === null, "다른 앱은 건드리지 않기"); online = true; asked = 0; await ask("img/bg/town.webp"); ok(asked === 0, "그림은 저장한 것 먼저"); await ask("css/app.css"); ok(asked === 1, "화면 파일은 새것 먼저");
  const all = []; (function walk(d) { fs.readdirSync(at(d), { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : all.push(path.join(d, e.name))); })("img"); all.forEach((f) => ok(store.has(BASE + f), "안 쓰는 목록 " + f));
  // 2. 녹음실
  const { JSDOM } = require(process.env.JSDOM || "jsdom"), dom = new JSDOM(read("recorder.html").replace(/<script src.*?<\/script>/g, ""), { runScripts: "outside-only", url: BASE + "recorder.html" }), w = dom.window; w.TextEncoder = TextEncoder; w.Blob = Blob; w.HTMLElement.prototype.scrollTo = () => {};
  w.eval(read("js/hangul.js")); w.eval(read("js/words.js")); w.eval(w.document.querySelector("script").textContent); await new Promise((r) => setTimeout(r, 50));
  const R = w.Recorder; console.log("녹음할 말", R.items.length + "개"); ok(new Set(R.items.map((x) => x.key)).size === R.items.length, "열쇠말이 겹치지 않기"); ok(w.document.querySelectorAll(".row").length === R.items.length, "목록");
  const d = new Float32Array(24000 * 3); for (let i = 24000; i < 48000; i++) d[i] = Math.sin(i / 9) * 0.3; const cut = R.trim(d, 0.3); ok(cut.length > 24000 && cut.length < 24000 * 1.4, "앞뒤 조용한 곳 자르기 " + cut.length); const wav = R.encode(cut, 0.85 / 0.3);
  ok(Buffer.from(wav.buffer, 0, 4).toString() === "RIFF" && wav.length === 44 + cut.length * 2, "WAV"); R.items.forEach((x) => R.have.set(x.key, wav));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ht-")), z = path.join(dir, "a.zip"); fs.writeFileSync(z, Buffer.from(await R.zip(R.bundle()).arrayBuffer())); const py = execFileSync("python3", ["-I", "-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),len(z.namelist()));z.extractall(sys.argv[2])", z, dir]).toString().trim(); ok(py === `None ${R.items.length + 1}`, "묶음 풀기 " + py);
  const g = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(dir, "audio/list.js"), "utf8"), g); ok(Object.values(g.window.AUDIO_FILES).every((f) => fs.existsSync(path.join(dir, "audio", f))), "목록과 파일이 맞기");
  const keys = new Set(R.items.map((x) => x.key)); W.SHOPS.flatMap((s) => s.stages.flat()).forEach((x) => { ok(keys.has("word/" + x.art), x.w); if (x.hint) ok(keys.has("hint/" + x.art), x.w); });
  console.log(`통과 ${good}, 문제 ${bad}`); process.exit(bad ? 1 : 0);
})();
