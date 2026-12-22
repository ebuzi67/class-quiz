// 햇살 유리창 공방: 창 이야기. 별표 조각을 어떻게 움직였는지 낱말을 골라 한 문장을 만들어요.
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, R = SunRules, S = Sound; let q, st, words, now, state, note, tall0, slid0, fresh;
  function start(id, slid, tall) { q = SunPuzzles.PUZZLES.find((p) => p.id === id); slid0 = slid; tall0 = tall; st = SunGame.story(q, slid, tall); words = st.slots.map(() => null); now = 0; state = "pick"; note = "빈칸에 들어갈 낱말을 골라요."; fresh = false; UI.show("story", draw); }
  // 낱말 사이에서만 줄을 바꾸는 문장. 빈칸은 가장 긴 낱말만큼 넓어요.
  function sentence(b) {
    const wide = st.slots.map((l) => Math.max(...l.map((t) => Type.width(t, "extra"))) + .5), parts = []; let word = [], n = 0; const flush = () => { if (word.length) parts.push({ w: n, l: word }); word = []; n = 0; };
    st.text.forEach((t) => { if (typeof t === "number") { word.push({ i: t }); n += wide[t]; } else t.split(/( )/).forEach((x) => { if (x === " ") flush(); else if (x) { word.push({ t: x }); n += Type.width(x); } }); }); flush();
    let size = 40, rows; const gap = Type.width(" "); for (; ; size -= .5) { rows = [[]]; let m = 0; parts.forEach((p) => { if (m && m + gap + p.w > b[2] / size) { rows.push([]); m = 0; } m += (m ? gap : 0) + p.w; rows[rows.length - 1].push(p); }); if ((rows.length * 1.62 * size <= b[3] && parts.every((p) => p.w * size <= b[2])) || size <= 14) break; }
    const e = div("txt", b), i = el("div", "in"); i.style.cssText = `font-size:${size}px;line-height:1.62`; i.dataset.text = st.text.join(""); i.innerHTML = rows.map((r) => `<span class="line">${r.map((p) => p.l.map((x) => (x.t ? x.t : `<span class="blank${state === "pick" && now === x.i ? " now" : ""}${state === "no" ? " no" : ""}" style="width:${wide[x.i] * size}px">${words[x.i] || "&nbsp;"}</span>`)).join("")).join(" ")}</span>`).join("<br>"); e.append(i); return e;
  }
  function draw(w, h) {
    const L = Layout.story(w, h, q), root = el("div", "wrap"), add = (...n) => root.append(...n.filter(Boolean)), s = L.s, u = L.u; add(UI.back(L, leave), UI.heading(L, "창 이야기"), UI.soundBtn(L));
    const g = div("glowing", L.grid); g.innerHTML = `<div class="gl">${Art.pane(q, s, { full: true })}</div>`; const f = div("frame", L.window); f.style.borderWidth = L.frame + "px"; add(div("shadow", L.window), g, f);
    const [px, py, pw, ph] = L.paper, iw = pw - 44, ih = ph - 40, box = div("bench", L.paper), inside = (x, y, a, b) => [x + 9, y + 7, a, b]; add(box); const top = ih * .3, mid = ih * .4, low = ih * .3;
    // 처음 모양과 움직인 모양을 나란히
    const key = q.star, m = q.moves[key], c0 = Art.box(R.startCells(q, key)), c1 = Art.box(R.movedCells(q, key, m)), c = Math.floor(Math.min((top - u * 1.7) / Math.max(c0.h, c1.h), (iw - u * 5) / (c0.w + c1.w + .5), 58)), half = (iw - u * 3) / 2; [["S", c0, "처음", 0], [m, c1, m === "S" ? "민 다음" : "움직인 다음", half + u * 3]].forEach(([mv, d, name, x]) => { const n = at(el("div", "", Art.piece(q, key, mv, c)), inside(x + (half - d.w * c) / 2, (top - u * 1.5 - d.h * c) / 2, d.w * c, d.h * c)); box.append(n, text("", inside(x, top - u * 1.45, half, u * 1.35), name, { max: u * .98, lh: 1.1 })); });
    const ar = at(el("div", "blue", Art.ICON.right), inside(half + u * .4, (top - u * 1.5) / 2 - u, u * 2.2, u * 2)); ar.style.fontSize = u * 2.2 + "px"; ar.style.color = "var(--indigo)"; box.append(ar, sentence(inside(0, top + 4, iw, mid - 8)));
    if (state === "pick") { const l = st.slots[now], n = l.length, longest = Math.max(...l.map((t) => Type.width(t, "extra"))), cols = longest * u * 1.1 + 40 > (iw - 8 * (n - 1)) / n ? 2 : n, rows = Math.ceil(n / cols), cw = Math.min((iw - 8 * (cols - 1)) / cols, u * 13), ch = Math.min((low - 8 * (rows - 1)) / rows, u * 4.2), x0 = (iw - cw * cols - 8 * (cols - 1)) / 2, y0 = top + mid + (low - ch * rows - 8 * (rows - 1)) / 2; l.forEach((t, i) => box.append(btn("note", inside(x0 + (i % cols) * (cw + 8), y0 + Math.floor(i / cols) * (ch + 8), cw, ch), { text: t, max: u * 1.35 }, () => pick(t)))); }
    else if (state === "no") box.append(text("", inside(0, top + mid, iw, low - u * 3.6), note, { max: u * 1.2 }), btn("note", inside((iw - u * 11) / 2, top + mid + low - u * 3.5, u * 11, u * 3.5), { icon: "redo", text: "다시 고르기", max: u * 1.2 }, () => { state = "pick"; now = 0; words = words.map(() => null); note = "조각의 처음과 다음을 견주어 봐요."; UI.redraw(); }));
    else box.append(text("x blue", inside(0, top + mid, iw, low), note, { max: u * 1.35, font: "extra" }));
    const all = [L.b1[0], L.b1[1], L.b2[0] + L.b2[2] - L.b1[0], L.b1[3]];
    if (state === "done") { const nx = next(); add(btn("note", L.b1, { icon: "home", text: "마을로" , max: u * 1.4 }, () => go(null)), btn("sign", L.b2, { text: nx ? "다음 창 고치기" : "마을 보러 가기", max: u * 1.9 }, () => go(nx))); }
    else { const mh = all[3], mw = mh * .354, sp = div("speech", [all[0] + mw + 8, all[1] + 4, all[2] - mw - 8, mh - 6]), t = state === "no" ? "괜찮아요. 한 번 더 살펴봐요." : note; add(div("man", [all[0], all[1], mw, mh], '<img src="img/ui/grandpa.webp" alt="" draggable="false">'), sp); sp.append(text("", [0, 0, all[2] - mw - 34 - u * 2, mh - 30], t, { max: u * 1.3 }), UI.sayBtn([all[2] - mw - 32 - u * 1.8, (mh - 30 - u * 2) / 2, u * 2, u * 2], () => t + " " + SunGame.tell(st, words.map((x) => x || "무엇")))); }
    return root;
  }
  function pick(t) {
    words[now] = t; if (now < words.length - 1) { now++; S.sfx("tap"); UI.redraw(); return; }
    if (st.right(words)) { const text = SunGame.tell(st, words), was = Save.data.done[q.id]; state = "done"; S.sfx("right"); fresh = !was && Save.full(q.id.split("-")[0]) && Save.of(q.id.split("-")[0]).filter((p) => p.id !== q.id).every((p) => Save.isDone(p.id)); Save.finish(q.id, text); note = "문장을 완성했어요! 작업 일지에 모아 둘게요."; }
    else { state = "no"; S.sfx("think"); note = "조각의 처음과 다음 모습을 보면서 다시 골라 봐요."; } UI.redraw();
  }
  const next = () => { const l = Save.of(q.id.split("-")[0]), i = l.findIndex((p) => p.id === q.id); return [...l.slice(i + 1), ...l.slice(0, i)].find((p) => !Save.isDone(p.id)) || null; };
  function go(nx) { S.sfx("page"); if (nx) Shop.start(nx.id); else if (fresh) Village.card(q.id.split("-")[0], () => Village.show(q.id)); else Village.show(q.id); }
  function leave() { S.sfx("page"); Village.place(q.id.split("-")[0]); }
  window.Story = { start, get state() { return { st, words, now, state }; } };
})();
