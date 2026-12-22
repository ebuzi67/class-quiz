// 햇살 유리창 공방: 작업 일지(고친 창과 문장, 카드)와 선생님의 답 보기. 곳마다 한 쪽씩이에요.
(function () {
  "use strict";
  const { el, btn } = UI, S = Sound, { PLACES } = SunPuzzles, MOVE = { S: "밀기", LR: "오른쪽(왼쪽)으로 뒤집기", UD: "위쪽(아래쪽)으로 뒤집기", R90: "시계 방향 90°", R180: "180° 돌리기", R270: "시계 반대 방향 90°" }; let tab = 0;
  const answer = (q) => { const by = {}; SunRules.pieceKeys(q).forEach((k) => (by[q.moves[k]] = by[q.moves[k]] || []).push(k)); return Object.entries(by).map(([m, l]) => `${l.join(", ")} ${MOVE[m]}`).join("\n"); };
  function show(teacher) {
    if (!teacher) tab = Math.max(0, PLACES.reduce((a, p, i) => (Save.count(p.id) ? i : a), 0));
    UI.show(teacher ? "answers" : "journal", (w, h) => {
      const L = Layout.place(w, h, { tabs: 1 }), root = el("div", "wrap"), u = L.u, p = PLACES[tab]; root.append(UI.back(L, () => { S.sfx("page"); if (teacher) { Village.title(); Teacher.open(); } else Village.show(); }), UI.heading(L, teacher ? "유리창 답 보기" : "작업 일지"), UI.soundBtn(L));
      PLACES.forEach((x, i) => root.append(btn("note", L["tab" + i], { text: x.name, on: i === tab, max: u * 1.2 }, () => { tab = i; S.sfx("page"); UI.redraw(); })));
      Save.of(p.id).forEach((q, i) => { const done = Save.isDone(q.id), line = Save.data.done[q.id], b = L["c" + i], cap = teacher ? Math.min(b[3] * .5, u * 6.4) : Math.min(b[3] * .36, u * 4.4); if (teacher) root.append(Village.cell(q, b, u, { done: true, letters: true, label: answer(q), cap, cls: "", max: u * 1.05, lh: 1.25 })); else root.append(Village.cell(q, b, u, { done, label: done ? line || "눌러서 창 이야기를 만들어요." : `${i + 1}  ${q.scene}`, cap, cls: "", max: u * 1.05, lh: 1.25 }, done ? () => { S.sfx("page"); if (line) read(q, line); else Story.start(q.id, null, window.innerHeight > window.innerWidth); } : null)); });
      if (teacher) root.append(note(L.c5, u)); else root.append(Village.cardCell(p.id, L.c5, u)); return root;
    });
  }
  function note(b, u) { const e = UI.div("cell", b); e.append(UI.text("", [4, 0, b[2] - 32, b[3] - 24], "글자는 떨어졌던 조각이에요. 한 조각은 처음 모양에서 한 번만 움직여요. 오른쪽과 왼쪽 뒤집기는 결과가 같아요.", { max: u * 1.05 })); return e; }
  // 고친 창을 크게 보고 문장을 읽어요
  function read(q, line) {
    UI.open((w, h) => { const u = Layout.base(w, h).u; return [u * 36, u * 33]; }, (w, h, close, u) => { const iw = w - 26, ih = h - 26, low = u * 4.8, th = u * 5.2, { W, H } = SunRules.size(q), s = Math.floor(Math.min((iw - 20) / (W + .4), (ih - low - th - 14) / (H + .4))), t = UI.thumb(q, s, { full: true }), [a, b] = t.size; t.classList.add("glowing"); t.style.left = (iw - a) / 2 + "px"; t.style.top = (ih - low - th - b) / 2 + "px"; const bw = Math.min(u * 11, (iw - u * 4) / 2); return [t, UI.text("", [u * 3, ih - low - th, iw - u * 3.4, th], line, { max: u * 1.3 }), UI.sayBtn([0, ih - low - th / 2 - u * 1.3, u * 2.6, u * 2.6], line), btn("note", [iw / 2 - bw - 4, ih - low + 4, bw, low - 6], { text: "다시 고치기", max: u * 1.2 }, () => { close(true); Shop.start(q.id); }), btn("sign", [iw / 2 + 4, ih - low + 2, bw, low - 2], { text: "닫기" }, () => { S.sfx("tap"); close(); })]; }).easy = true;
  }
  window.Journal = { show, answers: (i) => { tab = i || 0; show(true); }, answer };
})();
