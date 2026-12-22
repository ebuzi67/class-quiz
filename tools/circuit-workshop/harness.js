// 검사용 가짜 브라우저: jsdom에 앱을 띄워요. 화면 자리는 앱이 숫자로 정하니, 그 숫자로 누르고 끌어요. JSDOM=<jsdom 폴더>
const path = require("path"), fs = require("fs"), { JSDOM, VirtualConsole } = require(process.env.JSDOM || "jsdom"), APP = path.join(__dirname, "../../circuit-workshop");
module.exports = async function boot(w, h, o) {
  o = o || {}; const errors = [], vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message + (e.detail ? " " + (e.detail.stack || e.detail) : "")); }); vc.on("error", (e) => errors.push(String(e)));
  const page = fs.readFileSync(APP + "/index.html", "utf8"), files = [...page.matchAll(/script src="([^"]+)"/g)].map((m) => m[1]), plain = page.split("\n").filter((l) => !l.startsWith("<script")).join("\n");
  const dom = new JSDOM(plain, { url: o.file ? "file:///C:/circuit-workshop/index.html" : "https://example.test/class-quiz/circuit-workshop/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), W = dom.window; W.innerWidth = w; W.innerHeight = h; W.Element.prototype.setPointerCapture = () => {};
  if (o.blocked) Object.defineProperty(W, "localStorage", { get() { throw new Error("저장 막힘"); } }); else if (o.save) W.localStorage.setItem("circuit-workshop.save.v1", typeof o.save === "string" ? o.save : JSON.stringify(o.save));
  if (!W.PointerEvent) W.PointerEvent = class extends W.MouseEvent { constructor(t, i) { super(t, i); this.pointerId = (i && i.pointerId) || 1; this.pointerType = (i && i.pointerType) || "mouse"; } };
  const css = W.document.createElement("style"); css.textContent = fs.readFileSync(APP + "/css/app.css", "utf8").match(/:root \{[^}]+\}/)[0]; W.document.head.append(css);
  const src = files.map((f) => fs.readFileSync(path.join(APP, f), "utf8")); src.forEach((c, i) => { try { W.eval(c); } catch (e) { errors.push(files[i] + ": " + e.stack); } }); if (W.UI) W.UI.fast = o.slow ? false : true;
  const $ = (q) => W.document.querySelector(q), $$ = (q) => [...W.document.querySelectorAll(q)], nap = (ms) => new Promise((r) => setTimeout(r, ms || 0)), settle = async (n) => { for (let i = 0; i < (n || 6); i++) await nap(0); };
  const click = (e) => { const t = typeof e === "string" ? $(e) : e; if (!t) throw new Error("없는 단추 " + e); if (t.disabled) throw new Error("꺼진 단추 " + (t.getAttribute("aria-label") || e)); t.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true })); };
  const by = (t) => $$("button").find((x) => (x.getAttribute("aria-label") || "") === t || x.textContent.replace(/\s+/g, " ").trim() === t) || (() => { throw new Error(`단추 "${t}" 없음: ` + $$("button").map((x) => x.getAttribute("aria-label")).join(" | ")); })(), has = (t) => $$("button").some((x) => (x.getAttribute("aria-label") || "") === t);
  const ev = (n, x, y, m) => $("#app").dispatchEvent(new W.PointerEvent(n, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, buttons: 1, ...m }));
  const tap = (x, y, m) => { ev("pointerdown", x, y, m); ev("pointerup", x, y, m); }, drag = (x0, y0, x1, y1, m) => { ev("pointerdown", x0, y0, m); ev("pointermove", x0 + 10, y0 + 4, m); ev("pointermove", (x0 + x1) / 2, (y0 + y1) / 2, m); ev("pointermove", x1, y1, m); ev("pointerup", x1, y1, m); };
  const resize = async (a, b) => { W.innerWidth = a; W.innerHeight = b; W.dispatchEvent(new W.Event("resize")); await nap(75); };
  return { W, $, $$, errors, nap, settle, click, by, has, ev, tap, drag, resize, APP, close: () => W.close(), html: () => "<!DOCTYPE html>" + W.document.documentElement.outerHTML };
};
