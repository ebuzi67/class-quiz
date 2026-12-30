// 이야기 탐정단: 마지막 장. 카드 세 장을 놓으면 하얀 종이에 그림과 글이 되살아나요
(function () {
  "use strict";
  const { el, div, pic, text, btn, round } = UI, S = Sound; let P = null, L = null, msg = null, fx = {}, over = false, played = false, spot = null;
  const HI = "인물이 바꾼 말을 떠올리며 카드를 골라요.";
  function show(p) { P = p; msg = null; fx = {}; over = false; played = false; UI.show("ending", draw, { after: () => { fx = {}; }, drag }); }
  function draw(w, h) {
    L = Layout.ending(w, h); const e = div("wrap desk", [0, 0, w, h]), c = P.c, E = c.ending, n = P.s.blanks; e.append(round(L.back, "back", "서가로 가기", () => { S.sfx("page"); Screens.shelf(); }), UI.heading(L, c.title, "하얗게 지워진 마지막 장"), UI.soundBtn(L.b0), round(L.b1, "again", "이 책 처음부터", () => { S.sfx("page"); Case.start(P.i, true); }));
    e.append(div("panel page", L.page)); const pb = div("picture" + (over ? " alive" : ""), over ? L.film : L.pic); e.append(pb);
    if (over) pb.append(movie(c.id, L.film, played)); else pb.append(text("faint-ink", UI.inset([0, 0, L.pic[2], L.pic[3]], 30, 20), "여기에 그림이 있었어요", { max: L.fs * 1.2, font: "title" }));
    if (over) e.append(text("tale", UI.inset(L.tale, 10, 2), E.page, { max: L.fs * 1.12, lh: 1.5 }));
    else E.blanks.forEach((b, i) => { const q = L["blank" + i], lw = Math.min(q[2] * .36, L.fs * 9.2), done = i < n, now = i === n, r = div("blank drop" + (done ? " done" : now ? " now" : "") + (fx.put === i ? " pop" : ""), q); if (now) spot = q; r.append(text("teal x l", [14, 3, lw - 14, q[3] - 6], b.label, { max: L.fs * .92, font: "extra", lh: 1.15 }), text("l", [lw + 12, 3, q[2] - lw - 24, q[3] - 6], done ? b.answer : now ? "카드를 놓아요" : "", { max: L.fs, lh: 1.2, font: done ? "extra" : "bold" })); e.append(r); });
    e.append(div("panel", L.side), pic("koki/" + (over ? "joy" : fx.no ? "think" : "hi"), L.koki, "contain" + (over ? " hop" : fx.no ? " waving" : ""))); const m = div("cloud left", L.msg); m.setAttribute("aria-live", "polite"); m.append(text("", UI.inset([0, 0, L.msg[2], L.msg[3]], 20, 10), over ? "마지막 장이 되살아났어요!" : msg || HI, { max: L.fs * (over ? 1.25 : 1.05), lh: 1.4, font: over ? "extra" : "bold" })); e.append(m);
    if (over) { e.append(...prize()); return e; }
    Cards(c, n).forEach((t, i) => { const b = btn("slip card", L["card" + i], { text: t, max: L.fs * 1.1, font: "extra", padX: 14, cls: fx.no === t ? "shake" : "" }, () => put(t)); b.dataset.drag = "c:" + t; e.append(b); });
    const last = P.notes[P.notes.length - 1]; if (last) { const k = Case.knows(c, last, L.note, L.fs); k.classList.add("mini"); e.append(k); } return e;
  }
  function prize() {
    const [x, y, w, h] = L.prize, i = P.i, mark = Save.hasMark(P.c.id), more = i + 1 < CASES.cases.length, out = [], mh = Math.min(h, L.fs * 11), mw = mh * .42;
    if (mark) out.push(pic("prop/mark" + (i + 1), [x + w * .5 - mw * 1.9, y + (h - mh) / 2, mw, mh], "contain" + (played ? "" : " gift")), text("x l", [x + w * .5 - mw * .7, y + (h - L.fs * 5) / 2, w * .5 + mw * .5, L.fs * 5], "모든 말을 확인해서 책갈피를 받았어요!", { max: L.fs * 1.15, font: "extra" }));
    else out.push(text("teal", UI.inset(L.prize, 16, 8), "인물의 말을 모두 확인하면 책갈피를 받아요. 다시 풀 때 찾아봐요.", { max: L.fs * 1.05 }));
    out.push(btn(more ? "key" : "key main", more ? L.go0 : [L.go0[0], L.go0[1], L.go1[0] + L.go1[2] - L.go0[0], L.go0[3]], { text: "서가로", max: L.fs * 1.15 }, () => { S.sfx("page"); Screens.shelf(); })); if (more) out.push(btn("key main", L.go1, { text: "다음 책", icon: "next", max: L.fs * 1.15 }, () => { S.sfx("page"); Screens.shelf(); })); return out;
  }
  function put(t) {
    if (over) return; const i = P.s.blanks, v = P.card(t); if (!v.ok) { S.sfx("think"); msg = v.say; fx = { no: t }; return UI.redraw(); }
    S.sfx("seal"); msg = "맞아요!"; fx = { put: i }; if (!v.end) return UI.redraw(); over = true; UI.redraw(); sounds(P.c.id); const p = P; UI.wait(6000).then(() => { if (P === p && over) played = true; });
  }
  const drag = { can: (w) => !over && !UI.sheet && w[0] === "c", label: (w) => w.slice(2), over: (x, y) => { const [a, b, w, h] = L.page; return x > a && x < a + w && y > b && y < b + h ? "now" : null; }, aim: (o) => (o ? spot : null), drop: (w, o) => { if (o) put(w.slice(2)); else { S.sfx("drop"); UI.redraw(); } } };

  // ── 되살아나는 그림 ── 앞 장면에서 물건이 움직이고, 끝 장면이 번지듯 나타나요. 자리는 장면 그림의 몇 %인지로 적어요
  const PROPS = {
    tteok: [["prop/plate", "plate"], ["prop/covered", "covered"]],
    bell: [["prop/bell", "bell"], ["prop/boat", "boat"], ["ui/fog", "fog"]],
    scarf: [["prop/scarf", "scarf"], ["who/fawn", "fawn"]],
  };
  function movie(id, box, still) { // 장면 그림은 4:3이라 칸을 덮게 놓고 가운데를 보여 줘요
    const f = document.createDocumentFragment(), k = Math.max(box[2] / 4, box[3] / 3), w = k * 4, h = k * 3, y = (box[3] - h) * .8, m = div("film " + id + (still ? " still" : ""), [(box[2] - w) / 2, y, w, h]); m.append(Art.img("scene/" + id + "_a", "s1")); if (id === "scarf") m.append(Art.img("scene/scarf_c", "s0")); PROPS[id].forEach(([n, c]) => m.append(Art.img(n, "p " + c))); m.append(Art.img("scene/" + id + "_b", "s2")); f.append(m); return f;
  }
  const PLAN = { tteok: [["rain", 0], ["pick", 900], ["cloth", 2300], ["done", 3700]], bell: [["bell", 300], ["bell", 1300], ["bell", 2300], ["wave", 3000], ["done", 4700]], scarf: [["page", 500], ["cloth", 1400], ["done", 3700]] };
  function sounds(id) { if (UI.fast) { S.sfx("done"); return; } const p = P; PLAN[id].forEach(([n, t]) => setTimeout(() => { if (P === p && over && UI.cur && UI.cur.name === "ending") S.sfx(n); }, t)); }
  window.Ending = { show, put, movie, get L() { return L; }, get over() { return over; } }; void el;
})();
