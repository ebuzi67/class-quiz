// 반짝반짝 회로 공방: 전자석 고물상의 크레인. 회로판에서 만든 스위치로 붙이고 떼요.
// 놀이 규칙(step)은 화면 없이도 돌아가요. 자리는 0(왼쪽 끝)~1(오른쪽 끝).
(function (root) {
  "use strict";
  const D = root.CircuitPuzzles || require("./puzzles.js"), GOAL = .84;
  // 물건 하나가 전자석에 어떻게 되는지: "up" 붙어서 들림, "try" 살짝 들렸다 내려앉음, "no" 안 붙음, "push" 밀려남, "pull" 끌려옴
  function meet(kind, level, pole) { const [, iron, need] = D.LOADS[kind]; if (!level || !iron) return "no"; if (kind === "cart") return pole === "S" ? "push" : "pull"; return level >= need ? "up" : "try"; }
  function make(q, level, pole) {
    const n = q.crane.sort.length, C = { q, level, pole, x: .5, closed: false, held: -1, perm: false, items: q.crane.sort.map((kind, i) => ({ kind, x: n === 1 ? (q.crane.load === "cart" ? .45 : .24) : .1 + i * .165, done: false })), last: null, end: false };
    if (q.crane.load === "cart") C.x = .2; const under = () => { let b = -1; C.items.forEach((t, i) => { if (!t.done && Math.abs(t.x - C.x) < .085 && (b < 0 || Math.abs(t.x - C.x) < Math.abs(C.items[b].x - C.x))) b = i; }); return b; };
    C.under = under; C.on = () => C.perm || C.closed;
    C.move = (x) => { C.x = Math.max(0, Math.min(1, x)); if (C.held >= 0) C.items[C.held].x = C.x; return C.x; };
    // 스위치 닫기: 가까운 물건이 붙는지 봐요
    C.grab = () => { const i = C.items.findIndex((t) => t.kind === "cart" && !t.done); if (i >= 0) { if (Math.abs(C.items[i].x - C.x) > .36) return (C.last = "empty"); const m = meet("cart", C.level, C.pole); if (m === "push") { C.items[i].done = true; C.items[i].x = 1.25; C.end = true; } else C.items[i].x = C.x + .1; return (C.last = m); } const k = under(); if (k < 0) return (C.last = "empty"); const m = meet(C.items[k].kind, C.level, C.pole); if (m === "up") C.held = k; return (C.last = m); };
    C.toggle = () => { if (C.perm) return (C.last = "stuck"); if (C.end) return null; C.closed = !C.closed; if (C.closed) return C.grab(); return C.release(); };
    C.release = () => { if (C.held < 0) return (C.last = null); const t = C.items[C.held]; C.held = -1; if (t.x >= GOAL - .1) { t.done = true; C.end = C.items.every((v) => v.done || !D.LOADS[v.kind][1]); return (C.last = C.end ? "end" : "more"); } return (C.last = "less"); };
    // 영구 자석으로 바꿔 보기: 못은 붙지만 내려놓을 수 없어요
    C.swap = () => { C.perm = !C.perm; C.closed = false; if (C.held >= 0) { const t = C.items[C.held]; t.x = Math.min(t.x, .7); C.held = -1; } if (C.perm) C.items.forEach((t) => { if (t.kind === "nails") { t.done = false; t.x = .2; } }); C.last = null; if (!C.perm) C.items.forEach((t) => { if (t.kind === "nails") t.done = true; }); }; return C;
  }
  root.CraneRules = { make, meet, GOAL }; if (typeof module !== "undefined") { module.exports = root.CraneRules; return; }

  const { el, at, div, text, btn } = UI, W = Words, T = W.C, S = Sound, app = document.getElementById("app"), SIZE = { nails: [1, .82], steelcan: [.62, .96], alucan: [.54, .96], bottle: [.38, 1.12], pipe: [1.3, .7], beam: [1.35, .93], cart: [1.15, .99] };
  let C = null, G = null, L = null, back = null, note = "", refs = {}, drag = null, timer = 0;
  function start(g, then) { G = g; C = make(g.q, g.s ? CircuitRules.look(g.q, { ...g.s, closed: true }).level : 1, CircuitRules.poleOf(g.q, CircuitRules.look(g.q, { ...g.s, closed: true }))); back = then; note = g.q.crane.load === "cart" ? T.upCart : T.start; UI.show("crane", draw, { leave: () => clearTimeout(timer) }); }
  const px = (x) => L.minX + (L.maxX - L.minX) * x;
  function draw(w, h) {
    L = Layout.crane(w, h); const rootE = el("div", "wrap night crane-wrap"), q = C.q, place = D.PLACES[3]; rootE.append(UI.back(L, () => { S.sfx("page"); Village.place("magnet"); }), text("night-title l", [L.title[0], L.title[1], L.title[2] + L.reset[2], L.title[3]], `${place.name} ${q.id.split("-")[1]}  ${q.scene}`, { max: L.title[3] * .5, font: "title", lh: 1.15 }), UI.soundBtn(L));
    const [X, Y, W0, H] = L.yard, yard = div("yard", L.yard), rel = (b) => [b[0] - X, b[1] - Y, b[2], b[3]], pic = (f, b, cls) => { const e = at(el("img", cls || ""), rel(b)); e.src = `img/${f}.webp`; e.alt = ""; e.draggable = false; return e; }, s = L.item, gy = L.ground; yard.append(div("ground", [0, gy - Y - s * .16, W0, H]));
    const hw = Math.min(H * .62, W0 * .3); yard.append(pic("house/magnet_on", [X + W0 * .5 - hw * .75, gy - hw * .98, hw, hw * .78], "far")); if (q.crane.load === "cart" || q.crane.load === "beam") { const gw = s * 2.1; yard.append(pic("yard/gate", [px(1) - gw * .72, gy - gw * .46, gw, gw * .4825])); } else { const cw = s * 1.75; yard.append(pic("yard/cargo", [px(CraneRules.GOAL) - cw * .5, gy - cw * .50, cw, cw * .5235], "cargo")); }
    const gt = div("gantry", rel(L.gantry)), gk = L.gantryK; gt.style.borderWidth = `${110 * gk}px ${95 * gk}px`; yard.append(gt); refs.items = C.items.map((t) => { const [a, b] = SIZE[t.kind], e = pic("things/" + t.kind, [0, 0, s * a, s * b], "item"); yard.append(e); return e; });
    const rope = div("rope", [0, 0, 5, 10]), pul = pic("yard/pulley", [0, 0, s * .5, s * .45]), mg = div("mag", [0, 0, L.mag * .87, L.mag]); refs.mag = mg; refs.rope = rope; refs.pulley = pul; yard.append(rope, pul, mg); rootE.append(yard);
    rootE.append(div("note talk", L.talk)); const tk = div("talk-in", [0, 0, w, h]); refs.talk = tk; rootE.append(tk); setTimeout(() => {}, 0); place0(); talk(); return rootE;
  }
  // 전자석과 물건의 자리. 물건이 들리면 전자석 바로 아래에 붙어요
  function place0() {
    const [X, Y] = L.yard, s = L.item, mx = px(C.x) - X, rail = L.railY - Y, load = C.held >= 0 ? C.items[C.held] : null, tall = Math.max(...C.items.map((t) => SIZE[t.kind][1])) * s, low = L.ground - Y - tall - L.mag - 6, up = Math.max(rail + 18, low - s * .55), my = load ? up : low, put = (e, x, y) => { e.style.left = x + "px"; e.style.top = y + "px"; };
    put(refs.mag, mx - L.mag * .87 * .49, my); const key = [C.perm, C.closed, C.pole, L.mag].join(); // 그림은 바뀔 때만 다시 넣어요. 옮길 때마다 넣으면 깜박여요
    if (refs.mag.dataset.key !== key) { refs.mag.dataset.key = key; const r = L.mag * .13, W1 = L.mag * .87; refs.mag.innerHTML = C.perm ? '<img class="perm" src="img/things/barmagnet.webp" alt="">' : '<img src="img/parts/magnet.webp" alt="">' + (C.closed ? `<div style="position:absolute;left:0;top:0"><svg width="${W1}" height="${L.mag}">${Draw.badge(W1 * .8, L.mag * .1, r, C.pole === "N" ? "S" : "N")}${Draw.badge(W1 * .8, L.mag * .92, r, C.pole, true)}</svg></div>` : ""); }
    refs.mag.classList.toggle("on", C.on());
    put(refs.pulley, mx - s * .25, rail - s * .24); put(refs.rope, mx - 2.5, rail); refs.rope.style.height = Math.max(4, my - rail + (C.perm ? L.mag * .3 : 4)) + "px";
    C.items.forEach((t, i) => { const [a, b] = SIZE[t.kind], e = refs.items[i], w = s * a, h = s * b, held = C.held === i, cargo = t.done && t.kind !== "cart" && t.kind !== "beam", x = t.done && t.kind === "beam" ? px(1.0) - X : px(t.x) - X; put(e, x - w / 2, held ? my + L.mag - 5 : L.ground - Y - h - (cargo ? s * .36 : 0)); e.style.zIndex = held ? 3 : cargo ? 1 : 2; e.style.opacity = t.kind === "beam" && t.done ? .0 : 1; }); if (C.items.some((t) => t.kind === "cart")) refs.items.forEach((e) => e.classList.add("roll"));
  }
  function talk() {
    const tk = refs.talk, q = C.q; tk.innerHTML = ""; const acts = C.end ? [["좋아요", () => { S.sfx("tap"); back(); }]] : null, extra = C.end && q.id === "magnet-1" || C.perm; tk.append(UI.sayBtn(L.say, note), text("l", acts || extra ? L.text2 : L.text, note, { max: L.u * 1.5 }));
    if (extra) { const [x, y, w, h] = L.act, half = (w - 8) / 2; if (C.perm) tk.append(btn("note", L.act, { text: T.permBack, max: L.u * 1.25 }, swap)); else tk.append(btn("note", [x, y, half, h], { text: T.perm, max: L.u * 1.15 }, swap), btn("sign", [x + half + 8, y, half, h], { text: "좋아요", max: L.u * 1.5 }, acts[0][1])); } else if (acts) tk.append(btn("sign", L.act, { text: acts[0][0], max: L.u * 1.6 }, acts[0][1]));
    const sw = at(el("button", "bigswitch btn" + (C.closed ? " on" : "")), L.switch), [, , w, h] = L.switch, cap = L.u * 1.7, iw = Math.min(w * .8, (h - cap) * 1.5), k = iw / 282; sw.type = "button"; sw.setAttribute("aria-label", C.closed ? T.off : T.on); sw.disabled = C.end && !C.perm; const y = Math.max(0, h - cap - 124 * k - 2); sw.innerHTML = `<svg width="${w}" height="${h - cap}" viewBox="0 0 ${w} ${h - cap}"><g transform="translate(${(w - iw) / 2} ${y})">${Draw.pic("parts/switch", 0, 0, iw, 124 * k)}<g transform="translate(${64 * k} ${33 * k}) rotate(${C.closed ? 0 : -24})">${Draw.pic("parts/lever", -19 * k, -59 * k, 243 * k, 77 * k)}</g></g></svg>`; sw.append(text("x", [0, h - cap, w, cap], C.closed ? T.off : T.on, { max: L.u * 1.2, lh: 1.1, font: "extra" })); sw.addEventListener("click", (e) => { e.stopPropagation(); S.unlock(); flip(); }); tk.append(sw);
  }
  function swap() { S.sfx("snap"); C.swap(); note = C.perm ? T.start.split(" ").slice(0, 4).join(" ") + "." : W.P["magnet-1"].done; if (C.perm) note = "영구 자석을 못 상자 위로 옮겨 봐요."; place0(); talk(); }
  const SAYS = { up: () => T.up, try: () => T.weak, no: () => T.no, empty: () => T.empty, push: () => T.push, pull: () => T.pull, end: () => W.P[C.q.id].done, more: () => T.more, less: () => T.less, stuck: () => T.permNo };
  function flip() {
    clearTimeout(timer); const r = C.toggle(); if (r === null && C.end) return; S.sfx(C.closed ? "switch" : "switch"); note = r ? SAYS[r]() : C.q.crane.load === "cart" ? T.upCart : T.start; if (r === "up") S.sfx("magnet"); if (r === "push") S.sfx("roll"); if (r === "end" || r === "push") S.sfx("right"); if (r === "less" || r === "more") S.sfx("drop"); place0(); talk();
    if (r === "try") { const k = C.under(), e = refs.items[k]; if (e) { e.classList.remove("heave"); void e.offsetWidth; e.classList.add("heave"); } } if (C.closed && !C.end) timer = setTimeout(() => { if (UI.cur.name === "crane" && C.closed) { note = T.long; talk(); } }, 15000);
  }
  function slide(x) { const was = C.held; C.move((x - L.minX) / (L.maxX - L.minX)); if (C.perm && C.held < 0) { const k = C.under(); if (k >= 0 && C.items[k].kind === "nails") { C.held = k; C.items[k].x = C.x; S.sfx("magnet"); note = T.permUp; talk(); } } if (was >= 0 && !C.perm) { const n = C.x >= CraneRules.GOAL - .1 ? T.drop : T.up; if (n !== note) { note = n; talk(); } } place0(); }
  const live = () => UI.cur && UI.cur.name === "crane" && C && L && !UI.sheet, inY = (e) => e.clientX >= L.yard[0] && e.clientX <= L.yard[0] + L.yard[2] && e.clientY >= L.yard[1] && e.clientY <= L.yard[1] + L.yard[3];
  app.addEventListener("pointerdown", (e) => { if (!live() || (e.target.closest && e.target.closest("button")) || !inY(e) || (C.end && !C.perm)) return; S.unlock(); try { app.setPointerCapture(e.pointerId); } catch (v) { /* 없음 */ } drag = { id: e.pointerId, dx: Math.abs(e.clientX - px(C.x)) < L.mag * .6 ? px(C.x) - e.clientX : 0 }; refs.mag.parentNode.classList.add("quick"); slide(e.clientX + drag.dx); });
  app.addEventListener("pointermove", (e) => { if (live() && drag && drag.id === e.pointerId) slide(e.clientX + drag.dx); });
  ["pointerup", "pointercancel"].forEach((n) => app.addEventListener(n, () => { if (drag) { drag = null; if (live()) refs.mag.parentNode.classList.remove("quick"); } }));
  window.Crane = { start, get C() { return C; }, get L() { return L; }, flip, slide };
})(typeof window !== "undefined" ? window : globalThis);
