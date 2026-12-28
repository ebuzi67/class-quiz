// 이야기 기찻길: 화면을 만드는 작은 도구들 (칸 만들기, 화면 바꾸기, 창, 알림, 읽어 주기 단추)
(function () {
  "use strict";
  const UI = { fast: false }, $ = (q, r) => (r || document).querySelector(q);
  // h("button.big", { onclick }, "글", 다른칸)
  function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split("."), e = document.createElement(tag || "div"); if (cls.length) e.className = cls.join(" "); if (tag === "button") e.type = "button";
    if (attrs != null && (typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    Object.entries(attrs || {}).forEach(([k, v]) => { if (v == null || v === false) return; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "style") Object.entries(v).forEach(([a, b]) => (a.startsWith("--") ? e.style.setProperty(a, b) : (e.style[a] = b))); else if (k in e && !["list", "form"].includes(k) && typeof v !== "string") e[k] = v; else e.setAttribute(k, v === true ? "" : v); });
    kids.flat(9).forEach((k) => { if (k != null && k !== false) e.append(k instanceof Node ? k : String(k)); }); return e;
  }
  const pic = (p) => (window.ASSETS && window.ASSETS[p]) || "img/" + p + ".webp"; // 한 파일로 묶은 시험판에서는 그림도 그 안에 있어요
  const img = (src, alt, cls) => h("img" + (cls ? "." + cls : ""), { src: pic(src), alt: alt || "", draggable: "false" });
  const btn = (cls, text, on, o) => h("button.btn" + (cls ? "." + cls : ""), { onclick: () => { Sound.unlock(); Sound.fx((o && o.fx) || "tap"); on(); }, ...((o && o.at) || {}) }, o && o.pic ? img(o.pic) : null, h("span", text));
  const ICON = { back: "M19 6 L9 16 L19 26 M9 16 H26", close: "M8 8 L24 24 M24 8 L8 24", speak: "M5 12 H10 L17 6 V26 L10 20 H5 Z M21 11 Q25 16 21 21 M24 7 Q31 16 24 25", on: "M5 12 H10 L17 6 V26 L10 20 H5 Z M21 11 Q25 16 21 21", off: "M5 12 H10 L17 6 V26 L10 20 H5 Z M22 12 L29 20 M29 12 L22 20", adult: "M16 5 A5 5 0 1 1 15.9 5 M6 27 Q6 17 16 17 Q26 17 26 27 M12 27 L16 21 L20 27", undo: "M10 8 L5 13 L10 18 M5 13 H19 Q27 13 27 20 Q27 26 19 26 H12", pause: "M11 7 V25 M21 7 V25", play: "M10 6 L25 16 L10 26 Z", check: "M6 17 L13 24 L27 8", trash: "M6 9 H26 M12 9 V5 H20 V9 M9 9 L11 27 H21 L23 9 M14 14 V22 M18 14 V22" };
  function icon(n) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 32 32"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ic"); const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICON[n]); s.append(p); return s; }
  const round = (ic, label, on, cls) => h("button.round" + (cls ? "." + cls : ""), { "aria-label": label, title: label, onclick: () => { Sound.unlock(); Sound.fx("tap"); on(); } }, icon(ic));
  const speak = (text) => (Sound.can() ? h("button.round.small", { "aria-label": "읽어 주기", title: "읽어 주기", onclick: () => { Sound.unlock(); Sound.say(typeof text === "function" ? text() : text); } }, icon("speak")) : null);
  let leave = null;
  function show(name, el, bye) { Sound.hush(); if (leave) { const f = leave; leave = null; f(); } closeAll(); const app = $("#app"); app.className = "at-" + name; app.replaceChildren(el); leave = bye || null; UI.now = name; const f = $("[data-focus]", el); if (f) f.focus({ preventScroll: true }); }
  // ── 창 ──
  const stack = [];
  function sheet(title, body, o) { // 뒤로 가기, Esc, 바깥 누르기로 닫혀요
    o = o || {}; const back = document.activeElement, x = o.stay ? null : round("close", "닫기", () => close(), "x"); const head = title ? h("h2", { id: "sheet-t" + stack.length }, title) : null, box = h("div.sheet" + (o.cls ? "." + o.cls : ""), { role: "dialog", "aria-modal": "true", tabindex: "-1", ...(title ? { "aria-labelledby": "sheet-t" + stack.length } : { "aria-label": o.label || "알림" }) }, x, head, h("div.body", body)), veil = h("div.veil", { onpointerdown: (e) => { if (e.target === veil && !o.stay) close(); } }, box);
    const close = (v) => { const i = stack.indexOf(me); if (i < 0) return; stack.splice(i, 1); veil.remove(); Sound.hush(); if (back && back.isConnected && back.focus) back.focus({ preventScroll: true }); if (o.closed) o.closed(v); }, me = { close, stay: o.stay, box }; stack.push(me); $("#layer").append(veil); (box.querySelector("[data-focus]") || box).focus({ preventScroll: true }); return me;
  }
  function closeAll() { while (stack.length) stack[stack.length - 1].close(); }
  document.addEventListener("keydown", (e) => { const t = stack[stack.length - 1]; if (!t) return; if (e.key === "Escape" && !t.stay) { e.preventDefault(); t.close(); } if (e.key === "Tab") { const f = [...t.box.querySelectorAll("button:not([disabled]),input,textarea,select,a[href],canvas[tabindex]")]; if (!f.length) return; const a = f[0], b = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === t.box)) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } } });
  // 묻기: 고른 단추의 번호를 돌려줘요. 닫으면 -1
  function ask(title, text, choices, o) { return new Promise((res) => { const s = sheet(title, [text ? h("p.say", text) : null, h("div.row.end", choices.map((c, i) => btn(c.cls || (i === choices.length - 1 ? "main" : ""), c.t || c, () => s.close(i))))], { ...(o || {}), cls: "ask", closed: (v) => res(v == null ? -1 : v) }); }); }
  let toastT = 0; function toast(text) { const t = $("#toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3200); }
  const nap = (ms) => new Promise((r) => setTimeout(r, UI.fast ? 0 : ms)), calm = () => UI.fast || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  function move(el, frames, o) { if (!el || !el.animate || UI.fast) return Promise.resolve(); if (calm()) o = { ...o, duration: 1, delay: 0 }; const a = el.animate(frames, { fill: "backwards", easing: "cubic-bezier(.2,.8,.2,1)", ...o }); return a.finished.catch(() => {}); }
  const day = (t) => { const d = new Date(t); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; };
  function muteBtn() { const b = round(Store.state.mute ? "off" : "on", "", () => { Store.mute(!Store.state.mute); if (Store.state.mute) Sound.hush(); draw(); }), draw = () => { b.replaceChildren(icon(Store.state.mute ? "off" : "on")); b.setAttribute("aria-label", Store.state.mute ? "소리 켜기" : "소리 끄기"); b.title = b.getAttribute("aria-label"); }; draw(); return b; }
  Object.assign(UI, { $, h, img, pic, btn, round, icon, speak, show, sheet, ask, toast, nap, calm, move, day, muteBtn, closeAll, get open() { return stack.length; } }); window.UI = UI;
})();
