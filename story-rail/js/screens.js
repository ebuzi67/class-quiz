// 이야기 기찻길: 아이가 보는 화면 (시작, 아이 고르기, 내 기찻길, 책 쓰기, 기록 보기, 역, 노선도)
(function () {
  "use strict";
  const { h, img, pic: P, btn, round, speak, show, sheet, ask, toast, day } = UI, W = window.Words, S = window.Store;
  const Screens = {};
  // ── 시작 ──
  Screens.start = function () {
    const go = () => { const k = S.kids(); if (k.length === 1) { S.pick(k[0].id); Screens.rail(); } else if (k.length) Screens.who(); else Screens.make(); };
    const el = h("section.title", h("div.sky", h("div.morning.on")), h("div.tscene"), h("div.tground"), h("div.trail"), h("h1", h("span", "이야기"), h("span", "기찻길")), h("p.lead", "책 한 권에 선로 한 칸"),
      h("div.tcast", h("div.t2", img("kids/nabi_joy")), h("div.t1", img("kids/hana_hi")), h("div.t3", img("dudi/dudi_hi")), h("div.t4", img("kids/bori_joy")), h("div.t5", img("kids/solm_hi"))),
      h("div.tgo", btn("main huge", "출발하기", go, { fx: "whistle" })), h("header.top", UI.muteBtn(), h("i.gap"), Install.button(), round("adult", "어른 화면", () => Adult.open())));
    show("start", el);
  };
  // ── 아이 고르기, 새로 만들기 ──
  Screens.who = function () {
    show("who", h("section.page.stage", h("header.top", round("back", "처음 화면", Screens.start), h("h2", "누구의 기찻길인가요?"), speak("누구의 기찻길인가요?")),
      h("div.people", S.kids().map((k) => h("button.person", { onclick: () => { Sound.unlock(); Sound.fx("pick"); S.pick(k.id); Screens.rail(); } }, img("kids/" + k.who + "_hi"), h("b", k.nick), h("small", W.BANDS[k.band - 1].name))), S.kids().length < 6 ? h("button.person.new", { onclick: () => Screens.make() }, img("dudi/dudi_joy"), h("b", "새 기찻길"), h("small", { "aria-hidden": "true" }, "0")) : null)));
  };
  Screens.make = function (id) {
    const old = id ? S.kid(id) : null, v = old ? { ...old } : { nick: "", band: 0, who: "" }; const save = btn("main", old ? "바꾸기" : "기찻길 만들기", () => {
      const nick = v.nick.trim(); if (!nick) { toast("별명을 써 주세요."); $n.focus(); return; } if (/\d{4}/.test(nick)) { toast("별명에 긴 숫자는 쓰지 않아요."); return; } if (!v.band) return toast("몇 학년인지 골라 주세요."); if (!v.who) return toast("기관사를 골라 주세요.");
      const k = id || S.id(); S.set({ ["kids/" + k]: { nick, band: v.band, who: v.who, at: old ? old.at : Date.now() } }); S.pick(k); Screens.rail(); });
    const $n = h("input.line", { type: "text", maxlength: "8", value: v.nick, "aria-label": "별명", placeholder: "여덟 글자까지", autocomplete: "off", oninput: (e) => { v.nick = e.target.value; } });
    const pick = (list, key, draw) => h("div.pick." + key, list.map((o) => h("button.opt", { "aria-pressed": String(v[key] === o.id), onclick: (e) => { Sound.unlock(); Sound.fx("pick"); v[key] = o.id; e.currentTarget.parentNode.querySelectorAll(".opt").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }, draw(o))));
    show("make", h("section.page", h("header.top", round("back", "뒤로", () => (old ? Screens.rail() : S.kids().length ? Screens.who() : Screens.start())), h("h2", old ? "내 기관사 바꾸기" : "기관사를 정해요")), h("div.form",
      h("div.ask", h("h3", "누가 기차를 몰까요?"), pick(W.WHO, "who", (o) => [img("kids/" + o.id + "_hi"), h("small", o.name)])), h("div.ask", h("h3", "별명은 무엇인가요?"), $n, h("p.hint", "진짜 이름 말고 별명을 써요.")), h("div.ask", h("h3", "몇 학년인가요?"), pick(W.BANDS, "band", (o) => [h("b", o.name), h("small", o.say)])), h("div.row.end", save))));
  };
  // ── 내 기찻길 ──
  Screens.rail = async function (after) {
    const k = S.kid(); if (!k) return Screens.start(); const el = h("section.rail"), rideBtn = btn("", "기차 타기", () => ride(), { fx: "none", pic: "train/engine" }), nav = h("nav", rideBtn, btn("main", "책 쓰기", () => write(), { pic: "track/book" }), btn("", "노선도", () => Screens.map(), { fx: "page", pic: "things/map" }));
    const bar = h("div.ridebar", round("pause", "잠깐 멈추기", () => Rail.pause(!Rail.held)), btn("", "끝으로 가기", () => Rail.skip()));
    const status = h("p.cloud", { role: "status" }), draw = () => { const n = S.count(); status.textContent = !S.ok ? "이 기기에 저장할 자리가 모자라요. 어른에게 알려 주세요." : Cloud.ready && Cloud.state === "on" && n && !Cloud.net ? "인터넷이 이어지면 기록을 올릴게요" : Cloud.ready && Cloud.state !== "on" && Cloud.state !== "check" && S.kids().length ? "아직 이 기기에만 저장되고 있어요" : ""; };
    el.append(h("header.top", h("button.me", { "aria-label": k.nick + " 바꾸기", onclick: () => { Sound.fx("tap"); me(); } }, img("kids/" + k.who + "_hi"), h("b", k.nick)), status, h("i.gap"), UI.muteBtn(), round("adult", "어른 화면", () => Adult.open())), nav, bar);
    let off = false; show("rail", el, () => { off = true; Rail.unmount(); if (live === upd) live = null; });
    Rail.mount(el, k, { book: (id) => Screens.book(id), station: (n) => Screens.station(n), paused: (on) => { const b = bar.querySelector(".round"); b.replaceChildren(UI.icon(on ? "play" : "pause")); b.setAttribute("aria-label", on ? "다시 달리기" : "잠깐 멈추기"); }, rideEnd: () => { toast(S.books(k.id).some((b) => b.done) ? "여기까지 읽었어요!" : "책을 쓰면 길이 길어져요."); } });
    const colours = () => Object.fromEntries(S.books(k.id).filter((b) => b.done).map((b) => [b.id, b.coloured])); let had = S.state.seen[k.id] || colours(), busy = !!after; draw(); if (!S.books(k.id).length) { rideBtn.disabled = true; }
    const remember = () => { S.state.seen[k.id] = had = colours(); S.write(); };
    async function news() { // 새로 도장이 찍힌 구간에 색 칠하기, 어른이 보낸 질문 알려 주기
      if (busy || off || Rail.mode !== "idle" || UI.open) return; busy = true; const now = colours(), fresh = Object.keys(now).filter((i) => now[i] && had[i] === false); if (fresh.length) { const one = fresh[fresh.length - 1], cover = Rail.blocks.find((b) => b.key === one); Rail.refresh(); const b2 = Rail.blocks.find((b) => b.key === one); if (cover && b2) { b2.coloured = false; Rail.goto(one); await Rail.paint(one); } if (!off) { const b = S.books(k.id).find((x) => x.id === one); toast(b && b.stamp && b.stamp.word ? `도장이 왔어요: ${b.stamp.word}` : "도장을 받아서 색이 칠해졌어요!"); Rail.mood("joy"); await UI.nap(2200); if (!off) { Rail.mood("hi"); Rail.home(); } } } else if (!off) Rail.refresh(); remember(); busy = false; draw(); wonder();
    }
    function wonder() { // 어른이 보낸 질문이 있으면 그 구간을 보여 줘요 (한 질문에 한 번)
      if (off || UI.open || Rail.mode !== "idle") return; const b = S.books(k.id).find((x) => x.ask && !x.more && !x.stamp && !told.has(x.id + x.ask)); if (!b) return; told.add(b.id + b.ask); Rail.goto(b.id); toast("질문이 왔어요. 물음표를 눌러 보세요."); Sound.fx("pick");
    }
    const upd = (why) => { if (off) return; draw(); if (why === "sent") return; if (!S.kid(k.id)) return Screens.start(); rideBtn.disabled = !S.books(k.id).length; if (UI.open) { late = true; return; } news(); }; let late = false; live = upd; Screens.settle = () => { if (late) { late = false; news(); } };
    function ride() { Sound.unlock(); Rail.ride(); }
    if (after) { await Rail.lay(after.id); if (off) return; remember(); busy = false; const n = S.books(k.id).filter((b) => b.done).length; const more = Object.keys(S.books(k.id).find((b) => b.id === after.id)?.cards || {}).length; if (after.done && n % 5 === 0 && !S.stations(k.id)[n / 5]) { Sound.fx("station"); await UI.nap(500); if (!off) Screens.station(n / 5, true); } else toast(after.done ? (S.auto() ? "선로가 한 칸 길어졌어요!" : "선로가 놓였어요. 도장을 받으면 색이 칠해져요.") : `엽서 ${more}장째! 짧은 선로가 놓였어요.`); }
    else { busy = false; news(); }
    function me() { const s = sheet(k.nick, [img("kids/" + k.who + "_read", "", "who"), h("div.row", btn("", "기관사 바꾸기", () => { s.close(); Screens.make(k.id); }), btn("", "다른 기찻길", () => { s.close(); Screens.who(); }))], { cls: "small" }); }
  };
  const told = new Set(); let live = null; S.on((why) => { if (live) live(why); }); Cloud.on(() => { if (live) live("sent"); });

  // ── 책 쓰기: 제목 → 느낌 → 물건 → 글 ──
  async function write(from) {
    const d = S.state.draft; if (!from && d && d.kid === S.state.me && d.title) { const a = await ask("쓰던 기록이 있어요", `『${d.title}』 기록을 이어서 쓸까요?`, ["새로 쓰기", "이어 쓰기"]); if (a < 0) return; if (a === 1) return Screens.write(d); }
    Screens.write({ kid: S.state.me, id: "", title: "", kind: "story", feel: "", mood: "", thing: "", draw: "", q: "", text: "", text2: "", step: 0, ...(from || {}) });
  }
  Screens.write = function (d) {
    const k = S.kid(), STEPS = ["제목", "느낌", "물건", "글"], keep = () => { if (d.edit) return; S.state.draft = d; S.write(); }, reading = S.books(k.id).filter((b) => !b.done), titles = [...new Set(S.books(k.id).map((b) => b.title))];
    const body = h("div.wbody"), say = h("h2.bubble", { tabindex: "-1" }), dudi = img("dudi/dudi_think", "", "guide"), prog = h("ol.steps", { "aria-label": "네 단계" }, STEPS.map((s) => h("li", h("span", s)))), eng = img("train/engine", "", "eng"); prog.append(h("li.car", { "aria-hidden": "true" }, eng)); const foot = h("footer.row.end"), top = h("div.talk", dudi, h("div.sayrow", say));
    const leave = () => { if (!d.edit && (d.title.trim() || d.text)) { keep(); toast("쓰던 기록을 넣어 두었어요."); } Screens.rail(); };
    show("write", h("section.page.book", h("header.top", round("close", "그만 쓰기", leave), prog), top, body, foot));
    const line = (t) => { say.textContent = t; const o = top.querySelector(".round"); if (o) o.remove(); const s = speak(t); if (s) top.querySelector(".sayrow").append(s); if (k.band === 1 && !S.state.mute) Sound.say(t); };
    function step(n) { d.step = n; keep(); prog.querySelectorAll("li:not(.car)").forEach((l, i) => { l.className = i < n ? "past" : i === n ? "now" : ""; if (i === n) l.setAttribute("aria-current", "step"); else l.removeAttribute("aria-current"); }); prog.style.setProperty("--at", n); body.replaceChildren(); foot.replaceChildren(); body.className = "wbody w" + n; [title, feel, thing, text][n](); body.scrollTop = 0; if (n && !d.only) foot.prepend(btn("back", "이전", () => step(n - 1), { fx: "back" }), h("i.gap")); }
    const next = (t, on, o) => btn("main", t, on, o);

    function title() {
      line("어떤 책을 읽었나요?"); dudi.src = P("dudi/dudi_hi"); const inp = h("input.line.big", { type: "text", maxlength: "60", value: d.title, "aria-label": "책 제목", placeholder: "책 제목", autocomplete: "off", list: "titles", "data-focus": "1", oninput: (e) => { d.title = e.target.value; const r = reading.find((b) => b.title === d.title.trim()); d.id = r ? r.id : ""; draw(); } }); const dl = h("datalist", { id: "titles" }, titles.map((t) => h("option", { value: t }))); inp.setAttribute("list", "titles");
      const kinds = h("div.pick.kind", { role: "group", "aria-label": "책 종류" }, [["story", "이야기책", "things/crown"], ["fact", "지식책", "things/lens"]].map(([id, n, p]) => h("button.opt.wide", { "aria-pressed": String(d.kind === id), onclick: (e) => { Sound.fx("pick"); d.kind = id; d.q = ""; kinds.querySelectorAll(".opt").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }, img(p), h("b", n))));
      const going = reading.length && !d.edit ? h("div.going", h("p.hint", "읽고 있는 책"), h("div.chips", reading.map((b) => h("button.chip", { onclick: () => { Sound.fx("pick"); d.title = b.title; d.kind = b.kind; d.id = b.id; inp.value = b.title; step(0); } }, b.title)))) : null; const cardBtn = btn("", "아직 읽는 중이에요", () => { if (!ok()) return; postcard(); }, { pic: "track/postcard" });
      const draw = () => { const r = reading.find((b) => b.id === d.id); cardBtn.disabled = !!(r && Object.keys(r.cards).length >= 3); cardBtn.querySelector("span").textContent = cardBtn.disabled ? "엽서를 세 장 다 보냈어요" : "아직 읽는 중이에요"; }; const ok = () => { d.title = d.title.trim().replace(/\s+/g, " "); if (d.title) return true; toast("책 제목을 먼저 써 주세요."); inp.focus(); return false; };
      body.append(h("div.stack", going, inp, dl, kinds)); inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && ok()) step(1); }); if (!d.edit) foot.append(cardBtn); foot.append(next(d.edit ? "다음" : "다 읽었어요", () => ok() && step(1))); draw();
    }
    function postcard() { // 두꺼운 책: 읽는 중에도 엽서 한 장에 짧은 선로
      const v = { page: "", text: "" }, ta = h("textarea.note", { maxlength: "200", rows: "3", "aria-label": "엽서 글", placeholder: "지금까지 읽은 데서 떠오른 생각", "data-focus": "1", oninput: (e) => { v.text = e.target.value; } });
      const s = sheet("읽는 중 엽서", [h("p.say", `『${d.title}』에서 지금 떠오른 생각을 한 줄 써요.`), h("label.page-no", h("input.line", { type: "number", min: "1", max: "9999", inputmode: "numeric", "aria-label": "몇 쪽", oninput: (e) => { v.page = e.target.value; } }), "쪽까지 읽었어요"), ta, h("div.row.end", btn("main", "엽서 보내기", async () => { if (!v.text.trim()) { toast("한 줄만 써 주세요."); ta.focus(); return; } if (!(await safe(v.text))) return; const id = d.id || S.id(), at = Date.now(), old = S.get(`books/${k.id}/${id}`), n = Object.keys((old && old.cards) || {}).length + 1, c = { text: v.text.trim(), at }, p = parseInt(v.page, 10); if (p > 0 && p < 10000) c.page = p; S.state.draft = null; if (old) S.set({ [`books/${k.id}/${id}/cards/${n}`]: c }); else S.set({ [`books/${k.id}/${id}`]: { title: d.title, kind: d.kind, at, cards: { [n]: c } } }); s.close(); Screens.rail({ id, done: false }); }))], { cls: "post" });
    }
    function feel() {
      const only = d.only === "feel", grid = h("div.feels"); line(only ? "마음을 다시 골라 볼까요?" : "읽고 나니 마음이 어땠나요?"); dudi.src = P("dudi/dudi_think"); const go = next(only ? "바꾸기" : "다음", () => (only ? send() : step(2)), only ? { fx: "none" } : undefined); body.append(grid); foot.append(go);
      const card = (cls, on, face, name, place, f) => h("button.feel" + cls, { "aria-pressed": String(on), onclick: f }, img("moods/" + face), h("span", h("b", name), h("small", place)));
      const draw = () => { go.disabled = !d.feel; grid.replaceChildren(card(".own", !!d.mood, "write", d.mood || "내 마음을 직접 써요", d.mood ? W.SCENES[W.scene(d.feel)] : "여기에 없는 마음도 괜찮아요", own), ...W.FEELS.filter((f) => !f.old || (d.feel === f.id && !d.mood)).map((f) => card("", d.feel === f.id && !d.mood, f.face || f.id, f.name, W.SCENES[f.at], () => { Sound.fx("pick"); d.feel = f.id; d.mood = ""; keep(); const y = body.scrollTop; draw(); body.scrollTop = y; const e = grid.querySelector('[aria-pressed="true"]'); if (e) e.focus({ preventScroll: true }); }))); };
      function own() { // 내 말로 쓰는 마음: 말과 창밖 풍경을 함께 정해요
        Sound.fx("page"); const v = { mood: d.mood || "", at: d.mood ? W.scene(d.feel) : "calm" }, was = [...new Set(S.books(k.id).map((b) => b.mood).filter(Boolean))].slice(-6), inp = h("input.line", { type: "text", maxlength: "20", value: v.mood, "aria-label": "내 마음", placeholder: "예: 간질간질했어요", autocomplete: "off", "data-focus": "1", oninput: (e) => { v.mood = e.target.value; } });
        const views = h("div.views", { role: "group", "aria-label": "창밖 풍경" }, Object.entries(W.SCENES).map(([id, n]) => h("button.item", { "aria-pressed": String(v.at === id), onclick: (e) => { Sound.fx("pick"); v.at = id; views.querySelectorAll(".item").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }, img("scenes/" + id + "_t"), h("small", n))));
        const done = async () => { const t = v.mood.trim().replace(/\s+/g, " ").replace(/[.!~]+$/, "").slice(0, 20); if (!t) { toast("마음을 한마디로 써 주세요."); return inp.focus(); } if (!(await safe(t))) return; d.mood = t; d.feel = v.at; keep(); s.close(); draw(); };
        const s = sheet("내 마음 쓰기", [h("p.say", "책을 읽고 든 마음을 내 말로 써요."), inp, was.length ? h("div.chips", h("p.hint", "전에 쓴 마음"), was.map((t) => h("button.chip", { onclick: () => { Sound.fx("pick"); v.mood = t; inp.value = t; } }, t))) : null, h("h3", "창밖에 무엇이 보이면 좋을까요?"), views, h("div.row.end", btn("main", "이 마음으로 정하기", done))], { cls: "mood" }); inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) done(); });
      }
      draw();
    }
    function thing() {
      line("책에서 무엇을 꺼내 올까요?"); let tab = Math.max(0, d.thing === "draw" ? 4 : W.THINGS.findIndex((g) => d.thing in g.list)); if (d.tab != null) tab = d.tab; const go = next("다음", () => step(3)), tabs = h("div.tabs", { role: "tablist" }), box = h("div.drawer"); go.disabled = !(d.thing && (d.thing !== "draw" || d.draw)); body.append(tabs, box); foot.append(go);
      const names = [...W.THINGS.map((g) => g.name), "직접 그리기"]; const draw = () => { d.tab = tab; tabs.replaceChildren(...names.map((n, i) => h("button.tab", { role: "tab", "aria-selected": String(i === tab), onclick: () => { Sound.fx("page"); tab = i; draw(); } }, n)));
        if (tab < 4) { box.className = "drawer"; box.replaceChildren(...Object.entries(W.THINGS[tab].list).map(([id, n]) => h("button.item", { "aria-pressed": String(d.thing === id), onclick: (e) => { Sound.fx("pick"); d.thing = id; keep(); box.querySelectorAll(".item").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); go.disabled = false; } }, img("things/" + id), h("small", n)))); return; }
        box.className = "drawer paint"; const cv = h("canvas", { tabindex: "0", role: "img", "aria-label": "그림판. 손가락이나 마우스로 그려요" }), colors = ["먹색", "빨강", "노랑", "초록", "파랑", "보라", "갈색", "지우개"]; const b = Pen.board(cv, d.draw, (t, full) => { d.draw = t; d.thing = t ? "draw" : ""; go.disabled = !t; keep(); if (full) toast("그림이 꽉 찼어요. 이대로 멋져요!"); });
        const pens = h("div.pens", colors.map((n, i) => h("button.pen", { "aria-label": n, title: n, "aria-pressed": String(i === 0), style: { "--c": Pen.INK[i] }, class: "pen" + (i === 7 ? " rub" : ""), onclick: (e) => { b.color(i); pens.querySelectorAll(".pen").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }))), wides = h("div.wides", ["가는 선", "보통 선", "굵은 선"].map((n, i) => h("button.wd", { "aria-label": n, title: n, "aria-pressed": String(i === 1), onclick: (e) => { b.wide(i); wides.querySelectorAll(".wd").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }, h("i", { style: { height: [4, 9, 17][i] + "px" } }))), round("undo", "한 줄 지우기", () => b.undo()), round("trash", "모두 지우기", () => b.clear()));
        box.replaceChildren(h("div.easel", cv), h("div.tools", pens, wides)); requestAnimationFrame(() => b.fit()); };
      draw();
    }
    function text() {
      const L = W.ASK[k.band][d.kind]; let q = L.find((x) => x.id === d.q) || (L.length === 1 ? L[0] : null); const go = next(d.edit ? "고치기" : "선로 놓기", send, { fx: "none" }); foot.append(go); const area = (key, label, rows) => h("textarea.note", { rows, maxlength: "800", "aria-label": label, placeholder: "여기에 써요", oninput: (e) => { d[key] = e.target.value; keep(); check(); } }, d[key]); const check = () => { go.disabled = !(d.text.trim() || (k.band === 1 && d.thing === "draw")); };
      const draw = () => { body.replaceChildren(); if (!q) { line("어떤 이야기를 써 볼까요?"); go.hidden = true; body.append(h("div.cards", L.map((x) => h("button.qcard", { onclick: () => { Sound.fx("page"); q = x; d.q = x.id; keep(); draw(); } }, h("b", x.card))))); return; } go.hidden = false; d.q = q.id; line(q.a); const A = area("text", q.a, k.band === 3 ? "6" : k.band === 2 ? "4" : "3");
        if (q.start) body.append(h("div.chips", h("p.hint", "첫말을 골라요"), q.start.map((s) => h("button.chip", { onclick: () => { Sound.fx("pick"); if (!d.text.trim() || q.start.some((o) => d.text.trim() === o.trim())) { d.text = s; A.value = s; } else if (!d.text.startsWith(s)) { d.text = s + d.text; A.value = d.text; } A.focus(); check(); } }, s.trim())))); body.append(A); if (q.b) body.append(h("h3", q.b), area("text2", q.b, "3")); if (L.length > 1) body.append(h("div.row", btn("text", "다른 질문 고르기", () => { q = null; d.q = ""; draw(); }))); body.append(h("p.hint.safe", "이름과 전화번호는 쓰지 않아요." + (k.band === 1 && d.thing === "draw" ? " 글이 어려우면 그림만 보내도 돼요." : ""))); check(); };
      draw();
    }
    async function send() {
      if (!(await safe([d.mood, d.text, d.text2].join("\n")))) return; const at = Date.now(), t = d.text.trim(), t2 = d.text2.trim(), p = `books/${k.id}/`, c = {};
      if (d.edit) { // 쓴 기록 고치기: 쓰다 만 다른 기록(draft)은 건드리지 않아요
        const q = p + d.edit + "/", put = (f, v) => { if ((S.get(q + f) ?? null) !== (v || null)) c[q + f] = v || null; }; put("feel", d.feel); put("mood", d.mood);
        if (!d.only) { put("title", d.title); put("kind", d.kind); put("thing", d.thing); put("q", d.q); put("text", t); put("text2", W.QUEST[d.q].b ? t2 : ""); if (d.thing === "draw" && d.draw && d.draw !== "0") c[`draws/${k.id}/${d.edit}`] = d.draw; }
        if (S.state.draft && S.state.draft.edit) S.state.draft = null; if (Object.keys(c).length) S.set(c); toast(d.only ? "마음을 바꿨어요." : "고쳤어요."); Screens.rail(); return Rail.goto(d.edit);
      }
      const id = d.id || S.id(), old = S.get(p + id), b = { title: d.title, kind: d.kind, feel: d.feel, thing: d.thing, q: d.q, at: old ? old.at : at, done: at }; if (d.mood) b.mood = d.mood; if (t) b.text = t; if (t2 && W.QUEST[d.q].b) b.text2 = t2; if (old && old.cards) b.cards = old.cards; c[p + id] = b; if (d.thing === "draw") c[`draws/${k.id}/${id}`] = d.draw; S.state.draft = null; S.set(c); Screens.rail({ id, done: true });
    }
    step(Math.min(3, d.step || 0));
  };
  async function safe(t) { if (!W.risky(t)) return true; return (await ask("잠깐만요!", "전화번호나 사는 곳처럼 보이는 글이 있어요. 빼고 보내는 게 좋아요.", ["그대로 보내기", "고치러 가기"], { cls: "ask" })) === 0; }

  // ── 기록 한 편 보기 ──
  Screens.book = function (id, kidId, o) {
    const k = S.kid(kidId), b = S.books(k.id).find((x) => x.id === id); if (!b) return; const q = W.QUEST[b.q], pic = b.done ? Rail.thing(k.id, b, "") : null; if (pic && pic.tagName === "CANVAS" && !S.get(`draws/${k.id}/${id}`)) S.on(() => { const t = S.get(`draws/${k.id}/${id}`); if (t && pic.isConnected) Pen.paint(pic, t, { fit: true }); });
    const words = [b.title, b.text, b.text2].filter(Boolean).join(". "), row = h("div.row"); const s = sheet(b.title, [
      b.done ? h("div.shot", { style: { backgroundImage: `url("${P("scenes/" + W.scene(b.feel) + "_t")}")` } }, pic, b.stamp ? h("div.seal." + b.stamp.mark, h("span", W.MARKS.find((m) => m.id === b.stamp.mark)?.name || "잘 읽었어")) : null) : null,
      h("p.meta", b.done ? `${day(b.done)}에 다 읽었어요.` : "아직 읽고 있어요."), b.done && W.felt(b) ? h("p.felt", img("moods/" + W.face(b)), h("b", W.felt(b))) : null, b.text ? h("div.mine", q ? h("h3", q.a) : null, h("p", b.text), b.text2 ? [h("h3", q && q.b ? q.b : ""), h("p", b.text2)] : null) : null, Object.keys(b.cards).length ? h("div.posts", Object.values(b.cards).map((c) => h("div.posted", h("small", c.page ? c.page + "쪽까지" : "읽는 중"), h("p", c.text)))) : null,
      b.stamp && b.stamp.word ? h("div.reply", img("dudi/dudi_stamp"), h("p", b.stamp.word)) : null, b.ask ? h("div.reply", img("dudi/dudi_think"), h("p", b.ask)) : null, b.more ? h("div.mine", h("h3", "내 대답"), h("p", b.more)) : null, o && o.plain ? null : row], { cls: "read", closed: () => { if (o && o.closed) o.closed(); if (Screens.settle) Screens.settle(); } });
    if (o && o.plain) return s; const sp = words && speak(words); if (sp) row.append(sp);
    if (b.ask && !b.more && !b.stamp) { const ta = h("textarea.note", { rows: "3", maxlength: "400", "aria-label": "대답 쓰기", placeholder: "여기에 대답해요" }); s.box.querySelector(".body").insertBefore(ta, row); row.append(btn("main", "대답 보내기", async () => { const t = ta.value.trim(); if (!t) { toast("한 줄만 써 주세요."); return ta.focus(); } if (!(await safe(t))) return; S.set({ [`books/${k.id}/${id}/more`]: t }); toast("대답을 보냈어요."); s.close(); })); }
    else if (!b.done) row.append(btn("main", "이어서 쓰기", () => { s.close(); write({ id, title: b.title, kind: b.kind }); })); else if (!b.stamp) { const fix = (o) => { s.close(); Screens.write({ kid: k.id, id, edit: id, title: b.title, kind: b.kind, feel: b.feel, mood: b.mood || "", thing: b.thing, draw: b.thing === "draw" ? S.get(`draws/${k.id}/${id}`) || "0" : "", q: b.q, text: b.text || "", text2: b.text2 || "", step: 3, ...o }); }; row.append(btn("", "마음 바꾸기", () => fix({ only: "feel", step: 1 })), btn("", "글 고치기", () => fix({}))); }
    return s;
  };
  // ── 역: 이름 짓고, 다섯 권 가운데 한 권 추천하기 ──
  Screens.station = function (n, first) {
    const k = S.kid(), five = S.books(k.id).filter((b) => b.done).slice((n - 1) * 5, n * 5), old = S.stations(k.id)[n], v = { name: old ? old.name : "", pick: old ? old.pick || "" : "", word: old ? old.word || "" : "" };
    const list = h("div.five", { role: "group", "aria-label": "추천할 책" }, five.map((b) => h("button.item", { "aria-pressed": String(v.pick === b.id), onclick: (e) => { Sound.fx("pick"); v.pick = v.pick === b.id ? "" : b.id; list.querySelectorAll(".item").forEach((x) => x.setAttribute("aria-pressed", "false")); if (v.pick) e.currentTarget.setAttribute("aria-pressed", "true"); } }, Rail.thing(k.id, b, ""), h("small", b.title))));
    const nm = h("input.line", { type: "text", maxlength: "12", value: v.name, "aria-label": "역 이름", placeholder: "어울리는 역 이름", autocomplete: "off", "data-focus": "1", oninput: (e) => { v.name = e.target.value; } });
    const s = sheet(first ? "새 역에 도착했어요!" : "역 꾸미기", [h("div.stbox", img("track/station" + (1 + n % 4)), h("div", h("h3", "역 이름을 지어요"), nm)), h("h3", "다섯 권 가운데 하나만 추천한다면?"), list, h("textarea.note", { rows: "2", maxlength: "120", "aria-label": "추천 한마디", placeholder: "추천하는 한마디", oninput: (e) => { v.word = e.target.value; } }, v.word), h("div.row.end", btn("main", "역 이름 걸기", async () => { if (!v.name.trim()) { toast("역 이름을 써 주세요."); return nm.focus(); } if (!(await safe(v.name + " " + v.word))) return; const o = { name: v.name.trim(), word: v.word.trim(), at: Date.now() }; if (v.pick) o.pick = v.pick; S.set({ [`stations/${k.id}/${n}`]: o }, "station"); s.close(); toast(W.josa(o.name, "이", "가") + " 생겼어요!"); if (UI.now === "rail") Rail.refresh(); }))], { cls: "station", closed: () => Screens.settle && Screens.settle() });
  };
  // ── 노선도 ──
  Screens.map = function () {
    const k = S.kid(), wrap = h("div.mapwrap"); const el = h("section.page.mapp", h("header.top", round("back", "내 기찻길로", () => Screens.rail()), h("h2", k.nick + "의 노선도"), h("i.gap"), btn("", "인쇄하기", () => Paper.print(k.id), { pic: "things/letter" })), wrap); const draw = () => { if (!wrap.isConnected) return removeEventListener("resize", draw); wrap.replaceChildren(Paper.map(k.id, wrap.clientWidth || 900, (id) => Screens.book(id), (n) => Screens.station(n))); };
    show("map", el, () => removeEventListener("resize", draw)); draw(); addEventListener("resize", draw);
  };
  Screens.newBook = write; window.Screens = Screens;
})();
