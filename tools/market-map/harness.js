// 검사용 가짜 브라우저: jsdom에 앱을 띄우고, 화면 자리는 js/layout.js 숫자로 흉내 내요. JSDOM=<jsdom 폴더>
const path = require("path"), fs = require("fs");
const { JSDOM, VirtualConsole } = require(process.env.JSDOM || "jsdom");
const APP = path.join(__dirname, "../../market-map");

module.exports = async function boot(w, h, saved) {
  const errors = [], vc = new VirtualConsole();
  vc.on("jsdomError", (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  vc.on("error", (e) => errors.push(String(e)));
  const page = fs.readFileSync(APP + "/index.html", "utf8"), files = [...page.matchAll(/script src="([^"]+)"/g)].map((m) => m[1]);
  const plain = page.split("\n").filter((l) => !l.startsWith("<script")).join("\n");
  const dom = new JSDOM(plain, { url: "https://example.test/market-map/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc }), W = dom.window;
  W.innerWidth = w; W.innerHeight = h;
  if (saved) W.localStorage.setItem("market-map.save.v1", typeof saved === "string" ? saved : JSON.stringify(saved));
  W.Element.prototype.setPointerCapture = () => {};
  const px = (v, all) => (/%/.test(v) ? parseFloat(v) / 100 * all : parseFloat(v) || 0);
  // data-r 자리와 퍼센트 자리를 바깥에서부터 차례로 계산해요
  W.Element.prototype.getBoundingClientRect = function () {
    const chain = [];
    for (let e = this; e && e.style; e = e.parentElement) if (e.style.left) chain.unshift(e);
    let P = [0, 0, w, h];
    for (const c of chain) {
      const s = c.style, cls = " " + c.getAttribute("class") + " ", at = cls.includes(" at "), town = cls.includes(" town "), mid = town || cls.includes(" cart ");
      const nw = s.width ? px(s.width, P[2]) : at ? P[2] * .13158 : town ? P[2] * .25 : 40, nh = s.height ? px(s.height, P[3]) : at ? P[3] * .15152 : town ? P[3] * .25 : 40;
      P = [P[0] + px(s.left, P[2]) - (mid ? nw / 2 : 0), P[1] + px(s.top, P[3]) - (mid ? nh / 2 : 0), nw, nh];
    }
    return { left: P[0], top: P[1], width: P[2], height: P[3], right: P[0] + P[2], bottom: P[1] + P[3], x: P[0], y: P[1] };
  };
  if (!W.PointerEvent) W.PointerEvent = class extends W.MouseEvent { constructor(t, o) { super(t, o); this.pointerId = (o && o.pointerId) || 1; } };
  files.forEach((f) => { try { W.eval(fs.readFileSync(path.join(APP, f), "utf8")); } catch (e) { errors.push(f + ": " + e.stack); } });
  if (W.UI) W.UI.fast = true;
  const $ = (q) => W.document.querySelector(q), $$ = (q) => [...W.document.querySelectorAll(q)], nap = (ms) => new Promise((r) => setTimeout(r, ms || 0));
  const settle = async (n) => { for (let i = 0; i < (n || 30); i++) await nap(0); };
  const click = (e) => { const t = typeof e === "string" ? $(e) : e; if (!t) throw new Error("없는 단추 " + e); t.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true })); };
  const byText = (t) => { const b = $$("button").find((x) => x.textContent.includes(t) && !x.disabled); if (!b) throw new Error(`단추 "${t}" 없음. 있는 것: ` + $$("button").map((x) => x.textContent.trim() || x.getAttribute("aria-label")).join(" | ")); return b; };
  const ev = (e, n, x, y, more) => e.dispatchEvent(new W.PointerEvent(n, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, buttons: 1, ...more }));
  const mid = (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const dragTo = (e, x, y) => { const [a, b] = mid(e); ev(e, "pointerdown", a, b); ev(e, "pointermove", a + 12, b + 3); ev(e, "pointermove", x, y); ev(e, "pointerup", x, y); click(e); };
  const cellAt = (cx, cy) => { const c = W.Layout.cell(W.UI.cur.L.map, cx, cy); return [c[0] + c[2] / 2, c[1] + c[3] / 2]; };
  const tapCell = (cx, cy) => { const [x, y] = cellAt(cx, cy), b = $(".board"); ev(b, "pointerdown", x, y); ev(b, "pointerup", x, y); b.dispatchEvent(new W.MouseEvent("click", { bubbles: true, clientX: x, clientY: y })); };
  const resize = async (a, b) => { w = a; h = b; W.innerWidth = a; W.innerHeight = b; W.dispatchEvent(new W.Event("resize")); await nap(90); };
  const html = () => "<!DOCTYPE html>" + W.document.documentElement.outerHTML;
  return { W, $, $$, errors, settle, nap, click, byText, ev, mid, dragTo, tapCell, cellAt, resize, html, APP };
};
