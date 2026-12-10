// 로봇 코비의 탈출 공장 — 선생님(전자칠판) 화면
// 이 기기가 방장이에요. 팀 진행은 여기서 정하고, 이 기기에 저장해요(다음 시간에 이어서).
"use strict";

const Teacher = (() => {
  const $ = (s) => document.querySelector(s);
  const SAVE_KEY = "escape-factory-teacher";
  const TEAM_COLORS = ["#f08a2c", "#4f8fe8", "#8f78dc", "#4fae4f", "#e9554f", "#d99a12", "#dc5f9c", "#2fa6a2", "#8a6a4a", "#5a6aa8"];
  const teamColor = (n) => TEAM_COLORS[(n - 1) % TEAM_COLORS.length];
  const who = (m) => m.name || ANIMALS.name(m.animal);
  // 팀 카드: 동물 얼굴 + 이름을 같이 보여 줘요
  const whoEl = (m, off) => h("span.who" + (off ? ".off" : ""), h("span.ani-badge", { html: ANIMALS.svg(m.animal) }), h("b", who(m)));
  const ic = (name) => h("span.i", { html: Icon(name) });
  const setBtn = (el, icon, label) => { el.innerHTML = Icon(icon) + '<span class="lbl">' + label + "</span>"; };
  const keyOf = (cur) => cur.lock + "-" + cur.stage;

  let settings = { teams: 6, stages: 1, minutes: 25, challenge: false };  // challenge: 기본 방 4개 뒤에 도전 방 4개(2층 비밀 금고)까지
  let teams = [];
  let code = "";
  let phase = "setup";          // setup → lobby → play → end
  let frozen = false;
  let remainMs = 0, runningSince = 0;  // 남은 시간: play 중이면 runningSince부터 줄어요
  let hintMode = false;
  const celebrateQueue = [];

  const blank = () => ({ stage: 0, time: 0, hints: 0, stars: 0 });
  const total = () => (settings.challenge ? 8 : 4);
  const fixResults = (r) => { r = r || []; while (r.length < 8) r.push(blank()); return r; };
  const freshTeam = (n) => ({ n, members: [], cur: { lock: 0, stage: 0 }, results: fixResults([]), keys: 0, stars: 0, ps: null, help: false, lockStart: 0, escapedAt: 0, prev: "" });
  const remain = () => Math.max(0, remainMs - (runningSince ? Date.now() - runningSince : 0));

  // ───────────── 저장 / 불러오기 ─────────────
  function save() {
    if (phase === "setup") return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        savedAt: Date.now(), settings, code,
        teams: teams.map((t) => ({ n: t.n, cur: t.cur, results: liveResults(t), keys: t.keys, stars: t.stars, escapedAt: t.escapedAt, prev: t.members.length ? t.members.map(who).join(", ") : t.prev }))
      }));
    } catch (e) {}
  }
  function loadSaved() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
  // 지금 하고 있는 자물쇠의 시간까지 더한 결과
  function liveResults(t) {
    const r = JSON.parse(JSON.stringify(t.results));
    if (t.lockStart && t.cur.lock < 8) r[t.cur.lock].time += Date.now() - t.lockStart;
    return r;
  }
  function stopClocks() { const now = Date.now(); teams.forEach((t) => { if (t.lockStart && t.cur.lock < 8) t.results[t.cur.lock].time += now - t.lockStart; t.lockStart = 0; }); }
  function startClocks() { const now = Date.now(); teams.forEach((t) => { if (t.cur.lock < total() && !t.lockStart) t.lockStart = now; }); }

  // ───────────── 처음 설정 ─────────────
  function setupScreen() {
    const saved = loadSaved();
    // unit이 함수면 글자를 그 함수로 만들어요
    const opt = (name, values, unit) => h("div.opt",
      h("b", { teams: "팀 수", stages: "자물쇠마다 단계", minutes: "시간", challenge: "문제" }[name]),
      h("div.opt-row", values.map((v) => h("button.chip" + (settings[name] === v ? ".on" : ""), { type: "button", onclick: (e) => {
        settings[name] = v; e.target.parentNode.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === e.target)); Sound.tap();
      } }, typeof unit === "function" ? unit(v) : v + unit))));
    const box = $("#setup");
    box.innerHTML = "";
    box.append(h("div.setup-card.panel",
      h("div.setup-head", Art.img("kobi", "setup-kobi"), h("div", h("h1", "로봇 코비의 탈출 공장"), h("p", "선생님 화면(전자칠판)"))),
      opt("teams", [2, 3, 4, 5, 6, 7, 8, 9, 10], "팀"),
      opt("stages", [1, 2, 3], "단계"),
      opt("minutes", [15, 20, 25, 30], "분"),
      opt("challenge", [false, true], (v) => (v ? "도전까지(방 8개)" : "기본만(방 4개)")),
      h("p.setup-note", "학생 태블릿 2대가 한 팀이에요. 처음에는 1단계, 기본만으로 충분해요. 쉬워하면 단계를 늘리거나 도전까지(2층 비밀 금고) 골라 주세요."),
      h("div.setup-btns",
        h("button.mbtn.big.go", { type: "button", onclick: () => { Sound.unlock(); newRoom(null); } }, ic("factory"), h("span.lbl", "새로 시작(방 만들기)")),
        saved && saved.teams ? h("button.mbtn.big.plain.resume", { type: "button", onclick: () => { Sound.unlock(); newRoom(saved); } },
          ic("reset"), h("span.lbl", "지난 시간 이어서 하기", h("small", new Date(saved.savedAt).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }) + "에 저장 / " + (saved.teams.filter((t) => t.keys || t.cur.stage).map((t) => t.n + "팀 열쇠 " + t.keys + "개").join(", ") || "아직 연 자물쇠 없음")))) : null),
      h("a.link-btn", { href: "index.html" + (Net.local ? "?net=local" : "") }, "학생 화면으로")
    ));
  }

  function newRoom(saved) {
    if (saved) {
      settings = Object.assign({}, settings, saved.settings);
      teams = saved.teams.map((s) => Object.assign(freshTeam(s.n), { cur: s.cur, results: fixResults(s.results), keys: s.keys, stars: s.stars, escapedAt: s.escapedAt || 0, prev: s.prev || "" }));
      while (teams.length < settings.teams) teams.push(freshTeam(teams.length + 1));
    } else {
      teams = Array.from({ length: settings.teams }, (_, i) => freshTeam(i + 1));
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    }
    remainMs = settings.minutes * 60000; runningSince = 0; frozen = false;
    phase = "lobby";
    $("#setup").hidden = true; $("#board").hidden = false;
    $("#code-big").textContent = "····";
    const want = saved && saved.code ? saved.code : Net.newCode();
    Net.host(want, {
      onReady(c) { code = c; showCode(); save(); },
      onError(type) { $("#net-msg").textContent = type === "nolib" ? "연결 도구를 못 불러왔어요. 인터넷을 확인해 주세요." : "연결에 문제가 있어요(" + type + "). 새로 고침 해 보세요. 학생은 혼자 모드로 할 수 있어요."; },
      onMessage, onLeave
    });
    render();
    setInterval(tick, 500);
  }

  function studentURL() {
    const u = new URL("index.html", location.href);
    u.search = "?code=" + code + (Net.local ? "&net=local" : "");
    return u.href;
  }
  function showCode() {
    $("#code-big").textContent = code;
    $("#code-small").textContent = code;
    $("#addr").textContent = studentURL().replace(/^https?:\/\//, "");
    const box = $("#qr"); box.innerHTML = "";
    try { new QRCode(box, { text: studentURL(), width: 300, height: 300, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { box.textContent = "QR을 만들 수 없어요"; }
  }

  // ───────────── 학생 소식 ─────────────
  const teamOf = (cid) => teams.find((t) => t.members.some((m) => m.cid === cid));
  const lobbyMsg = () => ({ t: "lobby", stages: settings.stages, ch: settings.challenge, teams: teams.map((t) => ({ n: t.n, members: t.members.map((m) => ({ animal: m.animal, name: m.name })), prev: t.members.length ? "" : t.prev })) });
  const phaseMsg = () => ({ t: "phase", phase: phase === "end" ? "end" : phase, remain: remain(), frozen, stages: settings.stages, ch: settings.challenge });
  function teamMsg(t) {
    return { t: "team", stages: settings.stages, ch: settings.challenge, team: { n: t.n, members: t.members.map((m) => ({ cid: m.cid, name: m.name, animal: m.animal, online: Net.isOnline(m.cid) })), cur: t.cur, results: t.results, keys: t.keys, stars: t.stars, ps: t.ps, help: t.help } };
  }
  function sendTeam(t) { const m = teamMsg(t); t.members.forEach((x) => Net.sendTo(x.cid, m)); }
  function toMates(t, cid, m) { t.members.forEach((x) => { if (x.cid !== cid) Net.sendTo(x.cid, m); }); }
  function broadcastPhase() { Net.broadcast(phaseMsg()); }

  function onMessage(cid, m) {
    const t = teamOf(cid);
    if (m.t === "hello") {
      Net.sendTo(cid, lobbyMsg());
      if (t) { Net.sendTo(cid, phaseMsg()); sendTeam(t); render(); }
      return;
    }
    if (m.t === "join") {
      const n = +m.team, nt = teams.find((x) => x.n === n);
      if (!nt) return;
      if (t && t !== nt) { t.members = t.members.filter((x) => x.cid !== cid); sendTeam(t); }
      let mem = nt.members.find((x) => x.cid === cid);
      if (!mem) {
        if (nt.members.length >= 2) { Net.sendTo(cid, { t: "full" }); return; }
        mem = { cid };
        nt.members.push(mem);
      }
      mem.name = String(m.name || "").slice(0, 6);
      mem.animal = ANIMALS.list.some((a) => a.id === m.animal) ? m.animal : "dog";
      if (phase === "play" && !nt.lockStart && nt.cur.lock < total()) nt.lockStart = Date.now();
      Net.sendTo(cid, phaseMsg());
      sendTeam(nt);
      Net.broadcast(lobbyMsg());
      render(); save();
      return;
    }
    if (!t) return;
    if (m.t === "ps") { if (m.key === keyOf(t.cur)) { t.ps = m.ps; toMates(t, cid, m); } }
    else if (m.t === "act") { if (m.key === keyOf(t.cur)) toMates(t, cid, m); }
    else if (m.t === "solved") solved(t, m.key, Math.max(1, Math.min(2, +m.stars || 1)));
    else if (m.t === "help") { t.help = !t.help; if (t.help) Sound.bell(); sendTeam(t); render(); }
  }
  function onLeave(cid) {
    const t = teamOf(cid);
    if (t) { sendTeam(t); render(); }
  }

  function solved(t, key, stars) {
    if (phase !== "play" || key !== keyOf(t.cur) || t.cur.lock >= total()) return;
    const lk = t.cur.lock, r = t.results[lk];
    r.stage = t.cur.stage + 1; r.stars += stars; t.stars += stars;
    if (t.cur.stage + 1 >= settings.stages) {
      if (t.lockStart) r.time += Date.now() - t.lockStart;
      t.lockStart = Date.now();
      t.keys++;
      t.cur = { lock: lk + 1, stage: 0 };
      if (t.keys >= total()) { t.escapedAt = Date.now(); t.lockStart = 0; celebrate(t); }
      else Sound.ok();
    } else t.cur = { lock: lk, stage: t.cur.stage + 1 };
    t.ps = null;
    sendTeam(t);
    render(); save();
  }

  // ───────────── 버튼 ─────────────
  function startGame() {
    if (phase === "play") return;
    phase = "play"; frozen = false;
    if (remain() <= 0) remainMs = 5 * 60000;
    runningSince = Date.now();
    startClocks();
    broadcastPhase();
    teams.forEach(sendTeam);
    $("#lobby-panel").hidden = true;
    Sound.fanfare();
    Sound.say("탈출 시작! 짝꿍과 함께 코비를 구해 줘요!");
    render(); save();
  }
  function toggleFreeze() {
    if (phase !== "play") return;
    frozen = !frozen;
    Sound.freeze();
    broadcastPhase(); render();
  }
  function addTime() {
    remainMs += 5 * 60000;
    if (phase === "end") { phase = "play"; runningSince = Date.now(); startClocks(); teams.forEach(sendTeam); $("#results").hidden = true; }
    broadcastPhase(); render(); save();
    Sound.say("5분 더!", { once: true });
  }
  function endGame(byTime) {
    if (phase !== "play" && phase !== "lobby") return;
    remainMs = remain(); runningSince = 0;
    stopClocks();
    phase = "end"; frozen = false;
    broadcastPhase();
    save();
    render();
    showResults();
    Sound.bell();
    Sound.say(byTime ? "시간이 다 됐어요. 다음 시간에 이어서 해요!" : "오늘은 여기까지! 다음 시간에 이어서 해요.", { once: true });
  }
  function sendHint(t) {
    if (!t.members.length || t.cur.lock >= total()) return;
    t.results[t.cur.lock].hints++;
    t.help = false;
    toMates(t, null, { t: "hint", key: keyOf(t.cur) });
    sendTeam(t);
    hintMode = false;
    Sound.bell();
    render(); save();
  }

  // ───────────── 그리기 ─────────────
  function render() {
    if (phase === "setup") return;
    // 버튼 상태
    $("#btn-start").disabled = phase === "play";
    setBtn($("#btn-start"), "play", phase === "end" ? "다시 시작" : "시작");
    $("#btn-freeze").classList.toggle("on", frozen);
    setBtn($("#btn-freeze"), "snow", frozen ? "얼음 풀기" : "얼음");
    $("#btn-hint").classList.toggle("on", hintMode);
    document.body.classList.toggle("hint-mode", hintMode);
    $("#freeze-banner").hidden = !frozen;
    $("#phase-label").textContent = { lobby: "준비 중", play: frozen ? "얼음!" : "탈출 중", end: "끝(저장됨)" }[phase];

    // 공장 그림 위 팀 표시
    const fac = $("#factory-map");
    fac.querySelectorAll(".tok,.room-tag").forEach((e) => e.remove());
    LOCKS.forEach((L) => fac.append(h("div.room-tag", { style: { left: L.spot.x + "%", top: L.spot.y + "%", "--c": L.color } }, ic(L.icon), h("span", L.short))));
    const active = teams.filter((t) => t.members.length || t.keys || t.cur.stage);
    const byPlace = {};
    active.forEach((t) => {
      // 도전 방(2층)에 있는 팀은 같은 방 자리에 수정 테두리 동그라미로 보여 줘요
      const place = t.cur.lock >= total() ? "exit" : t.cur.lock;
      const i = (byPlace[place] = (byPlace[place] || 0) + 1) - 1;
      const spot = place === "exit" ? EXIT_SPOT : LOCKS[place % 4].spot;
      const off = place !== "exit" && place >= 4 ? 7 : 0;
      const tok = h("div.tok" + (place === "exit" ? ".escaped" : place >= 4 ? ".ch" : ""), { style: { left: spot.x + ((i % 3) - 1) * 5.5 + "%", top: spot.y - 14 + off + Math.floor(i / 3) * (off ? 10 : -10) + "%", background: teamColor(t.n) } }, t.n);
      fac.append(tok);
    });

    // 팀 카드
    const grid = $("#teams");
    grid.innerHTML = "";
    const shown = phase === "lobby" ? teams : active.length ? active : teams;
    shown.forEach((t) => {
      const online = t.members.filter((m) => Net.isOnline(m.cid)).length;
      const here = t.cur.lock >= total() ? h("span.here", ic("unlock"), "탈출!") : h("span.here" + (t.cur.lock >= 4 ? ".ch" : ""), ic(lockOf(t.cur.lock).icon), (t.cur.lock >= 4 ? "도전 " : "") + lockOf(t.cur.lock).short + (settings.stages > 1 ? " " + (t.cur.stage + 1) + "/" + settings.stages + "단계" : ""));
      const card = h("div.tcard" + (t.help ? ".help" : "") + (t.keys >= total() ? ".escaped" : "") + (t.members.length ? "" : ".empty"), { style: { "--c": teamColor(t.n) }, onclick: () => { if (hintMode) sendHint(t); } },
        h("div.tcard-head", h("b.tnum", t.n + "팀"), h("div.rings", keyRing(Math.min(t.keys, 4), ".sm"), settings.challenge ? keyRing(Math.max(0, t.keys - 4), ".sm", "key2") : null)),
        h("div.tmem", t.members.length ? t.members.map((m) => whoEl(m, !Net.isOnline(m.cid))) : h("small.tprev", t.prev ? "지난번: " + t.prev : "기다리는 중")),
        h("div.tinfo", here, h("span.tstars", ic("star"), t.stars)),
        t.help ? h("div.help-flag", ic("help"), "도와주세요!") : null,
        t.members.length && t.keys < total() && phase === "play" ? h("button.mini-hint", { type: "button", title: "이 팀에 힌트", "aria-label": t.n + "팀에 힌트", onclick: (e) => { e.stopPropagation(); sendHint(t); }, html: Icon("hint") }) : null,
        online < t.members.length ? h("small.warn", "연결 끊김 " + (t.members.length - online) + "명") : null);
      grid.append(card);
    });
    $("#hint-tip").hidden = !hintMode;
    tick();
  }

  function tick() {
    if (phase === "setup") return;
    const ms = remain(), s = Math.ceil(ms / 1000);
    $("#timer").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    $("#timer").classList.toggle("low", phase === "play" && s <= 120);
    if (phase === "play" && ms <= 0) endGame(true);
    // 시간이 흐르는 동안 학생 시계도 가끔 맞춰 줘요
    if (phase === "play" && Date.now() - (tick.last || 0) > 15000) { tick.last = Date.now(); broadcastPhase(); }
  }

  // ───────────── 축하 ─────────────
  function celebrate(t) {
    celebrateQueue.push(t);
    if (celebrateQueue.length === 1) nextCelebrate();
  }
  function nextCelebrate() {
    const t = celebrateQueue[0];
    if (!t) return;
    const o = $("#celebrate");
    o.innerHTML = "";
    o.append(h("div.cele-card", { style: { "--c": teamColor(t.n) } },
      h("div.cele-door", { html: Icon("door") }), Art.img("kobi", "cele-kobi"),
      h("h1", t.n + "팀 탈출 성공!"),
      h("div.cele-mem", t.members.map((m) => whoEl(m))),
      h("div.cele-stars", ic("star"), t.stars)));
    o.hidden = false;
    Sound.fanfare();
    confetti(200); setTimeout(() => confetti(160), 1400);
    Sound.say(t.n + "팀 탈출 성공! 축하해요!", { once: true });
    setTimeout(() => { o.hidden = true; celebrateQueue.shift(); nextCelebrate(); }, 6000);
  }

  // ───────────── 결과표 ─────────────
  const fmt = (ms) => { const s = Math.round(ms / 1000); return s ? Math.floor(s / 60) + "분 " + String(s % 60).padStart(2, "0") + "초" : "-"; };
  function showResults() {
    const box = $("#results-table");
    box.innerHTML = "";
    const rows = teams.filter((t) => t.members.length || t.keys || t.cur.stage || t.prev);
    const table = h("table.res" + (settings.challenge ? ".res8" : ""),
      h("thead", h("tr", h("th", "팀"), h("th", "이름"), Array.from({ length: total() }, (_, i) => h("th" + (i >= 4 ? ".ch" : ""), h("span.th-lock", ic(lockOf(i).icon), settings.challenge ? (i >= 4 ? "도전 " : "") + lockOf(i).short : lockOf(i).name))), h("th", "열쇠"), h("th", "별"))),
      h("tbody", rows.map((t) => {
        const r = liveResults(t);
        return h("tr" + (t.keys >= total() ? ".esc" : ""),
          h("td", h("b", t.n + "팀")),
          h("td", t.members.length ? h("div.res-mem", t.members.map((m) => whoEl(m))) : t.prev),
          r.slice(0, total()).map((x) => h("td", h("div", x.stage + "/" + settings.stages + "단계"), h("small", fmt(x.time) + ", 힌트 " + x.hints + "번"))),
          h("td", Math.min(t.keys, total()) + "/" + total() + (t.keys >= total() ? " 탈출" : "")),
          h("td", t.stars));
      })));
    box.append(h("p.res-date", new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }) + " / " + (settings.challenge ? "기본+도전 방 8개" : "기본 방 4개") + " / 자물쇠마다 " + settings.stages + "단계 / " + settings.minutes + "분"),
      rows.length ? table : h("p", "아직 들어온 팀이 없어요."),
      h("p.res-note", "칸마다 연 단계 수, 걸린 시간, 받은 힌트 수예요. 진행은 이 기기에 저장돼서 다음 시간에 \"지난 시간 이어서 하기\"로 계속할 수 있어요."));
    $("#results").hidden = false;
  }

  // ───────────── 시작 ─────────────
  function start() {
    if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
    Art.bg($("#factory-map"), "factory");
    document.querySelectorAll("[data-icon]").forEach((b) => setBtn(b, b.dataset.icon, b.textContent.trim()));
    $("#btn-start").onclick = () => { Sound.unlock(); startGame(); };
    $("#btn-freeze").onclick = toggleFreeze;
    $("#btn-hint").onclick = () => { hintMode = !hintMode; Sound.tap(); render(); };
    $("#btn-time").onclick = addTime;
    $("#btn-end").onclick = () => { if (confirm("모두 끝낼까요? 진행은 저장돼서 다음 시간에 이어서 할 수 있어요.")) endGame(false); };
    $("#btn-results").onclick = showResults;
    $("#btn-code").onclick = () => { $("#lobby-panel").hidden = !$("#lobby-panel").hidden; };
    $("#lobby-close").onclick = () => { $("#lobby-panel").hidden = true; };
    $("#res-close").onclick = () => { $("#results").hidden = true; };
    $("#res-print").onclick = () => window.print();
    $("#res-new").onclick = () => { if (confirm("새로 시작할까요? 저장된 진행이 지워져요.")) { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); } };
    addEventListener("beforeunload", () => { if (phase === "play") { stopClocks(); save(); } });
    setupScreen();
  }
  return { start, get state() { return { phase, code, teams, frozen, remain: remain() }; } };
})();

Teacher.start();
