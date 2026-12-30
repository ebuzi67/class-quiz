// 이야기 탐정단: 시작 화면과 서가
(function () {
  "use strict";
  const { el, div, pic, text, btn, round, inset } = UI, S = Sound, CS = CASES.cases;
  let taps = [];
  function title() {
    UI.show("title", (w, h) => {
      const L = Layout.title(w, h), e = div("wrap museum", [0, 0, w, h]), n = btn("name", L.name, { text: "이야기 탐정단", font: "title", max: 120, lh: 1.05, padX: 4, padY: 2 }, () => { const t = Date.now(); taps = taps.filter((x) => t - x < 2600); taps.push(t); if (taps.length >= 5) { taps = []; Teacher.open(); } });
      const sub = div("slip sub", L.sub); sub.append(text("x", inset([0, 0, L.sub[2], L.sub[3]], 16, 6), "글과 다른 말을 찾아라!", { max: L.fs * 1.15, font: "extra" }));
      const go = at2(btn("start", L.start, { text: "책 펼치기", font: "title", max: L.fs * 1.9, padX: L.start[2] * .12, padY: L.start[3] * .2 }, () => { S.sfx("page"); shelf(); }), "prop/open");
      e.append(n, sub, go, pic("koki/point", L.koki, "contain flip bob"), UI.soundBtn(L.sound)); return e;
    });
  }
  const at2 = (b, n) => { b.prepend(Art.img(n, "under")); return b; };

  function shelf() {
    UI.show("shelf", (w, h) => {
      const L = Layout.shelf(w, h), e = div("wrap room", [0, 0, w, h]); e.append(round(L.back, "back", "뒤로 가기", title), UI.heading(L, "이야기 서가"), UI.soundBtn(L.b0));
      CS.forEach((c, i) => {
        const open = Save.open(i), done = Save.isDone(c.id), going = !!Save.data.now[c.id], b = at0(el("button", "volume" + (done ? " done" : open ? " now" : " shut")), L["book" + i]), [bx, by] = L["book" + i], rel = (q) => [q[0] - bx, q[1] - by, q[2], q[3]]; b.type = "button"; b.setAttribute("aria-label", `${i + 1}번 책 ${c.title}` + (done ? ", 마지막 장을 되살렸어요" : open ? "" : ", 아직 못 열어요"));
        const cv = rel(L["cover" + i]), lb = rel(L["label" + i]); b.append(pic("prop/book" + (i + 1), cv, "contain cover")); if (Save.hasMark(c.id)) { const bh = Math.min(cv[3], cv[2] / .77), bw = bh * .77; b.append(pic("prop/mark" + (i + 1), [cv[0] + cv[2] / 2 - bw * .08, cv[1] + cv[3] - bh - 8, bw * .24, bh * .42], "contain ribbon")); }
        const lab = div("slip label", lb), iw = lb[2] - 20, ih = lb[3] - 14; lab.append(text("x", [10, 7, iw, ih * .58], c.title, { max: L.fs * 1.1, font: "extra", lh: 1.2 }), text("teal", [10, 7 + ih * .58, iw, ih * .42], done ? (Save.hasMark(c.id) ? "책갈피까지 찾았어요" : "마지막 장을 되살렸어요") : going ? "읽던 책이에요" : open ? "마지막 장이 하얘요" : "앞의 책부터 풀어요", { max: L.fs * .88, lh: 1.15 })); b.append(lab);
        b.addEventListener("click", () => { S.unlock(); if (!open) { S.sfx("think"); return UI.toast("앞의 책을 먼저 풀어 봐요."); } S.sfx("page"); going ? resume(i) : begin(i); }); e.append(b);
      });
      e.append(btn("key", L.again, { icon: "again", text: "처음부터 다시", max: L.fs }, again)); if (Save.all()) e.append(text("light", L.hint, "세 권을 모두 되살렸어요!", { max: L.fs * 1.1, font: "extra" }));
      return e;
    }, { after: () => { if (!Save.data.intro) intro(); } });
  }
  const at0 = UI.at;
  // 처음 한 번 들려주는 이야기
  function intro() {
    if (UI.sheet) return; const t = "책 세 권의 마지막 장이 하얗게 지워졌어요. 글과 다른 말을 찾아서 되살려 주세요!";
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 27), Math.min(h - 20, fs * 16)], (W, H, close, fs) => { const p = 22, kw = Math.min(W * .34, H * .62), bh = fs * 2.7; return [pic("koki/hi", [p, p + 4, kw, H - p * 2 - bh], "contain"), text("tt l", [p + kw + 16, p, W - kw - p * 2 - 16, fs * 2.2], "나는 콕이예요!", { max: fs * 1.6, font: "title" }), text("l", [p + kw + 16, p + fs * 2.4, W - kw - p * 2 - 16, H - p * 2 - fs * 2.6 - bh - 8], t, { max: fs * 1.15 }), btn("round clear", [W - p - 48, p - 6, 48, 48], { icon: "say", label: "읽어 주기" }, (e) => UI.speak("나는 콕이예요! " + t, e.currentTarget)), btn("key main", [W - p - fs * 9, H - p - bh, fs * 9, bh], { text: "좋아요", max: fs * 1.2 }, () => { S.sfx("tap"); Save.data.intro = true; Save.write(); close(); if (!Save.ok) UI.toast("이 기기에는 저장되지 않아요. 놀이는 할 수 있어요."); })]; }, { cls: "talking" });
  }
  function begin(i) { // 책을 펼치면 나오는 첫 장
    const c = CS[i], again = Save.isDone(c.id);
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 34), Math.min(h - 20, fs * 26)], (W, H, close, fs) => { const p = 20, bh = fs * 2.7, th = fs * 7.4; return [UI.at(shot(Art.told(c.id, 1), { tteok: 96, bell: 34, scarf: 62 }[c.id]), [p, p, W - p * 2, H - p * 2 - bh - th - 16]), text("tt", [p, H - p - bh - th - 8, W - p * 2, fs * 2.4], c.title, { max: fs * 1.8, font: "title" }), text("teal", [p, H - p - bh - th - 8 + fs * 2.4, W - p * 2, fs * 1.5], c.place, { max: fs * .95 }), text("x", [p, H - p - bh - th - 8 + fs * 3.9, W - p * 2, fs * 3.3], c.question, { max: fs * 1.15, font: "extra" }), btn("key", [p, H - p - bh, fs * 7, bh], { text: "닫기", max: fs * 1.1 }, () => { S.sfx("tap"); close(); }), btn("key main", [W - p - fs * 10, H - p - bh, fs * 10, bh], { text: again ? "다시 풀기" : "읽으러 가기", max: fs * 1.2 }, () => { S.sfx("page"); close(true); Case.start(i, true); })]; }, { easy: true });
  }
  function resume(i) {
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 24), fs * 10.5], (W, H, close, fs) => { const p = 20, bh = fs * 2.8, bw = (W - p * 2 - 12) / 2; return [text("x", [p, p, W - p * 2, H - p * 2 - bh - 10], "읽던 책이에요. 이어서 할까요?", { max: fs * 1.3, font: "extra" }), btn("key", [p, H - p - bh, bw, bh], { text: "처음부터", max: fs * 1.1 }, () => { S.sfx("page"); close(true); Case.start(i, true); }), btn("key main", [p + bw + 12, H - p - bh, bw, bh], { text: "이어서 하기", max: fs * 1.1 }, () => { S.sfx("page"); close(true); Case.start(i, false); })]; }, { easy: true });
  }
  function again(then) {
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 26), fs * 11.5], (W, H, close, fs) => { const p = 20, bh = fs * 2.8, bw = (W - p * 2 - 12) / 2; return [text("x", [p, p, W - p * 2, H - p * 2 - bh - 10], "푼 책과 책갈피를 모두 지울까요? 지우면 되돌릴 수 없어요.", { max: fs * 1.2, font: "extra" }), btn("key", [p, H - p - bh, bw, bh], { text: "모두 지우기", max: fs * 1.1 }, () => { Save.reset(); S.sfx("page"); close(true); if (typeof then === "function") then(); else shelf(); }), btn("key main", [p + bw + 12, H - p - bh, bw, bh], { text: "그대로 두기", max: fs * 1.1 }, () => { S.sfx("tap"); close(true); if (typeof then === "function") then(); })]; }, { easy: true });
  }
  // 둥근 네모 안의 장면 그림. y는 보여 줄 높이(0 위, 100 아래)
  const shot = (n, y) => { const e = el("div", "shot"), i = Art.img(n); if (y != null) i.style.objectPosition = `50% ${y}%`; e.append(i); return e; };
  window.Screens = { title, shelf, again, shot, inset };
})();
