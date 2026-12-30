// 이야기 탐정단: 선생님 메뉴(시작 화면 제목을 다섯 번 누르면 열려요)
(function () {
  "use strict";
  const { div, pic, text, btn } = UI, S = Sound, CS = CASES.cases; let note = "";
  const X = (W, p, fs, fn) => btn("round clear", [W - p - 50, p - 4, 50, 48], { icon: "close", label: "닫기" }, () => { S.sfx("page"); fn(); });
  const full = (k) => (w, h, fs) => [Math.min(w - 16, fs * k), h - 16];
  function open() {
    note = Save.ok ? "진행은 이 기기에만 저장돼요. 이름은 받지 않아요." : "이 기기는 저장이 막혀 있어요. 놀이는 되지만 닫으면 처음부터예요."; menu();
  }
  function menu() {
    const t = Save.data.teacher, set = (fn) => { fn(); Save.write(); S.sfx("tap"); UI.sheet.redraw(); }, go = (f) => () => { S.sfx("page"); f(); };
    UI.open((w, h, fs) => [Math.min(w - 16, fs * 40), Math.min(h - 16, fs * 32)], (W, H, close, fs) => {
      const p = 18, top = fs * 2.8, foot = fs * 2.2, out = [text("tt l", [p, p, W - p * 2 - 60, top - 6], "선생님 메뉴", { max: fs * 1.5, font: "title" }), X(W, p, fs, close)];
      const rows = [["수업 길잡이", "40분 수업 순서와 물어볼 말", [["보기", null, go(() => guide(0))]]], ["사건 모두 열기", "원하는 사건부터 시작해요", [[t.openAll ? "켜짐" : "꺼짐", t.openAll, () => set(() => { t.openAll = !t.openAll; })]]], ["답 보기", "말, 답, 맞댈 문장을 크게 보여 줘요", [["보기", null, go(() => answers(0, 0))]]], ["도움 단추", "막혔을 때 한 단계씩 알려 줘요", [["normal", "보통"], ["early", "처음부터"], ["off", "끄기"]].map(([k, n]) => [n, t.help === k, () => set(() => { t.help = k; })])], ["읽어 주기 시험", "한국어 소리가 나는지 들어 봐요", [["듣기", null, listen]]], ["함께 이야기해요", "사건 뒤에 나눌 물음이에요", [["보기", null, go(() => talk(0))]]], ["처음부터 다시", "이 기기의 진행을 모두 지워요", [["지우기", null, () => { S.sfx("tap"); Screens.again(menu); }]]]];
      const rh = (H - p * 2 - top - foot) / rows.length, bw = Math.min(fs * 5.4, W * .17), area = bw * 3 + 12;
      rows.forEach(([a, b, l], i) => { const y = p + top + i * rh, x1 = W - p - area; out.push(text("x l", [p, y + 2, x1 - p - 8, rh * .5], a, { max: fs * 1.05, lh: 1.15, font: "extra" }), text("teal l", [p, y + rh * .5, x1 - p - 8, rh * .44], b, { max: fs * .85, lh: 1.1 })); l.forEach(([n, on, fn], k) => { const w = l.length === 3 ? bw : area * .6, o = { text: n, max: fs * .95, padX: 6, on: !!on }; if (on === null) delete o.on; out.push(btn("tab" + (on === null ? " line" : ""), [W - p - (l.length - k) * (w + 6) + 6, y + 3, w, Math.max(44, rh - 8)], o, fn)); }); });
      out.push(text("teal", [p, H - p - foot + 4, W - p * 2, foot - 4], note, { max: fs * .9 })); return out;
    }, { cls: "teacher" });
  }
  function listen() { S.unlock(); note = S.hasTTS() ? "소리가 들리면 잘 되는 거예요." : "이 기기에는 읽어 주기가 없어요. 글로 다 할 수 있어요."; UI.sheet.redraw(); S.say("글과 다른 말을 찾아봐요.").then((ok) => { if (!ok && UI.sheet) { note = "소리가 나오지 않았어요. 기기의 소리와 한국어 음성을 확인해 주세요."; UI.sheet.redraw(); } }); }
  // ── 답 보기 ── 사건과 물음마다 말, 답, 맞댈 문장, 콕이가 하는 말
  function answers(ci, page) {
    const c = CS[ci], pages = c.rounds.length + 1, no = (id) => c.text.findIndex((t) => t.id === id) + 1, KIND = { fact: "맞아요", false: "글과 달라요", opinion: "생각이에요", absent: "글에 안 나와요" };
    UI.open(full(56), (W, H, close, fs) => {
      const p = 16, tabH = Math.max(48, fs * 2.1), out = [text("tt l", [p, p, W - p * 2 - 60, fs * 2.2], "답 보기", { max: fs * 1.4, font: "title" }), X(W, p, fs, menu)], y0 = p + fs * 2.6, cw = (W - p * 2 - 12) / 3, y1 = y0 + tabH + 8, pw = (W - p * 2 - 6 * (pages - 1)) / pages, y2 = y1 + tabH + 8, h = H - y2 - p;
      CS.forEach((x, i) => out.push(btn("tab", [p + i * (cw + 6), y0, cw, tabH], { text: x.title, on: i === ci, max: fs * .95, padX: 6 }, () => { S.sfx("tap"); answers(i, 0); }))); for (let i = 0; i < pages; i++) out.push(btn("tab line", [p + i * (pw + 6), y1, pw, tabH], { text: i === c.rounds.length ? "마지막 장" : c.rounds.length > 1 ? ["첫째 물음", "둘째 물음"][i] : "물음", on: i === page, max: fs * .95 }, () => { S.sfx("tap"); answers(ci, i); }));
      if (page === c.rounds.length) { const l = c.ending.blanks, rh = h / 3; l.forEach((b, i) => { const e = div("slip sheetrow", [p, y2 + i * rh, W - p * 2, rh - 8]), iw = W - p * 2 - 28; e.append(text("x l", [14, 5, iw, (rh - 18) * .4], b.label + ": " + b.answer, { max: fs * 1.1, font: "extra" }), text("l", [14, 5 + (rh - 18) * .4, iw, (rh - 18) * .6], b.wrong.map((x) => `'${x[0]}' ${x[1]}`).join("\n"), { max: fs * .92, lh: 1.3, min: 12 })); out.push(e); }); return out; }
      const r = c.rounds[page], lead = r.lead ? 1 : 0, n = r.claims.length + lead, rh = h / n;
      if (lead) { const e = div("know sheetrow", [p, y2, W - p * 2, rh - 6]); e.append(text("l", [14, 4, W - p * 2 - 28, rh - 14], `물어볼 친구 찾기: ${r.lead.ask}\n답: ${r.lead.answer.map((id) => `${no(id)}번 문장 “${c.text[no(id) - 1].s}”`).join(", ")}`, { max: fs * .95, lh: 1.3, min: 12 })); out.push(e); }
      r.claims.forEach((k, i) => { const e = div("slip sheetrow" + (k.kind === "false" ? " on" : ""), [p, y2 + (i + lead) * rh, W - p * 2, rh - 6]), iw = W - p * 2 - 28, kw = Math.min(fs * 7.4, iw * .22), ev = k.evidence.map((x) => x.map((id) => `${no(id)}번 “${c.text[no(id) - 1].s}”`).join(" 와 ")).join("  또는  "); e.append(text("x l", [14, 4, iw - kw, (rh - 14) * .45], `${k.by}: ${k.s}`, { max: fs, font: "extra", min: 12 }), text(k.kind === "false" ? "x" : "teal x", [14 + iw - kw, 4, kw, (rh - 14) * .45], KIND[k.kind], { max: fs * .95, font: "extra" }), text("l", [14, 4 + (rh - 14) * .45, iw, (rh - 14) * .55], k.evidence.length ? (k.kind === "false" ? k.caught + " " : "") + ev : k.kind === "opinion" ? "마음속 생각이라 맞는지 글로 정할 수 없어요." : "글에 안 나와서 맞는지 알 수 없어요.", { max: fs * .88, lh: 1.25, min: 12 })); out.push(e); }); return out;
    }, { cls: "teacher" });
  }
  // ── 수업 길잡이 ──
  const GUIDE = [
    ["1차시", [["여는 5분", "사건 1의 글을 전자칠판에 띄우고 함께 읽어요."], ["놀이 25분", "사건 1은 다 함께, 사건 2는 둘이서 풀어요."], ["나누는 10분", "사건 2의 ‘함께 이야기해요’로 이야기를 나눠요."]]],
    ["2차시", [["여는 5분", "지난 시간에 찾은 증거 문장을 하나씩 말해요."], ["놀이 25분", "사건 3을 둘이서 풀고, 먼저 끝나면 책갈피를 모아요."], ["나누는 10분", "두 문장을 고른 까닭을 짝에게 말하고, 사건 3의 ‘함께 이야기해요’로 이어요."]]],
    ["도움말", [["둘이서 한 대", "한 친구는 소리 내어 읽고 한 친구는 문장을 찾아요. 물음이 바뀔 때마다 역할도 바꿔요."], ["물어볼 말", "“어느 문장에 그렇게 나와 있나요?” 답 대신 이 말로 글을 다시 보게 해요."], ["눈여겨볼 것", "문장을 짚어 말하는지, ‘그때’와 ‘그 뒤’를 나누는지, 확인할 수 있는 말과 생각을 나누는지 봐요."], ["돌려 쓸 때", "모둠이 바뀌면 서가의 ‘처음부터 다시’를 눌러요."]]],
  ];
  function guide(n) { UI.open((w, h, fs) => [Math.min(w - 16, fs * 40), Math.min(h - 16, fs * 27)], (W, H, close, fs) => { const p = 18, tabH = Math.max(48, fs * 2.2), y0 = p + fs * 2.8, y1 = y0 + tabH + 10, tw = (W - p * 2 - 12) / 3, l = GUIDE[n][1], rh = (H - y1 - p) / l.length; return [text("tt l", [p, p, W - p * 2 - 60, fs * 2.2], "40분 수업 길잡이", { max: fs * 1.4, font: "title" }), X(W, p, fs, menu), ...GUIDE.map((g, i) => btn("tab", [p + i * (tw + 6), y0, tw, tabH], { text: g[0], on: i === n, max: fs }, () => { S.sfx("tap"); guide(i); })), ...l.map(([a, b], i) => { const e = div("slip sheetrow", [p, y1 + i * rh, W - p * 2, rh - 8]), kw = Math.min(fs * 7, W * .24); e.append(text("teal x", [8, 4, kw - 8, rh - 16], a, { max: fs * 1.05, font: "extra" }), text("l", [kw + 10, 4, W - p * 2 - kw - 26, rh - 16], b, { max: fs * 1.05, lh: 1.4 })); return e; })]; }, { cls: "teacher" }); }
  const TALK = [["너구리는 왜 바로 말하지 않았을까요?", "나라면 어떻게 말했을까요?"], ["갈매기가 약속을 어기고 종을 친 것은 잘한 일일까요?", "까닭도 말해 봐요."], ["눈사람의 목도리를 풀기 전에 토끼가 할 수 있었던 다른 일은 무엇일까요?", ""]], WHO = ["who/racc_n", "who/gull_n", "who/rabbit_n"];
  function talk(n) { UI.open(full(46), (W, H, close, fs) => { const p = 18, tabH = Math.max(48, fs * 2.2), y0 = p + fs * 2.8, y1 = y0 + tabH + 12, tw = (W - p * 2 - 12) / 3, h = H - y1 - p, kh = Math.min(h * .8, W * .36), kw = kh * .75, q = div("cloud left", [p + kw + 24, y1 + h * .08, W - p * 2 - kw - 24, h * .8]); q.append(text("", UI.inset([0, 0, q.box[2], q.box[3]], 24, 16), TALK[n].filter(Boolean).join("\n"), { max: fs * 1.7, lh: 1.5, font: "extra" })); return [text("tt l", [p, p, W - p * 2 - 60, fs * 2.2], "함께 이야기해요", { max: fs * 1.4, font: "title" }), X(W, p, fs, menu), ...CS.map((c, i) => btn("tab", [p + i * (tw + 6), y0, tw, tabH], { text: c.title, on: i === n, max: fs * .95, padX: 6 }, () => { S.sfx("tap"); talk(i); })), pic(WHO[n], [p, H - p - kh, kw, kh], "contain"), q]; }, { cls: "teacher" }); }
  window.Teacher = { open, answers, guide, talk };
})();
