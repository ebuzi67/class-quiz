// 반짝반짝 회로 공방: 공방 일지(밝힌 곳, 만든 문장, 자석 비교표, 쓰이는 곳 카드)와 선생님의 답 보기
(function () {
  "use strict";
  const { el, at, div, text, btn } = UI, S = Sound, W = Words, { PLACES, PUZZLES } = CircuitPuzzles, R = CircuitRules; let tab = 0;
  const tabs = (L, root, names, go) => names.forEach((n, i) => root.append(btn("note", L["tab" + i], { text: n, on: tab === i, max: L.u * 1.1 }, () => { S.sfx("tap"); tab = i; go(); })));
  function show(t) {
    if (t != null) tab = t; UI.show("journal", (w, h) => {
      const L = Layout.place(w, h, 5), root = el("div", "wrap night"); root.append(UI.back(L, () => { S.sfx("page"); Village.show(); }), UI.heading(L, "공방 일지"), UI.soundBtn(L)); tabs(L, root, ["골목", "거리", "언덕", "고물상", "전자석"], () => UI.redraw()); if (tab === 4) { root.append(...magnet(L)); return root; }
      const id = PLACES[tab].id; Save.of(id).forEach((q, i) => { const done = Save.isDone(q.id), t2 = Save.data.done[q.id]; root.append(Village.cell(q, L["c" + i], L.u, { label: t2 || (done ? W.P[q.id].done : "아직 깜깜해요."), cls: "", cap: Math.min(L.u * 4.1, L.c0[3] * .44), max: L.u * 1.02, lh: 1.25 })); });
      const n = Save.count(id), c = at(el("div", "cell"), L.c5), all = Save.total(); c.append(text("tt", [0, 0, L.c5[2] - 24, (L.c5[3] - 24) * .5], `${n}곳을 밝혔어요`, { max: L.u * 1.7, font: "title", lh: 1.2 }), text("", [4, (L.c5[3] - 24) * .5, L.c5[2] - 32, (L.c5[3] - 24) * .46], all === 20 ? "마을 스무 곳이 모두 환해요." : `마을에는 ${20 - all}곳이 남았어요.`, { max: L.u * 1.1 })); root.append(c); return root;
    });
  }
  // 전자석과 영구 자석 비교표, 전자석이 쓰이는 곳 카드 넉 장
  function magnet(L) {
    const [x, y, w, h] = L.all, u = L.u, tall = L.tall, th = tall ? h * .52 : h, tw = tall ? w : w * .56, box = div("cell", [x, y, tw, th]), iw = tw - 24, ih = th - 24, rows = W.TABLE, hd = u * 2.4, rh = (ih - hd) / 3, c0 = iw * .36, c1 = (iw - c0) / 2; box.append(text("x blue", [c0, 0, c1, hd], "전자석", { max: u * 1.2, font: "extra" }), text("x blue", [c0 + c1, 0, c1, hd], "영구 자석", { max: u * 1.2, font: "extra" }));
    rows.forEach(([id, q, a, b], i) => { const yy = hd + i * rh, on = Save.isDone(id); box.append(div("rule", [0, yy, iw, 2]), text("x l", [2, yy + 3, c0 - 8, rh - 6], q, { max: u * 1.1, font: "extra", lh: 1.25 }), text("", [c0 + 4, yy + 3, c1 - 8, rh - 6], on ? a : "?", { max: u * 1.1, lh: 1.25 }), text("", [c0 + c1 + 4, yy + 3, c1 - 8, rh - 6], on ? b : "?", { max: u * 1.1, lh: 1.25 })); });
    const X = tall ? x : x + tw + L.p, Y = tall ? y + th + L.p : y, W2 = tall ? w : w - tw - L.p, H2 = tall ? h - th - L.p : h, cw = (W2 - L.p) / 2, ch = (H2 - L.p) / 2, got = Save.full("magnet"), out = [box];
    if (!got) { const e = div("cell", [X, Y, W2, H2]); e.append(text("", [8, 0, W2 - 40, H2 - 24], `고물상 회로 ${5 - Save.count("magnet")}개를 더 고치면\n전자석이 쓰이는 곳 카드를 받아요.`, { max: u * 1.25 })); return [box, e]; }
    W.USES.forEach(([f, n, d], i) => { const e = div("cell", [X + (i % 2) * (cw + L.p), Y + (i >> 1) * (ch + L.p), cw, ch]), a = cw - 24, b = ch - 24, cap = u * 1.7, low = Math.min(b * .36, u * 3.4), im = at(el("img", "contain"), [a * .08, 0, a * .84, b - cap - low]); im.src = `img/cards/${f}.webp`; im.alt = ""; e.append(im, text("x blue", [0, b - cap - low, a, cap], n, { max: u * 1.15, font: "extra", lh: 1.15 }), text("", [0, b - low, a, low], d, { max: u * .95, lh: 1.2 })); out.push(e); }); return out;
  }
  // ── 답 보기 ── 가장 적게 고친 모습. 누르면 크게 보여요
  function answer(q) { let s = R.start(q), n = 0, k; const m = Draw.geo(q, [0, 0, 900, 600]); while ((k = R.next(q, s, m.far)) && n++ < 9) s = R.apply(s, k); s = { ...s, closed: true }; if (q.goal.test) s = R.put(s, "clip"); return s; }
  const memo = {}; const solved = (q) => memo[q.id] || (memo[q.id] = answer(q));
  const drawIn = (q, w, h) => { const b = [0, 0, w, h]; return Draw.svg(b, Draw.circuit(q, solved(q), Draw.geo(q, b), { box: b, names: w > 420, light: true, poles: true })); };
  function answers(t) {
    tab = t || 0; UI.show("answers", (w, h) => {
      const L = Layout.place(w, h, 4), root = el("div", "wrap night"); root.append(UI.back(L, () => { S.sfx("page"); Teacher.open(true); }), UI.heading(L, "답 보기"), UI.soundBtn(L)); tabs(L, root, ["골목", "거리", "언덕", "고물상"], () => UI.redraw());
      Save.of(PLACES[tab].id).forEach((q, i) => { const b = L["c" + i], e = at(el("button", "cell btn"), b), iw = b[2] - 24, ih = b[3] - 24, cap = L.u * 1.7, bw = iw, bh = ih - cap - 2; e.type = "button"; e.setAttribute("aria-label", `${q.scene} 답 크게 보기`); const p = div("mini", [0, 0, bw, bh]), k = Math.max(1, 460 / bw, 300 / bh); p.innerHTML = drawIn(q, bw * k, bh * k); const sv = p.firstChild; sv.setAttribute("width", bw); sv.setAttribute("height", bh); e.append(p, text("x", [0, ih - cap, iw, cap], `${i + 1}  ${q.scene}`, { max: L.u * 1.1, font: "extra", lh: 1.2 })); e.addEventListener("click", () => { S.unlock(); S.sfx("page"); big(q); }); root.append(e); });
      const e = div("cell", L.c5); e.append(text("", [4, 0, L.c5[2] - 32, L.c5[3] - 24], "가장 적게 고친 모습이에요.\n다르게 이어도 과학에 맞으면 모두 정답이에요.", { max: L.u * 1.05 })); root.append(e); return root;
    });
  }
  function big(q) { UI.show("answer", (w, h) => { const L = Layout.place(w, h), [x, y, W0, H0] = L.all, root = el("div", "wrap night"), bd = div("board", [x, y, W0, H0]); root.append(UI.back(L, () => { S.sfx("page"); answers(tab); }), UI.heading(L, `${q.scene} 답`), UI.soundBtn(L)); bd.innerHTML = `<div class="dim" style="opacity:.1"></div>` + drawIn(q, W0, H0); root.append(bd); return root; }); }
  window.Journal = { show, answers, big, solved, PUZZLES };
})();
