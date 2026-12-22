// 햇살 유리창 공방: 화면 공통 도구(화면 바꾸기, 버튼, 종이, 알림)
// 화면마다 draw(너비, 높이)가 지금 상태를 처음부터 다시 그려요. 그래서 태블릿을 돌려도 놀이가 그대로 이어져요.
(function () {
  "use strict";
  const { ICON } = window.Art, S = window.Sound, app = document.getElementById("app"), layer = document.getElementById("layer"), root = document.documentElement;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const at = (e, b) => { const s = e.style; s.position = "absolute"; s.left = b[0] + "px"; s.top = b[1] + "px"; s.width = b[2] + "px"; s.height = b[3] + "px"; e.box = b; return e; };
  const div = (cls, b, html) => at(el("div", cls, html), b);
  const text = (cls, b, t, o) => { const e = div("txt " + (cls || ""), b), i = el("div", "in"); Type.put(i, t, b[2], b[3], o); e.appendChild(i); return e; };
  const swap = (e, n) => { while (e.firstChild) e.removeChild(e.firstChild); if (n) e.appendChild(n); };
  let cur = null, timer = 0;

  // kind: sign(나무 푯말) note(종이) disc(둥근 종이). o: { icon, text, sub, label, on, off, font, max }
  const PAD = { sign: [26, 20], note: [16, 14], disc: [8, 8] };
  function btn(kind, b, o, fn) {
    const e = at(el("button", `btn ${kind}${o.on ? " on" : ""}${o.cls ? " " + o.cls : ""}`), b), [px, py] = PAD[kind], i = el("span", "in"), w = b[2] - px * 2, h = b[3] - py * (kind === "sign" ? 1.9 : 2); e.type = "button"; e.setAttribute("aria-label", o.label || o.text); if (o.on != null) e.setAttribute("aria-pressed", String(!!o.on));
    if (o.icon) { const k = kind === "disc" ? Math.min(b[2], b[3]) * .56 : Math.min(h, o.text ? (o.size || Math.min(h, 30)) : Math.min(w, h) * .92); i.innerHTML = `<i class="ic" style="font-size:${k}px">${ICON[o.icon]}</i>`; i.dataset.ic = k; }
    if (o.text) { const k = o.icon ? Number(i.dataset.ic) + 7 : 0, t = el("span", "t"), title = kind === "sign"; Type.put(t, o.text, w - k, h, { max: o.max || (title ? b[3] * .4 : 30), min: 13, lh: 1.2, font: title ? "title" : "extra" }); if (t.dataset.tight) e.dataset.tight = o.text; i.appendChild(t); }
    e.appendChild(i); if (o.off) e.disabled = true; e.addEventListener("click", (v) => { v.stopPropagation(); S.unlock(); if (!e.disabled) fn(v); }); return e;
  }

  function show(name, draw, more) { S.stop(); if (cur && cur.leave) cur.leave(); layer.innerHTML = ""; toastOff(); cur = { name, draw, ...(more || {}) }; S.music(!!(cur.music && Save.data.music)); redraw(); }
  function redraw() { if (!cur) return; const w = window.innerWidth, h = window.innerHeight; root.style.setProperty("--u", Layout.base(w, h).u + "px"); const n = cur.draw(w, h); app.className = cur.name + (h > w ? " tall" : ""); swap(app, n); if (cur.after) cur.after(n); }
  function resized() { if (cur && cur.resized) cur.resized(); redraw(); if (UI.sheet) UI.sheet.redraw(); }
  const later = () => { clearTimeout(timer); timer = setTimeout(resized, 60); }; let wide = 0;
  window.addEventListener("resize", () => { const k = window.innerWidth + "x" + window.innerHeight; if (k !== wide) { wide = k; later(); } }); window.addEventListener("orientationchange", () => setTimeout(later, 250));

  const back = (L, fn, icon) => btn("disc", L.back, { icon: icon || "back", label: "뒤로 가기" }, fn);
  const heading = (L, t) => { const [x, y, w, h] = L.title, r = Type.fit(t, w - 40, h * .8, { max: h * .62, font: "title", lh: 1.1 }), tw = Math.min(w, Type.width(t, "title") * r.size + r.size * 1.5), e = div("heading", [x + (w - tw) / 2, y + h * .08, tw, h * .84]), i = el("h2", "in"); Type.put(i, t, tw - 8, h * .84, { max: r.size, font: "title", lh: 1.1 }); e.appendChild(i); return e; };
  function soundBtn(L) { return btn("disc", L.sound, { icon: Save.data.mute ? "mute" : "sound", label: Save.data.mute ? "소리 켜기" : "소리 끄기" }, () => { Save.data.mute = !Save.data.mute; Save.write(); if (Save.data.mute) S.stop(); S.music(!!(cur.music && Save.data.music)); redraw(); }); }
  // 읽어 주는 단추. 기호는 말로 바꿔 읽어요.
  const speech = (t) => t.replace(/↔/g, "와").replace(/(\d+)°/g, "$1도").replace(/→/g, ", ").replace(/\s+/g, " ").trim();
  const sayBtn = (b, t) => { const e = el("button", "say-btn", ICON.say); at(e, b); e.type = "button"; e.style.fontSize = b[2] * .72 + "px"; e.setAttribute("aria-label", "읽어 주기"); e.addEventListener("click", (v) => { v.stopPropagation(); S.unlock(); e.classList.add("on"); S.say(speech(typeof t === "function" ? t() : t)).then(() => e.classList.remove("on")); }); return e; };

  // 가운데에 펼치는 종이. build(너비, 높이, 닫기)는 안쪽 자리에 놓을 것들을 돌려줘요. 화면을 돌리면 다시 그려요.
  function sheet(size, build, onClose) {
    const v = el("div", "veil"); swap(layer, v);
    const me = { redraw() { const w = window.innerWidth, h = window.innerHeight, [mw, mh] = size(w, h), W = Math.min(w - 16, mw), H = Math.min(h - 16, mh), p = div("paper", [(w - W) / 2, (h - H) / 2, W, H]); p.append(...build(W, H, close, Layout.base(w, h).u).filter(Boolean)); swap(v, p); }, close };
    function close(quiet) { if (UI.sheet !== me) return; UI.sheet = null; S.stop(); v.remove(); if (onClose && quiet !== true) onClose(); }
    v.addEventListener("click", (e) => { if (e.target === v && me.easy) close(); }); UI.sheet = me; me.redraw(); return me;
  }
  let tt = 0; const toastOff = () => { document.querySelectorAll(".toast").forEach((t) => t.remove()); clearTimeout(tt); };
  function toast(t) { toastOff(); const w = window.innerWidth, h = window.innerHeight, u = Layout.base(w, h).u, tw = Math.min(w - 24, Type.width(t, "bold") * u * 1.1 + 60), e = div("toast", [(w - tw) / 2, h - u * 7.5, tw, u * 3.6]), i = el("div", "in"); Type.put(i, t, tw - 40, u * 2.8, { max: u * 1.1 }); e.appendChild(i); e.setAttribute("role", "status"); document.body.appendChild(e); tt = setTimeout(toastOff, 2600); }
  const wait = (ms) => new Promise((r) => setTimeout(r, UI.fast ? 0 : ms));
  const thumb = (q, s, o) => { const { W, H } = SunRules.size(q), f = Math.max(5, s * .2), e = el("div", "thumb"); e.style.cssText = `width:${W * s + f * 2}px;height:${H * s + f * 2}px`; const fr = div("frame", [0, 0, W * s + f * 2, H * s + f * 2]); fr.style.borderWidth = f + "px"; const g = div("gl", [f, f, W * s, H * s]); g.innerHTML = Art.pane(q, s, o); e.append(g, fr); e.size = [W * s + f * 2, H * s + f * 2]; return e; };
  const UI = window.UI = { el, at, div, text, btn, show, redraw, back, heading, soundBtn, sayBtn, speech, toast, wait, thumb, fast: false, sheet: null, get cur() { return cur; } };
  UI.open = sheet;
})();
