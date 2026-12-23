// 반짝반짝 회로 공방: 회로판 화면. 전선을 끌어 잇기, 눌러 잇기, 가위로 떼기, 전지 돌리기, 스위치, 물건 끼우기, 길 따라가기
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, D = CircuitPuzzles, R = CircuitRules, W = Words, T = W.T, S = Sound, app = document.getElementById("app"), NEAR = 58;
  // g 놀이 상태(game.js), L 화면 자리, B 회로판 네모, m 회로 그림 숫자, ui 지금 누르고 있는 것
  let g = null, L = null, m = null, ui = null, refs = {}, bright = false;
  const q = () => g.q, dev = () => W.dev(g.q), free = () => !!g.q.free, clear = () => ({ pick: null, wire: null, drag: null, note: null, turned: null, bad: null });
  const house = (id) => (id.startsWith("magnet") ? "magnet" : id), LOAD = { "magnet-1": "nails", "magnet-2": "steelcan", "magnet-3": "pipe", "magnet-4": "cart", "magnet-5": "beam" };

  // ── 시작 ── 하던 회로가 있으면 이어서 할지 물어요
  function start(id) {
    const p = D.PUZZLES.find((x) => x.id === id), old = Save.data.now[id], first = JSON.stringify([R.start(p).wires, R.start(p).plus, R.start(p).gap]); if (!old || JSON.stringify([old.wires, old.plus, old.gap]) === first) return open(p);
    open(p); UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 27, u * 15]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, bw = (iw - 12) / 2; return [text("", [8, 4, iw - 16, ih - u * 6], T.keep, { max: u * 1.5 }), btn("sign", [0, ih - u * 5.4, bw, u * 5.2], { text: T.keepNo }, () => { S.sfx("tap"); close(); }), btn("sign", [bw + 12, ih - u * 5.4, bw, u * 5.2], { text: T.keepYes }, () => { S.sfx("tap"); g = Game.make(p, { ...R.start(p), ...old, closed: false }, far); ui = clear(); close(); UI.redraw(); })]; });
  }
  const far = (a, b) => (m ? m.far(a, b) : 0);
  function open(p, saved) { g = Game.make(p, saved, far); ui = clear(); m = null; if (Save.data.teacher.help === "early" && !p.free) g.help = 1; UI.show("board", draw, { leave: () => { ui = clear(); }, resized: () => { if (ui) ui.drag = null; } }); if (!Save.ok && !Board.told) { Board.told = true; UI.toast(T.noSave); } }
  function changed(ok) { if (free() || !g) return; if (g.phase === "why") fixed(); else Save.keep(q().id, g.s); void ok; }
  function fixed() { Save.finish(q().id); S.sfx("done"); if (q().why === "trace") g.startTrace(); ui = clear(); }

  // ── 그리기 ──
  function draw(w, h) {
    const p = q(), root = el("div", "wrap night board-wrap"), test = p.goal.test && g.phase === "test", trayed = !!p.tray && (g.phase === "test" || (g.phase === "fix" && !p.goal.test)); L = Layout.screen(w, h, p.tray ? p.tray.length : 0); m = Draw.geo(p, L.board);
    root.append(UI.back(L, leave), nameTag(p), UI.soundBtn(L), btn("disc", L.reset, { icon: "redo", label: "이 회로 다시" }, () => { S.sfx("back"); g.reset(); if (!free()) Save.drop(p.id); ui = clear(); UI.redraw(); }));
    root.append(free() ? Free.panel(L, g) : placeBox(p)); const B = L.board, bd = div("board", B), lv = g.lit(); bd.innerHTML = `<div class="dim" style="opacity:${lv > 1 ? .06 : lv ? .2 : .46}"></div>`; root.append(bd);
    const c = div("layer", B); refs.board = c; root.append(c); const over = div("layer", B); refs.over = over; root.append(over); const dg = div("layer", B); refs.drag = dg; root.append(dg); paint();
    root.append(div("note talk", L.talk)); const tk = div("talk-in", [0, 0, w, h]); refs.talk = tk; root.append(tk); talk(trayed, test); return root;
  }
  const leave = () => { S.sfx("page"); if (free()) return Teacher.open(true); Village.place(q().id.split("-")[0]); };
  function nameTag(p) { const place = D.PLACES.find((x) => p.id.startsWith(x.id + "-")), t = place ? `${place.name} ${p.id.split("-")[1]}  ${p.scene}` : p.scene; return text("night-title l", L.title, t, { max: L.title[3] * .5, font: "title", lh: 1.15 }); }
  // 왼쪽(세로 화면에서는 위): 깜깜한 건물과 부탁 한 줄
  function placeBox(p) {
    const [x, y, w, h] = L.place, e = div("place", L.place), info = W.P[p.id], rel = (b) => [b[0] - x, b[1] - y, b[2], b[3]], hb = rel(L.house), lv = g.lit(), fine = g.phase === "why" || g.phase === "done", glow = fine ? 1 : p.id.startsWith("magnet") ? 0 : !lv ? 0 : p.goal.exact && lv > 1 ? 1 : p.goal.level > lv ? .5 : 1, img = (f, cls) => `<img class="${cls || ""}" src="img/house/${f}.webp" alt="" draggable="false">`;
    const hs = div("house", hb); hs.innerHTML = img(house(p.id)) + `<img class="lit" style="opacity:${glow}" src="img/house/${house(p.id)}_on.webp" alt="" draggable="false">`; e.append(hs); if (p.id === "hill-5" && glow > .9) e.append(div("beam", [hb[0], hb[1], hb[2], hb[3] * .5])); if (p.id === "hill-4" && lv > 1) hs.classList.add("milling");
    if (LOAD[p.id] && !L.pairOn) { const s = Math.min(hb[2], hb[3]) * .44, ld = at(el("img", "load"), [hb[0] + hb[2] - s * 1.02, hb[1] + hb[3] - s * .86, s, s]); ld.src = `img/things/${LOAD[p.id]}.webp`; ld.alt = ""; e.append(ld); }
    const fk = at(el("img", "folk"), rel(L.folk)); fk.src = `img/people/${info.who}.webp`; fk.alt = ""; fk.draggable = false; e.append(fk);
    if (p.id === "hill-1" && (lv > 1 || fine)) { const b = rel(L.pair), cap = Math.max(18, L.u * 1.1), pw = Math.min(b[2] / 2 - 34, (b[3] - 30 - cap) / 1.19), n = div("note pair", b); [[1, T.one], [2, T.two]].forEach(([v, t], i) => { const cx = (b[2] - 26) * (.25 + i * .5), d = div("", [cx - pw / 2, 1, pw, pw * 1.19]); d.innerHTML = Draw.mini(v, pw); n.append(d, text("x", [cx - (b[2] - 26) * .25, b[3] - 26 - cap, (b[2] - 26) * .5, cap], t, { max: L.u * .95, lh: 1.1, font: "extra" })); }); e.append(n); }
    const a = rel(L.tall && p.id !== "hill-1" ? L.askMid : L.ask); e.append(div("note", a)); e.append(text("", [a[0] + 15, a[1] + 11, a[2] - 30, a[3] - 22], fine ? info.done : info.ask, { max: L.u * 1.18 })); void w; void h; return e;
  }
  // 회로 그림과 그 위의 표시들
  function paint() {
    const p = q(), tr = g.trace, o = { box: L.board, pick: ui.pick, turned: ui.turned, names: true, flow: !tr || tr.end, poles: free() }; if (g.help === 1 && g.phase === "fix") o.lit = Game.reach(p, g.s); if (tr) { o.seen = tr.end ? [] : tr.seen; o.lit = traced(); }
    refs.board.innerHTML = Draw.svg(L.board, Draw.circuit(p, g.s, m, o)); ui.turned = null; over();
  }
  // 길 따라가기에서 지나온 전선
  function traced() { const t = g.trace, all = g.loop(), out = []; if (t.end) return all.filter((e) => e.wire).map((e) => e.wire); if (t.seen.length < 2) return out; const n = t.ring.length, segs = t.ring.map(() => []); let i = -1; all.forEach((e) => { if (e.part) i++; else segs[i].push(e.wire); }); let k = t.ring.indexOf(t.seen[0]); const d = t.dir || (t.ring[(k + 1) % n] === t.seen[1] ? 1 : -1); for (let c = 1; c < t.seen.length; c++) { out.push(...segs[d > 0 ? k : (k - 1 + n) % n]); k = (k + d + n) % n; } return out; }
  function over() {
    let t = ""; const p = q(), K = Math.min(1, m.k * 1.1), disc = (x, y, r, on) => Draw.pic("ui/disc" + (on ? "_on" : ""), x - r, y - r, r * 2, r * 2), icon = (n, x, y, s) => `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 48 48" style="color:${Art.INDIGO}">${Art.ICON[n].replace(/^<svg[^>]*>/, '<g fill="none" stroke="#2F4A7A" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">').replace(/<\/svg>$/, "</g>")}</svg>`;
    if (free() || g.phase === "fix" || g.phase === "test") Object.entries(m.parts).forEach(([, v]) => { if (v.turn) t += disc(v.turn[0], v.turn[1], 27) + icon("turn", v.turn[0], v.turn[1], 30); });
    if (g.look().hot) { const h = g.look().hotCells[0], v = m.parts[h], f = Math.max(14, L.u * .92), tw = Type.width(T.danger, "extra") * f + 26, [X, Y, w] = L.board, x = Math.max(X + 8, Math.min(X + w - tw - 8, v.cx - tw / 2)), y = /^bare/.test(v.kind) ? v.y + v.h * .5 - f : v.y - f * 2.2 - (v.turn ? 58 : 0); t += `<rect x="${x}" y="${Math.max(Y + 6, y)}" width="${tw}" height="${f * 1.8}" rx="10" fill="${Art.MOSI}" stroke="${Art.INK}" stroke-width="2.4"/><text x="${x + tw / 2}" y="${Math.max(Y + 6, y) + f * 1.24}" font-size="${f}" text-anchor="middle" font-family="CircuitText" font-weight="800" fill="${Art.INK}">${T.danger}</text>`; }
    if (ui.wire) { const pts = m.wire(ui.wire[0], ui.wire[1]), [x, y] = cutSpot(ui.wire); t += Draw.stroke(Draw.line(pts), Art.MUSTARD, 20 * m.k, ' stroke-opacity=".5"') + disc(x, y, 34, true) + Draw.pic("ui/scissors", x - 20, y - 20, 40, 39); }
    const n = g.help >= 2 || g.help === 9 ? hint() : null; if (n) t += mark(n);
    if (g.trace && !g.trace.end && g.help) { const v = m.parts[g.traceNext()]; t += Draw.ringAt(v.hit[0] + v.hit[2] / 2, v.hit[1] + v.hit[3] / 2, Math.max(v.hit[2], v.hit[3]) / 2 + 8); }
    if (ui.bad) { const v = m.parts[ui.bad]; if (v) t += `<g class="shake"><rect x="${v.hit[0]}" y="${v.hit[1]}" width="${v.hit[2]}" height="${v.hit[3]}" rx="24" fill="none" stroke="${Art.INK}" stroke-width="3" stroke-dasharray="9 8"/></g>`; }
    refs.over.innerHTML = Draw.svg(L.board, t, "circuit over"); void p; void K; pull();
  }
  // 끌고 있는 전선. 손가락이 움직일 때마다 다시 그리니 그림 파일은 쓰지 않아요
  function pull() {
    let t = ""; if (ui.drag) { const { from, x, y, to } = ui.drag, a = m.at[from], b = to ? m.at[to] : [x, y]; if (to) t += `<circle cx="${b[0]}" cy="${b[1]}" r="36" fill="${Art.MUSTARD}" fill-opacity=".6" stroke="${Art.INK}" stroke-width="3"/>`; const sag = Math.min(46, Math.hypot(b[0] - a[0], b[1] - a[1]) * .14), pts = []; for (let i = 0; i <= 16; i++) { const v = i / 16; pts.push([a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v + Math.sin(v * Math.PI) * sag]); } t += Draw.cable(pts, "#4B6FA5", m.k); }
    refs.drag.innerHTML = t ? Draw.svg(L.board, t) : "";
  }
  // 가위를 놓을 자리: 전선 위에서 단자와 부품에서 가장 먼 곳
  function cutSpot(w) { const pts = m.wire(w[0], w[1]), dots = Object.values(m.at); let best = null; for (let i = 8; i <= 24; i++) { const d = Math.min(...dots.map((o) => Math.hypot(pts[i][0] - o[0], pts[i][1] - o[1]))) - Math.abs(i - 16) * .8; if (!best || d > best.d) best = { d, p: pts[i] }; } return best.p; }
  // 도움이 가리키는 것. cut 전선, turn 전지, put 물건 자리, connect 단자, swap 끊어진 전선 바꾸기
  function hint() { if (g.phase === "test" && q().goal.control) return { do: "switch" }; if (g.phase !== "fix") return null; const n = g.next(); if (!n) return null; if (n.do === "connect" && g.s.wires.some((w) => w[2] === "broken" && w.includes(n.at[0]) && w.includes(n.at[1]))) return { ...n, do: "swap" }; return n; }
  function mark(n) {
    const deep = g.help >= 3, part = (k) => { const v = m.parts[k]; return Draw.ringAt(v.hit[0] + v.hit[2] / 2, v.hit[1] + v.hit[3] / 2, Math.max(v.hit[2], v.hit[3]) / 2 + 6); };
    if (n.do === "switch") return part(Game.partOf(q(), "switch")); if (n.do === "turn") return deep ? Draw.ringAt(...m.parts[n.at].turn, 34) : part(n.at); if (n.do === "put") return part(Game.partOf(q(), "gap"));
    if (n.do === "connect") return Draw.ringAt(...m.at[n.at[0]], 34) + (deep ? Draw.stroke(Draw.line(m.wire(...n.at)), Art.INK, 12 * m.k, ' stroke-opacity=".55" stroke-dasharray="2 16"') + Draw.stroke(Draw.line(m.wire(...n.at)), Art.MOSI, 8 * m.k, ' stroke-opacity=".95" stroke-dasharray="2 16"') + Draw.ringAt(...m.at[n.at[1]], 34) : "");
    const pts = m.wire(...n.at), c = pts[16]; return Draw.ringAt(c[0], c[1], 36) + (deep && n.do === "swap" ? Draw.ringAt(...m.at[n.at[0]], 34) + Draw.ringAt(...m.at[n.at[1]], 34) : deep ? Draw.stroke(Draw.line(pts), Art.MUSTARD, 20 * m.k, ' stroke-opacity=".5"') : "");
  }

  // ── 말 상자 ──
  function line() { // 지금 할 말 한 가지
    const p = q(), k = dev(), say = (o) => o[k] || o.L; if (ui.note) return ui.note;
    if (free()) { const w = g.why(), lv = g.lit(); return w === "hot" ? W.why("hot", p) : w ? W.why(w, p) : lv > 1 ? Free.LIT[k][1] : lv ? Free.LIT[k][0] : ui.pick ? T.pick : T.start; }
    if (g.phase === "done") return W.P[p.id].more || W.P[p.id].done; if (g.phase === "why") return g.trace ? (g.trace.end ? T.traceEnd : g.trace.seen.length ? T.traceNext : T.trace) : W.P[p.id].more || W.P[p.id].done;
    const n = g.help >= 2 ? hint() : null; if (n && n.do === "switch") return T.helpSwitch; if (n) return T["help" + Math.min(3, g.help)][n.do]; if (g.help === 1 && g.phase === "fix" && g.look().hot) return T.help1hot; if (g.help === 1 && g.phase === "fix") return Game.reach(p, g.s).length ? (g.lit() ? T.help1lit : T.help1) : T.help1none;
    if (g.phase === "test") { if (p.goal.test) return g.asking ? W.form(T.thingAsk, D.THINGS[g.asking][0]) : g.help ? T.helpThing : T.things; if (p.crane) return say(T.ready).split("!")[0] + "! 크레인을 움직여 볼까요?"; return g.sawOn ? say(T.offNow) : say(T.ready); }
    if (ui.pick) return T.pick; const w = g.why(); return w ? W.why(w, p) : p.wires.length && !p.id.startsWith("alley") ? T.look : T.start;
  }
  const mayHelp = () => !free() && Save.data.teacher.help !== "off" && (g.phase === "fix" || g.phase === "test" || (g.trace && !g.trace.end));
  function talk(trayed, test) {
    const p = q(), tk = refs.talk, t = line(); tk.innerHTML = ""; const two = g.asking, act = action(), box = two ? L.text1 : act ? L.text2 : trayed ? L.text : L.wide; tk.append(UI.sayBtn(L.say, t), text(act || two ? "l" : "l", box, t, { max: L.u * (act || two ? 1.45 : 1.65) }));
    if (two) tk.append(btn("note", L.act1, { text: T.yes, max: L.u * 1.3 }, () => sort(true)), btn("note", L.act2, { text: T.no, max: L.u * 1.3 }, () => sort(false))); else if (act) tk.append(btn("sign", L.act, { text: act[0], max: L.u * 1.7 }, act[1]));
    if (trayed) p.tray.forEach((n, i) => { const b = L["t" + i], done = n in g.sorted, e = btn("note", b, { text: "", label: D.THINGS[n][0], on: done ? g.sorted[n] : g.s.gap === n, cls: "thing" + (done ? " sorted" : "") }, () => putThing(n)), cap = Math.min(24, b[3] * .3), s = Math.min(b[2] - 22, b[3] - 24 - cap), im = at(el("img"), [(b[2] - 26 - s) / 2, -4, s, s]); im.src = `img/things/${n}.webp`; im.alt = ""; im.draggable = false; e.append(im, text(done ? "x blue" : "x", [-9, b[3] - 24 - cap, b[2] - 8, cap], done ? (g.sorted[n] ? T.yes : "안 통해요") : D.THINGS[n][0].replace("플라스틱 ", "").replace("알루미늄 ", ""), { max: L.u * .92, min: 11, lh: 1.05, font: "extra" })); if (g.help >= 3 && hint() && hint().do === "put" && hint().at === n) e.classList.add("call"); tk.append(e); });
    if (mayHelp()) { const lb = at(el("button", "lamp" + (g.help ? " on" : "") + (g.tries >= 3 && !g.help ? " call" : "")), L.lamp); lb.type = "button"; lb.setAttribute("aria-label", "도움"); lb.innerHTML = "<b>도움</b>"; lb.addEventListener("click", (v) => { v.stopPropagation(); S.unlock(); help(); }); tk.append(lb); } void test;
  }
  function action() {
    const p = q(); if (free()) return null; if (g.phase === "test" && p.crane) return [W.C.go, () => { S.sfx("page"); Crane.start(g, () => { g.craned(); fixed(); UI.show("board", draw, { leave: () => { ui = clear(); } }); }); }];
    if (g.phase === "why") return g.trace ? (g.trace.end ? ["좋아요", () => { S.sfx("tap"); end(""); }] : null) : ["한 문장 만들기", () => { S.sfx("page"); sentence(); }];
    if (g.phase === "done") { const place = p.id.split("-")[0], list = Save.of(place), i = list.findIndex((x) => x.id === p.id), nx = [...list.slice(i + 1), ...list.slice(0, i)].find((x) => !Save.isDone(x.id)); if (Save.all() && !Save.data.ending) return ["마을 보기", () => { S.sfx("page"); Village.show(p.id); }]; return nx ? ["다음 회로", () => { S.sfx("page"); start(nx.id); }] : ["마을로 가기", () => { S.sfx("page"); Village.show(p.id); }]; } return null;
  }
  function end(t) { const p = q(); g.finish(); Save.finish(p.id, t); ui = clear(); UI.redraw(); }
  function refresh() { UI.redraw(); }

  // ── 도움 등 ── 누를 때마다 한 단계씩. 정해 둔 답이 아니라 지금 회로에서 가장 적게 고치는 다음 한 가지예요
  function help() { S.sfx("lamp"); ui.note = null; ui.wire = null; ui.pick = null; if (g.trace) { g.help = 1; ui.note = T.helpTrace; return refresh(); } if (g.phase === "test") { g.help = q().goal.control ? 3 : 1; return refresh(); } g.help = Math.min(3, g.help + 1); refresh(); if (g.help === 1) setTimeout(() => { try { R.solutions(q()); } catch (e) { /* 미리 계산만 */ } }, 350); }

  // ── 하는 일 ──
  function act(fn, snd) { const was = g.lit(), hot = g.look().hot; ui.note = null; fn(); const now = g.lit(), l = g.look(); changed(); if (g.phase !== "why") S.sfx(l.hot && !hot ? "think" : now > was ? "light" : was > now ? "dark" : snd); refresh(); }
  const connect = (a, b) => { ui.pick = null; ui.wire = null; act(() => g.connect(a, b), "snap"); }, cut = (w) => { ui.wire = null; act(() => g.cut(w[0], w[1]), "snip"); };
  const turn = (k) => { ui.wire = null; ui.pick = null; act(() => { g.turn(k); ui.turned = k; }, "turn"); }, toggle = () => { ui.wire = null; ui.pick = null; act(() => g.toggle(), "switch"); if (g.phase === "test" && !q().crane && Save.data.teacher) g.help = 0; };
  const putThing = (n) => { ui.wire = null; if (n in g.sorted) { ui.note = `${D.THINGS[n][0]}: ${g.sorted[n] ? T.yes : T.no}`; return refresh(); } act(() => g.put(n), "snap"); }, takeOut = () => { if (g.s.gap) act(() => g.put(null), "snip"); };
  function sort(yes) { const ok = g.sort(yes); if (ok === false) { S.sfx("think"); ui.note = T.again; const keep = g.asking; refresh(); ui.note = null; void keep; return; } S.sfx("right"); ui.note = null; changed(); refresh(); }
  function step(k) { ui.note = null; const ok = g.step(k); if (ok) { g.help = 0; ui.bad = null; S.sfx(g.trace.end ? "done" : "pick"); } else { ui.bad = k; ui.note = g.trace.at < 0 ? T.trace : T.traceNo; S.sfx("think"); } refresh(); ui.note = null; ui.bad = null; }

  // ── 손가락 ──
  const dist = (p, x, y) => Math.hypot(p[0] - x, p[1] - y), nearest = (x, y, r, not) => { let best = null; Object.entries(m.at).forEach(([n, p]) => { const d = dist(p, x, y); if (n !== not && d <= r && (!best || d < best.d)) best = { n, d }; }); return best && best.n; };
  const inBox = (b, x, y) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3], partAt = (x, y) => { const l = Object.entries(m.parts).filter(([, v]) => inBox(v.hit, x, y)); return l.length ? l.sort((a, b) => dist([a[1].cx, a[1].cy], x, y) - dist([b[1].cx, b[1].cy], x, y))[0][0] : null; };
  function wiresAt(x, y) { return g.s.wires.map((w) => ({ w, d: Math.min(...m.wire(w[0], w[1]).slice(1).map((p, i, a) => { const o = i ? a[i - 1] : m.wire(w[0], w[1])[0], dx = p[0] - o[0], dy = p[1] - o[1], t = Math.max(0, Math.min(1, ((x - o[0]) * dx + (y - o[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(o[0] + dx * t - x, o[1] + dy * t - y); })) })).filter((v) => v.d <= 20).sort((a, b) => a.d - b.d).map((v) => v.w); }
  const live = () => UI.cur && UI.cur.name === "board" && !UI.sheet && g && m;
  function down(e) {
    if (!live() || !L || !inBox(L.board, e.clientX, e.clientY) || (e.target.closest && e.target.closest("button"))) return; S.unlock(); const x = e.clientX, y = e.clientY; try { app.setPointerCapture(e.pointerId); } catch (v) { /* 없음 */ }
    if (ui.drag) return; if (g.trace) { if (g.trace.end) return; let k = partAt(x, y); if (!k) { const n = nearest(x, y, 36); k = n && n.split(".")[0]; } if (k) step(k); return; }
    if (!free() && g.phase !== "fix" && g.phase !== "test") return;
    if (ui.wire && dist(cutSpot(ui.wire), x, y) <= 36) return cut(ui.wire);
    const n = nearest(x, y, Layout.HIT / 2); if (n) { const had = ui.wire; ui.drag = { id: e.pointerId, from: n, x, y, x0: x, y0: y, to: null, far: false }; ui.wire = null; S.sfx("pick"); if (had) paint(); else pull(); return; }
    for (const [k, v] of Object.entries(m.parts)) if (v.turn && dist(v.turn, x, y) <= 34) return turn(k);
    const ws = wiresAt(x, y); if (ws.length) { const i = ws.indexOf(ui.wire); ui.wire = ws[(i + 1) % ws.length]; ui.pick = null; S.sfx("tap"); paint(); return; }
    const k = partAt(x, y); if (k) { const kind = q().parts[k].kind; if (kind === "switch") return toggle(); if (kind === "gap" && g.s.gap) return takeOut(); }
    if (ui.wire || ui.pick) { ui.wire = null; ui.pick = null; refresh(); }
  }
  function move(e) { if (!live() || !ui.drag || ui.drag.id !== e.pointerId) return; const d = ui.drag; d.x = e.clientX; d.y = e.clientY; if (Math.hypot(d.x - d.x0, d.y - d.y0) > 14) d.far = true; const to = d.far ? nearest(d.x, d.y, NEAR, d.from) : null; if (to && to !== d.to) S.sfx("near"); d.to = to; pull(); }
  function up(e) {
    if (!live() || !ui.drag || ui.drag.id !== e.pointerId) return; const d = ui.drag; ui.drag = null; if (e.type === "pointercancel") return pull(); if (d.far) { if (d.to) return connect(d.from, d.to); if (dist(m.at[d.from], e.clientX, e.clientY) > 36) { S.sfx("back"); ui.pick = null; return paint(); } }
    if (ui.pick && ui.pick !== d.from) return connect(ui.pick, d.from); ui.pick = ui.pick === d.from ? null : d.from; refresh();
  }
  app.addEventListener("pointerdown", down); app.addEventListener("pointermove", move); app.addEventListener("pointerup", up); app.addEventListener("pointercancel", up);

  // ── 한 문장 만들기 ──
  function sentence() {
    const p = q(), say = W.P[p.id].say, n = say.a.length; let picks = Array(n).fill(null), now = 0, state = ""; const parts = say.t.split(/(\{\d\})/).filter(Boolean), full = (v) => parts.map((x) => (/^\{/.test(x) ? v[+x[1]] || "…" : x)).join("");
    UI.open((w, h) => { const u = Layout.base(w, h).u; return [Math.min(w - 16, u * 40), Math.min(h - 16, u * 23)]; }, (w, h, close, u) => {
      const iw = w - 26, ih = h - 26, out = [text("tt", [0, 0, iw, u * 2.8], state === "yes" ? T.sayYes : state === "no" ? T.sayNo : T.sayTitle, { max: u * 1.8, font: "title", lh: 1.1 })], fs = Math.min(u * 1.62, iw / 18), body = div("say-line", [u * 1.2, u * 3.2, iw - u * 2.4, u * 8.4]); body.style.fontSize = fs + "px";
      body.innerHTML = "<p>" + parts.map((x) => { if (!/^\{/.test(x)) return x.split(" ").map((s) => `<span class="w">${s}</span>`).join(" "); const i = +x[1], wide = Math.max(...say.o[i].map((o) => Type.width(o, "extra"))) + .7; return `<span class="blank${i === now && !state ? " now" : ""}${state === "no" ? " no" : ""}" data-i="${i}" style="min-width:${wide.toFixed(2)}em">${picks[i] || "&nbsp;"}</span>`; }).join("") + "</p>"; body.querySelectorAll(".blank").forEach((b) => b.addEventListener("click", () => { if (state === "yes") return; now = +b.dataset.i; state = ""; UI.sheet.redraw(); }));
      out.push(body, UI.sayBtn([state === "yes" ? u * 6.2 : 4, ih - u * (state === "yes" ? 4.4 : 5.2), u * 2.8, u * 2.8], () => full(picks)));
      if (state === "yes") { const im = at(el("img"), [u * .4, ih - u * 9.4, u * 5.6, u * 9.2]); im.src = "img/people/guide_happy.webp"; im.alt = ""; im.className = "contain"; out.push(im, btn("sign", [(iw - u * 13) / 2, ih - u * 5.6, u * 13, u * 5.2], { text: "좋아요" }, () => { S.sfx("tap"); close(true); end(full(picks)); })); }
      else { const os = say.o[now], gap = 10, bw = (iw - gap * (os.length - 1)) / os.length, y = u * 12; os.forEach((o, i) => out.push(btn("note", [i * (bw + gap), y, bw, u * 4.4], { text: o, max: u * 1.45, on: picks[now] === o }, () => { S.sfx("tap"); picks[now] = o; const e = picks.indexOf(null); if (e >= 0) { now = e; state = ""; } else if (Game.sayOk(say, picks)) { state = "yes"; S.sfx("right"); } else { state = "no"; S.sfx("think"); const bad = picks.findIndex((v, j) => !say.a[j].includes(v)); now = bad >= 0 ? bad : n - 1; } UI.sheet.redraw(); }))); }
      return out;
    });
  }
  const Board = window.Board = { start, open, sentence, get g() { return g; }, get L() { return L; }, get m() { return m; }, get ui() { return ui; }, connect, cutSpot, told: false }; void bright;
})();
