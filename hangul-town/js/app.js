// 글자 공방 마을: 화면 다섯 개(시작·마을 지도·가게·마을 사람 카드·선생님 메뉴)와 놀이 흐름
(function () {
  "use strict";
  const H = window.Hangul, { SHOPS, PEOPLE, LINES } = window.Words, { img, src, ICON } = window.Art, S = window.Sound;
  const app = document.getElementById("app"), layer = document.getElementById("layer"), $ = (q, r) => (r || document).querySelector(q);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const btn = (cls, html, label, fn) => { const b = el("button", "btn " + cls, html); b.type = "button"; b.setAttribute("aria-label", label); b.addEventListener("click", (e) => { e.stopPropagation(); S.unlock(); fn(e); }); return b; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const line = (k, more) => ({ key: "common/" + LINES[k][0], text: LINES[k][1], ...more });
  const CUSTOMERS = ["boy", "grandma", "girl", "woman", "father"];
  const SHAPE = { veg: "620/582", snack: "579/586", paper: "579/571", flower: "620/584" }; // 가게 그림의 가로 세로
  let screen = null, seq = 0; // seq가 바뀌면 앞 화면의 기다림은 버려요
  const wordKey = (x) => ({ key: "word/" + x.art, text: x.w }), hintKey = (x) => ({ key: "hint/" + x.art, text: x.hint.say });

  function show(name, node) { seq++; S.stop(); if (screen && screen.leave) screen.leave(); layer.innerHTML = ""; app.innerHTML = ""; app.className = name; app.appendChild(node); document.body.classList.toggle("big", !!Save.data.teacher.big); screen = { name }; return seq; }
  const muteBtn = () => { const b = btn("round", Save.data.mute ? ICON.mute : ICON.music, "음악과 효과음 켜기 끄기", () => { Save.data.mute = !Save.data.mute; Save.write(); b.innerHTML = Save.data.mute ? ICON.mute : ICON.music; b.setAttribute("aria-pressed", Save.data.mute); S.music(!Save.data.mute && screen.name === "town"); }); return b; };

  // ── 1. 시작 ──
  function title() {
    const n = el("div", "title-wrap"); n.style.backgroundImage = `url(${src("bg", "street")})`;
    const sign = el("h1", "sign", "<span>글자 공방</span> <span>마을</span>"); let taps = [];
    sign.addEventListener("click", () => { const t = Date.now(); taps = taps.filter((x) => t - x < 3000).concat(t); if (taps.length >= 5) { taps = []; S.unlock(); teacher(); } });
    const street = el("div", "parade", SHOPS.map((s) => `<span class="p-shop">${img("shops", s.id)}<span class="shop-sign">${s.name}</span></span>`).join("") );
    const folk = el("div", "folk", ["boy_happy", "grandma", "girl_happy", "father", "woman_happy"].map((c) => img("customers", c)).join(""));
    const go = btn("start", "시작하기", "시작하기", () => { S.sfx("grow"); town(true); });
    n.append(street, folk, sign, go); show("title", n);
  }

  // ── 2. 마을 지도 ──
  let lastSeen = null;
  const countAll = () => SHOPS.map((s) => s.stages.map((_, i) => Save.helped(s.id, i)));
  function town(hello, fresh) {
    const n = el("div", "town-wrap"), stage = el("div", "stage"), bg = el("div", "town-bg"), bar = el("div", "bar");
    const cards = btn("cards-btn", ICON.people + "<b></b>", "마을 사람 카드", () => cardsScreen()); $("b", cards).textContent = SHOPS.reduce((a, s) => a + s.stages.filter((_, i) => Save.done(s.id, i)).length, 0);
    bar.append(btn("round", ICON.back, "처음 화면", title), el("i"), cards, muteBtn()); n.append(bg, stage, bar);
    const id = show("town", n), before = lastSeen || countAll(); lastSeen = countAll(); let L = null;
    function layout() {
      const W = n.clientWidth || 1, h = n.clientHeight || 1, N = W >= h ? Town.WIDE : Town.TALL, k = Math.min(W / N.w, h / N.h), x0 = (W - N.w * k) / 2, y0 = (h - N.h * k) / 2;
      const cover = Math.max(1, W / ((N.bw) * k), h / (N.bh * k)); // 아주 넓은 화면에서도 배경이 모자라지 않게
      bg.style.cssText = `background-image:url(${src("bg", N.bg)});width:${N.bw * k * cover}px;height:${N.bh * k * cover}px;left:${x0 - N.bx * k - N.bw * k * (cover - 1) / 2}px;top:${Math.min(0, y0 - N.by * k - N.bh * k * (cover - 1) / 2)}px`;
      stage.style.cssText = `width:${N.w}px;height:${N.h}px;transform:translate(${x0}px,${y0}px) scale(${k})`;
      if (L === N) return; const first = !L; L = N; stage.innerHTML = ""; const items = [], deco = Town.decoFor(N);
      SHOPS.forEach((s, si) => {
        deco[s.id].forEach((d, i) => { const st = Math.floor(i / 4), c = i % 4; if (Save.helped(s.id, st) > c) items.push({ y: d.y, h: put("deco", d.kind, d.x, d.y, d.w, first && c >= before[si][st] ? "born" : "") }); });
        PEOPLE[s.id].forEach((p, i) => { const [x, y, w] = N.places[p.place], got = Save.done(s.id, i), e = put("places", p.place, x, y, w, got ? (first && before[si][i] < 4 ? "born place" : "place") : "place sketch", p.placeName); if (got) { e.addEventListener("click", () => { S.unlock(); personCard(p); }); e.setAttribute("role", "button"); } items.push({ y: y - 1, h: e }); });
        const [x, y, w] = N.shops[s.id], b = el("button", "shop"); b.type = "button"; b.setAttribute("aria-label", s.name); b.style.cssText = `left:${x - w / 2}px;bottom:${N.h - y}px;width:${w}px`;
        b.innerHTML = img("shops", s.id) + `<span class="sign-${s.id} shop-sign">${s.name}</span><span class="stars">${s.stages.map((_, i) => (Save.fixed(s.id, i) ? ICON.star : "")).join("")}</span>`;
        b.addEventListener("click", () => { S.unlock(); S.sfx("pick"); stages(s); }); items.push({ y: y + 2, h: b });
      });
      items.sort((a, b) => a.y - b.y).forEach((x) => stage.appendChild(x.h));
      function put(dir, name, x, y, w, cls, alt) { const e = el("div", "it " + cls, img(dir, name, "", alt)); e.style.cssText = `left:${x - w / 2}px;bottom:${N.h - y}px;width:${w}px`; return e; }
    }
    layout(); window.addEventListener("resize", layout); screen.leave = () => { window.removeEventListener("resize", layout); S.music(false); };
    S.music(true);
    (async () => {
      if (fresh) { S.sfx("grow"); await wait(250); if (seq !== id) return; await S.say(line("grew")); if (seq !== id) return; await wait(300); }
      else if (hello) await wait(500);
      if (seq === id && !layer.firstChild && (hello || fresh)) S.say(line("where"));
    })();
  }
  const STAGE_NAME = ["받침이 없어요", "받침이 있어요", "소리가 숨었어요"];
  function stages(s) {
    const box = modal("stages", () => S.stop()); box.append(el("div", "s-head", img("shops", s.id) + `<h2>${s.name}</h2>`));
    const row = el("div", "s-row"); s.stages.forEach((ws, i) => {
      const open = Save.open(s.id, i), done = Save.done(s.id, i), col = el("div", "s-col"), n = Save.helped(s.id, i);
      const b = btn("stage-btn" + (done ? " done" : "") + (open ? "" : " locked"), `<strong>${i + 1}</strong><em>${STAGE_NAME[i]}</em><span class="got">${done ? ws.map((w) => img("things", w.art, "", w.w)).join("") : open ? "" : ICON.lock}</span>`, `${s.name} ${i + 1}단계 ${open ? "" : "아직 잠겨 있어요"}`, () => { if (!open) { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); S.sfx("again"); return; } round(s, i, "make"); });
      col.append(b);
      if (Save.data.teacher.fix && done) col.append(btn("fix-btn", (Save.fixed(s.id, i) ? ICON.star : ICON.brush) + "간판 고치기", `${s.name} ${i + 1}단계 간판 고치기`, () => round(s, i, "fix")));
      row.append(col);
    }); box.append(row);
  }

  // ── 3. 가게: 듣고 만들기, 틀린 글자 고치기 ──
  function round(shop, st, mode) {
    const words = shop.stages[st], si = SHOPS.indexOf(shop), fixing = mode === "fix", n = el("div", `shop-wrap ${mode} s-${shop.id}`); let at = 0, tries = 0, board = null, busy = true, cur = null, skip = null;
    n.innerHTML = `<div class="scene" style="background-image:url(${src("bg", "street")})">
      <div class="front" style="aspect-ratio:${SHAPE[shop.id]}">${img("shops", shop.id)}<span class="shop-sign">${shop.name}</span></div>
      <div class="cust"><img alt="손님" draggable="false"></div>
      <div class="bubble"></div>
      <div class="sheet"><p class="tip" aria-live="polite"></p><div class="cells"></div></div>
      <div class="pic"><div class="frame"></div></div>
      <ol class="steps">${words.map(() => "<li></li>").join("")}</ol></div>
      <div class="table" style="background-image:url(${src("bg", "table")})"><div class="tray"></div></div>`;
    const scene = $(".scene", n), cust = $(".cust", n), face = $("img", cust), bubble = $(".bubble", n), cells = $(".cells", n), tray = $(".tray", n), frame = $(".frame", n), tip = $(".tip", n), steps = [...n.querySelectorAll(".steps li")];
    const say = async (list) => { spk.classList.add("on"); const r = await S.say(list); spk.classList.remove("on"); return r; };
    const order = (slow) => fixing ? [{ ...wordKey(cur), slow }] : [{ ...wordKey(cur), slow }, line("please")];
    const spk = btn("speak", ICON.speaker, "다시 듣기", () => { if (!busy) say(order(false)); });
    const hid = btn("hint-btn", ICON.ear + "<span>숨은 소리</span>", "숨은 소리 듣기", () => { if (!busy) hint(); });
    const go = btn("go", fixing ? ICON.brush + "<span>다 고쳤어요</span>" : "<span>배달하기</span>", fixing ? "다 고쳤어요" : "배달하기", check);
    bubble.append(spk); if (st === 2) { n.classList.add("hid"); $(".sheet", n).prepend(hid); } $(".pic", n).append(go);
    const quit = btn("round quit", ICON.home, "마을로 가기", () => town(false)); scene.append(quit);
    if (!calm()) n.classList.add("popup");
    const id = show("shop", n); S.sfx("fold"); setTimeout(() => n.classList.remove("popup"), 1000); n.addEventListener("pointerdown", () => n.classList.remove("popup"), { once: true });
    const old = S.broken; if (old) noSound(true); S.onBroken((b) => { if (seq === id) noSound(b); });
    screen.leave = () => { if (board) board.destroy(); };
    function noSound(b) { n.classList.toggle("silent", b); if (b && cur) { picture(true); setTip("소리가 안 나요. 선생님을 불러 주세요."); } }
    const setTip = (t) => { tip.textContent = t || ""; tip.classList.toggle("on", !!t); };
    function picture(on) { frame.innerHTML = on ? img("things", cur.art, "thing", cur.w) : `<span class="listen">${ICON.ear}</span>`; frame.classList.toggle("blank", !on); }
    async function hint() { setTip(cur.hint.why); await say([{ ...hintKey(cur), slow: false }]); }

    async function next() {
      cur = words[at]; tries = 0; busy = true; if (board) board.destroy();
      const need = new Set(H.pieces(cur.w)), c = CUSTOMERS[(at + si + st * 2) % CUSTOMERS.length]; n.classList.remove("happy"); face.src = src("customers", c); face.dataset.c = c;
      cust.classList.remove("in"); void cust.offsetWidth; cust.classList.add("in"); steps.forEach((x, i) => x.classList.toggle("now", i === at));
      board = Board(cells, tray, { word: cur.w, start: fixing ? cur.wrong : null, jong: st > 0, mode, tray: [...need, ...cur.extra],
        onPick: (p) => { S.sfx("pick"); if (!busy && !S.broken) S.say({ key: "jamo/" + H.CHO.concat(H.JUNG).indexOf(p), text: H.NAMES[p] }); },
        onChange: (w) => { S.sfx(w === "put" ? "drop" : "off"); if (w === "put") { ready(); if (tries < 2) setTip(baseTip()); } }, onReject: () => { S.sfx("again"); setTip("이 조각은 받침이 될 수 없어요."); } });
      $(".front .shop-sign", n).textContent = shop.name.includes(cur.w) ? "" : shop.name; // 간판에 답이 보이지 않게 (꽃집의 꽃)
      picture(fixing || st === 2); setTip(baseTip()); ready();
      if (S.broken) noSound(true);
      await wait(calm() ? 100 : at ? 450 : 900); if (seq !== id) return; busy = false;
      const intro = fixing ? (at ? [] : [line("sign", { apart: true })]) : (at || Save.data.seen.make ? [] : [line("make", { apart: true })]); if (!fixing && !Save.data.seen.make) { Save.data.seen.make = true; Save.write(); }
      await say([...intro, ...order(false)]);
    }
    const baseTip = () => { if (!fixing) return ""; return `고칠 곳이 ${["", "한", "두", "세", "네"][H.diff(cur.w, cur.wrong).length] || "여러"} 군데예요`; };
    const ready = () => go.classList.toggle("ready", !board.empty().length);

    async function check() {
      if (busy) return; const empty = board.empty();
      if (empty.length) { board.shake(empty); S.sfx("again"); say(fixing ? order(false) : [...order(false)]); return; }
      const wrong = board.wrong(); if (!wrong.length) return win();
      tries++; busy = true; S.sfx("again"); cust.classList.remove("tilt"); void cust.offsetWidth; cust.classList.add("tilt"); board.shake(wrong); await wait(450); if (seq !== id) return; busy = false;
      const extra = st === 2 && cur.hint ? [cur.hint.why.startsWith("받침") && !cur.hint.why.includes("뒤로") ? line("hidden", { apart: true }) : line("again", { apart: true }), hintKey(cur)] : null;
      if (tries === 1) { picture(true); setTip(st === 2 ? cur.hint.why : ""); await say(extra || [line("again", { apart: true }), { ...wordKey(cur), slow: true }]); }
      else if (tries === 2) { board.frame(wrong); setTip(LINES.yellow[1]); await say([line("yellow", { apart: true }), ...(st === 2 ? [hintKey(cur)] : [{ ...wordKey(cur), slow: true }])]); }
      else { board.frame(wrong); board.ghost(wrong); ready(); setTip(LINES.faint[1]); await say([line("faint", { apart: true }), { ...wordKey(cur), slow: true }]); }
    }
    async function win() {
      busy = true; board.lock(true); setTip(""); picture(true); S.sfx(fixing ? "paint" : "right"); n.classList.add("happy"); face.src = src("customers", face.dataset.c + "_happy");
      steps[at].classList.add("ok"); steps[at].innerHTML = img("things", cur.art, "", cur.w); if (!fixing) Save.help(shop.id, st, at + 1);
      const big = el("div", "answer" + (fixing ? " painted" : ""), `${img("things", cur.art, "", "")}<strong>${cur.w}</strong>`); n.append(big); const min = wait(fixing ? 3000 : 2200), tap = new Promise((r) => { skip = r; });
      await wait(calm() ? 0 : 350); if (seq !== id) return;
      setTimeout(() => big.addEventListener("click", () => skip()), 700);
      await Promise.race([Promise.all([min, S.say([{ ...wordKey(cur), slow: false, apart: true }, line("thanks")])]), tap, wait(9000)]); if (seq !== id) return;
      big.remove(); at++; if (at < words.length) next(); else finish();
    }
    async function finish() {
      n.classList.add("happy"); steps.forEach((x) => x.classList.remove("now"));
      if (fixing) { const first = !Save.fixed(shop.id, st); Save.fix(shop.id, st); starCard(shop, first); }
      else { const p = PEOPLE[shop.id][st]; await S.say(line("done")); if (seq !== id) return; newNeighbor(p); }
    }
    function newNeighbor(p) { S.sfx("card"); personCard(p, true, () => town(false, true)); }
    next();
  }
  function starCard(shop, first) {
    const box = modal("star-card", () => town(false), true); box.append(el("div", "star-shop", img("shops", shop.id) + `<span class="shop-sign">${shop.name}</span>` + ICON.star)); box.append(el("p", "", "간판을 모두 고쳤어요!"), btn("wide", "마을로 가기", "마을로 가기", () => town(false))); S.sfx("grow"); S.say([line("thanks")]);
  }

  // ── 4. 마을 사람 카드 ──
  const allPeople = () => SHOPS.flatMap((s) => PEOPLE[s.id].map((p, i) => ({ ...p, got: Save.done(s.id, i) })));
  function cardsScreen() {
    const n = el("div", "cards-wrap"); n.style.backgroundImage = `url(${src("bg", "table")})`; const top = el("div", "bar"); top.append(btn("round", ICON.back, "마을로 가기", () => town(false)), el("h2", "", "우리 마을 사람들")); const g = el("div", "people");
    allPeople().forEach((p) => { const c = btn("pcard" + (p.got ? "" : " none"), `<span>${img("people", p.id)}</span><b>${p.got ? p.name : "아직 못 만났어요"}</b>`, p.got ? p.name : "아직 못 만난 이웃", () => { if (p.got) { S.sfx("card"); personCard(p); } }); g.append(c); });
    n.append(top, g); show("cards", n);
  }
  function personCard(p, isNew, after) {
    const box = modal("person", after || (() => S.stop()), !!isNew); const talk = () => S.say([...(isNew ? [line("neighbor", { apart: true })] : []), { key: "people/" + p.id, text: `${p.name}. ${p.say}` }]);
    box.append(el("div", "who", img("people", p.id, "", p.name)), el("div", "what", (isNew ? `<p class="new">${LINES.neighbor[1]}</p>` : "") + `<h2>${p.name}</h2><p>${p.say}</p><div class="where">${img("places", p.place, "", p.placeName)}<span>${p.placeName}</span></div>`));
    const b = el("div", "acts"); b.append(btn("round", ICON.speaker, "다시 듣기", () => S.say([{ key: "people/" + p.id, text: `${p.name}. ${p.say}` }]))); if (isNew) b.append(btn("wide", "마을로 가기", "마을로 가기", () => after())); $(".what", box).append(b); talk();
  }

  // ── 5. 선생님 메뉴 ──
  function teacher() {
    const box = modal("teacher", () => { S.stop(); document.body.classList.toggle("big", !!CAN_().big); }); box.append(el("h2", "", "선생님 메뉴"));
    const row = (name, note, ...bs) => { const r = el("div", "t-row", `<div><b>${name}</b><small>${note}</small></div>`), a = el("div", "t-acts"); a.append(...bs); r.append(a); box.append(r); return r; };
    const toggle = (key, on, off) => { const b = btn("sw", "", "", () => { CAN_()[key] = !CAN_()[key]; Save.write(); paint(); }); const paint = () => { const T = CAN_(); b.textContent = T[key] ? on : off; b.classList.toggle("on", !!T[key]); b.setAttribute("aria-label", T[key] ? on : off); if (key === "big") { document.body.classList.toggle("big", !!T.big); } }; paint(); return b; };
    let armed = false; const reset = btn("sw", "처음부터 다시", "처음부터 다시", () => { if (!armed) { armed = true; reset.textContent = "정말 지울까요? 한 번 더 누르기"; reset.classList.add("on"); setTimeout(() => { if (armed) { armed = false; reset.textContent = "처음부터 다시"; reset.classList.remove("on"); } }, 5000); return; } armed = false; Save.reset(); lastSeen = null; reset.textContent = "지웠어요"; });
        row("단계 모두 열기", "수업 진도에 맞춰 원하는 단계부터 시작해요.", toggle("openAll", "모두 열림", "차례대로 열기"));
    row("틀린 글자 고치기", "1학년 1학기 반에서는 꺼 둘 수 있어요.", toggle("fix", "켜짐", "꺼짐"));
    const r = row("조각 크기", "자로 재서 한 칸이 2cm보다 작으면 크게로 바꿔요.", toggle("big", "크게", "보통")); r.querySelector(".t-acts").prepend(el("span", "tile c sample", "<span>ㄱ</span>"));
    const out = el("small", "t-out", S.count() ? `녹음 파일 ${S.count()}개가 들어 있어요.` : "녹음 파일이 없어서 태블릿 읽어 주기로 읽어요."); const w = SHOPS[0].stages[1][1];
    const test = async (f, name) => { out.textContent = name + " 소리를 내는 중이에요."; const ok = await f(); out.textContent = ok === false || S.broken ? name + " 소리가 안 나요. 태블릿 소리 크기와 한국어 음성을 확인해 주세요." : name + "가 또렷한 한국어로 들렸나요?"; };
    row("녹음실", "손님 말을 우리 목소리로 녹음해요. 컴퓨터에서 여는 것이 편해요.", btn("sw", "열기", "녹음실 열기", () => { location.href = "recorder.html"; }));
    row("소리 시험", "", btn("sw", "손님 말", "손님 말 시험", () => test(() => S.say([wordKey(w), line("please")]), "손님 말")), btn("sw", "읽어 주기", "읽어 주기 시험", () => test(() => S.say({ key: "", text: "글자 공방 마을에 오신 것을 환영해요." }), "읽어 주기")), btn("sw", "효과음", "효과음 시험", () => { S.sfx("right"); out.textContent = Save.data.mute ? "효과음이 꺼져 있어요. 음표 버튼으로 켜요." : "딩동댕 소리가 들렸나요?"; })).append(out);
    row("처음부터 다시", "이 태블릿의 마을과 카드를 모두 지워요.", reset);
    if (!Save.ok) box.append(el("p", "t-out", "이 브라우저는 저장을 막고 있어요. 놀이는 되지만 새로 열면 처음부터예요."));
  }
  const CAN_ = () => Save.data.teacher;

  function modal(cls, onClose, must) {
    layer.innerHTML = ""; const veil = el("div", "veil"), box = el("div", "paper " + cls); veil.append(box); const close = () => { layer.innerHTML = ""; onClose && onClose(); };
    if (!must) { box.append(btn("round x", ICON.close, "닫기", close)); veil.addEventListener("click", (e) => { if (e.target === veil) close(); }); }
    layer.append(veil); return box;
  }

  // 태블릿에서 길게 누르기 메뉴와 두 손가락 확대가 놀이를 막지 않게 해요
  document.addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("gesturestart", (e) => e.preventDefault());
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
  window.Game = { title, town, round, cardsScreen, teacher, stages }; title();
})();
