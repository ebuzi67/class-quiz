// 파일 빠짐, 오프라인 저장, 글꼴 빠짐을 확인해요. 사용법: JSDOM=<jsdom 폴더> node tools/market-map/files_test.js
const fs = require("fs"), path = require("path"), vm = require("vm"), { execFileSync } = require("child_process"), boot = require("./harness.js");
const app = path.join(__dirname, "../../market-map"), at = (f) => path.join(app, f), read = (f) => fs.readFileSync(at(f), "utf8"); let good = 0, bad = 0;
const ok = (v, name) => { if (v) good++; else { bad++; console.log("✗", name); } };
(async () => {
  const store = new Map(), HOME = "/class-quiz/market-map/", BASE = "https://x.test" + HOME, on = {}; let online = true, asked = 0;
  const res = (u) => { const f = decodeURIComponent(new URL(u).pathname.replace(HOME, "")) || "index.html"; return fs.existsSync(at(f)) ? new Response(fs.readFileSync(at(f)), { status: 200 }) : new Response("", { status: 404 }); };
  const url = (r) => { const u = new URL(typeof r === "string" ? r : r.url, BASE); u.search = ""; return u.href; };
  const cache = { addAll: async (l) => { for (const r of l) { const x = res(url(r)); if (!x.ok) throw new Error("없는 파일 " + url(r)); store.set(url(r), x); } }, match: async (r) => { const x = store.get(url(r)); return x && x.clone(); }, put: async (r, x) => { store.set(url(r), x); } };
  class Req { constructor(u, o = {}) { this.url = new URL(u, BASE).href; this.method = "GET"; this.mode = o.mode || "no-cors"; } }
  const names = new Set(["hangul-town-v3", "market-map-v0", "home-v26"]);
  const box = { URL, Response, Set, Object, Promise, String, Math, Request: Req, registration: { scope: BASE }, clients: { claim() {} }, skipWaiting() {}, addEventListener: (n, f) => { on[n] = f; }, caches: { open: async () => cache, keys: async () => [...names], delete: async (k) => names.delete(k) }, fetch: async (r) => { asked++; if (!online) throw new Error("끊김"); return res(url(r)); } };
  box.self = box; vm.createContext(box); vm.runInContext(read("sw.js"), box); let wait;
  on.install({ waitUntil: (p) => { wait = p; } }); try { await wait; ok(true); } catch (e) { ok(false, "설치: " + e.message); } on.activate({ waitUntil: (p) => { wait = p; } }); await wait; ok(names.size === 2 && !names.has("market-map-v0"), "옛 버전만 지우기");
  const ask = async (u, o) => { let p = null; on.fetch({ request: new Req(u, o), respondWith: (x) => { p = x; } }); return p && await p; };
  // 화면에 나올 수 있는 그림 이름을 모두 모아 인터넷 없이 꺼내 봐요
  const T = await boot(1280, 800), { W } = T, D = W.Data, need = new Set(["./", "index.html", "manifest.json"]), A = W.Art;
  [...read("index.html").matchAll(/(?:src|href)="([^"]+)"/g)].forEach((m) => need.add(m[1])); [...read("css/app.css").matchAll(/url\("\.\.\/([^"]+)"\)/g)].forEach((m) => need.add(m[1]));
  Object.keys(D.GOODS).forEach((g) => need.add(A.src("goods", g))); Object.keys(D.MENUS).forEach((g) => need.add(A.src("menus", g))); Object.keys(D.PLACES).forEach((g) => need.add(A.src("places", g === "market" ? "stall" : g))); Object.keys(D.TOWNS).forEach((g) => need.add(A.src("towns", g))); Object.keys(D.GUESTS).forEach((g) => { need.add(A.src("people", g)); if (["boy", "girl", "father", "woman", "grandma"].includes(g)) need.add(A.src("people", g + "_happy")); });
  ["haessal", "haessal_symbol", "solsup", "region", "blank"].forEach((g) => need.add(A.src("map", g))); need.add(A.src("goods", "purse")); need.add(A.src("places", "cart")); need.add(A.src("ui", "flag"));
  online = false; for (const f of need) { const r = await ask(f); ok(r && r.ok, "인터넷 없이 " + f); } const page = await ask("./?x=1", { mode: "navigate" }); ok(page && (await page.text()).includes("우리 동네 장터 지도"), "인터넷 없이 첫 화면"); ok(await ask("../hangul-town/index.html") === null, "다른 앱은 건드리지 않기");
  online = true; asked = 0; await ask("img/map/haessal.webp"); ok(asked === 0, "그림은 저장한 것 먼저"); await ask("css/app.css"); ok(asked === 1, "화면 파일은 새것 먼저");
  const all = []; (function walk(d) { fs.readdirSync(at(d), { withFileTypes: true }).forEach((e) => e.isDirectory() ? walk(path.join(d, e.name)) : all.push(path.join(d, e.name))); })("img"); all.forEach((f) => { ok(store.has(BASE + f), "목록에 없는 그림 " + f); ok(need.has(f), "쓰지 않는 그림 " + f); });
  const M = JSON.parse(read("manifest.json")); ok(M.id === HOME && M.start_url === "./" && M.scope === "./", "설치 주소"); M.icons.forEach((i) => ok(fs.existsSync(at(i.src)), i.src));
  // 화면 글자가 글꼴에 모두 있는지, 바깥 주소나 이모지가 없는지
  const text = [read("index.html"), read("css/app.css"), ...fs.readdirSync(at("js")).map((f) => read("js/" + f))].join("\n"); ok(!/https?:\/\/(?!www\.w3\.org)/.test(text.replace(/\/\^https\?.*?\//g, "")), "바깥 주소를 부르지 않기"); ok(!/\p{Extended_Pictographic}/u.test(text), "이모지 없음");
  const chars = [...new Set(text.replace(read("css/app.css"), "").match(/[가-힣]/g))].join(""), miss = execFileSync("python3", ["-c", "import sys\nfrom fontTools.ttLib import TTFont\nfor f in sys.argv[2:]:\n c=TTFont(f).getBestCmap(); print(f.split('/')[-1], ''.join(x for x in sys.argv[1] if ord(x) not in c))", chars, at("fonts/round-bold.woff2"), at("fonts/round-extrabold.woff2")]).toString().trim(); ok(miss.split("\n").every((l) => !/[가-힣]/.test(l)), "글꼴에 없는 글자 " + miss);
  console.log(`확인 ${good}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
})();
