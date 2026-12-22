// 반짝반짝 회로 공방: 선생님 메뉴(시작 화면 제목을 다섯 번 누르면 열려요)와 자유 회로판
(function () {
  "use strict";
  const { el, div, text, btn } = UI, S = Sound, W = Words; let note = "", set3 = { load: "bulb", cells: 1, sw: true };
  function open(home) {
    if (home) Village.title(); note = Save.ok ? "진행은 이 기기에만 저장돼요. 이름은 받지 않아요." : "이 기기는 저장이 막혀 있어요. 놀이는 되지만 닫으면 처음부터예요."; const t = Save.data.teacher, set = (fn) => { fn(); Save.write(); S.sfx("tap"); UI.sheet.redraw(); }, help = (k) => () => set(() => { t.help = k; });
    UI.open((w, h) => { const u = Layout.base(w, h).u; return [Math.min(w - 16, u * 44), Math.min(h - 16, u * 35.5)]; }, (w, h, close, u) => {
      const iw = w - 26, ih = h - 26, out = [text("tt l", [6, 0, iw - u * 4, u * 2.8], "선생님 메뉴", { max: u * 2, font: "title", lh: 1.1 }), btn("disc", [iw - u * 3, -2, Math.max(48, u * 3), Math.max(48, u * 3)], { icon: "close", label: "닫기" }, () => close())], foot = u * 2.6, y0 = u * 3.2, narrow = iw < u * 32;
      const rows = [["네 곳 모두 열기", "원하는 곳부터 시작할 수 있어요.", [[t.openAll ? "켜짐" : "꺼짐", t.openAll, () => set(() => { t.openAll = !t.openAll; })]]], ["도움 등", "막혔을 때 한 단계씩 알려 줘요.", [["보통", t.help === "normal", help("normal")], ["처음부터", t.help === "early", help("early")], ["끄기", t.help === "off", help("off")]]], ["답 보기", "회로 20개의 답을 크게 볼 수 있어요.", [["보기", null, () => { close(true); Journal.answers(0); }]]], ["자유 회로판", "부품을 골라 마음대로 이어 보여요.", [["열기", null, () => { close(true); Free.open(); }]]], ["실험 전에", "실제 실험 안전 안내를 띄워요.", [["보기", null, () => { close(true); Village.safe(); }]]], ["읽어 주기 시험", "한국어 소리가 나오는지 들어 봐요.", [["듣기", null, listen]]], ["처음부터 다시", "이 기기의 진행을 모두 지워요.", [["다시", null, () => { close(true); Village.again(() => open(true)); }]]]];
      const rh = (ih - y0 - foot) / rows.length, bw = Math.min(u * (narrow ? 4.8 : 6), iw * .17), area = bw * 3 + 12; rows.forEach(([a, b, l], i) => { const y = y0 + i * rh, x1 = iw - area; out.push(text("x l", [8, y + 1, x1 - 14, rh * .48], a, { max: u * 1.12, lh: 1.15, font: "extra" }), text("l", [8, y + rh * .48, x1 - 14, rh * .5], b, { max: u * .92, lh: 1.12 })); l.forEach(([n, on, fn], k) => { const ww = l.length === 3 ? bw : area * .62, o = { text: n, max: u * 1.05, on: !!on }; if (on === null) delete o.on; out.push(btn("note", [iw - (l.length - k) * (ww + 6) + 6, y + 1, ww, rh - 3], o, fn)); }); });
      out.push(text("blue", [6, ih - foot + 2, iw - 12, foot - 4], note, { max: u * 1 })); return out;
    });
    function listen() { S.unlock(); note = S.hasTTS() ? "소리가 들리면 잘 되는 거예요." : "이 기기에는 읽어 주기가 없어요. 글로 다 할 수 있어요."; UI.sheet.redraw(); S.say("전선을 이으면 불이 켜져요.").then((ok) => { if (!ok && UI.sheet) { note = "소리가 나오지 않았어요. 기기의 소리와 한국어 음성을 확인해 주세요."; UI.sheet.redraw(); } }); }
  }
  // ── 자유 회로판 ── 쓰는 기구는 하나, 전지는 두 개까지
  const LIT = { L: ["불이 켜졌어요. 전지 한 개의 밝기예요.", "더 밝아졌어요. 전지 두 개를 한 줄로 이었어요."], M: ["돌아가요. 전지 한 개의 빠르기예요.", "더 빨라졌어요. 전지 두 개를 한 줄로 이었어요."], E: ["전자석이 됐어요. 전지 한 개의 세기예요.", "더 세졌어요. 전지 두 개를 한 줄로 이었어요."] };
  const start = () => { const q = Game.free(set3.load, set3.cells, set3.sw); Board.open(q); };
  function panel(L) {
    const [, , w, h] = L.place, e = div("note", L.place), iw = w - 26, ih = h - 26, u = L.u, tall = L.tall, rows = [["기구", [["전구", "load", "bulb"], ["전동기", "load", "motor"], ["전자석", "load", "magnet"]]], ["전지", [["한 개", "cells", 1], ["두 개", "cells", 2]]], ["스위치", [["있음", "sw", true], ["없음", "sw", false]]]], pick = (k, v) => () => { if (set3[k] === v) return; set3 = { ...set3, [k]: v }; S.sfx("tap"); start(); };
    const y0 = tall ? 0 : u * 2.6, rh = (ih - y0) / 3; if (!tall) e.append(text("x blue", [0, 0, iw, y0], "부품 고르기", { max: u * 1.25, font: "extra" })); rows.forEach(([n, l], i) => { const y = y0 + i * rh, nw = tall ? iw * .2 : iw, nh = tall ? rh : u * 1.9, x0 = tall ? nw : 0, bw = (iw - x0 - 6 * (l.length - 1)) / l.length, bh = Math.min(tall ? rh - 4 : rh - nh - 6, 78); e.append(text("x l", [4, y, nw - 4, nh], n, { max: u * 1.1, font: "extra" })); l.forEach(([t, k, v], j) => e.append(btn("note", [x0 + j * (bw + 6), tall ? y + 2 : y + nh, bw, bh], { text: t, on: set3[k] === v, max: u * 1.05, min: 11 }, pick(k, v)))); }); return e;
  }
  window.Teacher = { open }; window.Free = { open: start, panel, LIT }; void el;
})();
