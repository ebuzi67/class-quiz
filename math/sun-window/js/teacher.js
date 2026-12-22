// 햇살 유리창 공방: 선생님 메뉴. 시작 화면의 제목을 다섯 번 누르면 열려요.
(function () {
  "use strict";
  const { btn, text } = UI, S = Sound; let note = "", sure = false;
  function open() {
    sure = false; note = Save.ok ? "진행은 이 기기에만 저장돼요. 이름은 받지 않아요." : "이 기기는 저장이 막혀 있어요. 놀이는 되지만 닫으면 처음부터예요."; const t = Save.data.teacher, set = (fn) => { fn(); Save.write(); S.sfx("tap"); UI.sheet.redraw(); };
    UI.open((w, h) => { const u = Layout.base(w, h).u; return [Math.min(w - 16, u * 44), Math.min(h - 16, u * 34)]; }, (w, h, close, u) => {
      const iw = w - 26, ih = h - 26, out = [text("tt l", [6, 0, iw - u * 4, u * 2.8], "선생님 메뉴", { max: u * 2, font: "title", lh: 1.1 }), btn("disc", [iw - u * 3, -2, Math.max(48, u * 3), Math.max(48, u * 3)], { icon: "close", label: "닫기" }, () => close())], foot = u * 3, y0 = u * 3.2, narrow = iw < u * 32;
      const rows = [["네 곳 모두 열기", "원하는 곳부터 시작할 수 있어요.", [[t.openAll ? "켜짐" : "꺼짐", t.openAll, () => set(() => { t.openAll = !t.openAll; })]]], ["떠올리기", "움직이기 전에 모양이나 칸 수를 물어요.", [["별표만", t.recall === "star", () => set(() => { t.recall = "star"; })], ["모두", t.recall === "all", () => set(() => { t.recall = "all"; })], ["끄기", t.recall === "off", () => set(() => { t.recall = "off"; })]]], ["5번 창 밑그림", "맑은 유리 창에도 흐린 밑그림이 보여요.", [[t.sketch ? "켜짐" : "꺼짐", t.sketch, () => set(() => { t.sketch = !t.sketch; })]]], ["답 보기", "유리창 20장의 답을 크게 볼 수 있어요.", [["보기", null, () => { close(true); Journal.answers(0); }]]], ["읽어 주기 시험", "한국어 소리가 나오는지 들어 봐요.", [["듣기", null, listen]]], ["처음부터 다시", sure ? "정말 모두 지울까요? 되돌릴 수 없어요." : "이 기기의 진행을 모두 지워요.", sure ? [["지우기", true, () => { Save.reset(); sure = false; note = "모두 지웠어요. 처음부터 시작해요."; S.sfx("back"); UI.sheet.redraw(); }], ["그만두기", null, () => { sure = false; UI.sheet.redraw(); }]] : [["다시", null, () => { sure = true; S.sfx("tap"); UI.sheet.redraw(); }]]]];
      const rh = (ih - y0 - foot) / rows.length, bw = Math.min(u * (narrow ? 4.8 : 6), iw * .17), area = bw * 3 + 12; rows.forEach(([a, b, l], i) => { const y = y0 + i * rh, x1 = iw - area; out.push(text("x l", [8, y + 2, x1 - 14, rh * .46], a, { max: u * 1.15, lh: 1.15, font: "extra" }), text("l", [8, y + rh * .47, x1 - 14, rh * .5], b, { max: u * .95, lh: 1.15 })); l.forEach(([n, on, fn], k) => { const ww = l.length === 3 ? bw : l.length === 2 ? (area - 6) / 2 : area * .62, o = { text: n, max: u * 1.05, on: !!on }; if (on === null) delete o.on; out.push(btn("note", [iw - (l.length - k) * (ww + 6) + 6, y + 2, ww, rh - 5], o, fn)); }); });
      out.push(text("blue", [6, ih - foot + 4, iw - 12, foot - 6], note, { max: u * 1 })); return out;
    });
    function listen() { S.unlock(); note = S.hasTTS() ? "소리가 들리면 잘 되는 거예요." : "이 기기에는 읽어 주기가 없어요. 글로 다 할 수 있어요."; UI.sheet.redraw(); S.say("오른쪽으로 뒤집으면 어떤 모양이 될까요?").then((ok) => { if (!ok && UI.sheet) { note = "소리가 나오지 않았어요. 기기의 소리와 한국어 음성을 확인해 주세요."; UI.sheet.redraw(); } }); }
  }
  window.Teacher = { open };
})();
