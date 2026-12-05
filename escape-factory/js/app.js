// 로봇 코비의 탈출 공장 — 학생 화면 (혼자 모드 / 함께 모드)
"use strict";

const App = (() => {
  const main = document.getElementById("main");
  const SOLO_KEY = "escape-factory-solo";
  const TEAM_KEY = "escape-factory-team";
  const ANIMALS = [
    { e: "🐶", n: "강아지" }, { e: "🐱", n: "고양이" }, { e: "🐰", n: "토끼" }, { e: "🐻", n: "곰" }, { e: "🐼", n: "판다" },
    { e: "🦊", n: "여우" }, { e: "🐯", n: "호랑이" }, { e: "🐸", n: "개구리" }, { e: "🐵", n: "원숭이" }, { e: "🐧", n: "펭귄" }
  ];
  const PRAISE = ["참 잘했어요!", "최고예요!", "멋져요!", "대단해요!", "훌륭해요!", "짝짝짝! 잘했어요!"];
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
  let praiseUntil = 0, playT0 = 0;
  // 함께 모드
  let team = null, phase = "lobby", frozen = false, endsAt = 0, lobby = null, joinInfo = null, timerEl = null, transitionTimer = null;

  const freshGame = () => ({ cur: { lock: 0, stage: 0 }, results: LOCKS.map(() => ({ stage: 0, time: 0, hints: 0, stars: 0 })), keys: 0, stars: 0 });
  const keyOf = (cur) => cur.lock + "-" + cur.stage;
  const who = (m) => m ? (m.name || ANIMALS.find((a) => a.e === m.animal)?.n || "친구") : "친구";
  const whoFull = (m) => m ? m.animal + " " + who(m) : "";

  // ───────────── 화면 틀 ─────────────
  function clear(name) {
    if (puzzle) { puzzle.destroy(); puzzle = null; }
    if (playT0 && mode === "solo" && G && G.cur.lock < 4) { G.results[G.cur.lock].time += Date.now() - playT0; saveSolo(); }
    playT0 = 0;
    puzzleKey = null; bubble = null; timerEl = null;
    Picker.clear();
    main.innerHTML = "";
    screen = name;
    main.className = "screen-" + name;
  }
  function bigBtn(label, onclick, cls) { return h("button.big-btn" + (cls || ""), { type: "button", onclick: (e) => { Sound.unlock(); Sound.tap(); onclick(e); } }, label); }
  const soundBtn = () => h("button.icon-btn", { type: "button", title: "다시 듣기", onclick: () => { Sound.unlock(); Sound.again(); } }, "🔊");

  function keysEl(n) {
    return h("div.keys", { title: "열쇠 조각 " + n + "/4" }, [0, 1, 2, 3].map((i) => h("span.kp" + (i < n ? ".on" : ""), Art.img("key"))));
  }
  function topbar(extra) {
    const left = mode === "solo"
      ? h("button.icon-btn", { type: "button", title: "처음 화면", onclick: () => { Sound.tap(); home(); } }, "🏠")
      : h("div.team-chip", { style: { background: teamColor(team.n) } }, team.n + "팀");
    const right = [];
    if (mode === "team") {
      timerEl = h("div.timer");
      right.push(timerEl);
      right.push(h("button.icon-btn.help-btn" + (team.help ? ".on" : ""), { type: "button", title: "선생님 부르기", onclick: () => { Sound.tap(); Net.send({ t: "help" }); } }, "🙋"));
    }
    right.push(soundBtn());
    const bar = h("header.topbar", left, extra || h("div.grow"), h("div.stars", "⭐ " + G.stars), keysEl(G.keys), right);
    tickTimer();
    return bar;
  }
  const TEAM_COLORS = ["#e76f51", "#2a9d8f", "#8e5bd1", "#e9a400", "#3a86ff", "#ff6fa8", "#43aa5b", "#8d5a2b", "#264653", "#d62828"];
  const teamColor = (n) => TEAM_COLORS[(n - 1) % TEAM_COLORS.length];

  function say(text, quick) { if (bubble) bubble.textContent = text; Sound.say(text, { once: !!quick }); }

  // ───────────── 처음 화면 ─────────────
  function home() {
    mode = null;
    clear("home");
    main.append(h("div.home",
      h("div.home-art", Art.img("kobi", "home-kobi")),
      h("h1.title", "로봇 코비의", h("br"), "탈출 공장"),
      h("p.lead", "고장 난 장난감 공장에 갇힌 코비를 구해 줘요!"),
      h("div.home-btns",
        bigBtn(h("span", "🙋", h("b", "혼자 하기")), soloMenu, ".solo"),
        bigBtn(h("span", "👫", h("b", "짝꿍과 함께")), () => codeScreen(), ".team")),
      h("a.teacher-link", { href: "teacher.html" + keep }, "🧑‍🏫 선생님 화면(전자칠판)"),
      soundBtn()
    ));
    Sound.say("로봇 코비가 고장 난 공장에 갇혔어요. 혼자 할지, 짝꿍과 함께 할지 골라요.");
  }

  // ═════════════ 혼자 모드 ═════════════
  function loadSolo() { try { return JSON.parse(localStorage.getItem(SOLO_KEY)); } catch (e) { return null; } }
  function saveSolo() { if (mode !== "solo") return; try { localStorage.setItem(SOLO_KEY, JSON.stringify({ G, ps: lastPS })); } catch (e) {} }

  function soloMenu() {
    const saved = loadSolo();
    const startNew = () => { mode = "solo"; stages = 3; G = freshGame(); lastPS = { key: null, ps: null }; solvedKeys = new Set(); saveSolo(); factory(); };
    if (!saved || !saved.G || saved.G.keys >= 4 || (saved.G.cur.lock === 0 && saved.G.cur.stage === 0)) return startNew();
    clear("menu");
    main.append(h("div.center-card",
      Art.img("kobi", "mini-kobi"),
      h("h2", "지난번에 하던 게 있어요"),
      keysEl(saved.G.keys),
      bigBtn("▶ 이어서 하기", () => { mode = "solo"; stages = 3; G = saved.G; lastPS = saved.ps || { key: null, ps: null }; solvedKeys = new Set(); factory(); }, ".go"),
      bigBtn("↺ 처음부터", startNew, ".plain"),
      h("button.link-btn", { type: "button", onclick: home }, "← 뒤로")));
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
    if (G.keys >= 4) return escape();
    clear("factory");
    const next = G.cur.lock;
    const fac = h("div.factory");
    Art.bg(fac, "factory");
    LOCKS.forEach((L, i) => {
      const state = i < next ? "open" : i === next ? "next" : "locked";
      const door = h("button.door." + state, { type: "button", style: { left: L.spot.x + "%", top: L.spot.y + "%", "--c": L.color }, onclick: () => {
        Sound.unlock();
        if (state === "next") { Sound.pick(); intro(); }
        else if (state === "open") { Sound.tap(); say(L.name + "는 벌써 열었어요!"); }
        else { Sound.soft(); say("반짝이는 문부터 열어요."); }
      } }, h("span.door-icon", state === "open" ? "✅" : state === "next" ? L.icon : "🔒"), h("span.door-name", L.name));
      fac.append(door);
    });
    fac.append(h("div.exit-door", { style: { left: EXIT_SPOT.x + "%", top: EXIT_SPOT.y + "%" } }, h("span", "🚪"), h("small", "탈출문 " + G.keys + "/4")));
    const kobi = Art.img("kobi", "fac-kobi");
    const pos = LOCKS[Math.min(next, 3)].spot;
    kobi.style.left = pos.x + "%"; kobi.style.top = (pos.y - 16) + "%";
    fac.append(kobi);
    main.append(topbar(h("div.bar-title", "🏭 장난감 공장")), h("div.fac-wrap", fac));
    say(G.keys === 0 && G.cur.stage === 0
      ? "자물쇠 4개를 열면 공장 문이 열려요. 반짝이는 " + LOCKS[next].name + " 문을 눌러요."
      : "열쇠 조각 " + G.keys + "개를 모았어요. 반짝이는 " + LOCKS[next].name + " 문을 눌러요.");
  }

  // ───────────── 자물쇠 시작 (역할 알려 주기) ─────────────
  function intro() {
    clear("intro");
    const lk = G.cur.lock, L = LOCKS[lk];
    const room = h("div.room-bg"); Art.bg(room, L.room);
    const card = h("div.intro-card", { style: { "--c": L.color } },
      h("div.intro-icon", L.icon),
      h("h2", L.name),
      h("div.concept", "코딩 생각: " + L.concept),
      h("p.intro-text", L.intro),
      stages > 1 ? h("p.stage-info", stages + "단계까지 있어요" + (G.cur.stage ? " · 지금 " + (G.cur.stage + 1) + "단계" : "")) : null);
    let speech = L.name + "예요. " + L.intro;
    if (mode === "team") {
      const v = currentView();
      if (v === "both") {
        card.append(h("div.role-big.both", "오늘은 혼자서 보고 만들어요"));
      } else {
        const d = team.members[lk % 2], b = team.members[(lk + 1) % 2];
        card.append(
          h("div.role-big", "이번엔 ", h("b", whoFull(d)), "가 설계자!"),
          h("div.roles",
            h("div.role" + (v === "designer" ? ".me" : ""), h("b", "🗺️ 설계자"), h("span", whoFull(d)), h("small", "그림을 보고 말로 알려 줘요")),
            h("div.role" + (v === "builder" ? ".me" : ""), h("b", "🔧 조립자"), h("span", whoFull(b)), h("small", "듣고 카드를 놓아요"))),
          h("p.you-are", "너는 " + (v === "designer" ? "🗺️ 설계자" : "🔧 조립자") + "야!"));
        speech = "이번엔 " + who(d) + "가 설계자! " + who(b) + "는 조립자! " + L.intro;
      }
    }
    card.append(bigBtn("시작! ▶", play, ".go"));
    main.append(topbar(h("div.bar-title", L.icon + " " + L.name)), h("div.intro-wrap", room, card));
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
    if (G.keys >= 4 || G.cur.lock >= 4) return factory();
    clear("play");
    const lk = G.cur.lock, st = G.cur.stage, L = LOCKS[lk], lv = LEVELS[L.id][st];
    const key = keyOf(G.cur), view = currentView();
    const dots = h("div.stage-dots", Array.from({ length: stages }, (_, i) => h("i" + (i < st ? ".done" : i === st ? ".now" : ""))));
    const title = h("div.bar-title", L.icon + " " + L.name, dots);
    const extra = [];
    if (mode === "solo") extra.push(h("button.icon-btn.hint-btn", { type: "button", title: "힌트", onclick: () => { Sound.tap(); if (puzzle) { G.results[lk].hints++; saveSolo(); puzzle.hint(); } } }, "💡"));
    const bar = topbar(title);
    extra.forEach((e) => bar.insertBefore(e, bar.lastChild));
    bubble = h("div.bubble-text");
    const role = view === "designer" ? h("div.role-tag.designer", "🗺️ 설계자") : view === "builder" ? h("div.role-tag.builder", "🔧 조립자") : null;
    const room = h("div.play-wrap"); Art.bg(room, L.room);
    const root = h("div.pz-root");
    room.append(h("div.bubble", Art.img("kobi", "bubble-kobi"), bubble, role), root);
    main.append(bar, room);
    puzzleKey = key;
    playT0 = Date.now();
    const ps = lastPS.key === key ? clone(lastPS.ps) : null;
    const ctx = {
      lv, view, ps,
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
    praise(stars, msg);
    if (mode === "solo") {
      const prev = clone(G.cur);
      G.results[prev.lock].time += Date.now() - playT0; playT0 = 0;
      applySolved(G, stars, stages);
      lastPS = { key: null, ps: null };
      saveSolo();
      setTimeout(() => afterSolve(prev), 2000);
    } else {
      Net.send({ t: "solved", key, stars });
    }
  }
  function afterSolve(prev) {
    if (mode === "solo" && screen !== "play") return;
    if (G.cur.lock !== prev.lock) keyScreen(prev.lock); else play();
  }

  // 크게 칭찬하기
  function praise(stars, msg) {
    Sound.win();
    praiseUntil = Date.now() + 1800;
    const p = h("div.praise", h("div.praise-card",
      h("div.praise-stars", "⭐".repeat(stars)),
      h("div.praise-word", PRAISE[Math.floor(Math.random() * PRAISE.length)]),
      msg ? h("div.praise-msg", msg) : null));
    document.body.append(p);
    confetti(70);
    Sound.say((msg ? msg + " " : "") + p.querySelector(".praise-word").textContent, { once: true });
    setTimeout(() => p.remove(), 2000);
  }

  // ───────────── 열쇠 조각 ─────────────
  function keyScreen(lock) {
    clear("key");
    const L = LOCKS[lock];
    const pieces = h("div.key-pieces", [0, 1, 2, 3].map((i) => {
      const q = h("div.piece.q" + i + (i < G.keys ? ".on" : "") + (i === G.keys - 1 ? ".new" : ""));
      q.append(Art.img("key"));
      return q;
    }));
    main.append(topbar(h("div.bar-title", "🔑 열쇠 조각")), h("div.center-card.key-card",
      h("h2", L.name + "를 열었어요!"),
      pieces,
      h("p.big-count", "열쇠 조각 " + G.keys + " / 4"),
      G.keys >= 4 ? bigBtn("🚪 공장 문 열기!", escape, ".go") : bigBtn("🏭 공장으로 ▶", factory, ".go")));
    Sound.fanfare();
    confetti(50);
    say(G.keys >= 4 ? "열쇠 조각 4개를 다 모았어요! 공장 문을 열어요!" : "열쇠 조각을 얻었어요! 지금까지 " + G.keys + "개예요.");
  }

  // ───────────── 탈출! ─────────────
  function escape() {
    clear("escape");
    const fac = h("div.factory.escape-fac");
    Art.bg(fac, "factory");
    const kobi = Art.img("kobi", "escape-kobi");
    fac.append(h("div.exit-door.opened", { style: { left: EXIT_SPOT.x + "%", top: EXIT_SPOT.y + "%" } }, h("span", "🚪"), h("small", "열렸다!")), kobi);
    const btns = mode === "solo"
      ? [bigBtn("↺ 처음부터 다시", () => { localStorage.removeItem(SOLO_KEY); soloMenu(); }, ".go"), h("button.link-btn", { type: "button", onclick: home }, "🏠 처음 화면")]
      : [h("p.lead", "선생님 화면을 봐요! 🎉")];
    main.append(h("div.escape-wrap", fac, h("div.escape-card", h("h1", "🎉 탈출 성공!"), h("p.lead", "코비가 공장 밖으로 나왔어요! 고마워요!"), h("div.stars.big", "⭐ " + G.stars), btns)));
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
      if (k === "⌫") code = code.slice(0, -1);
      else if (code.length < 4) code += k;
      paint();
      if (code.length === 4) setTimeout(() => connect(code), 250);
    };
    const pad = h("div.keypad", ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0"].map((k) => h("button.key" + (k === "⌫" ? ".back" : ""), { type: "button", onclick: () => press(k) }, k)));
    main.append(h("div.center-card.code-card",
      h("h2", "🔢 입장 코드"),
      h("p", "선생님 화면의 숫자 4개를 눌러요"),
      err ? h("p.err", err) : null,
      digits, pad,
      h("div.row-btns", h("button.link-btn", { type: "button", onclick: home }, "← 뒤로"), h("button.link-btn", { type: "button", onclick: soloMenu }, "🙋 혼자 하기로"))));
    paint();
    say(err || "선생님 화면에 있는 숫자 4개를 눌러요.");
  }

  function connect(code) {
    clear("connecting");
    main.append(h("div.center-card", Art.img("kobi", "mini-kobi spin"), h("h2", "연결하는 중…"), h("p", "코드 " + code)));
    say("연결하고 있어요. 잠깐만 기다려요.", true);
    Net.connect(code, { onMessage, onStatus }, (err) => {
      if (err) codeScreen("연결이 안 돼요. 코드를 다시 보거나, 혼자 하기로 해요.");
      else { const info = loadTeamInfo(); info.code = code; localStorage.setItem(TEAM_KEY, JSON.stringify(info)); }
    });
  }

  function onStatus(s) {
    document.body.classList.toggle("net-lost", s === "lost");
    if (s === "ok" && joinInfo) Net.send({ t: "join", team: joinInfo.team, name: joinInfo.name, animal: joinInfo.animal });
  }

  function onMessage(m) {
    if (m.t === "lobby") {
      lobby = m;
      if (!team && !joinInfo && screen !== "team-pick" && screen !== "who") teamPick();
      else if (screen === "team-pick") teamPick();
      else if (screen === "who") whoScreen(joinInfo ? joinInfo.team : whoTeam, true);
    } else if (m.t === "team") onTeam(m.team, m.stages);
    else if (m.t === "full") { joinInfo = null; teamPick("그 팀은 벌써 두 명이에요. 다른 팀을 골라요."); }
    else if (m.t === "phase") onPhase(m);
    else if (m.t === "ps") { if (m.key === keyOf(G ? G.cur : { lock: -1, stage: 0 })) { lastPS = { key: m.key, ps: m.ps }; if (puzzle && puzzleKey === m.key) puzzle.recv(clone(m.ps)); } }
    else if (m.t === "act") { if (puzzle && puzzleKey === m.key) puzzle.onAct(m.a); }
    else if (m.t === "hint") { Sound.bell(); if (puzzle && puzzleKey === m.key) puzzle.hint(); else toast("💡 선생님이 힌트를 보냈어요!"); }
  }

  let whoTeam = 0;
  function teamPick(err) {
    clear("team-pick");
    const grid = h("div.team-grid", lobby.teams.map((t) => {
      const full = t.members.length >= 2;
      return h("button.team-btn" + (full ? ".full" : ""), { type: "button", style: { "--c": teamColor(t.n) }, onclick: () => { if (full) { Sound.soft(); say("그 팀은 벌써 두 명이에요."); return; } Sound.tap(); whoScreen(t.n); } },
        h("b", t.n + "팀"), h("span.team-mem", t.members.map((x) => x.animal).join(" ") || "　"), t.prev ? h("small", "지난번: " + t.prev) : null);
    }));
    main.append(h("div.center-card.wide", h("h2", "👫 우리 팀 번호를 눌러요"), err ? h("p.err", err) : null, grid));
    say(err || "우리 팀 번호를 눌러요.");
  }

  function whoScreen(n, refresh) {
    whoTeam = n;
    const prevName = refresh ? (document.getElementById("name-in") || {}).value : loadTeamInfo().name;
    clear("who");
    const t = lobby.teams.find((x) => x.n === n) || { members: [] };
    const taken = t.members.map((x) => x.animal);
    let pickedA = null;
    const nameIn = h("input#name-in", { type: "text", maxlength: 6, placeholder: "이름 (안 써도 돼요)", autocomplete: "off" });
    nameIn.value = prevName || "";
    const go = bigBtn("들어가기 ▶", () => {
      if (!pickedA) { Sound.soft(); say("먼저 동물을 하나 골라요."); return; }
      joinInfo = { team: n, name: nameIn.value.trim().slice(0, 6), animal: pickedA };
      localStorage.setItem(TEAM_KEY, JSON.stringify(Object.assign(loadTeamInfo(), { name: joinInfo.name })));
      Net.send({ t: "join", team: n, name: joinInfo.name, animal: pickedA });
    }, ".go");
    go.disabled = true;
    const grid = h("div.animal-grid", ANIMALS.map((a) => {
      const b = h("button.animal" + (taken.includes(a.e) ? ".off" : ""), { type: "button", onclick: () => {
        if (taken.includes(a.e)) { Sound.soft(); say("짝꿍이 고른 동물이에요. 다른 동물을 골라요."); return; }
        pickedA = a.e; Sound.pick(); go.disabled = false;
        grid.querySelectorAll(".animal").forEach((x) => x.classList.toggle("on", x === b));
        say(a.n + "를 골랐어요. 들어가기를 눌러요.", true);
      } }, h("span", a.e), h("small", a.n));
      return b;
    }));
    main.append(h("div.center-card.wide",
      h("h2", h("span.team-chip", { style: { background: teamColor(n) } }, n + "팀"), " 나는 누구예요?"),
      t.members.length ? h("p", "짝꿍: " + t.members.map(whoFull).join(", ")) : h("p", "내가 처음 왔어요! 짝꿍을 기다려요."),
      grid, nameIn, go,
      h("button.link-btn", { type: "button", onclick: () => teamPick() }, "← 팀 다시 고르기")));
    if (!refresh) say("나를 나타낼 동물을 골라요.");
  }

  function onTeam(t, st) {
    const prevTeam = team, prevCur = G ? clone(G.cur) : null, prevView = team ? currentView() : null;
    team = t; stages = st || stages;
    G = { cur: t.cur, results: t.results, keys: t.keys, stars: t.stars };
    if (!prevTeam) {
      joinInfo = { team: t.n, name: (t.members.find((m) => m.cid === Net.clientId()) || {}).name, animal: (t.members.find((m) => m.cid === Net.clientId()) || {}).animal };
      if (t.ps) lastPS = { key: keyOf(t.cur), ps: t.ps };
      solvedKeys = new Set();
      return enterPhase();
    }
    if (t.ps && keyOf(t.cur) !== lastPS.key) lastPS = { key: keyOf(t.cur), ps: t.ps };
    const moved = prevCur && keyOf(prevCur) !== keyOf(t.cur);
    if (phase !== "play") return enterPhase();
    if (moved) {
      if (screen === "play") {
        if (!solvedKeys.has(keyOf(prevCur))) { solvedKeys.add(keyOf(prevCur)); praise(1); }
        clearTimeout(transitionTimer);
        transitionTimer = setTimeout(() => afterSolve(prevCur), Math.max(400, praiseUntil - Date.now() + 200));
      } else if (screen === "intro" || screen === "factory") factory();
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
    phase = m.phase; endsAt = Date.now() + (m.remain || 0); stages = m.stages || stages;
    setFrozen(!!m.frozen);
    if (team && was !== phase) enterPhase();
  }
  function enterPhase() {
    if (phase === "lobby") waitScreen();
    else if (phase === "play") { if (G.keys >= 4) escape(); else factory(); }
    else endScreen();
  }

  function waitScreen() {
    clear("wait");
    main.append(h("div.center-card",
      h("h2", h("span.team-chip", { style: { background: teamColor(team.n) } }, team.n + "팀"), " 준비 완료!"),
      h("div.mates", team.members.map((m) => h("div.mate" + (m.online ? "" : ".off"), h("span", m.animal), h("b", who(m))))),
      team.members.length < 2 ? h("p", "짝꿍을 기다리고 있어요…") : null,
      Art.img("kobi", "mini-kobi bob"),
      h("p.lead", "선생님이 시작하면 시작해요"),
      soundBtn()));
    say("준비 완료! 선생님이 시작하면 시작해요.");
  }

  function endScreen() {
    clear("end");
    const esc = G.keys >= 4;
    main.append(h("div.center-card",
      h("h2", esc ? "🎉 탈출 성공!" : "⏰ 오늘은 여기까지!"),
      Art.img("kobi", "mini-kobi"),
      keysEl(G.keys),
      h("p.lead", esc ? "코비를 구해 줘서 고마워요!" : "다음 시간에 이어서 해요. 열쇠 조각은 잘 저장했어요."),
      h("div.stars.big", "⭐ " + G.stars)));
    say(esc ? "탈출 성공! 코비를 구해 줘서 고마워요." : "오늘은 여기까지! 다음 시간에 이어서 해요.");
  }

  function setFrozen(v) {
    if (v === frozen) return;
    frozen = v;
    let o = document.getElementById("freeze");
    if (v) {
      if (!o) { o = h("div#freeze", h("div.freeze-card", h("div.freeze-ice", "❄️"), h("b", "얼음!"), h("p", "선생님을 봐요"))); document.body.append(o); }
      Sound.freeze(); Sound.say("얼음! 선생님을 봐요.", { once: true });
    } else if (o) o.remove();
  }

  function toast(text) {
    const t = h("div.toast", text);
    document.body.append(t);
    Sound.say(text.replace(/^\W+/, ""), { once: true });
    setTimeout(() => t.remove(), 3500);
  }

  function tickTimer() {
    if (!timerEl || mode !== "team") return;
    const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    timerEl.textContent = phase === "play" ? "⏰ " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : "⏰ --:--";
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
