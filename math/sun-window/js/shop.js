// 햇살 유리창 공방: 공방 화면. 조각을 끌거나 눌러 끼우고, 뒤집고, 돌려요.
// 규칙은 js/game.js, 자리는 js/layout.js가 맡고, 여기서는 그리기와 손가락 움직임만 다뤄요.
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, { Game, say: changed, PRESS } = SunGame, R = SunRules, S = Sound, WORD = { right: "오른쪽으로 뒤집으면", left: "왼쪽으로 뒤집으면", up: "위쪽으로 뒤집으면", down: "아래쪽으로 뒤집으면", cw: "시계 방향으로 90° 돌리면", ccw: "시계 반대 방향으로 90° 돌리면" };
  let q, G, L, msg, cache, anim, drag, dots, compare, hint, busy, over, blink, settle, token = 0, down = null;

  function hello() {
    if (G.clear) return "그림이 없는 맑은 유리예요. 모양을 잘 살펴봐요."; const n = q.id.split("-");
    if (n[1] === "1") return { library: "조각을 끌어서 유리창의 빈자리에 끼워요.", post: "화살표를 누르면 조각이 뒤집혀요. 그대로 맞는 조각도 있어요.", greenhouse: "둥근 화살표를 누르면 조각이 90°씩 돌아가요.", market: "뒤집기와 돌리기 가운데 하나만 골라서 움직여요." }[n[0]];
    return "빈자리에 맞는 조각을 찾아봐요.";
  }
  function start(id) {
    q = SunPuzzles.PUZZLES.find((p) => p.id === id); G = new Game(q, Save.data.teacher.recall); cache = new Map(); anim = drag = compare = hint = dots = null; busy = over = blink = false; settle = null; down = null; token++; msg = G.ask ? "" : hello();
    UI.show("shop", draw, { leave: () => { token++; cache = new Map(); }, resized: () => { token++; anim = drag = dots = null; busy = false; down = null; if (over) finish(); }, after: play });
    [Art.scene(q)].forEach((src) => { const i = new Image(); i.src = src; });
  }
  // 한 번 만든 조각 그림은 다시 써서 깜박이지 않게 해요
  function node(kind, key, move, s) { const k = [kind, key, move, s].join(); let n = cache.get(k); if (!n) { n = el("div", "at", Art.piece(q, key, move, s, { flat: kind === "ghost" })); n.dataset.k = key; n.dataset.kind = kind; n.dataset.move = move; cache.set(k, n); } n.className = "at" + (kind === "ghost" ? " ghost" : ""); n.style.cssText = ""; return n; }
  const put = (n, x, y) => { n.style.left = x + "px"; n.style.top = y + "px"; return n; }, dim = (cells) => Art.box(cells);
  const benchXY = (key, move) => { const c = R.movedCells(q, key, move), { w, h } = dim(c), line = G.slides && (key === q.star || Save.data.teacher.recall === "all"); return [...Layout.benchSpot(L, q, key, w, h, line), w, h]; };

  function draw(w, h) {
    L = Layout.shop(w, h, q); if (G.turnScreen(L.tall)) { compare = null; msg = ""; } const s = L.s, [gx, gy] = L.grid, root = el("div", "wrap shop-wrap"), add = (...n) => root.append(...n.filter(Boolean)), place = G.place, no = q.id.split("-")[1], ask = G.ask, steps = ask && ask.type === "steps", shape = ask && ask.type === "shape";
    add(UI.back(L, () => { S.sfx("page"); Village.place(place.id); }), text("tt l", L.title, `${place.name} ${no}  ${q.scene}`, { max: L.title[3] * .66, font: "title", lh: 1.1 }));
    // 유리창
    let base = cache.get("pane" + s); if (!base) { base = el("div", "at", Art.pane(q, s, { sketch: Number(no) < 3 || (G.clear && Save.data.teacher.sketch) })); cache.set("pane" + s, base); }
    const shade = div("shadow", L.window); add(shade, put(base, gx, gy));
    G.keys.forEach((k) => { const p = G.placed[k]; if (!p || (anim && anim.key === k) || (drag && drag.key === k)) return; const n = node("in", k, p.move, s); if (settle === k) n.classList.add("settle"); add(put(n, gx + p.x * s, gy + p.y * s)); if (G.marks.has(k)) add(put(el("div", "at ringed", Art.ring(R.movedCells(q, k, p.move), s, { fill: 0 })), gx + p.x * s, gy + p.y * s)); });
    const frame = div("frame", L.window); frame.style.borderWidth = L.frame + "px"; add(frame);
    // 작업대
    add(div("bench", L.bench)); if (L.benchGrid) add(track(s, gx, gy));
    if (steps) { const h0 = R.home(q, ask.key); add(put(el("div", "at ringed", Art.ring(h0.cells.map(([x, y]) => [x - h0.x, y - h0.y]), s, { dash: true, fill: .2 })), gx + h0.x * s, gy + h0.y * s)); }
    if (G.bench || anim) bench(root, s); if (hint && hint.step && G.bench && G.bench.key === hint.key) { const c = hint.at.cells.map(([x, y]) => [x - hint.at.x, y - hint.at.y]); add(put(el("div", "at ringed", Art.ring(c, s, { dash: true, fill: .2 })), gx + hint.at.x * s, gy + hint.at.y * s)); if (hint.fly) { const [x, y] = benchXY(hint.key, G.code), f = el("div", "at fly", Art.piece(q, hint.key, G.code, s)); f.style.setProperty("--dx", gx + hint.at.x * s - x + "px"); f.style.setProperty("--dy", gy + hint.at.y * s - y + "px"); add(put(f, x, y)); } }
    controls(add, shape); add(div("shelf", L.shelf)); shape ? options(add) : shelf(add); talk(add, steps, shape); if (over) sunlight(add, w, h);
    if (drag) { drag.ring = el("div", "at"); add(drag.ring); const n = node("drag", drag.key, drag.move, s); n.classList.add("float"); drag.node = n; add(n); follow(); }
    settle = null; blink = false; return root;
  }
  // 도서관: 유리창과 작업대의 모눈이 한 칸 띄고 이어져요
  function track(s, gx, gy) { const [bx, by] = L.benchGrid; let d = ""; for (let x = 0; x <= L.W; x++) d += `M${bx + x * s} ${by}v${L.H * s}`; for (let y = 0; y <= L.H; y++) d += `M${bx} ${by + y * s}h${L.W * s}`; let g = ""; if (L.tall) { const y = gy + L.H * s; for (let x = 0; x <= L.W; x++) g += `M${gx + x * s} ${y}v${s}`; } else { const x = gx + L.W * s; for (let y = 0; y <= L.H; y++) g += `M${x} ${gy + y * s}h${s}`; } const e = el("div", "at", `<svg width="1" height="1"><path d="${d}${g}" fill="none" stroke="${Art.INK}" stroke-opacity=".34" stroke-width="1.6" stroke-dasharray="${s * .09} ${s * .075}"/></svg>`); return put(e, 0, 0); }
  function bench(root, s) {
    const add = (n) => root.append(n);
    if (anim) { const n = node("anim", anim.key, anim.from, s), [x, y] = anim.xy || benchXY(anim.key, anim.from); if (anim.ghost !== false) { const g = benchXY(anim.key, "S"); add(put(node("ghost", anim.key, "S", s), g[0], g[1])); } add(put(n, x, y)); anim.node = n; return; }
    const { key } = G.bench, code = G.code, [x, y] = benchXY(key, code), cells = R.movedCells(q, key, code), lifted = drag && drag.key === key, start = R.startCells(q, key), [sx, sy] = benchXY(key, "S");
    if ((code !== "S" && !compare) || lifted) add(put(node("ghost", key, "S", s), sx, sy)); if (lifted) return;
    add(put(node("bench", key, code, s), x, y)); if (code !== "S" && !compare) add(put(el("div", "at", Art.dashed(start, s)), sx, sy));
    if (compare) { const box = dim(compare.chosen), mine = dim(cells), dx = Math.floor((mine.w - box.w) / 2), dy = Math.floor((mine.h - box.h) / 2), has = (l, a, b) => l.some((c) => c[0] === a && c[1] === b), chosen = compare.chosen.map(([a, b]) => [a + dx, b + dy]), odd = [...chosen.filter(([a, b]) => !has(cells, a, b)), ...cells.filter(([a, b]) => !has(chosen, a, b))]; odd.forEach(([a, b]) => add(put(el("div", "at", Art.sheet([[0, 0]], s)), x + a * s, y + b * s))); add(put(el("div", "at", Art.dashed(compare.chosen, s)), x + dx * s, y + dy * s)); }
    if (key === q.star) { const st = el("div", "starred", Art.ICON.star), u = L.u * 1.5; add(put(st, x - u * .55, y - u * .55)); }
    if (dots) { const m0 = R.markCell(q, key, "S"), m1 = R.markCell(q, key, code); [[sx, sy, m0], [x, y, m1]].forEach(([a, b, m]) => add(put(el("div", "dot"), a + (m[0] + .5) * s, b + (m[1] + .5) * s))); }
  }
  function controls(add, shape) {
    if (L.benchGrid) return; const b = G.bench, need = hint && hint.step >= 2 ? hint.kind : null, onKey = shape ? G.ask.press : b && b.dir, lit = (k) => k === onKey || (need && ((need === "뒤집기" && "leftrightupdown".includes(k)) || (need === "돌리기" && (k === "cw" || k === "ccw"))));
    const name = { left: "왼쪽으로 뒤집기", right: "오른쪽으로 뒤집기", up: "위쪽으로 뒤집기", down: "아래쪽으로 뒤집기", cw: "시계 방향으로 돌리기", ccw: "시계 반대 방향으로 돌리기" };
    Object.keys(name).forEach((k) => { if (L[k]) add(btn("disc", L[k], { icon: k, label: name[k], on: !!lit(k), off: !b }, () => arrow(k))); }); const o = { max: L.u * 1.05, lh: 1.1 };
    if (L.flipName) add(text("x blue l", L.flipName, "뒤집기", { ...o, font: "extra" })); if (L.turnName) add(text("x blue", L.turnName, "돌리기", { ...o, font: "extra" })); if (L.turnName2) add(text("x blue", L.turnName2, "돌리기", { ...o, font: "extra" })); if (L.cw) add(text("", L.cwName, "시계 방향", { ...o, max: L.u * .92 }), text("", L.ccwName, "시계 반대 방향", { ...o, max: L.u * .92 }));
    add(btn("note", L.reset, { icon: "redo", text: "처음 모양", off: !b || (G.code === "S" && !shape) }, () => { if (busy) return; S.sfx("back"); clear(); G.ask = null; G.reset(); msg = "처음 모양이에요. 어떻게 움직이면 맞을까요?"; UI.redraw(); }));
    const t = b && !anim ? changed(b) : ""; if (t) { const r = Type.fit(t, L.info[2] - 22, L.info[3] - 8, { max: L.u * 1.35, lh: 1.15, font: "extra" }), w = Math.min(L.info[2], Math.max(...r.lines.map((l) => Type.width(l, "extra"))) * r.size + 26), h = Math.min(L.info[3], r.lines.length * r.size * 1.15 + 14); const x = L.tall ? L.info[0] + L.info[2] - w : L.info[0] + (L.info[2] - w) / 2, e = div("info", [x, L.info[1] + (L.info[3] - h) / 2, w, h]); e.append(text("x", [0, 0, w, h], t, { max: r.size, lh: 1.15, font: "extra" })); add(e); }
  }
  function shelf(add) {
    G.keys.forEach((k) => { if (!G.shelf.includes(k) || (drag && drag.key === k)) return; const sl = L.slot[k], n = node("shelf", k, "S", L.c); if (blink) n.classList.add("blink"); add(put(n, sl.pic[0], sl.pic[1])); if (k === q.star) add(put(el("div", "starred", Art.ICON.star), sl.pic[0] - L.u * .7, sl.pic[1] - L.u * .7)); });
  }
  // 떠올리기의 세 모양
  function options(add) {
    const o = G.ask.options, [x, y, w, h] = L.pick, gap = L.p, cw = (w - gap * 2) / 3, big = o.map((v) => dim(v.cells)), c = Math.floor(Math.min((h - 30) / Math.max(...big.map((b) => b.h)), (cw - 34) / Math.max(...big.map((b) => b.w)), L.s * .7));
    o.forEach((v, i) => { const e = at(el("button", "option btn", Art.piece(q, G.ask.key, v.move, c)), [x + i * (cw + gap), y, cw, h]); e.type = "button"; e.setAttribute("aria-label", `모양 ${i + 1}`); e.addEventListener("click", (ev) => { ev.stopPropagation(); S.unlock(); choose(i); }); add(e); });
  }
  function talk(add, steps) {
    const b = steps ? L.sayAsk : L.say, k = Math.round(L.u * 2.1), m = div("man", L.man, '<img src="img/ui/grandpa.webp" alt="" draggable="false">'), sp = div("speech", b), t = said(); add(m, sp); sp.append(text("", [0, 0, b[2] - 24 - (L.tall ? 0 : k - 6), b[3] - 24 - (L.tall ? k - 8 : 0)], t, { max: L.u * 1.42 }), UI.sayBtn([b[2] - 24 - k + 8, L.tall ? b[3] - 24 - k + 8 : -6, k, k], t));
    if (steps) G.ask.options.forEach((n, i) => add(btn("disc", L.nums[i], { text: String(n), label: n + "칸", max: L.nums[i][3] * .52, cls: "num" }, () => walk(n)))); if (!steps || L.tall) { const e = at(el("button", `lamp btn${hint ? " on" : ""}${G.misses >= 3 ? " call on" : ""}`, "<b>도움</b>"), L.lamp); e.type = "button"; e.setAttribute("aria-label", "도움"); e.addEventListener("click", (v) => { v.stopPropagation(); S.unlock(); help(); }); add(e); }
  }
  function said() { const a = G.ask; if (a && a.type === "steps" && !msg) return `저 자리까지 ${a.portrait ? "위쪽" : "왼쪽"}으로 몇\u00a0칸 밀어야 할까요?`; if (a && a.type === "shape") return `${WORD[a.press]} 어떤 모양이 될까요?`; return msg || hello(); }

  // ── 움직이기 ──
  const clear = () => { compare = hint = dots = null; };
  function arrow(k) {
    if (busy || over || !G.bench) return; clear(); const r = G.press(k); if (!r) return; if (r.ask) { S.sfx("think"); UI.redraw(); return; }
    msg = r.again ? "처음 모양에서 다시 시작해요." : r.to === "S" ? "처음 모양으로 돌아왔어요." : "어디에 맞을까요? 빈자리로 끌어 봐요."; turn(r);
  }
  function turn(r) { const from = r.again ? "S" : r.from; S.sfx(PRESS[r.press] === "R" ? "turn" : "flip"); anim = { key: G.bench.key, from, press: r.press }; busy = true; UI.redraw(); after(660, () => { anim = null; busy = false; dots = true; UI.redraw(); after(1500, () => { dots = null; document.querySelectorAll(".dot").forEach((d) => d.remove()); }); if (r.then) r.then(); }); }
  function after(ms, fn) { const t = token; UI.wait(ms).then(() => { if (t === token) fn(); }); }
  // 그린 다음 움직이기 시작해요: 뒤집기는 종이를 넘기듯, 돌리기는 가운데를 축으로
  function play() {
    if (!anim || !anim.node) return; const n = anim.node, s = n.style, go = { right: "perspective(900px) rotateY(180deg)", left: "perspective(900px) rotateY(-180deg)", up: "perspective(900px) rotateX(180deg)", down: "perspective(900px) rotateX(-180deg)", cw: "rotate(90deg)", ccw: "rotate(-90deg)" }[anim.press] || (anim.by && `translate(${anim.by[0]}px, ${anim.by[1]}px)`); s.zIndex = 6; void n.offsetWidth; s.transition = `transform ${anim.by ? .8 : .62}s ease-in-out`; s.transform = go;
  }
  function choose(i) { if (busy || !G.ask) return; const c = G.choose(i); S.sfx(c.right ? "right" : "think"); msg = c.right ? "떠올린 모양과 꼭 같아요!" : "고른 모양과 다른 곳이 겨자색이에요. 어디가 다른지 살펴봐요."; turn({ ...c, again: false, then: () => { if (!c.right) { compare = c; UI.redraw(); } } }); }
  function walk(n) {
    if (busy || !G.ask) return; const key = G.ask.key, xy = benchXY(key, "S").slice(0, 2), r = G.chooseSteps(n), d = -n * L.s; S.sfx("slide"); clear(); anim = { key, from: "S", xy, by: r.portrait ? [0, d] : [d, 0] }; busy = true; msg = `${n}칸 밀어 볼게요.`; UI.redraw();
    after(r.right ? 860 : 1700, () => { anim = null; busy = false; if (r.right) { S.sfx("snap"); settle = key; msg = "맞아요! 모양과 방향은 그대로, 위치만 바뀌었어요."; done(); } else { S.sfx("back"); msg = `${n}칸 밀면 자리와 맞지 않아요. 같은 칸끼리 다시 세어 봐요.`; UI.redraw(); } });
  }
  function help() {
    if (busy || over) return; S.sfx("lamp"); compare = dots = null; const r = G.hint(); hint = r;
    if (!r.step) { msg = r.marks ? "겨자색 테두리 조각을 눌러 빼 봐요." : "선반에서 조각을 하나 골라요."; hint = null; UI.redraw(); return; }
    const inWay = r.block.length ? " 다른 조각이 있으니 먼저 빼요." : ""; if (r.step === 1) msg = "겨자색 테두리가 이 조각의 자리예요." + inWay; else if (r.step === 2) msg = r.kind === "밀기" ? "이 조각은 밀기만 하면 돼요." + (G.code === "S" ? "" : " 처음 모양으로 되돌려요.") : `이 조각은 ${r.kind}가 필요해요.`;
    else { const m = G.solve(); msg = "이렇게 움직이면 맞아요. 이제 직접 끼워 봐요." + inWay; if (m.from !== m.to) { r.fly = false; const b = G.bench, press = b.kind === "S" ? null : b.dir; if (press && m.to !== "R180") { turn({ press, from: "S", again: true, then: () => { r.fly = true; UI.redraw(); } }); return; } } r.fly = true; }
    UI.redraw();
  }

  // ── 끼우기 ──
  function done() {
    const j = G.judge(); hint = compare = null; if (G.done) { over = true; Save.finish(q.id, ""); msg = "창으로 햇살이 들어와요!"; S.sfx("done"); UI.redraw(); after(3000, () => finish()); return; }
    if (j.full) msg = G.marks.size ? "그림이 이어지지 않는 조각이 있어요. 빼서 처음 모양으로 되돌려 보세요." : "조각이 다른 자리에 있어요. 눌러서 빼 봐요."; else blink = true; if (j.full) G.miss(); UI.redraw();
  }
  function placed(key) { S.sfx("snap"); settle = key; msg = G.shelf.length || !G.bench ? "잘 끼웠어요. 다음 조각을 골라요." : "마지막 조각이에요."; done(); }
  function missed() { G.miss(); S.sfx("back"); msg = G.slides ? "여기에는 맞지 않아요. 빈자리 모양을 다시 봐요." : "여기에는 맞지 않아요. 다른 자리나 다른 움직임을 떠올려 봐요."; UI.redraw(); }
  function off(key) { S.sfx("pick"); clear(); G.take(key); msg = G.ask ? "" : "조각을 뺐어요. 처음 모양이에요."; UI.redraw(); }
  function raise(key) { S.sfx("pick"); clear(); G.raise(key); msg = G.ask ? "" : key === q.star && !G.slides && !G.asked.has(key) && Save.data.teacher.recall !== "off" ? "별표 조각이에요. 움직이기 전에 모양을 떠올려 봐요." : "이 조각은 어디에 맞을까요?"; }
  function finish() { if (!over) return; over = false; token++; const slid = G.slid[q.star]; Story.start(q.id, slid, L.tall); }
  // 완성: 납선이 이어지고, 햇살이 창을 지나 바닥에 색으로 비쳐요. 누르면 바로 넘어가요.
  function sunlight(add, w, h) {
    const [gx, gy, gw, gh] = L.grid, full = put(el("div", "at sunray", Art.pane(q, L.s, { full: true })), gx, gy), beam = div("sunray beam", [gx - gw * .1, gy, gw * 1.5, h - gy]), y = L.tall ? gy + gh + L.frame + 20 : L.shelf[1] - gh * .12, pool = div("sunray", [gx + gw * .28, y, gw * .96, Math.min(gh * .62, h - y)], `<div class="pool" style="width:100%;height:100%"><img src="${Art.scene(q)}" alt=""></div>`), veil = div("veil-tap", [0, 0, w, h]); veil.style.zIndex = 20; veil.addEventListener("click", () => finish()); add(full, pool, beam, veil);
  }

  // ── 손가락 ── 자리 계산으로 무엇을 눌렀는지 찾아요. 버튼은 버튼이 맡아요.
  function what(x, y) {
    const s = L.s, cx = Math.floor((x - L.grid[0]) / s), cy = Math.floor((y - L.grid[1]) / s); if (cx >= 0 && cy >= 0 && cx < L.W && cy < L.H) { const k = G.at(cx, cy); return k ? { t: "in", key: k, cx, cy } : G.isHole.has(cx + "," + cy) ? { t: "hole", cx, cy } : null; }
    if (G.bench) { const c = G.benchCells(), b = benchXY(G.bench.key, G.code), pad = Math.min(b[2], b[3]) === 1 ? .4 : .14; if (c.some(([a, d]) => x >= b[0] + (a - pad) * s && x <= b[0] + (a + 1 + pad) * s && y >= b[1] + (d - pad) * s && y <= b[1] + (d + 1 + pad) * s)) return { t: "bench", key: G.bench.key }; }
    if (!(G.ask && G.ask.type === "shape")) for (const k of G.shelf) { const [a, b, w, h] = L.slot[k].hit; if (x >= a && x < a + w && y >= b - 6 && y <= b + h) return { t: "slot", key: k }; } return null;
  }
  function press(e) { if (down || busy || over || !here() || UI.sheet || (e.target.closest && e.target.closest("button"))) return; S.unlock(); const h = what(e.clientX, e.clientY); if (!h) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, h, touch: e.pointerType === "touch" }; try { app.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 돼요 */ } }
  function moveTo(e) {
    if (!down || e.pointerId !== down.id) return; e.preventDefault(); down.nx = e.clientX; down.ny = e.clientY; if (drag) { follow(); return; } if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 || down.dead) return;
    const { h } = down, s = L.s; if (h.t === "hole") return; if (h.t === "slot") { raise(h.key); if (G.ask) { down.dead = true; UI.redraw(); return; } } else { if (G.ask) { down.dead = true; return; } S.sfx("pick"); }
    const move = h.t === "in" ? G.placed[h.key].move : G.code, c = dim(R.movedCells(q, h.key, move)), from = h.t === "in" ? [L.grid[0] + G.placed[h.key].x * s, L.grid[1] + G.placed[h.key].y * s] : h.t === "bench" ? benchXY(h.key, move) : null; hint = hint && hint.key === h.key ? hint : null; compare = dots = null; G.tap = null;
    drag = { key: h.key, move, w: c.w, h: c.h, src: h.t, ox: from ? down.x - from[0] : c.w * s / 2, oy: from ? down.y - from[1] : c.h * s / 2, lift: down.touch ? s * .62 : 0 }; UI.redraw();
  }
  function follow() { const x = down.nx - drag.ox, y = down.ny - drag.oy - drag.lift, s = L.s; put(drag.node, 0, 0); drag.node.style.transform = `translate(${x}px, ${y}px)`; drag.to = G.near(drag.key, drag.move, (x - L.grid[0]) / s, (y - L.grid[1]) / s); drag.mid = [x + drag.w * s / 2, y + drag.h * s / 2]; const k = drag.to ? drag.to.join() : ""; if (k !== drag.shown) { drag.shown = k; drag.ring.innerHTML = k ? Art.ring(R.movedCells(q, drag.key, drag.move), s, { fill: .34 }) : ""; if (k) put(drag.ring, L.grid[0] + drag.to[0] * s, L.grid[1] + drag.to[1] * s); } }
  function release(e) {
    if (!down || e.pointerId !== down.id) return; const d = down; if (drag) { down.nx = e.clientX; down.ny = e.clientY; follow(); } down = null; if (d.dead) return;
    if (drag) { const g = drag; drag = null; if (g.src === "in") { if (g.to) { G.shift(g.key, ...g.to); placed(g.key); } else off(g.key); return; } if (g.to) { G.drop(...g.to); placed(g.key); return; } const [x, y, w, h] = L.window; if (g.mid[0] > x && g.mid[0] < x + w && g.mid[1] > y && g.mid[1] < y + h) missed(); else { S.sfx("back"); UI.redraw(); } return; }
    const h = d.h; if (h.t === "slot") { raise(h.key); UI.redraw(); return; } if (h.t === "bench") { if (!G.ask) { msg = "빈칸을 누르거나, 조각을 빈칸으로 끌어요."; UI.redraw(); } return; } if (G.ask) { if (h.t === "in") off(h.key); return; }
    if (h.t === "in") { if (G.tap && G.tap.key === h.key && G.tap.x === h.cx && G.tap.y === h.cy) { const r = G.tapCell(h.cx, h.cy); if (r === "next") { S.sfx("snap"); settle = h.key; msg = "다음 자리로 옮겼어요."; done(); } else { S.sfx("back"); msg = "들어갈 자리를 다 돌았어요. 조각이 작업대로 돌아왔어요."; hint = compare = null; UI.redraw(); } } else off(h.key); return; }
    if (!G.bench) { msg = "선반에서 조각을 먼저 골라요."; UI.redraw(); return; } const key = G.bench.key, r = G.tapCell(h.cx, h.cy); if (r === "in") placed(key); else if (r === "miss") missed();
  }
  // 화면을 다시 그려도 손가락을 놓치지 않게, 바뀌지 않는 바깥 요소(#app)에서만 들어요(공방 안의 그림은 손가락을 받지 않아요: css .shop-wrap)
  const app = document.getElementById("app"), here = () => UI.cur && UI.cur.name === "shop"; [["pointerdown", press], ["pointermove", moveTo], ["pointerup", release], ["pointercancel", cancel]].forEach(([n, fn]) => app.addEventListener(n, fn));
  function cancel(e) { if (!down || e.pointerId !== down.id) return; down = null; if (drag) { drag = null; UI.redraw(); } }
  window.Shop = { start, get game() { return G; }, get L() { return L; }, get state() { return { busy, over, msg, anim, drag, compare, hint }; } };
})();
