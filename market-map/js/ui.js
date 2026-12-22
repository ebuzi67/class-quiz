// 우리 동네 장터 지도: 화면 공통 도구(자리 잡기, 버튼, 쪽지, 끌기)
(function () {
  "use strict";
  const { ICON } = window.Art, S = window.Sound, app = document.getElementById("app"), layer = document.getElementById("layer");
  const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => [...(r || document).querySelectorAll(q)];
  const el = (tag, cls, html, at) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (at) e.dataset.r = at; return e; };
  // kind: sign(나무 푯말) blue(쪽빛 푯말) note(종이) round(둥근 종이)
  function btn(kind, html, label, fn, at) { const b = el("button", "btn " + kind, html, at); b.type = "button"; b.setAttribute("aria-label", label); b.addEventListener("click", (e) => { e.stopPropagation(); S.unlock(); if (!b.disabled) fn(e); }); return b; }
  const wait = (ms) => new Promise((r) => setTimeout(r, UI.fast ? 0 : ms));
  let cur = null, seq = 0;

  // 화면 바꾸기. lay는 js/layout.js의 이름, data-r이 붙은 것은 그 자리로 가요.
  function show(name, node, lay, more) {
    seq++; S.stop(); if (cur && cur.leave) cur.leave(); layer.innerHTML = ""; app.innerHTML = ""; app.className = name; app.appendChild(node); cur = { name, node, lay, ...(more || {}) }; place(); return seq;
  }
  function place() {
    if (!cur) return; const w = window.innerWidth, h = window.innerHeight, L = window.Layout[cur.lay](w, h); document.documentElement.style.setProperty("--u", L.u + "px"); document.body.classList.toggle("tall", h > w); cur.L = L;
    $$("[data-r]", cur.node).forEach((e) => { const b = L[e.dataset.r]; if (!b) return; e.style.left = b[0] + "px"; e.style.top = b[1] + "px"; e.style.width = b[2] + "px"; e.style.height = b[3] + "px"; e.style.setProperty("--w", b[2] + "px"); e.style.setProperty("--h", b[3] + "px"); }); grids();
    if (cur.placed) cur.placed(L); $$(".fit", document.body).forEach(fit);
  }
  // 나란한 것들의 자리: data-grid="가로 화면 칸 수,세로 화면 칸 수,사이,위 여백(기본 크기의 몇 배),가장 넓은 너비"
  function grids() {
    const L = cur.L, tall = window.innerHeight > window.innerWidth;
    $$("[data-grid]", cur.node).forEach((e) => {
      const host = e.closest("[data-r]"), b = L[host.dataset.r], edge = host.classList.contains("note") ? 15 : 0, [wide, high, gap, top, most] = e.dataset.grid.split(",").map(Number), kids = [...e.children], n = kids.length; if (!b || !n) return;
      const c = Math.min(tall ? high : wide, n), rows = Math.ceil(n / c), W = b[2] - edge * 2, H = b[3] - edge * 2 - top * L.u, cw = Math.min((W - gap * (c - 1)) / c, most ? most * L.u : 1e4), ch = (H - gap * (rows - 1)) / rows, x0 = (W - cw * c - gap * (c - 1)) / 2;
      if (e !== host) { e.style.position = "relative"; e.style.width = W + "px"; e.style.height = H + "px"; }
      kids.forEach((k, i) => { const s = k.style; s.position = "absolute"; s.left = x0 + (i % c) * (cw + gap) + "px"; s.top = Math.floor(i / c) * (ch + gap) + "px"; s.width = cw + "px"; s.height = ch + "px"; s.setProperty("--w", cw + "px"); s.setProperty("--h", ch + "px"); });
    });
  }
  // 글이 자리를 넘으면 글자를 조금씩 줄여요
  function fit(e) { e.style.fontSize = ""; if (!e.clientHeight) return; let s = parseFloat(getComputedStyle(e).fontSize), n = 0; while (n++ < 24 && s > 13 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) { s *= .95; e.style.fontSize = s + "px"; } }
  // 글자 모양이 늦게 오면 글자 너비가 달라지니, 다 온 뒤에 한 번 더 맞춰요
  if (document.fonts) { document.fonts.ready.then(place); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", place); }
  let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(place, 60); };
  window.addEventListener("resize", later); window.addEventListener("orientationchange", () => { place(); setTimeout(place, 350); });

  const soundBtn = () => { const b = btn("round", Save.data.mute ? ICON.mute : ICON.sound, "소리 켜기 끄기", () => { Save.data.mute = !Save.data.mute; Save.write(); b.innerHTML = Save.data.mute ? ICON.mute : ICON.sound; if (Save.data.mute) { S.stop(); S.music(false); } else if (cur && cur.music) S.music(true); }, "sound"); return b; };
  const backBtn = (fn, icon) => btn("round", icon || ICON.back, "뒤로 가기", fn, "back");
  const heading = (t) => el("h2", "heading fit", `<span>${t}</span>`, "title");
  // 읽어 주는 단추가 붙은 글. 단위(m)는 말로 바꿔 읽어요.
  const speech = (t) => t.replace(/<[^>]+>/g, " ").replace(/(\d[\d,]*)\sm\b/g, "$1미터").replace(/\s+/g, " ").trim();
  const sayBtn = (text) => btn("say-btn", ICON.say, "읽어 주기", (e) => { const b = e.currentTarget; b.classList.add("on"); S.say(speech(typeof text === "function" ? text() : text)).then(() => b.classList.remove("on")); });

  // 가운데에 펼치는 종이. close가 없으면 안쪽 단추로만 닫혀요.
  function open(node, cls, close) {
    const v = el("div", "veil"), p = el("div", "paper " + (cls || "")); p.appendChild(node); if (close) p.appendChild(btn("x", ICON.close, "닫기", shut)); v.appendChild(p); if (close) v.addEventListener("click", (e) => { if (e.target === v) shut(); }); layer.innerHTML = ""; layer.appendChild(v); $$(".fit", v).forEach(fit);
    function shut() { if (v.parentNode) { S.stop(); v.remove(); if (typeof close === "function") close(); } } return shut;
  }
  let toastTimer = 0;
  function toast(text) { $$(".toast").forEach((t) => t.remove()); const t = el("div", "toast", text); t.setAttribute("role", "status"); document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 2600); }

  // 끌기와 누르기를 함께: tap(누름), move(x, y), drop(x, y). 손을 대고 8px 넘게 움직이면 끌기예요.
  function drag(e, o) {
    let id = null, sx, sy, ghost = null, moved = false; e.style.touchAction = "none";
    const end = () => { if (ghost) ghost.remove(); ghost = null; id = null; e.classList.remove("away"); };
    e.addEventListener("pointerdown", (v) => { if (id !== null || (o.off && o.off())) return; id = v.pointerId; sx = v.clientX; sy = v.clientY; moved = false; try { e.setPointerCapture(id); } catch (x) { /* 없음 */ } });
    e.addEventListener("pointermove", (v) => {
      if (v.pointerId !== id) return; if (!moved && Math.hypot(v.clientX - sx, v.clientY - sy) < 8) return;
      if (!moved) { moved = true; S.unlock(); S.sfx("pick"); const src = o.pic ? $(o.pic, e) : e; if (src) { const b = src.getBoundingClientRect(); ghost = src.cloneNode(true); ghost.removeAttribute("data-r"); ghost.classList.add("ghosting"); ghost.style.cssText = `width:${b.width}px;height:${b.height}px`; document.body.appendChild(ghost); ghost.half = [b.width / 2, b.height / 2]; } e.classList.add("away"); }
      if (ghost) ghost.style.transform = `translate(${v.clientX - ghost.half[0]}px, ${v.clientY - ghost.half[1]}px)`; if (o.move) o.move(v.clientX, v.clientY); v.preventDefault();
    });
    e.addEventListener("pointerup", (v) => { if (v.pointerId !== id) return; const m = moved; end(); if (m) { e.skip = Date.now(); o.drop(v.clientX, v.clientY); } });
    e.addEventListener("pointercancel", (v) => { if (v.pointerId === id) end(); });
    e.addEventListener("click", (v) => { v.stopPropagation(); if (e.skip && Date.now() - e.skip < 400) { e.skip = 0; return; } S.unlock(); if (!(o.off && o.off())) o.tap(); });
  }
  const over = (e, x, y, pad) => { const b = e.getBoundingClientRect(), p = pad || 0; return x >= b.left - p && x <= b.right + p && y >= b.top - p && y <= b.bottom + p; };
  const pop = (e, cls) => { if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const UI = window.UI = { $, $$, el, btn, wait, show, place, grids, fit, open, toast, drag, over, pop, soundBtn, backBtn, heading, sayBtn, speech, fast: false, get seq() { return seq; }, get cur() { return cur; }, layer };
})();
