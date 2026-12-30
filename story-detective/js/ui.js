// 이야기 탐정단: 화면 공통 도구(화면 바꾸기, 단추, 종이, 알림)
// 화면마다 draw(너비, 높이)가 지금 상태를 처음부터 다시 그려요. 그래서 태블릿을 돌려도 놀이가 그대로 이어져요.
(function () {
  "use strict";
  const { ICON } = window.Art, S = window.Sound, app = document.getElementById("app"), layer = document.getElementById("layer"), root = document.documentElement;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const at = (e, b) => { const s = e.style; s.position = "absolute"; s.left = b[0] + "px"; s.top = b[1] + "px"; s.width = b[2] + "px"; s.height = b[3] + "px"; e.box = b; return e; };
  const div = (cls, b, html) => at(el("div", cls, html), b);
  const pic = (n, b, cls, alt) => at(window.Art.img(n, cls || "contain", alt), b);
  const text = (cls, b, t, o) => { const e = div("txt " + (cls || ""), b), i = el("div", "in"); Type.put(i, t, b[2], b[3], o); e.appendChild(i); return e; };
  const swap = (e, n) => { while (e.firstChild) e.removeChild(e.firstChild); if (n) e.appendChild(n); };
  const inset = (b, x, y) => [b[0] + x, b[1] + y, b[2] - x * 2, b[3] - y * 2];
  let cur = null, timer = 0;
  // kind: round(위쪽 둥근 단추) tab(갈피) key(종이 단추) slip(문장 쪽지) bubble(말풍선)
  // o: { icon, text, label, on, off, cls, max, min, padX, padY, left, font }
  function btn(kind, b, o, fn) {
    const e = at(el("button", `btn ${kind}${o.on ? " on" : ""}${o.cls ? " " + o.cls : ""}`), b), i = el("span", "in"), px = o.padX != null ? o.padX : kind === "round" ? 6 : 10, py = o.padY != null ? o.padY : 5, w = b[2] - px * 2, h = b[3] - py * 2; e.type = "button"; e.setAttribute("aria-label", o.label || o.text); if (o.on != null) e.setAttribute("aria-pressed", String(!!o.on));
    let used = 0;
    if (o.face) { const k = Math.min(h, o.face[1] || h), f = window.Art.img("face/" + o.face[0], "face"); f.style.width = f.style.height = k + "px"; i.appendChild(f); used += k + 6; }
    if (o.icon) { const k = kind === "round" ? Math.min(w, h) * .74 : Math.min(h, o.size || 26), s = el("i", "ic", ICON[o.icon]); s.style.fontSize = k + "px"; i.appendChild(s); used += o.text ? k + 6 : 0; }
    if (o.text) { const t = el("span", "t"); Type.put(t, o.text, w - used, h, { max: o.max || 28, min: o.min || 13, lh: o.lh || 1.25, font: o.font || "extra" }); if (t.dataset.tight) e.dataset.tight = o.text; i.appendChild(t); }
    e.appendChild(i); if (o.off) e.disabled = true; e.addEventListener("click", (v) => { v.stopPropagation(); S.unlock(); if (!e.disabled && !UI.dragged) fn(v); }); return e;
  }
  function show(name, draw, more) { S.stop(); stopDrag(); if (cur && cur.leave) cur.leave(); UI.sheet = null; layer.innerHTML = ""; toastOff(); cur = { name, draw, ...(more || {}) }; redraw(); }
  function redraw() { if (!cur) return; const w = window.innerWidth, h = window.innerHeight; root.style.setProperty("--fs", Layout.base(w, h).fs + "px"); const n = cur.draw(w, h); app.className = cur.name + (h > w ? " tall" : "") + (Layout.base(w, h).small ? " small" : ""); swap(app, n); if (cur.after) cur.after(n); }
  function resized() { stopDrag(); if (cur && cur.resized) cur.resized(); redraw(); if (UI.sheet) UI.sheet.redraw(); }
  const later = () => { clearTimeout(timer); timer = setTimeout(resized, 60); }; let wide = window.innerWidth + "x" + window.innerHeight;
  window.addEventListener("resize", () => { const k = window.innerWidth + "x" + window.innerHeight; if (k !== wide) { wide = k; later(); } }); window.addEventListener("orientationchange", () => setTimeout(later, 250));

  const round = (b, icon, label, fn, cls) => btn("round", b, { icon, label, cls }, fn);
  const heading = (L, t, sub) => { const [x, y, w, h] = L.title, f = document.createDocumentFragment(); f.append(text("tt l", [x, y, w, sub ? h * .56 : h], t, { max: L.fs * (sub ? 1.35 : 1.6), font: "title", lh: 1.12, min: 14 })); if (sub) f.append(text("sub l", [x, y + h * .57, w, h * .43], sub, { max: L.fs * .82, lh: 1.15, min: 13 })); return f; };
  const soundBtn = (b) => round(b, Save.data.mute ? "mute" : "sound", Save.data.mute ? "소리 켜기" : "소리 끄기", () => { Save.data.mute = !Save.data.mute; Save.write(); if (Save.data.mute) S.stop(); else S.sfx("tap"); redraw(); });
  function speak(t, e) { S.unlock(); if (e) e.classList.add("on"); return S.say(t.replace(/\s+/g, " ").trim()).then((v) => { if (e) e.classList.remove("on"); if (!v && S.broken) toast("이 기기에서는 읽어 주기가 나오지 않아요."); }); }

  // 가운데에 펼치는 종이. build(너비, 높이, 닫기, 글자 크기)는 안쪽 자리에 놓을 것들을 돌려줘요. 화면을 돌리면 다시 그려요.
  function sheet(size, build, o) {
    o = o || {}; const v = el("div", "veil" + (o.cls ? " " + o.cls : "")); swap(layer, v);
    const me = { v, redraw() { const w = window.innerWidth, h = window.innerHeight, B = Layout.base(w, h), [mw, mh] = size(w, h, B.fs), g = Math.max(6, Math.min(16, w * .012)), W = Math.min(w - 16 - g * 2, mw), H = Math.min(h - 16 - g, mh), p = div("paper", [(w - W) / 2 - g, (h - H - g) / 2, W + g * 2, H + g]); p.style.setProperty("--g", g + "px"); // g는 종이 가장자리와 글 사이
      p.append(...build(W, H, close, B.fs, B).filter(Boolean)); swap(v, p); }, close };
    function close(quiet) { if (UI.sheet !== me) return; UI.sheet = null; S.stop(); v.remove(); if (o.done && quiet !== true) o.done(); }
    v.addEventListener("click", (e) => { if (e.target === v && o.easy) { S.sfx("page"); close(); } }); UI.sheet = me; me.redraw(); return me;
  }
  let tt = 0; const toastOff = () => { document.querySelectorAll(".toast").forEach((t) => t.remove()); clearTimeout(tt); };
  function toast(t) { toastOff(); const w = window.innerWidth, h = window.innerHeight, fs = Layout.base(w, h).fs, tw = Math.min(w - 24, Type.width(t, "bold") * fs + 60), e = div("toast", [(w - tw) / 2, h * .12, tw, fs * 3.2]), i = el("div", "in"); Type.put(i, t, tw - 40, fs * 2.8, { max: fs }); e.appendChild(i); e.setAttribute("role", "status"); document.body.appendChild(e); tt = setTimeout(toastOff, 2800); }
  // ── 끌기 ── data-drag가 붙은 것을 손가락으로 옮겨요. 화면마다 drag { can, label, over, aim, drop }를 줘요
  let D = null; const stopDrag = () => { if (D && D.g) D.g.remove(); D = null; };
  app.addEventListener("pointerdown", (e) => { UI.dragged = false; const t = cur && cur.drag && e.target.closest && e.target.closest("[data-drag]"); if (D || !t || !cur.drag.can(t.dataset.drag)) return; D = { id: e.pointerId, x: e.clientX, y: e.clientY, t, what: t.dataset.drag, by: cur.drag }; });
  app.addEventListener("pointermove", (e) => {
    if (!D || e.pointerId !== D.id) return;
    if (!D.g) {
      if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 10) return; const fs = Layout.base(window.innerWidth, window.innerHeight).fs, q = D.t.box, seal = D.by.seal && D.by.seal(D.what), w = Math.min(q[2], fs * 20), h = seal ? q[3] : Math.max(54, fs * 3.3);
      D.w = w; D.h = h; D.g = div("ghost" + (seal ? " sealing" : ""), [0, 0, w, h]); D.g.append(text("", inset([0, 0, w, h], 14, 4), D.by.label(D.what), { max: fs * .95, lh: 1.3 })); layer.append(D.g); D.t.classList.add("lifted"); S.unlock(); S.sfx("pick"); try { app.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 돼요 */ }
    }
    D.g.style.transform = `translate(${e.clientX - D.w / 2}px, ${e.clientY - D.h * .8}px) rotate(-1.5deg)`; const o = D.by.over(e.clientX, e.clientY); if (o !== D.o) { D.o = o; const q = D.by.aim(o); app.querySelectorAll(".aim").forEach((x) => x.classList.remove("aim")); if (q) app.querySelectorAll(".drop").forEach((x) => { if (x.box === q) x.classList.add("aim"); }); }
  });
  const letGo = (e, lost) => { if (!D || e.pointerId !== D.id) return; const d = D; if (!d.g) { D = null; return; } stopDrag(); UI.dragged = true; setTimeout(() => { UI.dragged = false; }, 60); d.by.drop(d.what, lost ? null : d.by.over(e.clientX, e.clientY), lost); };
  app.addEventListener("pointerup", (e) => letGo(e, false)); app.addEventListener("pointercancel", (e) => letGo(e, true));
  const wait = (ms) => new Promise((r) => setTimeout(r, UI.fast ? 0 : ms));
  const UI = window.UI = { el, at, div, pic, text, btn, round, show, redraw, heading, soundBtn, speak, toast, wait, inset, open: sheet, fast: false, dragged: false, sheet: null, get cur() { return cur; }, app, layer };
})();
