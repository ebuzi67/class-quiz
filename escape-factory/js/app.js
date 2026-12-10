// 로봇 코비의 탈출 공장 — 학생 화면 (혼자 모드 / 함께 모드)
"use strict";

const TEAM_COLORS = ["#f08a2c", "#4f8fe8", "#8f78dc", "#4fae4f", "#e9554f", "#d99a12", "#dc5f9c", "#2fa6a2", "#8a6a4a", "#5a6aa8"];
const teamColor = (n) => TEAM_COLORS[(n - 1) % TEAM_COLORS.length];
const App = (() => {
  const main = document.getElementById("main");
  const SOLO_KEY = "escape-factory-solo";
  const TEAM_KEY = "escape-factory-team";
  const PRAISE = ["잘했어요!"];
  const params = new URLSearchParams(location.search);
  const keep = Net.local ? "?net=local" : "";
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let mode = null;            // "solo" | "team"
  let G = null;               // 진행: {cur:{lock,stage}, results:[{stage,time,hints,stars}], keys, stars}
  let stages = 3;
  let screen = "";
  let puzzle = null, puzzleKey = null, bubble = null;
  let lastPS = { key: null, ps: null };
  let solvedKeys = new Set();
  let playT0 = 0;
  let praiseBox = null;       // 칭찬 화면 {el, btn, prev, ready}
  // 함께 모드
  let team = null, phase = "lobby", frozen = false, endsAt = 0, lobby = null, joinInfo = null, timerEl = null;
  let teamCh = false;         // 함께 모드: 선생님이 "도전까지"를 골랐는지

  // 기본 4개 방(lock 0~3) → 도전 4개 방(lock 4~7). 혼자 모드는 늘 도전까지 해요.
  const chOn = () => mode === "solo" || teamCh;
  const total = () => (chOn() ? 8 : 4);
  const blank = () => ({ stage: 0, time: 0, hints: 0, stars: 0 });
  const freshGame = () => ({ cur: { lock: 0, stage: 0 }, results: Array.from({ length: 8 }, blank), keys: 0, stars: 0 });
  // 예전(방 4개) 기록도 이어서 할 수 있게 8칸으로 늘려요
  const fixGame = (g) => { if (g && g.results) while (g.results.length < 8) g.results.push(blank()); return g; };
  // 위 막대·카드에 보이는 열쇠 고리: 기본 열쇠 4칸 + (도전까지면) 도전 열쇠 4칸
  const rings = (keys, cls) => h("div.rings", keyRing(Math.min(keys, 4), cls), chOn() ? keyRing(Math.max(0, keys - 4), cls, "key2") : null);
  const lockTitle = (lk) => lockOf(lk).name + (tierOf(lk) ? " 도전" : "");
  const keyOf = (cur) => cur.lock + "-" + cur.stage;
  const who = (m) => m ? (m.name || ANIMALS.name(m.animal)) : "친구";
  // 이름 뒤 조사: 받침이 있으면 "이/은", 없으면 "가/는"
  const josa = (word, withB, noB) => { const c = word.charCodeAt(word.length - 1); return word + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? withB : noB); };
  const badge = (m, cls) => h("span.ani-badge" + (cls || ""), { html: ANIMALS.svg(m && m.animal) });
  const whoEl = (m) => h("span.who", badge(m), h("b", who(m)));
  const ic = (name) => h("span.i", { html: Icon(name) });

  // ───────────── 화면 틀 ─────────────
  function clear(name) {
    if (puzzle) { puzzle.destroy(); puzzle = null; }
    if (playT0 && mode === "solo" && G && G.cur.lock < 8) { G.results[G.cur.lock].time += Date.now() - playT0; saveSolo(); }
    playT0 = 0;
    puzzleKey = null; bubble = null; timerEl = null;
    closePraise();
    document.querySelectorAll(".modal").forEach((m) => m.remove());
    Picker.clear();
    main.innerHTML = "";
    screen = name;
    main.className = "screen-" + name;
  }
  // 기계 단추: 아이콘 + 글자
  function bigBtn(label, onclick, cls, icon) {
    return h("button.mbtn.big" + (cls || ""), { type: "button", onclick: (e) => { Sound.unlock(); Sound.tap(); onclick(e); } }, icon ? ic(icon) : null, h("span.lbl", label));
  }
  const iconBtn = (icon, title, fn, cls) => h("button.icon-btn" + (cls || ""), { type: "button", title, "aria-label": title, onclick: (e) => { Sound.unlock(); fn(e); }, html: Icon(icon) });
  const soundBtn = () => iconBtn("sound", "다시 듣기", () => Sound.again());

  function topbar(extra, opts = {}) {
    const left = mode === "team"
      ? h("div.team-chip", { style: { "--t": teamColor(team.n) } }, team.n + "팀")
      : iconBtn("home", "처음 화면", () => { Sound.tap(); screen === "play" ? confirmLeave() : home(); });
    const right = [];
    if (opts.hint) right.push(iconBtn("hint", "힌트", opts.hint, ".hint-btn"));
    if (mode === "team") {
      timerEl = h("div.timer");
      right.push(timerEl);
      right.push(iconBtn("help", "선생님 부르기", () => { Sound.tap(); Net.send({ t: "help" }); }, ".help-btn" + (team.help ? ".on" : "")));
    }
    right.push(soundBtn());
    const bar = h("header.topbar", left, extra || h("div.grow"), h("div.stars", ic("star"), h("b", G.stars)), rings(G.keys), right);
    tickTimer();
    return bar;
  }
  const barTitle = (icon, text, more) => h("div.bar-title", ic(icon), h("span.t", text), more || null);

  function say(text, quick) { if (bubble) bubble.textContent = text; Sound.say(text, { once: !!quick }); }

  // 확인 창 (큰 단추 두 개)
  function modal(title, okLabel, okFn, cancelLabel, cancelFn, speech) {
    const m = h("div.modal", h("div.modal-card.panel",
      Art.img("kobi", "modal-kobi"),
      h("h2", title),
      h("div.modal-btns",
        bigBtn(cancelLabel, () => { m.remove(); cancelFn && cancelFn(); }, ".go"),
        bigBtn(okLabel, () => { m.remove(); okFn(); }, ".plain"))));
    document.body.append(m);
    Sound.say(speech || title, { once: true });
    return m;
  }
  function confirmLeave() {
    modal("그만하고 나갈까요?", "나가기", home, "계속하기", null, "그만하고 나갈까요? 계속하려면 계속하기를 눌러요.");
  }

  // ───────────── 처음 화면 ─────────────
  function home() {
    mode = null;
    if (params.get("code") || location.search.includes("code=")) { try { history.replaceState(null, "", keep || location.pathname); } catch (e) {} }
    clear("home");
    const hero = h("div.home-hero"); Art.bg(hero, "factory");
    main.append(hero, h("div.home",
      h("div.home-art", Art.img("kobi", "home-kobi")),
      h("div.home-side",
        h("div.sign.panel", h("h1.title", "로봇 코비의", h("br"), "탈출 공장"), h("p.lead", "고장 난 장난감 공장에 갇힌 코비를 구해 줘요!")),
        h("div.home-btns",
          bigBtn("혼자 하기", soloMenu, ".solo", "solo"),
          bigBtn("짝꿍과 함께", () => codeScreen(), ".team", "team")),
        h("a.teacher-link", { href: "teacher.html" + keep }, "선생님 화면(전자칠판)")),
      h("div.home-sound", soundBtn())
    ));
    Sound.say("로봇 코비가 고장 난 공장에 갇혔어요. 혼자 할지, 짝꿍과 함께 할지 골라요.");
  }

  // ═════════════ 혼자 모드 ═════════════
  function loadSolo() { try { return JSON.parse(localStorage.getItem(SOLO_KEY)); } catch (e) { return null; } }
  function saveSolo() { if (mode !== "solo") return; try { localStorage.setItem(SOLO_KEY, JSON.stringify({ G, ps: lastPS })); } catch (e) {} }

  function soloMenu() {
    mode = "solo";
    const saved = loadSolo();
    const startNew = () => { mode = "solo"; stages = 3; G = freshGame(); lastPS = { key: null, ps: null }; solvedKeys = new Set(); saveSolo(); factory(); };
    if (saved && saved.G) fixGame(saved.G);
    if (!saved || !saved.G || saved.G.keys >= 8 || (saved.G.cur.lock === 0 && saved.G.cur.stage === 0)) return startNew();
    clear("menu");
    main.append(h("div.center-card.panel",
      Art.img("kobi", "mini-kobi"),
      h("h2", "지난번에 하던 게 있어요"),
      rings(saved.G.keys, ".big"),
      h("div.row-btns",
        bigBtn("이어서 하기", () => { mode = "solo"; stages = 3; G = saved.G; lastPS = saved.ps || { key: null, ps: null }; solvedKeys = new Set(); factory(); }, ".go", "play"),
        bigBtn("처음부터", startNew, ".plain", "reset")),
      h("button.link-btn", { type: "button", onclick: home }, "뒤로")));
    say("지난번에 하던 게 있어요. 이어서 할까요, 처음부터 할까요?");
  }

  // 진행 기록 (선생님 기기도 같은 방식으로 계산해요)
  function applySolved(g, stars, stageCount) {
    const lk = g.cur.lock, r = g.results[lk];
    r.stage = g.cur.stage + 1; r.stars += stars; g.stars += stars;
    if (g.cur.stage + 1 >= stageCount) { g.keys++; g.cur = { lock: lk + 1, stage: 0 }; }
    else g.cur = { lock: lk, stage: g.cur.stage + 1 };
  }

  // ───────────── 공장 지도 ─────────────
  function factory() {
    if (G.keys >= total()) return escape();
    clear("factory");
    const tier = tierOf(G.cur.lock), T = TIERS[tier], base = tier * 4;
    const next = G.cur.lock - base;   // 이 층에서 몇 번째 방인지(0~3)
    const fac = h("div.factory" + (tier ? ".vault" : ""));
    Art.bg(fac, T.map);
    let tip = null;
    const showTip = (L, text) => {
      if (tip) tip.remove();
      tip = h("div.door-tip", { style: { left: L.at.x + "%", top: L.at.y + "%" } }, text);
      fac.append(tip);
      const mine = tip;
      setTimeout(() => mine.remove(), 2600);
      say(text);
    };
    LOCKS.forEach((L0, i) => {
      const L = { name: lockTitle(base + i), short: L0.short, icon: L0.icon, color: L0.color, at: spotOf(base + i) };
      const state = i < next ? "open" : i === next ? "next" : "locked";
      const door = h("button.door." + state + (tier ? ".ch" : ""), { type: "button", style: { left: L.at.x + "%", top: L.at.y + "%", "--c": L.color }, "aria-label": L.name, onclick: () => {
        Sound.unlock();
        if (state === "next") { Sound.pick(); intro(); }
        else if (state === "open") { Sound.tap(); showTip(L, L.name + "는 벌써 열었어요!"); }
        else { Sound.soft(); door.classList.remove("nope"); void door.offsetWidth; door.classList.add("nope"); showTip(L, lockTitle(G.cur.lock) + "부터 열어요!"); }
      } }, ic(state === "open" ? "check" : state === "next" ? L.icon : "lock"), h("span.door-name", L.short));
      fac.append(door);
    });
    const doorName = tier ? T.door : chOn() ? T.door : "탈출문";
    fac.append(h("div.exit-tag" + (tier ? ".ch" : ""), { style: { left: T.exit.x + "%", top: T.exit.y + "%" } }, ic("door"), h("span", doorName + " " + (G.keys - base) + "/4")));
    const kobi = Art.img("kobi", "fac-kobi");
    const pos = spotOf(G.cur.lock);
    kobi.style.left = pos.x + "%"; kobi.style.top = (pos.y - 15) + "%";
    fac.append(kobi);
    main.append(topbar(barTitle(tier ? "key" : "factory", chOn() ? T.floor : "장난감 공장")), h("div.fac-wrap", fac));
    const nextName = lockTitle(G.cur.lock);
    say(tier
      ? (next === 0 && G.cur.stage === 0 ? "여기는 2층 비밀 금고예요. 도전 자물쇠 4개를 열면 진짜 출구가 열려요. 반짝이는 " + nextName + " 문을 눌러요." : "도전 열쇠 조각 " + next + "개를 모았어요. 반짝이는 " + nextName + " 문을 눌러요.")
      : G.keys === 0 && G.cur.stage === 0
        ? "자물쇠 4개를 열면 " + (chOn() ? "1층 문" : "공장 문") + "이 열려요. 반짝이는 " + nextName + " 문을 눌러요."
        : "열쇠 조각 " + G.keys + "개를 모았어요. 반짝이는 " + nextName + " 문을 눌러요.");
  }

  // ───────────── 자물쇠 시작 (역할 알려 주기) ─────────────
  function intro() {
    clear("intro");
    const lk = G.cur.lock, L = lockOf(lk), ch = tierOf(lk) === 1, name = lockTitle(lk), text = ch ? L.introCh : L.intro;
    const room = h("div.room-bg"); Art.bg(room, L.room);
    const info = h("div.intro-info",
      h("div.lock-plate" + (ch ? ".ch" : ""), { style: { "--c": L.color }, html: Icon(L.icon) }),
      h("h2", name, ch ? h("span.ch-badge", "도전") : null),
      h("div.concept", "코딩 생각: " + L.concept),
      h("p.intro-text", text),
      stages > 1 ? h("p.stage-info", stages + "단계까지 있어요" + (G.cur.stage ? " · 지금 " + (G.cur.stage + 1) + "단계" : "")) : null);
    const act = h("div.intro-act");
    let speech = name + "예요. " + text;
    if (mode === "team") {
      const v = currentView();
      if (v === "both") {
        act.append(h("div.role-big.both", "이번엔 혼자서 보고 만들어요"));
      } else {
        const d = team.members[lk % 2] || team.members[0], b = team.members[(lk + 1) % 2] || team.members[1];
        act.append(
          h("div.role-big", "이번엔 ", h("b", who(d)), josa(who(d), "이", "가").slice(who(d).length) + " 설계자!"),
          h("div.roles",
            h("div.role" + (v === "designer" ? ".me" : ""), h("div.role-h", ic("map"), h("b", "설계자")), whoEl(d), h("small", "그림을 보고 말로 알려 줘요")),
            h("div.role" + (v === "builder" ? ".me" : ""), h("div.role-h", ic("wrench"), h("b", "조립자")), whoEl(b), h("small", "듣고 카드를 놓아요"))),
          h("p.you-are", "너는 " + (v === "designer" ? "설계자" : "조립자") + "야!"));
        speech = "이번엔 " + josa(who(d), "이", "가") + " 설계자! " + josa(who(b), "은", "는") + " 조립자! " + text;
      }
    }
    act.append(bigBtn("시작!", play, ".go", "play"));
    main.append(topbar(barTitle(L.icon, name)), h("div.intro-wrap", room, h("div.intro-card.panel" + (ch ? ".ch" : ""), { style: { "--c": L.color } }, info, act)));
    say(speech);
  }

  function currentView() {
    if (mode !== "team" || !team) return "both";
    const online = team.members.filter((m) => m.online);
    const me = team.members.findIndex((m) => m.cid === Net.clientId());
    if (online.length < 2 || me < 0) return "both";
    return (G.cur.lock % 2) === me ? "designer" : "builder";
  }

  // ───────────── 퍼즐 화면 ─────────────
  function play() {
    if (G.keys >= total() || G.cur.lock >= total()) return factory();
    clear("play");
    const lk = G.cur.lock, st = G.cur.stage, L = lockOf(lk), lv = levelOf(lk, st);
    const key = keyOf(G.cur), view = currentView();
    const dots = stages > 1 ? h("div.stage-dots", { title: (st + 1) + "단계" }, Array.from({ length: stages }, (_, i) => h("i" + (i < st ? ".done" : i === st ? ".now" : "")))) : null;
    const hint = mode === "solo" ? () => { Sound.tap(); if (puzzle) { G.results[lk].hints++; saveSolo(); puzzle.hint(); } } : null;
    const bar = topbar(barTitle(L.icon, L.short + (tierOf(lk) ? " 도전" : ""), dots), { hint });
    bubble = h("div.bubble-text");
    const role = view === "designer" ? h("div.role-tag.designer", ic("map"), "설계자") : view === "builder" ? h("div.role-tag.builder", ic("wrench"), "조립자") : null;
    const room = h("div.play-wrap"); Art.bg(room, L.room);
    const root = h("div.pz-root");
    room.append(h("div.bubble", Art.img("kobi", "bubble-kobi"), bubble, role), root);
    main.append(bar, room);
    puzzleKey = key;
    playT0 = Date.now();
    const ps = lastPS.key === key ? clone(lastPS.ps) : null;
    const ctx = {
      lv, view, ps, ch: tierOf(lk) === 1,
      setPS(p) {
        lastPS = { key, ps: clone(p) };
        if (mode === "team") Net.send({ t: "ps", key, ps: p }); else saveSolo();
      },
      act(a) { if (mode === "team") Net.send({ t: "act", key, a }); if (puzzle) puzzle.onAct(a); },
      solved(stars, msg) { onSolved(key, stars, msg); },
      say
    };
    puzzle = Puzzles[L.id](root, ctx);
    const tip = view === "designer" ? " 너는 설계자! 보기 그림을 짝꿍에게 말로 알려 줘요."
      : view === "builder" ? " 너는 조립자! 짝꿍 말을 잘 듣고 만들어요." : "";
    say((stages > 1 ? (st + 1) + "단계. " : "") + lv.say + tip);
  }

  function onSolved(key, stars, msg) {
    if (solvedKeys.has(key) || key !== puzzleKey) return;
    solvedKeys.add(key);
    const prev = clone(G.cur);
    if (mode === "solo") {
      G.results[prev.lock].time += Date.now() - playT0; playT0 = 0;
      applySolved(G, stars, stages);
      lastPS = { key: null, ps: null };
      saveSolo();
      showPraise(stars, msg, prev, true);
    } else {
      Net.send({ t: "solved", key, stars });
      showPraise(stars, msg, prev, false);
    }
  }
  function afterSolve(prev) {
    if (G.cur.lock !== prev.lock) keyScreen(prev.lock); else play();
  }

  // ───────────── 칭찬 화면 (다음 단계 단추를 눌러야 넘어가요) ─────────────
  function showPraise(stars, msg, prev, ready) {
    closePraise();
    Sound.win();
    const word = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    const btn = h("button.mbtn.big.go.next-btn", { type: "button" }, ic("play"), h("span.lbl", "다음 단계"));
    const el = h("div.praise", h("div.praise-card.panel",
      Art.img("kobi", "praise-kobi"),
      h("div.praise-stars", Array.from({ length: stars }, (_, i) => h("span.pstar", { style: { "--d": i * 0.15 + "s" }, html: Icon("star") }))),
      h("div.praise-word", word),
      msg ? h("div.praise-msg", msg) : null,
      btn));
    document.body.append(el);
    praiseBox = { el, btn, prev, ready };
    btn.addEventListener("click", () => {
      if (!praiseBox || !praiseBox.ready) { Sound.soft(); return; }
      Sound.unlock(); Sound.tap();
      const p = praiseBox.prev;
      closePraise();
      afterSolve(p);
    });
    setPraiseReady(ready);
    confetti(70);
    Sound.say((msg ? msg + " " : "") + word + " " + (ready ? nextWord(prev) + " 단추를 눌러요." : ""), { once: true });
  }
  function nextWord(prev) { return G.cur.lock !== prev.lock ? (G.keys >= 4 ? "열쇠 받기" : "열쇠 받기") : "다음 단계"; }
  function setPraiseReady(ready) {
    if (!praiseBox) return;
    praiseBox.ready = ready;
    praiseBox.btn.classList.toggle("off", !ready);
    praiseBox.btn.querySelector(".lbl").textContent = ready ? nextWord(praiseBox.prev) : "잠깐만요…";
  }
  function closePraise() { if (praiseBox) { praiseBox.el.remove(); praiseBox = null; } }

  // ───────────── 열쇠 조각 ─────────────
  function keyScreen(lock) {
    clear("key");
    const tier = tierOf(lock), n = G.keys - tier * 4, kind = tier ? "도전 열쇠 조각" : "열쇠 조각";
    let btn, speech;
    if (G.keys >= total()) {
      btn = bigBtn(tier ? "금고 문 열기!" : "공장 문 열기!", escape, ".go", "door");
      speech = kind + " 4개를 다 모았어요! " + (tier ? "금고 문" : "공장 문") + "을 열어요!";
    } else if (!tier && n >= 4) {
      btn = bigBtn("1층 문 열기!", midScreen, ".go", "door");
      speech = "열쇠 조각 4개를 다 모았어요! 1층 문을 열어요!";
    } else {
      btn = bigBtn(tier ? "금고로" : "공장으로", factory, ".go", tier ? "key" : "factory");
      speech = kind + "을 얻었어요! 지금까지 " + n + "개예요.";
    }
    main.append(topbar(barTitle("key", kind)), h("div.center-card.panel.key-card" + (tier ? ".ch" : ""),
      h("h2", josa(lockTitle(lock), "을", "를") + " 열었어요!"),
      keyRing(n, ".huge.fresh-" + (n - 1), TIERS[tier].key),
      h("p.big-count", kind + " " + n + " / 4"),
      btn));
    Sound.fanfare();
    confetti(50);
    say(speech);
  }

  // ───────────── 중간 축하: 1층 문이 열리고 2층 비밀 금고로 ─────────────
  function midScreen() {
    clear("mid");
    const fac = h("div.factory.escape-fac");
    Art.bg(fac, "factory");
    fac.append(h("div.exit-tag.opened", { style: { left: EXIT_SPOT.x + "%", top: EXIT_SPOT.y + "%" } }, ic("unlock"), h("span", "열렸다!")), Art.img("kobi", "escape-kobi"));
    main.append(h("div.escape-wrap", fac, h("div.escape-card.mid-card",
      h("h1", "1층 문이 열렸어요!"),
      h("p.lead", "앗! 진짜 출구 열쇠는 2층 비밀 금고에 있대요."),
      h("div.mid-keys", Art.img("key2", "mid-key")),
      h("p.mid-note", "도전 자물쇠 4개를 열고 수정 열쇠를 모아요!"),
      bigBtn("2층 금고로!", factory, ".go", "key"))));
    Sound.fanfare();
    confetti(110);
    say("1층 문이 열렸어요! 그런데 앗! 진짜 출구 열쇠는 2층 비밀 금고에 있대요. 도전 자물쇠 4개를 열고 수정 열쇠를 모아요!");
  }

  // ───────────── 탈출! ─────────────
  function escape() {
    clear("escape");
    const T = TIERS[chOn() ? 1 : 0];
    const fac = h("div.factory.escape-fac" + (chOn() ? ".vault" : ""));
    Art.bg(fac, T.map);
    fac.append(h("div.exit-tag.opened", { style: { left: T.exit.x + "%", top: T.exit.y + "%" } }, ic("unlock"), h("span", "열렸다!")), Art.img("kobi", "escape-kobi"));
    const btns = mode === "solo"
      ? [bigBtn("처음부터 다시", () => { localStorage.removeItem(SOLO_KEY); soloMenu(); }, ".go", "reset"), h("button.link-btn", { type: "button", onclick: home }, "처음 화면")]
      : [h("p.lead", "선생님 화면을 봐요!")];
    main.append(h("div.escape-wrap", fac, h("div.escape-card", h("h1", "탈출 성공!"), h("p.lead", "코비가 공장 밖으로 나왔어요. 고마워요!"), rings(G.keys, ".big"), h("div.stars.big", ic("star"), h("b", G.stars)), btns)));
    Sound.fanfare();
    confetti(160); setTimeout(() => confetti(120), 1500);
    say("탈출 성공! 코비가 공장 밖으로 나왔어요. 정말 고마워요!");
  }

  // ═════════════ 함께 모드 ═════════════
  function loadTeamInfo() { try { return JSON.parse(localStorage.getItem(TEAM_KEY)) || {}; } catch (e) { return {}; } }

  function codeScreen(err) {
    mode = "team";
    clear("code");
    let code = "";
    const digits = h("div.code-digits", [0, 1, 2, 3].map(() => h("span")));
    const paint = () => [...digits.children].forEach((d, i) => { d.textContent = code[i] || ""; d.classList.toggle("on", i < code.length); });
    const press = (k) => {
      Sound.unlock(); Sound.tap();
      if (k === "back") code = code.slice(0, -1);
      else if (code.length < 4) code += k;
      paint();
      if (code.length === 4) setTimeout(() => connect(code), 250);
    };
    const pad = h("div.keypad", ["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0"].map((k) =>
      h("button.key" + (k === "back" ? ".back" : ""), { type: "button", "aria-label": k === "back" ? "지우기" : k, onclick: () => press(k), html: k === "back" ? Icon("back") : k })));
    main.append(h("div.center-card.panel.code-card",
      h("div.code-left",
        h("h2", ic("code"), "입장 코드"),
        h("p", "선생님 화면의 숫자 4개를 눌러요"),
        err ? h("p.err", err) : null,
        digits,
        h("div.row-btns", h("button.link-btn", { type: "button", onclick: home }, "뒤로"), h("button.link-btn", { type: "button", onclick: soloMenu }, "혼자 하기로"))),
      pad));
    paint();
    say(err || "선생님 화면에 있는 숫자 4개를 눌러요.");
  }

  function connect(code) {
    clear("connecting");
    main.append(h("div.center-card.panel", Art.img("kobi", "mini-kobi spin"), h("h2", "연결하는 중…"), h("p", "코드 " + code)));
    say("연결하고 있어요. 잠깐만 기다려요.", true);
    Net.connect(code, { onMessage, onStatus }, (err) => {
      if (err) codeScreen("연결이 안 돼요. 코드를 다시 보거나, 혼자 하기로 해요.");
      else {
        const info = loadTeamInfo(); info.code = code; localStorage.setItem(TEAM_KEY, JSON.stringify(info));
        // 새로 고침해도 같은 방으로 다시 들어오게 주소에 코드를 남겨요
        try { history.replaceState(null, "", "?code=" + code + (Net.local ? "&net=local" : "")); } catch (e) {}
      }
    });
  }

  function onStatus(s) {
    document.body.classList.toggle("net-lost", s === "lost");
    if (s === "ok" && joinInfo) Net.send({ t: "join", team: joinInfo.team, name: joinInfo.name, animal: joinInfo.animal });
  }

  function onMessage(m) {
    if (m.t === "lobby") {
      lobby = m;
      if (team) return;
      if (screen === "who") whoScreen(whoTeam, true);
      else if (!joinInfo) teamPick();
    } else if (m.t === "team") { teamCh = !!m.ch; onTeam(m.team, m.stages); }
    else if (m.t === "full") { joinInfo = null; teamPick("그 팀은 벌써 두 명이에요. 다른 팀을 골라요."); }
    else if (m.t === "phase") onPhase(m);
    else if (m.t === "ps") { if (G && m.key === keyOf(G.cur)) { lastPS = { key: m.key, ps: m.ps }; if (puzzle && puzzleKey === m.key) puzzle.recv(clone(m.ps)); } }
    else if (m.t === "act") { if (puzzle && puzzleKey === m.key) puzzle.onAct(m.a); }
    else if (m.t === "hint") { Sound.bell(); if (puzzle && puzzleKey === m.key) puzzle.hint(); else toast("선생님이 힌트를 보냈어요!"); }
  }

  let whoTeam = 0, whoPicked = null;
  function teamPick(err) {
    clear("team-pick");
    const grid = h("div.team-grid", lobby.teams.map((t) => {
      const full = t.members.length >= 2;
      return h("button.team-btn" + (full ? ".full" : ""), { type: "button", style: { "--t": teamColor(t.n) }, onclick: () => { if (full) { Sound.soft(); say("그 팀은 벌써 두 명이에요."); return; } Sound.tap(); whoPicked = null; whoScreen(t.n); } },
        h("b", t.n + "팀"), h("span.team-mem", t.members.length ? t.members.map((x) => badge(x)) : h("small", "비어 있어요")));
    }));
    main.append(h("div.center-card.panel.wide", h("h2", ic("team"), "우리 팀 번호를 눌러요"), err ? h("p.err", err) : null, grid));
    say(err || "우리 팀 번호를 눌러요.");
  }

  // 나는 누구예요? 동물 + 이름(꼭 써요. 같은 동물을 골라도 이름으로 구별해요)
  function whoScreen(n, refresh) {
    whoTeam = n;
    const prevName = refresh ? (document.getElementById("name-in") || {}).value : loadTeamInfo().name;
    clear("who");
    const t = lobby.teams.find((x) => x.n === n) || { members: [] };
    const nameIn = h("input#name-in", { type: "text", maxlength: 6, placeholder: "이름", autocomplete: "off", "aria-label": "이름" });
    nameIn.value = prevName || "";
    const go = h("button.mbtn.big.go.join-btn", { type: "button" }, ic("play"), h("span.lbl", "들어가기"));
    const check = () => { const ok = !!whoPicked && nameIn.value.trim().length > 0; go.classList.toggle("off", !ok); return ok; };
    go.addEventListener("click", () => {
      Sound.unlock();
      if (!whoPicked) { Sound.soft(); say("먼저 동물을 하나 골라요."); return; }
      if (!nameIn.value.trim()) { Sound.soft(); say("이름을 써 주세요."); nameIn.focus(); nameIn.classList.remove("need"); void nameIn.offsetWidth; nameIn.classList.add("need"); return; }
      Sound.tap();
      joinInfo = { team: n, name: nameIn.value.trim().slice(0, 6), animal: whoPicked };
      localStorage.setItem(TEAM_KEY, JSON.stringify(Object.assign(loadTeamInfo(), { name: joinInfo.name })));
      Net.send({ t: "join", team: n, name: joinInfo.name, animal: whoPicked });
    });
    nameIn.addEventListener("input", check);
    const grid = h("div.animal-grid", ANIMALS.list.map((a) => {
      const b = h("button.animal" + (whoPicked === a.id ? ".on" : ""), { type: "button", "aria-label": a.n, onclick: () => {
        whoPicked = a.id; Sound.pick();
        grid.querySelectorAll(".animal").forEach((x) => x.classList.toggle("on", x === b));
        say(check() ? josa(a.n, "을", "를") + " 골랐어요. 들어가기를 눌러요." : josa(a.n, "을", "를") + " 골랐어요. 이제 이름을 써 주세요.", true);
      } }, h("span.ani-badge", { html: a.svg }), h("small", a.n));
      return b;
    }));
    main.append(h("div.center-card.panel.wide.who-card",
      h("div.who-left",
        h("h2", h("span.team-chip", { style: { "--t": teamColor(n) } }, n + "팀"), "나는 누구예요?"),
        t.members.length ? h("p.mates-line", "짝꿍: ", t.members.map(whoEl)) : h("p.mates-line", "내가 처음 왔어요! 짝꿍을 기다려요."),
        grid),
      h("div.who-right",
        h("label.name-label", { for: "name-in" }, "내 이름"),
        nameIn, go,
        h("button.link-btn", { type: "button", onclick: () => teamPick() }, "팀 다시 고르기"))));
    check();
    if (!refresh) say("나를 나타낼 동물을 고르고, 이름을 써 주세요.");
  }

  function onTeam(t, st) {
    const prevTeam = team, prevCur = G ? clone(G.cur) : null, prevView = team ? currentView() : null;
    team = t; stages = st || stages;
    G = fixGame({ cur: t.cur, results: t.results, keys: t.keys, stars: t.stars });
    if (!prevTeam) {
      const me = t.members.find((m) => m.cid === Net.clientId()) || {};
      joinInfo = { team: t.n, name: me.name, animal: me.animal };
      if (t.ps) lastPS = { key: keyOf(t.cur), ps: t.ps };
      solvedKeys = new Set();
      return enterPhase();
    }
    if (t.ps && keyOf(t.cur) !== lastPS.key) lastPS = { key: keyOf(t.cur), ps: t.ps };
    const moved = prevCur && keyOf(prevCur) !== keyOf(t.cur);
    if (phase !== "play") return enterPhase();
    if (moved) {
      if (screen === "play") {
        // 칭찬 화면의 "다음 단계" 단추를 누를 수 있게 돼요(짝꿍이 먼저 풀었으면 칭찬 화면을 띄워요)
        if (praiseBox) { praiseBox.prev = prevCur; setPraiseReady(true); Sound.say(nextWord(prevCur) + " 단추를 눌러요.", { once: true }); }
        else { solvedKeys.add(keyOf(prevCur)); showPraise(1, null, prevCur, true); }
      } else if (screen === "intro" || screen === "factory") factory();
      else if (screen === "key" && G.keys >= total()) escape();
      return;
    }
    // 짝꿍이 들어오거나 나가서 역할이 바뀌면 다시 그려요
    const v = currentView();
    if (v !== prevView && (screen === "play" || screen === "intro")) { if (screen === "play") play(); else intro(); return; }
    if (screen === "wait") waitScreen();
    const hb = document.querySelector(".help-btn"); if (hb) hb.classList.toggle("on", !!t.help);
  }

  function onPhase(m) {
    const was = phase;
    phase = m.phase; endsAt = Date.now() + (m.remain || 0); stages = m.stages || stages; teamCh = !!m.ch;
    setFrozen(!!m.frozen);
    if (team && was !== phase) enterPhase();
  }
  function enterPhase() {
    if (phase === "lobby") waitScreen();
    else if (phase === "play") { if (G.keys >= total()) escape(); else factory(); }
    else endScreen();
  }

  function waitScreen() {
    clear("wait");
    main.append(h("div.center-card.panel",
      h("h2", h("span.team-chip", { style: { "--t": teamColor(team.n) } }, team.n + "팀"), "준비 완료!"),
      h("div.mates", team.members.map((m) => h("div.mate" + (m.online ? "" : ".off"), badge(m, ".lg"), h("b", who(m))))),
      team.members.length < 2 ? h("p", "짝꿍을 기다리고 있어요…") : null,
      Art.img("kobi", "mini-kobi bob"),
      h("p.lead", "선생님이 시작하면 시작해요"),
      soundBtn()));
    say("준비 완료! 선생님이 시작하면 시작해요.");
  }

  function endScreen() {
    clear("end");
    const esc = G.keys >= total();
    main.append(h("div.center-card.panel",
      h("h2", esc ? "탈출 성공!" : "오늘은 여기까지!"),
      Art.img("kobi", "mini-kobi"),
      rings(G.keys, ".big"),
      h("p.lead", esc ? "코비를 구해 줘서 고마워요!" : "다음 시간에 이어서 해요. 열쇠 조각은 잘 저장했어요."),
      h("div.stars.big", ic("star"), h("b", G.stars))));
    say(esc ? "탈출 성공! 코비를 구해 줘서 고마워요." : "오늘은 여기까지! 다음 시간에 이어서 해요.");
  }

  function setFrozen(v) {
    if (v === frozen) return;
    frozen = v;
    let o = document.getElementById("freeze");
    if (v) {
      if (!o) { o = h("div#freeze", h("div.freeze-card", h("div.freeze-ice", { html: Icon("snow") }), h("b", "얼음!"), h("p", "선생님을 봐요"))); document.body.append(o); }
      Sound.freeze(); Sound.say("얼음! 선생님을 봐요.", { once: true });
    } else if (o) o.remove();
  }

  function toast(text) {
    const t = h("div.toast", ic("hint"), h("span", text));
    document.body.append(t);
    Sound.say(text, { once: true });
    setTimeout(() => t.remove(), 3500);
  }

  function tickTimer() {
    if (!timerEl || mode !== "team") return;
    const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    timerEl.innerHTML = Icon("timer") + "<b>" + (phase === "play" ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : "--:--") + "</b>";
    timerEl.classList.toggle("low", phase === "play" && s <= 120);
  }
  setInterval(tickTimer, 1000);

  // ───────────── 시작 ─────────────
  function start() {
    if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
    Art.preload();
    const code = params.get("code");
    if (code && /^\d{4}$/.test(code)) { mode = "team"; connect(code); }
    else home();
  }

  return { start, get state() { return { mode, screen, G, team, phase, frozen }; } };
})();

App.start();
