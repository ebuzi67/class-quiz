// 이야기 탐정단: 사건 화면. 문장을 말풍선에 붙여요(끌기, 차례로 누르기 둘 다)
(function () {
  "use strict";
  const { el, div, pic, text, btn, round } = UI, S = Sound, NAME = { opinion: "생각이에요", absent: "글에 안 나와요" };
  let P = null, L = null, hits = {}, msg = null, mood = null, busy = false, fx = {}; // msg 콕이의 말, mood 인물 표정, fx 이번에만 움직일 것
  const START = "글과 다른 말이 하나 있어요. 먼저 문장을 하나 골라 봐요.";
  function start(i, again) { P = new Play(i, again); msg = null; mood = null; busy = false; fx = {}; if (P.s.step === "end") return Ending.show(P); if (again) P.keep(); show(); }
  function show() { UI.show("case", draw, { after, drag }); }
  function after() { fx = {}; }
  const texts = () => P.c.text.filter((t) => t.p === P.para), lead = () => P.s.step === "lead";
  // ── 콕이가 지금 하는 말 ──
  function say() {
    if (msg) return msg; if (lead()) return P.s.leadOk ? P.r.lead.found : P.help ? leadHint() : "글에서 알맞은 문장을 찾아 눌러요.";
    if (P.found) return P.r.claims.every((k) => P.s.ok.includes(k.id)) ? "모든 말을 확인했어요! 다음으로 가요." : "남은 말도 확인해 볼까요? 다음으로 가도 돼요.";
    if (P.seal) return "도장을 찍을 말풍선을 눌러요."; if (P.held.length) return P.slots === 2 && P.held.length === 1 ? "말풍선에 붙여 봐요. 문장을 하나 더 골라도 돼요." : "말풍선에 붙여 봐요. 끌어도 되고 눌러도 돼요."; if (P.sel) return P.stamps.length ? "맞댈 문장이나 도장을 골라요." : "이 말과 맞댈 문장을 골라요.";
    if (P.help) { const h = P.r.help[P.help - 1]; return typeof h === "string" ? h : `밝게 남은 문장 ${h.length}개 가운데서 찾아봐요.`; }
    return START;
  }
  const leadHint = () => (P.help === 1 ? ["첫째", "둘째", "셋째"][P.c.text.find((t) => t.id === P.r.lead.answer[0]).p - 1] + " 문단을 다시 읽어 봐요." : "밝게 남은 문장 가운데서 찾아봐요.");
  const koki = () => (P.found || (lead() && P.s.leadOk) ? "joy" : fx.wave ? "point" : P.last && ["other", "same", "nobody", "opinion", "absent", "wrong", "near"].includes(P.last.type) ? "think" : P.help ? "point" : "hi");

  function draw(w, h) {
    const people = lead() ? [] : P.people, stamps = lead() ? [] : P.stamps; L = Layout.play(w, h, { people: people.length, slots: lead() ? 1 : P.slots, stamps: stamps.length }); hits = {};
    const e = div("wrap desk", [0, 0, w, h]); e.append(round(L.back, "back", "서가로 가기", () => { S.sfx("page"); Screens.shelf(); }), UI.heading(L, P.c.title, P.c.question));
    e.append(round(L.b0, "note", "새로 알게 된 말", () => { S.sfx("page"); P.notes.length ? notes() : UI.toast("아직 새로 알게 된 말이 없어요."); }, P.notes.length ? "has" : "dim"), round(L.b1, "how", "하는 방법", () => { S.sfx("tap"); how(); }), UI.soundBtn(L.b2), round(L.b3, "again", "이 책 처음부터", restart));
    e.append(...textSide(), ...(lead() ? leadSide() : saySide()), ...tray(stamps)); return e;
  }
  // ── 글 ──
  function textSide() {
    const out = [div("panel", L.text)], left = P.left, T = texts(), s = Layout.sentences(L, T.map((t) => t.s)), has = (p) => left && left.some((id) => P.c.text.find((t) => t.id === id).p === p);
    [1, 2, 3].forEach((p) => out.push(btn("tab", L["p" + p], { text: p + "문단", on: P.para === p, max: L.fs, padX: 4, cls: has(p) && P.para !== p ? "call" : "" }, () => { if (P.para !== p) S.sfx("page"); P.para = p; UI.redraw(); })));
    out.push(btn("tab line", L.words, { icon: L.words[2] > 96 ? "book" : null, text: "낱말", max: L.fs * .95, padX: 4, size: 22 }, words), btn("tab line", L.listen, { icon: L.listen[2] > 96 ? "say" : null, text: "듣기", max: L.fs * .95, padX: 4, size: 22 }, (v) => UI.speak(T.map((t) => t.s).join(" "), v.currentTarget)));
    T.forEach((t, i) => { const on = P.held.includes(t.id), b = btn("slip", s.rows[i], { text: t.s, max: s.fs, min: 14, lh: 1.4, font: "bold", padX: L.small ? 13 : 18, padY: 4, on, cls: "left" + (left && !left.includes(t.id) ? " faint" : "") + (fx.pick === t.id ? " pop" : "") }, () => pick(t.id)); b.dataset.drag = "s:" + t.id; out.push(b); });
    const free = L.sent[1] + L.sent[3] - s.bottom - 10; if (free > 64) out.push(UI.at(Screens.shot(Art.told(P.c.id, P.para), P.c.id === "bell" ? 55 : 62), [L.sent[0], s.bottom + 10, L.sent[2], free])); return out;
  }
  // ── 인물과 말 ──
  const face = (who) => { // 놀란 얼굴(s), 바뀐 말을 했거나 말을 모두 확인하면 웃는 얼굴(h). 오리는 웃는 그림이 따로 없어요
    const a = Art.who(P.c, who), mine = P.r.claims.filter((k) => k.by === who), ok = (k) => P.s.ok.includes(k.id); if (mood && mood.who === who) return a + "_" + mood.face;
    return a + (a !== "duck" && (mine.every(ok) || mine.some((k) => k.kind === "false" && ok(k))) ? "_h" : "_n");
  };
  function saySide() {
    const out = [div("panel", L.say)], r = P.r;
    P.people.forEach((n, i) => { const all = r.claims.filter((k) => k.by === n).every((k) => P.s.ok.includes(k.id)); out.push(btn("tab who", L["who" + i], { text: n, face: [Art.who(P.c, n), L.small ? 36 : 54], on: P.who === n, max: L.fs, padX: 6, cls: all ? "ok" : "" }, () => { if (P.who !== n) { S.sfx("tap"); P.sel = null; } P.who = n; UI.redraw(); })); });
    const mine = r.claims.filter((k) => k.by === P.who), b = Layout.bubbles(L, mine.map((k) => k.s)), st = div("stage", L.stage); st.append(Art.img("scene/" + P.c.id + (P.c.id === "bell" ? "_c" : "_a"), "back")); out.push(st);
    out.push(text("ask l", L.ask, r.ask, { max: L.fs * 1.02, font: "extra", lh: 1.2 }), btn("round clear", L.hear, { icon: "say", label: "말 듣기" }, (v) => UI.speak(r.ask + " " + P.who + ". " + mine.map((k) => k.s).join(" "), v.currentTarget)));
    out.push(pic("who/" + face(P.who), L.actor, "contain actor" + (mood && mood.who === P.who ? " startle" : ""), P.who));
    mine.forEach((k, i) => {
      const ok = P.s.ok.includes(k.id), ring = !P.found && P.help >= 2 && k === P.bad, q = b.rows[i], e = btn("bubble drop", q, { text: k.s, max: b.fs, min: 14, lh: 1.4, font: "bold", padX: L.small ? 14 : 20, padY: 4, on: P.sel === k.id, cls: "left" + (ok ? (k.kind === "false" ? " odd" : " sure") : "") + (ring ? " ring" : "") + (fx.shake === k.id ? " shake" : ""), label: k.s + (ok ? " " + tag(k) : "") }, () => tap(k.id)); hits[k.id] = q; out.push(e);
      if (ok) { const t = tag(k), tw = Type.width(t, "extra") * L.fs * .82 + 26, th = L.fs * 1.5; out.push(div("tag" + (k.kind === "false" ? " odd" : "") + (fx.seal === k.id ? " stamped" : ""), [q[0] + q[2] - tw - 10, q[1] - th * .58, tw, th], "")); out[out.length - 1].append(text("", [0, 0, tw, th], t, { max: L.fs * .82, font: "extra" })); }
    }); return out;
  }
  const tag = (k) => (k.kind === "fact" ? "맞아요" : k.kind === "false" ? "글과 달라요" : NAME[k.kind]);
  // ── 물어볼 친구 찾기 ──
  function leadSide() { const st = div("stage", L.whole); st.append(Art.img("scene/" + P.c.id + (P.c.id === "bell" ? "_c" : "_a"), "back")); const b = div("cloud", L.leadAsk); b.append(text("", UI.inset([0, 0, L.leadAsk[2], L.leadAsk[3]], 22, 16), P.s.leadOk ? P.r.lead.found : P.r.lead.ask, { max: L.fs * 1.15, font: "extra", lh: 1.45 })); return [div("panel", L.say), st, pic("koki/" + (P.s.leadOk ? "joy" : "think"), L.leadKoki, "contain" + (P.s.leadOk ? " hop" : "")), b, btn("round clear", [L.leadAsk[0] + L.leadAsk[2] - 58, L.leadAsk[1] + L.leadAsk[3] - 56, 50, 48], { icon: "say", label: "콕이의 물음 듣기" }, (v) => UI.speak(P.s.leadOk ? P.r.lead.found : P.r.lead.ask, v.currentTarget))]; }
  // ── 콕이 ──
  function tray(stamps) {
    const out = [div("tray", L.tray), pic("koki/" + koki(), L.koki, "contain koki" + (fx.wave ? " waving" : fx.hop ? " hop" : ""))], go = P.found || (lead() && P.s.leadOk), off = Save.data.teacher.help === "off";
    if (go) out.push(btn("key main call", L.help, { text: "다음", icon: "next", max: L.fs * 1.1, padX: 6, size: 20 }, next)); else if (!off) out.push(btn("key", L.help, { text: "도움", max: L.fs, padX: 6, cls: P.miss >= 3 ? "call" : "" }, help));
    const m = div("msg", L.msg), t = say(); m.append(text("light", UI.inset([0, 0, L.msg[2], L.msg[3]], 14, 6), t, { max: L.fs, lh: 1.35, min: 14 })); m.setAttribute("aria-live", "polite"); out.push(m);
    if (lead()) { out.push(slot(0, P.held[0])); return out; }
    for (let i = 0; i < P.slots; i++) out.push(slot(i, P.held[i]));
    stamps.forEach((k, i) => { const b = btn("seal", L["stamp" + i], { text: NAME[k], max: L.fs, on: P.seal === k, padX: 8 }, () => seal(k)); b.dataset.drag = "t:" + k; out.push(b); }); return out;
  }
  function slot(i, id) {
    const q = L["slot" + i]; if (!id) { const e = div("slot", q); e.append(text("hollow", UI.inset([0, 0, q[2], q[3]], 12, 4), i ? "짝이 되는 문장" : "고른 문장", { max: L.fs * .92 })); return e; }
    const b = btn("slot held", q, { text: P.c.text.find((t) => t.id === id).s, max: L.fs * .96, min: 13, lh: 1.3, font: "bold", padX: 14, padY: 4, cls: "left", label: "고른 문장 내려놓기" }, () => { if (!lead()) pick(id); }); b.dataset.drag = "s:" + id; return b;
  }
  // ── 하는 일 ──
  function pick(id) { if (busy) return; msg = null; mood = null; if (lead()) { if (P.s.leadOk) return; return result(P.pick(id)); } const v = P.pick(id); if (v.type === "hold") { S.sfx("pick"); fx.pick = id; UI.redraw(); } else if (v.type === "drop") { S.sfx("drop"); UI.redraw(); } else result(v); }
  function tap(id) { if (busy) return; msg = null; mood = null; const v = P.tap(id); if (v.type === "already") { msg = "이미 확인한 말이에요."; S.sfx("tap"); UI.redraw(); } else if (v.type === "sel" || v.type === "drop") { S.sfx("tap"); UI.redraw(); } else result(v); }
  function seal(k) { if (busy) return; msg = null; mood = null; const v = P.take(k); if (v.claim) result(v); else { S.sfx(v.type === "hold" ? "pick" : "drop"); UI.redraw(); } }
  function result(v) {
    msg = v.say; const k = v.claim;
    if (v.type === "already") { msg = "이미 확인한 말이에요."; S.sfx("tap"); }
    else if (lead()) { if (v.type === "found") { S.sfx("found"); msg = null; fx.hop = true; } else { S.sfx("think"); fx.wave = v.wave; } }
    else if (v.type === "fact") { S.sfx("seal"); fx.seal = k.id; Save.data.guide = true; Save.write(); if (P.full && P.r === P.c.rounds[P.c.rounds.length - 1]) msg = v.say; }
    else if (v.type === "found") { P.who = k.by; mood = { who: k.by, face: "s" }; fx.seal = k.id; fx.hop = true; Save.data.guide = true; Save.write(); S.sfx("found"); busy = true; const p = P; UI.redraw(); UI.wait(1500).then(() => { busy = false; if (P === p && UI.cur && UI.cur.name === "case" && !UI.sheet) caught(k); }); return; }
    else if (v.type === "half") { S.sfx("half"); }
    else { S.sfx("think"); fx.shake = k.id; fx.wave = v.wave; if (v.wave) msg = v.say; }
    UI.redraw();
  }
  function help() { if (busy) return; const n = P.hint(); msg = null; mood = null; S.sfx("help"); if (!lead()) { if (n === 1) P.para = P.c.text.find((t) => t.id === P.bad.evidence[0][0]).p; if (n === 3 && !texts().some((t) => P.left.includes(t.id))) P.para = P.c.text.find((t) => t.id === P.left[0]).p; } else P.para = P.c.text.find((t) => t.id === P.r.lead.answer[0]).p; UI.redraw(); }
  function next() { if (busy) return; S.sfx("page"); msg = null; mood = null; P.next(); if (P.s.step === "end") Ending.show(P); else UI.redraw(); }
  // ── 끌기 ── 문장과 도장을 말풍선에 놓아요
  const drag = {
    can: (what) => !busy && !UI.sheet && !lead() && !!what, seal: (what) => what[0] === "t",
    label: (what) => (what[0] === "t" ? NAME[what.slice(2)] : P.c.text.find((x) => "s:" + x.id === what).s),
    over(x, y) { let best = null, near = 1e9; const g = 16; for (const [id, q] of Object.entries(hits)) if (x > q[0] - g && x < q[0] + q[2] + g && y > q[1] - g && y < q[1] + q[3] + g) { const d = Math.abs(y - q[1] - q[3] / 2); if (d < near) { near = d; best = id; } } return best; },
    aim: (o) => (o ? hits[o] : null),
    drop(what, o, lost) {
      msg = null; mood = null; const id = what.slice(2);
      if (!o) { S.sfx("drop"); if (what[0] === "s" && !P.held.includes(id) && !lost) { P.sel = null; P.pick(id); } return UI.redraw(); } // 말풍선 밖에 놓으면 콕이가 들고 있어요
      P.sel = null; if (what[0] === "t") { P.seal = id; result(P.put(o)); } else { P.seal = null; result(P.put(o, id)); }
    },
  };

  // ── 펼치는 종이들 ──
  function caught(k) { // 인물이 말을 바꿔요
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 36), Math.min(h - 20, fs * 21)], (W, H, close, fs) => {
      const p = 20, bh = fs * 2.7, aw = Math.min(W * .3, H * .5), x = p + aw + 14, iw = W - x - p, y1 = p + fs * 2.3, e1 = fs * 3.4, note = div("know", [x, y1 + e1 + 10, iw, H - p * 2 - bh - (y1 - p) - e1 - 22]);
      note.append(text("teal x l", [18, 10, note.box[2] - 80, fs * 1.6], "새로 알게 된 말", { max: fs * .95, font: "extra" }), text("l", [18, 10 + fs * 1.7, note.box[2] - 36, note.box[3] - fs * 1.7 - 20], k.after, { max: fs * 1.15, lh: 1.45 }), btn("round clear", [note.box[2] - 58, 6, 50, 48], { icon: "say", label: "새로 알게 된 말 듣기" }, (v) => UI.speak(k.after, v.currentTarget)));
      const why = div("proof", [x, y1, iw, e1]); why.append(text("l", [14, 5, iw - 28, e1 - 10], k.caught, { max: fs, lh: 1.3 }));
      return [pic("who/" + Art.who(P.c, k.by) + "_s", [p, H - p - Math.min(H * .72, aw * 1.5), aw, Math.min(H * .72, aw * 1.5)], "contain startle"), text("tt l", [x, p - 4, iw, fs * 2.2], Rules.josa(k.by, "이", "가") + " 말을 바꿨어요", { max: fs * 1.45, font: "title" }), why, note, btn("key main", [W - p - fs * 9, H - p - bh, fs * 9, bh], { text: "알겠어요", max: fs * 1.15 }, () => { S.sfx("tap"); close(); })];
    }, { cls: "talking", done: () => { mood = null; msg = null; UI.redraw(); } });
  }
  function notes() { const N = P.notes; UI.open((w, h, fs) => [Math.min(w - 20, fs * 34), Math.min(h - 20, fs * (5 + 7.6 * N.length))], (W, H, close, fs) => { const p = 18, t = fs * 2.8, nh = (H - p * 2 - t - 8 * (N.length - 1)) / N.length; return [text("tt l", [p, p, W - p * 2 - 60, t - 8], "새로 알게 된 말", { max: fs * 1.5, font: "title" }), btn("round clear", [W - p - 50, p - 4, 50, 48], { icon: "close", label: "닫기" }, () => { S.sfx("page"); close(); }), ...N.map((k, i) => knows(P.c, k, [p, p + t + i * (nh + 8), W - p * 2, nh], fs))]; }, { easy: true }); }
  function knows(c, k, q, fs) { // 좁고 긴 쪽지는 얼굴을 위에, 넓은 쪽지는 얼굴을 옆에 두어요
    if (q[2] < q[3] * 1.5) { const e = div("know", q), a = 50, t = 60; e.append(pic("face/" + Art.who(c, k.by), [10, 8, a, a], "contain face"), btn("round clear", [q[2] - 56, 8, 50, 48], { icon: "say", label: k.by + "의 말 듣기" }, (v) => UI.speak(k.after, v.currentTarget)), text("l", [14, t, q[2] - 26, q[3] - t - 8], k.after, { max: fs, lh: 1.35 })); return e; }
    const e = div("know", q), a = Math.min(q[3] - 16, fs * 4.4), hear = 52; e.append(pic("face/" + Art.who(c, k.by), [12, (q[3] - a) / 2, a, a], "contain face"), text("l", [a + 26, 6, q[2] - a - 38 - hear, q[3] - 12], k.after, { max: fs, lh: 1.4 }), btn("round clear", [q[2] - hear - 4, (q[3] - 48) / 2, 50, 48], { icon: "say", label: k.by + "의 말 듣기" }, (v) => UI.speak(k.after, v.currentTarget))); return e; }
  function words() { S.sfx("page"); const l = P.c.words.filter((x) => x.p === P.para); UI.open((w, h, fs) => [Math.min(w - 20, fs * 27), fs * (5 + l.length * 3.9)], (W, H, close, fs) => { const p = 18, t = fs * 2.8, rh = (H - p * 2 - t) / l.length; return [text("tt l", [p, p, W - p * 2 - 60, t - 8], P.para + "문단의 낱말", { max: fs * 1.4, font: "title" }), btn("round clear", [W - p - 50, p - 4, 50, 48], { icon: "close", label: "닫기" }, () => { S.sfx("page"); close(); }), ...l.flatMap((x, i) => { const y = p + t + i * rh, e = div("slip word", [p, y, W - p * 2, rh - 8]), nw = Math.min(fs * 6, W * .28); e.append(text("teal x", [8, 4, nw - 8, rh - 16], x.w, { max: fs * 1.15, font: "extra" }), text("l", [nw + 8, 4, W - p * 2 - nw - 74, rh - 16], x.m, { max: fs, lh: 1.3 }), btn("round clear", [W - p * 2 - 58, (rh - 56) / 2, 50, 48], { icon: "say", label: x.w + " 듣기" }, (v) => UI.speak(x.w + ". " + x.m, v.currentTarget))); return [e]; })]; }, { easy: true }); }
  function how() {
    const l = ["글을 읽고 문장을 하나 골라요.", "말풍선에 끌어다 붙여요. 문장과 말풍선을 차례로 눌러도 돼요.", "글과 다른 말을 찾으면 인물이 말을 바꿔요."]; if (P.stamps.length) l.push("생각을 말하면 '생각이에요' 도장을 찍어요."); if (P.stamps.length > 1) l.push("글에서 찾을 수 없는 말에는 '글에 안 나와요' 도장을 찍어요."); if (P.slots === 2) l.push("문장 두 개를 함께 붙여야 하는 말도 있어요.");
    UI.open((w, h, fs) => [Math.min(w - 20, fs * 34), Math.min(h - 20, fs * (6.6 + l.length * 3))], (W, H, close, fs) => { const p = 20, t = fs * 2.8, kw = Math.min(W * .22, fs * 7), rh = (H - p * 2 - t) / l.length; return [text("tt l", [p, p, W - p * 2 - 60, t - 8], "하는 방법", { max: fs * 1.5, font: "title" }), btn("round clear", [W - p - 50, p - 4, 50, 48], { icon: "close", label: "닫기" }, () => { S.sfx("tap"); close(); }), pic("koki/point", [p, H - p - kw * 1.15, kw, kw * 1.15], "contain"), ...l.flatMap((x, i) => { const y = p + t + i * rh, d = Math.min(rh - 8, fs * 2), e = div("num", [p + kw + 14, y + (rh - d) / 2, d, d]); e.append(text("", [0, 0, d, d], String(i + 1), { max: d * .6, font: "extra" })); return [e, text("l", [p + kw + 24 + d, y + 2, W - p * 2 - kw - 24 - d, rh - 4], x, { max: fs, lh: 1.3 })]; })]; }, { easy: true, done: () => { if (!Save.data.guide) { Save.data.guide = true; Save.write(); } } });
  }
  function restart() { S.sfx("tap"); UI.open((w, h, fs) => [Math.min(w - 20, fs * 25), fs * 10.5], (W, H, close, fs) => { const p = 20, bh = fs * 2.8, bw = (W - p * 2 - 12) / 2; return [text("x", [p, p, W - p * 2, H - p * 2 - bh - 10], "이 책을 처음부터 다시 읽을까요?", { max: fs * 1.25, font: "extra" }), btn("key", [p, H - p - bh, bw, bh], { text: "처음부터", max: fs * 1.1 }, () => { S.sfx("page"); const i = P.i; close(true); start(i, true); }), btn("key main", [p + bw + 12, H - p - bh, bw, bh], { text: "이어서 하기", max: fs * 1.1 }, () => { S.sfx("tap"); close(); })]; }, { easy: true }); }
  window.Case = { start, show, knows, caught, get P() { return P; }, get L() { return L; }, get hits() { return hits; }, say: () => say() };
})();
