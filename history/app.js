// 역사 탐험대 앱 동작
// 화면은 주소의 # 뒤 부분으로 정해요. 예) #/era/goryeo/quiz
(function () {
  "use strict";

  const CFG = window.APP_CONFIG || { name: "역사 탐험대", units: [] };
  const ERAS = (window.HISTORY ? window.HISTORY.eras : []).slice().sort((a, b) => a.no - b.no);
  const ART = window.ART;
  const $app = document.getElementById("app");
  const $title = document.getElementById("top-title");
  const $back = document.getElementById("top-back");
  const $sound = document.getElementById("sound-btn");
  const $modal = document.getElementById("modal");
  const $modalBody = document.getElementById("modal-body");

  // ───────── 도우미
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const eraById = (id) => ERAS.find((e) => e.id === id);
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
  const starHtml = (n) => `<span class="stars" aria-label="별 ${n}개">${"★".repeat(n)}<span class="off">${"★".repeat(3 - n)}</span></span>`;
  // 순서가 섞여도 정답 판정이 처음 순서와 같아지지 않게 섞어요
  const shuffleNotSame = (a) => { if (a.length < 2) return a.slice(); let r; do { r = shuffle(a); } while (r.every((x, i) => x === a[i])); return r; };

  // 모든 유물·인물·문항 목록
  const ARTI = {}, PEOPLE = {}, QUESTIONS = {};
  ERAS.forEach((era) => {
    (era.artifacts || []).forEach((a) => { ARTI[a.id] = Object.assign({ era: era.id }, a); });
    (era.people || []).forEach((p) => { PEOPLE[p.id] = Object.assign({ era: era.id }, p); });
    (era.quiz || []).forEach((q, i) => { QUESTIONS[qKey(era, q, i)] = { era: era.id, item: q, key: qKey(era, q, i) }; });
  });
  function qKey(era, q, i) { return `${era.id}:${q.id || "q" + (i + 1)}`; }
  const artName = (id) => (ARTI[id] ? ARTI[id].name : id);

  // ───────── 저장 (localStorage는 막혀 있을 수 있어서 항상 try/catch)
  const KEY = "history-explorer-v1";
  function blank() {
    return { eras: {}, people: {}, artifacts: {}, wrong: {}, stats: {}, days: {}, games: {}, settings: { sound: true, voice: false, view: "era" }, last: null };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const data = JSON.parse(raw);
      const b = blank();
      Object.keys(b).forEach((k) => { if (data[k] && typeof data[k] === "object") b[k] = Object.assign(b[k], data[k]); });
      if (data.last) b.last = data.last;
      return b;
    } catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장이 막혀도 앱은 계속 써요 */ } }
  let S = load();
  const eraState = (id) => (S.eras[id] = S.eras[id] || { story: false, arts: {}, quiz: { best: 0, stars: 0, plays: 0 }, summary: false });
  function studied() { const k = dayKey(); S.days[k] = (S.days[k] || 0) + 1; }

  // ───────── 소리 (짧은 효과음)
  let audioCtx = null;
  function beep(ok) {
    if (!S.settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = ok ? [660, 880] : [300, 220];
      notes.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = ok ? "sine" : "triangle"; o.frequency.value = f;
        const t = audioCtx.currentTime + i * 0.12;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch (e) { /* 소리를 못 내도 괜찮아요 */ }
  }
  function drawSound() { $sound.textContent = S.settings.sound ? "🔊" : "🔇"; $sound.setAttribute("aria-label", S.settings.sound ? "소리 끄기" : "소리 켜기"); }
  $sound.addEventListener("click", () => { S.settings.sound = !S.settings.sound; save(); drawSound(); if (S.settings.sound) beep(true); });

  // ───────── 읽어 주기 (Web Speech API)
  const canSpeak = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  function speak(text) {
    if (!canSpeak) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR"; u.rate = 0.95;
      const v = speechSynthesis.getVoices().find((x) => /^ko/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* 읽기를 못 해도 괜찮아요 */ }
  }
  function stopVoice() { if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) { /* 무시 */ } } }

  // ───────── 화면 공통
  let cleanup = null;
  function theme(era) {
    const r = document.documentElement.style;
    r.setProperty("--c", era ? era.color : "#7a5a3a");
    r.setProperty("--cl", era ? era.light : "#f4ede2");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", era ? era.color : "#7a5a3a");
  }
  function top(title, back) {
    $title.textContent = title;
    if (back) { $back.href = back; $back.removeAttribute("aria-hidden"); $back.tabIndex = 0; }
    else { $back.href = "#/"; $back.setAttribute("aria-hidden", "true"); $back.tabIndex = -1; }
    document.title = title === CFG.name ? CFG.name : `${title} · ${CFG.name}`;
  }
  function modal(html) { $modalBody.innerHTML = html; $modal.hidden = false; }
  function closeModal() { $modal.hidden = true; $modalBody.innerHTML = ""; }
  document.getElementById("modal-close").addEventListener("click", closeModal);
  $modal.addEventListener("click", (e) => { if (e.target === $modal) closeModal(); });

  function render() {
    stopVoice();
    closeModal();
    if (cleanup) { try { cleanup(); } catch (e) { /* 무시 */ } cleanup = null; }
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    window.scrollTo(0, 0);
    const [r, a, b, c] = parts;
    try {
      if (r === "era" && eraById(a)) {
        const era = eraById(a);
        if (b === "story") return screenStory(era);
        if (b === "explore" && c && ARTI[c] && ARTI[c].era === era.id) return screenArtifact(era, ARTI[c]);
        if (b === "explore") return screenExplore(era);
        if (b === "quiz") return screenQuiz(era);
        if (b === "summary") return screenSummary(era);
        return screenEra(era);
      }
      if (r === "timeline") return screenTimeline();
      if (r === "people") return screenPeople();
      if (r === "artifacts") return screenArtifacts();
      if (r === "wrong") return b === "play" ? screenWrongPlay(c) : screenWrong();
      if (r === "games") return screenGames();
      if (r === "game" && a === "order") return gameOrder();
      if (r === "game" && a === "match") return gameMatch();
      if (r === "game" && a === "speed") return gameSpeed();
      if (r === "parent") return screenParent();
      return screenHome();
    } catch (err) {
      console.error(err);
      theme(null); top(CFG.name, "#/");
      $app.innerHTML = `<div class="card"><h2>앗, 화면을 여는 중에 문제가 생겼어요.</h2><p class="muted">${esc(err.message)}</p><a class="btn primary" href="#/">처음으로</a></div>`;
    }
  }
  window.addEventListener("hashchange", render);

  // ───────── 홈
  function eraProgress(era) {
    const st = eraState(era.id);
    const artsDone = (era.artifacts || []).filter((x) => st.arts[x.id]).length;
    return { story: st.story, explore: artsDone >= (era.artifacts || []).length && artsDone > 0, artsDone, quiz: st.quiz.plays > 0, summary: st.summary, stars: st.quiz.stars };
  }
  function eraCard(era) {
    const p = eraProgress(era);
    const dot = (on) => `<i class="${on ? "on" : ""}"></i>`;
    return `<a class="era-card" href="#/era/${era.id}" style="--ec:${era.color};--el:${era.light}">
      <div class="thumb">${ART.item(era.cover)}</div>
      <div class="grow"><b><span class="era-no">${era.no}</span>${esc(era.name)}</b><small>${esc(era.sub)}</small>
        <div class="row" style="gap:8px"><div class="dots" aria-label="학습 단계">${dot(p.story)}${dot(p.explore)}${dot(p.quiz)}${dot(p.summary)}</div>${p.stars ? starHtml(p.stars) : ""}</div>
      </div></a>`;
  }
  function screenHome() {
    theme(null); top(CFG.name, null);
    const view = S.settings.view === "unit" && (CFG.units || []).length ? "unit" : "era";
    const last = S.last && eraById(S.last.era);
    const wrongN = Object.keys(S.wrong).filter((k) => QUESTIONS[k]).length;
    const body = view === "era"
      ? `<div class="era-grid">${ERAS.map(eraCard).join("")}</div>`
      : (CFG.units || []).map((u) => `<div class="unit"><h3>${esc(u.title)}</h3>${(u.lessons || []).map((l) => `<div class="lesson"><b>${esc(l.title)}</b><div class="era-grid">${(l.eras || []).map(eraById).filter(Boolean).map(eraCard).join("") || '<p class="muted small">연결된 시대가 없어요. config.js에서 연결해 주세요.</p>'}</div></div>`).join("")}</div>`).join("");
    $app.innerHTML = `
      <div class="hero"><h2>${esc(CFG.emoji || "")} ${esc(CFG.name)}</h2><p>${esc(CFG.subtitle || "")}</p></div>
      ${last ? `<div class="continue"><a class="btn primary wide" href="#/era/${last.id}${S.last.step ? "/" + S.last.step : ""}">▶ 이어서 하기 · ${esc(last.name)}</a></div>` : ""}
      <div class="seg" role="tablist">
        <button data-view="era" class="${view === "era" ? "on" : ""}">시대 순서로 보기</button>
        <button data-view="unit" class="${view === "unit" ? "on" : ""}">교과서 단원별 보기</button>
      </div>
      ${body}
      <div class="menu-grid">
        <a class="menu-btn" href="#/timeline"><span>📜</span>연표 보기</a>
        <a class="menu-btn" href="#/people"><span>🧑‍🎓</span>인물 도감<small>${Object.keys(S.people).filter((k) => PEOPLE[k]).length} / ${Object.keys(PEOPLE).length}</small></a>
        <a class="menu-btn" href="#/artifacts"><span>🏺</span>유물 도감<small>${Object.keys(S.artifacts).filter((k) => ARTI[k]).length} / ${Object.keys(ARTI).length}</small></a>
        <a class="menu-btn" href="#/wrong"><span>📝</span>오답 노트<small>${wrongN}문제</small></a>
        <a class="menu-btn" href="#/games"><span>🎲</span>미니게임</a>
        <a class="menu-btn" href="#/parent"><span>👪</span>부모 화면</a>
      </div>
      <div class="install-box" id="install-box" hidden><button class="btn wide" id="install-btn" style="margin-top:16px">📲 앱으로 설치하기</button></div>`;
    $app.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { S.settings.view = b.dataset.view; save(); screenHome(); }));
    drawInstall();
  }

  // ───────── 시대 첫 화면
  function screenEra(era) {
    theme(era); top(`${era.no}. ${era.name}`, "#/");
    const p = eraProgress(era), st = eraState(era.id);
    const step = (n, href, title, sub, done) => `<a class="step ${done ? "done" : ""}" href="${href}"><span class="num">${done ? "✓" : n}</span><span><b>${title}</b><small>${sub}</small></span></a>`;
    $app.innerHTML = `
      <div class="era-head"><div class="thumb">${ART.item(era.cover)}</div>
        <div><span class="chip">${esc(era.period)}</span><h2>${esc(era.name)}</h2><p class="muted" style="margin:0">${esc(era.sub)}</p></div></div>
      <div class="steps">
        ${step(1, `#/era/${era.id}/story`, "📖 이야기", `${era.story.length}장면 · 읽어 주기 가능`, p.story)}
        ${step(2, `#/era/${era.id}/explore`, "🔍 유물 탐구", `${p.artsDone} / ${era.artifacts.length} 탐구 완료`, p.explore)}
        ${step(3, `#/era/${era.id}/quiz`, "✏️ 퀴즈", st.quiz.plays ? `최고 ${st.quiz.best}점 ${starHtml(st.quiz.stars)}` : `${era.quiz.length}문제`, p.quiz)}
        ${step(4, `#/era/${era.id}/summary`, "🗂️ 정리", "키워드 · 한 줄 요약 · 연표", p.summary)}
      </div>
      <h3>이 시대의 인물</h3>
      <div class="people-row">${(era.people || []).map((x) => personMini(x)).join("")}</div>
      <p class="muted small">퀴즈에서 인물과 관련된 문제를 맞히면 인물 카드를 모을 수 있어요.</p>`;
    bindPersonTaps($app);
  }
  function personMini(p) {
    const got = S.people[p.id];
    return `<button class="pc ${got ? "" : "locked"}" data-person="${p.id}" style="border:none;background:none;padding:0"><div class="pic">${ART.person(p.look)}</div>${got ? esc(p.name) : "???"}</button>`;
  }
  function bindPersonTaps(root) {
    root.querySelectorAll("[data-person]").forEach((b) => b.addEventListener("click", () => showPerson(PEOPLE[b.dataset.person])));
  }
  function showPerson(p) {
    if (!p) return;
    const era = eraById(p.era);
    if (!S.people[p.id]) {
      modal(`<h2>아직 모으지 못한 인물이에요</h2><p><b>${esc(era.name)}</b> 퀴즈에서 이 인물과 관련된 문제를 맞히면 카드를 얻을 수 있어요.</p><a class="btn primary wide" href="#/era/${era.id}/quiz">퀴즈 풀러 가기</a>`);
      return;
    }
    const a = p.artifact && ARTI[p.artifact];
    modal(`<div class="p-detail" style="--cl:${era.light}"><div class="pic">${ART.person(p.look)}</div>
      <div><span class="chip" style="background:${era.light};color:${era.color}">${esc(era.name)}</span><h2 style="margin:6px 0">${esc(p.name)}</h2><p class="muted small" style="margin:0">${esc(p.years)}</p>
      <ul>${p.deeds.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div></div>
      ${a ? `<div class="rel" style="background:${era.light}"><div class="pic">${ART.item(a.id)}</div><div><b>관련 유물</b><br>${S.artifacts[a.id] ? esc(a.name) : "??? (유물 탐구에서 찾아보세요)"}</div></div>` : ""}
      <a class="btn soft wide" style="margin-top:12px" href="#/era/${era.id}">${esc(era.name)} 시대로 가기</a>`);
  }

  // ───────── 1. 이야기
  function screenStory(era) {
    theme(era); top(`📖 ${era.name} 이야기`, `#/era/${era.id}`);
    S.last = { era: era.id, step: "story" }; save();
    let i = 0;
    function draw() {
      const sc = era.story[i];
      const text = sc.text.join(" ");
      $app.innerHTML = `
        <div class="pager">${era.story.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
        <div class="story-wrap">
          <div class="story-art">${ART.scene(sc.art || {}, era.color)}</div>
          <div class="story-text">
            <h2>${i + 1}. ${esc(sc.title)}</h2>
            ${sc.text.map((t) => `<p>${esc(t)}</p>`).join("")}
            ${canSpeak ? `<div class="row"><button class="btn voice-btn ${S.settings.voice ? "on" : ""}" id="voice">${S.settings.voice ? "🔈 읽어 주기 켜짐" : "🔇 읽어 주기 꺼짐"}</button>${S.settings.voice ? `<button class="btn soft" id="again">↻ 다시 듣기</button>` : ""}</div>` : ""}
          </div>
        </div>
        <div class="story-nav">
          <button class="btn" id="prev" ${i === 0 ? "disabled" : ""}>◀ 이전</button>
          ${i < era.story.length - 1 ? `<button class="btn primary" id="next">다음 ▶</button>` : `<button class="btn primary" id="done">다 읽었어요 ✓</button>`}
        </div>`;
      const v = document.getElementById("voice");
      if (v) v.addEventListener("click", () => { S.settings.voice = !S.settings.voice; save(); if (!S.settings.voice) stopVoice(); draw(); if (S.settings.voice) speak(`${sc.title}. ${text}`); });
      const ag = document.getElementById("again");
      if (ag) ag.addEventListener("click", () => speak(`${sc.title}. ${text}`));
      document.getElementById("prev").addEventListener("click", () => { i--; draw(); auto(); });
      const n = document.getElementById("next");
      if (n) n.addEventListener("click", () => { i++; draw(); auto(); });
      const d = document.getElementById("done");
      if (d) d.addEventListener("click", () => { eraState(era.id).story = true; studied(); save(); go(`#/era/${era.id}/explore`); });
      window.scrollTo(0, 0);
    }
    function auto() { if (S.settings.voice) { const sc = era.story[i]; speak(`${sc.title}. ${sc.text.join(" ")}`); } }
    draw(); auto();
  }

  // ───────── 2. 유물 탐구
  function screenExplore(era) {
    theme(era); top(`🔍 ${era.name} 유물 탐구`, `#/era/${era.id}`);
    S.last = { era: era.id, step: "explore" }; save();
    const st = eraState(era.id);
    $app.innerHTML = `
      <h2>유물을 골라 탐구해 보세요</h2>
      <p class="muted">유물을 자세히 보고, 옛사람들이 어떻게 살았는지 추리해 봐요. 탐구를 마치면 유물 도감에 모여요.</p>
      <div class="art-grid">${era.artifacts.map((a) => `<a class="art-tile" href="#/era/${era.id}/explore/${a.id}"><span class="badge">${st.arts[a.id] ? "✅" : ""}</span><div class="pic">${ART.item(a.id)}</div>${esc(a.name)}<br><span class="chip">${esc(a.cat)}</span></a>`).join("")}</div>
      <div class="btn-row"><a class="btn primary" href="#/era/${era.id}/quiz">✏️ 퀴즈 풀러 가기</a></div>`;
  }
  function screenArtifact(era, a) {
    theme(era); top(`🔍 ${a.name}`, `#/era/${era.id}/explore`);
    const st = eraState(era.id);
    const inq = a.inquiry;
    const opts = shuffle(inq.choices.map((t, i) => ({ t, ok: i === 0 })));
    $app.innerHTML = `
      <div class="art-detail">
        <div class="art-pic">${ART.item(a.id)}</div>
        <div>
          <h2 style="margin-top:0">${esc(a.name)}</h2>
          <ul class="info-list">
            <li><b>시대</b>${esc(a.when)}</li>
            <li><b>생활 분야</b>${esc(a.cat)}</li>
            <li><b>쓰임</b>${esc(a.use)}</li>
          </ul>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <span class="chip">🔍 탐구 질문</span>
        <h2 class="qtext">${esc(inq.q)}</h2>
        <div class="choices">${opts.map((o, k) => `<button class="choice" data-k="${k}">${esc(o.t)}</button>`).join("")}</div>
        <div id="after"></div>
      </div>`;
    const btns = [...$app.querySelectorAll(".choice")];
    btns.forEach((b) => b.addEventListener("click", () => {
      const k = +b.dataset.k, ok = opts[k].ok;
      btns.forEach((x, i) => { x.disabled = true; if (opts[i].ok) x.classList.add("right"); else if (i === k) x.classList.add("wrong"); else x.classList.add("dim"); });
      beep(ok);
      const first = !S.artifacts[a.id];
      st.arts[a.id] = true; S.artifacts[a.id] = S.artifacts[a.id] || dayKey(); studied(); save();
      const next = era.artifacts.find((x) => !st.arts[x.id]);
      document.getElementById("after").innerHTML = `
        <div class="fb ${ok ? "ok" : "no"}">
          <div class="title">${ok ? pick(["정확한 추리예요! 🔎", "탐구 성공! 👏", "잘 살펴봤어요! 👍"]) : "다시 한번 살펴봐요 🙂"}</div>
          ${ok ? "" : `<p class="ans">알맞은 답: ${esc(inq.choices[0])}</p>`}
          <div class="ex"><b>왜 그럴까?</b>${esc(inq.why)}</div>
          ${inq.wrong ? `<div class="ex"><b>다른 답은 왜 아닐까?</b>${esc(inq.wrong)}</div>` : ""}
        </div>
        <div class="life-box">💡 <b>이 유물로 알 수 있는 생활 모습</b><br>${esc(a.life)}</div>
        ${first ? `<p class="center" style="font-weight:700">🏺 유물 도감에 「${esc(a.name)}」을(를) 모았어요!</p>` : ""}
        <div class="btn-row">
          ${next ? `<a class="btn primary" href="#/era/${era.id}/explore/${next.id}">다음 유물: ${esc(next.name)} ▶</a>` : `<a class="btn primary" href="#/era/${era.id}/quiz">✏️ 퀴즈 풀러 가기</a>`}
          <a class="btn" href="#/era/${era.id}/explore">유물 목록</a>
        </div>`;
      document.getElementById("after").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  // ───────── 문제 그리기 (퀴즈·오답 노트·미니게임이 함께 써요)
  const TYPE_LABEL = { mc: "객관식", ox: "O / X", order: "순서 맞추기", match: "짝 맞추기", pic: "그림 보고 고르기", picpick: "그림 고르기" };

  function answerText(item) {
    switch (item.type) {
      case "ox": return item.answer ? "O (맞아요)" : "X (틀려요)";
      case "order": return item.items.join(" → ");
      case "match": return item.pairs.map((p) => `${p[0]} – ${p[1]}`).join(", ");
      case "picpick": return artName(item.choices[0]);
      default: return item.choices[0];
    }
  }

  // 문제 하나를 host에 그리고, 답하면 done(맞았는지)을 불러요
  function renderQuestion(host, item, done) {
    const fn = { mc: qChoice, pic: qChoice, ox: qOX, picpick: qPicPick, order: qOrder, match: qMatch }[item.type];
    if (!fn) { host.innerHTML = `<p>알 수 없는 문제 유형: ${esc(item.type)}</p>`; return; }
    fn(host, item, done);
  }
  function lockChoices(btns, okIndex, chosen) {
    btns.forEach((x, i) => { x.disabled = true; if (i === okIndex) x.classList.add("right"); else if (i === chosen) x.classList.add("wrong"); else x.classList.add("dim"); });
  }
  function qChoice(host, item, done) {
    const opts = shuffle(item.choices.map((t, i) => ({ t, ok: i === 0 })));
    const choices = `<div class="choices">${opts.map((o, k) => `<button class="choice" data-k="${k}">${esc(o.t)}</button>`).join("")}</div>`;
    host.innerHTML = item.art ? `<div class="quiz-split"><div class="qart">${ART.item(item.art)}</div>${choices}</div>` : choices;
    const btns = [...host.querySelectorAll(".choice")];
    btns.forEach((b) => b.addEventListener("click", () => {
      const k = +b.dataset.k;
      lockChoices(btns, opts.findIndex((o) => o.ok), k);
      done(opts[k].ok);
    }));
  }
  function qOX(host, item, done) {
    host.innerHTML = `<div class="ox"><button class="choice" data-v="1">⭕<br><small>맞아요</small></button><button class="choice" data-v="0">❌<br><small>틀려요</small></button></div>`;
    const btns = [...host.querySelectorAll(".choice")];
    btns.forEach((b, k) => b.addEventListener("click", () => {
      const v = b.dataset.v === "1";
      lockChoices(btns, item.answer ? 0 : 1, k);
      done(v === !!item.answer);
    }));
  }
  function qPicPick(host, item, done) {
    const opts = shuffle(item.choices.map((id, i) => ({ id, ok: i === 0 })));
    host.innerHTML = `<div class="picks">${opts.map((o, k) => `<button class="pick" data-k="${k}" aria-label="${k + 1}번 그림"><div class="pic">${ART.item(o.id)}</div><div class="cap"></div></button>`).join("")}</div>`;
    const btns = [...host.querySelectorAll(".pick")];
    btns.forEach((b) => b.addEventListener("click", () => {
      const k = +b.dataset.k;
      lockChoices(btns, opts.findIndex((o) => o.ok), k);
      btns.forEach((x, i) => { x.querySelector(".cap").textContent = artName(opts[i].id); });
      done(opts[k].ok);
    }));
  }
  function qOrder(host, item, done) {
    const base = item.items.map((t, i) => ({ id: "o" + i, text: t }));
    const correct = base.map((x) => x.id);
    host.innerHTML = `<div class="ow"></div><div class="btn-row"><button class="btn primary" id="ord-check" disabled>확인하기</button></div>`;
    const btn = host.querySelector("#ord-check");
    const w = orderWidget(host.querySelector(".ow"), shuffleNotSame(base), (ready) => { btn.disabled = !ready; });
    btn.addEventListener("click", () => {
      const got = w.get(); if (!got) return;
      btn.remove();
      const ok = w.lock(correct);
      done(ok);
    });
  }
  function qMatch(host, item, done) {
    host.innerHTML = `<div class="mw"></div><div class="btn-row"><button class="btn primary" id="m-check" disabled>확인하기</button></div>`;
    const btn = host.querySelector("#m-check");
    const w = matchWidget(host.querySelector(".mw"), item.pairs, (ready) => { btn.disabled = !ready; });
    btn.addEventListener("click", () => { btn.remove(); done(w.lock()); });
  }

  // 순서 맞추기: 끌어서 옮기기 + 차례로 누르기
  function orderWidget(host, items, onReady) {
    let mode = "drag", locked = false;
    let dragOrder = items.map((x) => x.id);
    let picked = [];
    const byId = {}; items.forEach((x) => { byId[x.id] = x; });
    host.innerHTML = `<div class="seg"><button data-m="drag">✋ 끌어서 옮기기</button><button data-m="tap">👆 차례로 누르기</button></div><div class="ord-area"></div>`;
    const area = host.querySelector(".ord-area");
    host.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { if (locked) return; mode = b.dataset.m; if (mode === "tap") picked = []; draw(); }));
    function draw() {
      host.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("on", b.dataset.m === mode));
      if (mode === "drag") {
        area.innerHTML = `<p class="hint">카드를 위아래로 끌어서 순서를 맞춰요. 맨 위가 1번이에요.</p>
          <ol class="ord-list">${dragOrder.map((id, k) => `<li class="ord-item" data-id="${id}"><span class="no">${k + 1}</span><span class="grow">${esc(byId[id].text)}</span><span class="grip" aria-hidden="true">☰</span></li>`).join("")}</ol>`;
        bindDrag(area.querySelector(".ord-list"));
        onReady(true);
      } else {
        const rest = items.filter((x) => !picked.includes(x.id));
        area.innerHTML = `<p class="hint">1번부터 차례로 눌러요. 잘못 넣었으면 위 칸을 눌러서 빼요.</p>
          <ol class="ord-slots">${items.map((_, k) => { const id = picked[k]; return `<li class="slot ${id ? "filled" : ""}" ${id ? `data-id="${id}"` : ""}><span class="num">${k + 1}</span><span>${id ? esc(byId[id].text) : ""}</span></li>`; }).join("")}</ol>
          <div class="ord-pool">${rest.map((x) => `<button class="pool-item" data-id="${x.id}">${esc(x.text)}</button>`).join("")}</div>`;
        area.querySelectorAll(".pool-item").forEach((b) => b.addEventListener("click", () => { if (locked) return; picked.push(b.dataset.id); draw(); }));
        area.querySelectorAll(".slot.filled").forEach((s) => s.addEventListener("click", () => { if (locked) return; picked = picked.filter((x) => x !== s.dataset.id); draw(); }));
        onReady(picked.length === items.length);
      }
    }
    function renumber(list) { [...list.children].forEach((li, k) => { const n = li.querySelector(".no"); if (n) n.textContent = k + 1; }); }
    function bindDrag(list) {
      list.addEventListener("pointerdown", (e) => {
        const el = e.target.closest(".ord-item");
        if (!el || locked) return;
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
        let startY = e.clientY;
        el.classList.add("dragging");
        const move = (ev) => {
          el.style.transform = `translateY(${ev.clientY - startY}px)`;
          const others = [...list.children].filter((x) => x !== el);
          let idx = others.findIndex((o) => { const r = o.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
          if (idx === -1) idx = others.length;
          const cur = [...list.children].indexOf(el);
          if (idx !== cur) {
            const before = el.offsetTop;
            list.insertBefore(el, others[idx] || null);
            startY += el.offsetTop - before;
            el.style.transform = `translateY(${ev.clientY - startY}px)`;
            renumber(list);
          }
        };
        const up = () => {
          el.classList.remove("dragging"); el.style.transform = "";
          el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
          dragOrder = [...list.children].map((x) => x.dataset.id);
        };
        el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      });
    }
    draw();
    return {
      get() { return mode === "drag" ? dragOrder.slice() : (picked.length === items.length ? picked.slice() : null); },
      lock(correct) {
        locked = true;
        const got = this.get();
        const sel = mode === "drag" ? ".ord-item" : ".slot";
        area.querySelectorAll(sel).forEach((el, k) => { el.classList.add(got[k] === correct[k] ? "right" : "wrong"); el.style.cursor = "default"; });
        host.querySelectorAll("[data-m]").forEach((b) => { b.disabled = true; });
        area.querySelectorAll(".pool-item").forEach((b) => { b.disabled = true; });
        return got.every((id, k) => id === correct[k]);
      }
    };
  }

  // 짝 맞추기: 왼쪽을 누르고 오른쪽을 눌러서 짝 짓기
  function matchWidget(host, pairs, onReady) {
    const L = pairs.map((p, i) => ({ id: i, text: p[0] }));
    const R = shuffleNotSame(pairs.map((p, i) => ({ id: i, text: p[1] })));
    const link = {}; // 왼쪽 id → 오른쪽 id
    let sel = null, locked = false;
    function draw() {
      const rightOwner = {}; Object.keys(link).forEach((l) => { rightOwner[link[l]] = +l; });
      host.innerHTML = `<p class="hint">왼쪽을 누른 다음, 짝이 되는 오른쪽을 눌러요. 같은 색이 한 짝이에요.</p>
        <div class="match">
          <div class="col">${L.map((x) => `<button class="mbtn ${link[x.id] != null ? "p" + x.id : ""} ${sel === x.id ? "sel" : ""}" data-l="${x.id}">${link[x.id] != null ? `<span class="tag">${x.id + 1}</span>` : ""}${esc(x.text)}</button>`).join("")}</div>
          <div class="col">${R.map((x) => { const o = rightOwner[x.id]; return `<button class="mbtn ${o != null ? "p" + o : ""}" data-r="${x.id}">${o != null ? `<span class="tag">${o + 1}</span>` : ""}${esc(x.text)}</button>`; }).join("")}</div>
        </div>`;
      host.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => { if (locked) return; const id = +b.dataset.l; sel = sel === id ? null : id; draw(); }));
      host.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => {
        if (locked) return;
        const rid = +b.dataset.r;
        const owner = Object.keys(link).find((l) => link[l] === rid);
        if (sel == null) { if (owner != null) { delete link[owner]; draw(); } return; }
        if (owner != null) delete link[owner];
        link[sel] = rid;
        const nextFree = L.find((x) => link[x.id] == null);
        sel = nextFree ? nextFree.id : null;
        draw();
      }));
      onReady(Object.keys(link).length === L.length);
    }
    sel = 0; draw();
    return {
      lock() {
        locked = true; sel = null; draw();
        let all = true;
        L.forEach((x) => { if (link[x.id] !== x.id) { all = false; const b = host.querySelector(`[data-l="${x.id}"]`); if (b) b.classList.add("bad"); } });
        host.querySelectorAll(".mbtn").forEach((b) => { b.disabled = true; });
        return all;
      }
    };
  }

  function feedbackHtml(ok, item) {
    return `<div class="fb ${ok ? "ok" : "no"}">
      <div class="title">${ok ? pick(["정답이에요! 👏", "맞았어요! 잘했어요 👍", "훌륭해요! ⭐"]) : pick(["아쉬워요! 해설을 읽어 봐요 🙂", "괜찮아요, 다시 기억해 봐요 💪"])}</div>
      <p class="ans">정답: ${esc(answerText(item))}</p>
      <div class="ex"><b>왜 정답일까?</b>${esc(item.why || "")}</div>
      ${item.wrong ? `<div class="ex"><b>다른 답은 왜 틀렸을까?</b>${esc(item.wrong)}</div>` : ""}
    </div>`;
  }

  // 답한 결과 기록: 통계, 오답 노트(2번 연속 맞히면 빠짐), 인물 카드
  function record(key, item, ok) {
    const s = S.stats[key] = S.stats[key] || { right: 0, wrong: 0 };
    if (ok) s.right++; else s.wrong++;
    if (!ok) S.wrong[key] = { streak: 0, at: dayKey() };
    else if (S.wrong[key]) { S.wrong[key].streak++; if (S.wrong[key].streak >= 2) delete S.wrong[key]; }
    let newPerson = null;
    if (ok && item.person && PEOPLE[item.person] && !S.people[item.person]) { S.people[item.person] = dayKey(); newPerson = PEOPLE[item.person]; }
    studied(); save();
    return newPerson;
  }

  // 퀴즈 진행기
  function runQuiz(list, opts) {
    let i = 0, score = 0;
    const got = [], missed = [];
    function next() {
      if (i >= list.length) return opts.finish({ score, total: list.length, got, missed });
      const { era: eraId, item, key } = list[i];
      const era = eraById(eraId);
      if (opts.themeEach) theme(era);
      $app.innerHTML = `
        <div class="qhead"><span>${i + 1} / ${list.length}</span><div class="bar"><i style="width:${(i / list.length) * 100}%"></i></div><span>⭐ ${score}</span></div>
        <div class="qtype"><span class="chip">${TYPE_LABEL[item.type] || ""}</span>${opts.themeEach ? ` <span class="chip">${esc(era.name)}</span>` : ""}${S.wrong[key] ? ` <span class="chip">📝 오답 노트 ${"●".repeat(S.wrong[key].streak)}${"○".repeat(2 - S.wrong[key].streak)}</span>` : ""}</div>
        <h2 class="qtext">${esc(item.q)}</h2>
        <div class="qbody"></div>
        <div class="qfb"></div>`;
      window.scrollTo(0, 0);
      renderQuestion($app.querySelector(".qbody"), item, (ok) => {
        beep(ok);
        if (ok) score++; else missed.push(key);
        const np = record(key, item, ok);
        if (np) got.push(np);
        const fb = $app.querySelector(".qfb");
        fb.innerHTML = feedbackHtml(ok, item) +
          (np ? `<p class="center" style="font-weight:700">🎉 인물 카드 「${esc(np.name)}」을(를) 얻었어요!</p>` : "") +
          `<div class="btn-row"><button class="btn primary" id="qnext">${i + 1 < list.length ? "다음 문제 ▶" : "결과 보기 ▶"}</button></div>`;
        fb.querySelector("#qnext").addEventListener("click", () => { i++; next(); });
        fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
    next();
  }

  // ───────── 3. 퀴즈
  function screenQuiz(era) {
    theme(era); top(`✏️ ${era.name} 퀴즈`, `#/era/${era.id}`);
    S.last = { era: era.id, step: "quiz" }; save();
    const list = shuffle(era.quiz.map((q, i) => ({ era: era.id, item: q, key: qKey(era, q, i) })));
    runQuiz(list, {
      finish(res) {
        const pct = Math.round((res.score / res.total) * 100);
        const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
        const st = eraState(era.id);
        st.quiz.plays++; st.quiz.best = Math.max(st.quiz.best, pct); st.quiz.stars = Math.max(st.quiz.stars, stars);
        save();
        $app.innerHTML = `<div class="result card">
          <div class="big">${pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : "💪"}</div>
          <h2>${res.total}문제 중 ${res.score}문제 맞혔어요!</h2>
          <div>${starHtml(stars)}</div>
          <p class="muted">${pct >= 90 ? "이 시대 박사가 다 됐어요!" : pct >= 70 ? "잘했어요! 틀린 문제는 오답 노트에서 다시 풀어 봐요." : "이야기와 유물 탐구를 다시 보고 도전해 봐요."}</p>
          ${res.got.length ? `<h3>새로 모은 인물 카드</h3><div class="got-list">${res.got.map((p) => `<div class="pc"><div class="pic">${ART.person(p.look)}</div>${esc(p.name)}</div>`).join("")}</div>` : ""}
          <div class="btn-row">
            <a class="btn primary" href="#/era/${era.id}/summary">🗂️ 정리하러 가기</a>
            ${res.missed.length ? `<a class="btn" href="#/wrong/play/${era.id}">📝 틀린 문제 다시 풀기</a>` : ""}
            <button class="btn" id="again">↻ 다시 풀기</button>
          </div></div>`;
        document.getElementById("again").addEventListener("click", () => screenQuiz(era));
      }
    });
  }

  // ───────── 4. 정리
  function screenSummary(era) {
    theme(era); top(`🗂️ ${era.name} 정리`, `#/era/${era.id}`);
    S.last = { era: era.id, step: "summary" }; save();
    const sm = era.summary || { keywords: [], line: "" };
    $app.innerHTML = `
      <h2>핵심 키워드</h2>
      <div class="keywords">${sm.keywords.map((k) => `<span>${esc(k)}</span>`).join("")}</div>
      <h2>한 줄 요약</h2>
      <p class="summary-line">${esc(sm.line)}</p>
      <h2>연표에서 위치 찾기</h2>
      <div class="mini-tl">${ERAS.map((e) => `<a href="#/era/${e.id}" style="--seg:${e.color}" class="${e.id === era.id ? "here" : ""}" aria-label="${esc(e.name)}">${e.id === era.id ? "📍" : e.no}</a>`).join("")}</div>
      <div class="mini-tl-labels"><span>선사</span><span>오늘날</span></div>
      <p class="muted small">${esc(era.period)} · 9개 시대 중 ${era.no}번째</p>
      <ul class="ev-list">${(era.events || []).map((ev) => `<li><span class="yr">${esc(ev.year)}</span><span>${esc(ev.label)}</span></li>`).join("")}</ul>
      <div class="btn-row">
        <button class="btn primary" id="done">학습 완료 ✓</button>
        ${era.no < ERAS.length ? `<a class="btn" href="#/era/${ERAS[era.no].id}">다음 시대: ${esc(ERAS[era.no].name)} ▶</a>` : ""}
      </div>`;
    document.getElementById("done").addEventListener("click", () => { eraState(era.id).summary = true; studied(); save(); go(`#/era/${era.id}`); });
  }

  // ───────── 연표
  function screenTimeline() {
    theme(null); top("📜 연표 보기", "#/");
    $app.innerHTML = `
      <p class="muted">옆으로 밀어서 시대를 살펴보세요. 사건이나 시대 이름을 누르면 그 시대로 가요.</p>
      <div class="tl-scroll"><div class="tl">${ERAS.map((e) => {
        const evs = e.events || [];
        return `<div class="tl-era" style="--ec:${e.color};--el:${e.light}">
          <button class="tl-head" data-era="${e.id}"><b>${e.no}. ${esc(e.name)}</b><small>${esc(e.period)}</small></button>
          <div class="tl-band">${evs.map((ev, i) => `<button class="tl-dot" data-era="${e.id}" style="left:${((i + 1) / (evs.length + 1)) * 100}%" aria-label="${esc(ev.label)}"></button>`).join("")}</div>
          <ul class="tl-evs">${evs.map((ev) => `<li><button data-era="${e.id}"><b>${esc(ev.year)}</b>${esc(ev.label)}</button></li>`).join("")}</ul>
        </div>`;
      }).join("")}</div></div>
      <p class="muted small">※ 시대마다 칸 너비는 같게 그렸어요. 실제로는 선사 시대가 가장 길어요.</p>`;
    $app.querySelectorAll("[data-era]").forEach((b) => b.addEventListener("click", () => go(`#/era/${b.dataset.era}`)));
  }

  // ───────── 도감
  function screenPeople() {
    theme(null); top("🧑‍🎓 인물 도감", "#/");
    const n = Object.keys(S.people).filter((k) => PEOPLE[k]).length;
    $app.innerHTML = `<p class="muted">퀴즈에서 인물과 관련된 문제를 맞히면 카드가 모여요. (${n} / ${Object.keys(PEOPLE).length})</p>` +
      ERAS.map((e) => `<div class="dex-era" style="--ec:${e.color}"><i></i><b>${e.no}. ${esc(e.name)}</b></div>
        <div class="person-grid" style="--el:${e.light}">${(e.people || []).map((p) => { const got = S.people[p.id]; return `<button class="p-tile ${got ? "" : "locked"}" data-person="${p.id}"><div class="pic">${ART.person(p.look)}</div>${got ? esc(p.name) : "???"}</button>`; }).join("")}</div>`).join("");
    bindPersonTaps($app);
  }
  function screenArtifacts() {
    theme(null); top("🏺 유물 도감", "#/");
    const n = Object.keys(S.artifacts).filter((k) => ARTI[k]).length;
    $app.innerHTML = `<p class="muted">유물 탐구를 마치면 유물이 모여요. (${n} / ${Object.keys(ARTI).length})</p>` +
      ERAS.map((e) => `<div class="dex-era" style="--ec:${e.color}"><i></i><b>${e.no}. ${esc(e.name)}</b></div>
        <div class="art-grid" style="--cl:${e.light}">${e.artifacts.map((a) => { const got = S.artifacts[a.id]; return `<button class="art-tile ${got ? "" : "locked"}" data-art="${a.id}"><div class="pic">${ART.item(a.id)}</div>${got ? esc(a.name) : "???"}</button>`; }).join("")}</div>`).join("");
    $app.querySelectorAll("[data-art]").forEach((b) => b.addEventListener("click", () => {
      const a = ARTI[b.dataset.art], e = eraById(a.era);
      if (!S.artifacts[a.id]) { modal(`<h2>아직 탐구하지 않은 유물이에요</h2><p><b>${esc(e.name)}</b>의 유물 탐구에서 찾아보세요.</p><a class="btn primary wide" href="#/era/${e.id}/explore/${a.id}">탐구하러 가기</a>`); return; }
      modal(`<div class="art-pic" style="background:${e.light}">${ART.item(a.id)}</div><h2>${esc(a.name)}</h2>
        <ul class="info-list"><li><b>시대</b>${esc(a.when)}</li><li><b>쓰임</b>${esc(a.use)}</li></ul>
        <div class="life-box">💡 ${esc(a.life)}</div>
        <a class="btn soft wide" style="margin-top:12px" href="#/era/${e.id}/explore/${a.id}">다시 탐구하기</a>`);
    }));
  }

  // ───────── 오답 노트
  function wrongList(eraId) {
    return Object.keys(S.wrong).filter((k) => QUESTIONS[k] && (!eraId || QUESTIONS[k].era === eraId)).map((k) => QUESTIONS[k]);
  }
  function screenWrong() {
    theme(null); top("📝 오답 노트", "#/");
    const all = wrongList();
    if (!all.length) {
      $app.innerHTML = `<div class="card center"><div style="font-size:3em">🎉</div><h2>오답 노트가 비어 있어요</h2><p class="muted">퀴즈에서 틀린 문제가 여기에 모여요. 2번 연속 맞히면 오답 노트에서 빠져요.</p><a class="btn primary" href="#/">처음으로</a></div>`;
      return;
    }
    $app.innerHTML = `<p class="muted">틀린 문제가 모여 있어요. <b>2번 연속</b> 맞히면 오답 노트에서 빠져요.</p>
      <a class="btn primary wide" href="#/wrong/play">📝 오답만 다시 풀기 (${all.length}문제)</a>` +
      ERAS.map((e) => {
        const list = wrongList(e.id);
        if (!list.length) return "";
        return `<div class="dex-era" style="--ec:${e.color}"><i></i><b>${e.no}. ${esc(e.name)}</b><span class="muted small">${list.length}문제</span><span class="grow"></span><a class="btn soft" href="#/wrong/play/${e.id}">이 시대만 풀기</a></div>
          ${list.map((q) => `<div class="wrong-item"><span class="chip">${TYPE_LABEL[q.item.type]}</span> ${esc(q.item.q)}<div class="small muted">연속 정답 <span class="streak">${"●".repeat(S.wrong[q.key].streak)}${"○".repeat(2 - S.wrong[q.key].streak)}</span></div></div>`).join("")}`;
      }).join("");
  }
  function screenWrongPlay(eraId) {
    const list = shuffle(wrongList(eraId));
    const era = eraId && eraById(eraId);
    theme(era || null); top("📝 오답 다시 풀기", "#/wrong");
    if (!list.length) { go("#/wrong"); return; }
    runQuiz(list, {
      themeEach: !era,
      finish(res) {
        theme(era || null);
        const left = wrongList(eraId).length;
        $app.innerHTML = `<div class="result card"><div class="big">${res.score === res.total ? "🌟" : "💪"}</div>
          <h2>${res.total}문제 중 ${res.score}문제 맞혔어요!</h2>
          <p class="muted">오답 노트에 남은 문제: ${left}개</p>
          <div class="btn-row">${left ? `<a class="btn primary" href="#/wrong/play${eraId ? "/" + eraId : ""}" id="again">한 번 더 풀기</a>` : ""}<a class="btn" href="#/wrong">오답 노트로</a></div></div>`;
        const ag = document.getElementById("again");
        if (ag) ag.addEventListener("click", (e) => { e.preventDefault(); screenWrongPlay(eraId); });
      }
    });
  }

  // ───────── 미니게임
  function screenGames() {
    theme(null); top("🎲 미니게임", "#/");
    const g = S.games;
    $app.innerHTML = `
      <a class="game-card" href="#/game/order"><span class="ic">🧩</span><span><b>사건 순서 줄 세우기</b><br><small class="muted">여러 시대의 사건을 일어난 순서대로 놓아요. ${g.order ? `· 성공 ${g.order.win}번` : ""}</small></span></a>
      <a class="game-card" href="#/game/match"><span class="ic">🤝</span><span><b>인물–업적 짝 맞추기</b><br><small class="muted">인물과 한 일을 짝 지어요. ${g.match ? `· 성공 ${g.match.win}번` : ""}</small></span></a>
      <a class="game-card" href="#/game/speed"><span class="ic">⏱️</span><span><b>시대 맞히기 스피드 퀴즈</b><br><small class="muted">60초 동안 유물과 사건이 어느 시대인지 맞혀요. ${g.speed ? `· 최고 ${g.speed.best}개` : ""}</small></span></a>`;
  }
  function gameStat(name, win) {
    const g = S.games[name] = S.games[name] || { play: 0, win: 0, best: 0 };
    g.play++; if (win) g.win++; studied(); save();
  }
  function gameOrder() {
    theme(null); top("🧩 사건 순서 줄 세우기", "#/games");
    const eras = shuffle(ERAS.filter((e) => (e.events || []).length)).slice(0, 5);
    const evs = eras.map((e) => Object.assign({ era: e }, pick(e.events))).sort((a, b) => a.sort - b.sort);
    const base = evs.map((ev, i) => ({ id: "e" + i, text: ev.label }));
    $app.innerHTML = `<h2 class="qtext">먼저 일어난 사건부터 차례로 놓아 보세요.</h2><div class="ow"></div><div class="btn-row"><button class="btn primary" id="chk">확인하기</button></div><div id="res"></div>`;
    const w = orderWidget($app.querySelector(".ow"), shuffleNotSame(base), (ready) => { document.getElementById("chk").disabled = !ready; });
    document.getElementById("chk").addEventListener("click", (e) => {
      e.target.remove();
      const ok = w.lock(base.map((x) => x.id));
      beep(ok); gameStat("order", ok);
      document.getElementById("res").innerHTML = `<div class="fb ${ok ? "ok" : "no"}"><div class="title">${ok ? "완벽한 순서예요! 🎉" : "아쉬워요! 올바른 순서를 확인해 봐요."}</div>
        <ul class="ev-list">${evs.map((ev) => `<li><span class="yr">${esc(ev.year)}</span><span>${esc(ev.label)} <span class="chip" style="background:${ev.era.light};color:${ev.era.color}">${esc(ev.era.name)}</span></span></li>`).join("")}</ul></div>
        <div class="btn-row"><button class="btn primary" id="again">새 문제 ▶</button><a class="btn" href="#/games">미니게임 목록</a></div>`;
      document.getElementById("again").addEventListener("click", gameOrder);
    });
  }
  function gameMatch() {
    theme(null); top("🤝 인물–업적 짝 맞추기", "#/games");
    const all = shuffle(Object.values(PEOPLE));
    const chosen = [];
    all.forEach((p) => { if (chosen.length < 4 && !chosen.some((c) => c.short === p.short)) chosen.push(p); });
    $app.innerHTML = `<h2 class="qtext">인물과 한 일을 짝 지어 보세요.</h2><div class="mw"></div><div class="btn-row"><button class="btn primary" id="chk" disabled>확인하기</button></div><div id="res"></div>`;
    const w = matchWidget($app.querySelector(".mw"), chosen.map((p) => [p.name, p.short]), (ready) => { const b = document.getElementById("chk"); if (b) b.disabled = !ready; });
    document.getElementById("chk").addEventListener("click", (e) => {
      e.target.remove();
      const ok = w.lock();
      beep(ok); gameStat("match", ok);
      document.getElementById("res").innerHTML = `<div class="fb ${ok ? "ok" : "no"}"><div class="title">${ok ? "모두 맞혔어요! 🎉" : "아쉬워요! 정답을 확인해 봐요."}</div>
        <ul class="ev-list">${chosen.map((p) => `<li><span class="yr">${esc(p.name)}</span><span>${esc(p.short)} <span class="chip">${esc(eraById(p.era).name)}</span></span></li>`).join("")}</ul></div>
        <div class="btn-row"><button class="btn primary" id="again">새 문제 ▶</button><a class="btn" href="#/games">미니게임 목록</a></div>`;
      document.getElementById("again").addEventListener("click", gameMatch);
    });
  }
  function gameSpeed() {
    theme(null); top("⏱️ 시대 맞히기", "#/games");
    const best = (S.games.speed && S.games.speed.best) || 0;
    $app.innerHTML = `<div class="card center"><div style="font-size:3em">⏱️</div><h2>시대 맞히기 스피드 퀴즈</h2>
      <p>유물이나 사건을 보고 어느 시대인지 골라요.<br>60초 동안 몇 개나 맞힐 수 있을까요?</p>
      ${best ? `<p class="muted">최고 기록: ${best}개</p>` : ""}
      <button class="btn primary wide" id="start">시작하기 ▶</button></div>`;
    document.getElementById("start").addEventListener("click", startSpeed);
  }
  function startSpeed() {
    const pool = shuffle([
      ...Object.values(ARTI).map((a) => ({ kind: "art", id: a.id, label: a.name, era: a.era })),
      ...ERAS.flatMap((e) => (e.events || []).map((ev) => ({ kind: "event", label: ev.label, sub: ev.year, era: e.id })))
    ]);
    const LIMIT = 60;
    let left = LIMIT, score = 0, n = 0, idx = 0, busy = false;
    const missed = [];
    const started = Date.now();
    $app.innerHTML = `<div class="row"><b id="time">60초</b><div class="timer grow"><i id="tbar" style="width:100%"></i></div><b>⭐ <span id="sc">0</span></b></div>
      <div class="speed-q" id="sq"></div><div class="speed-opts" id="so"></div>`;
    const timer = setInterval(() => {
      left = Math.max(0, LIMIT - (Date.now() - started) / 1000);
      const t = document.getElementById("time"), b = document.getElementById("tbar");
      if (t) t.textContent = `${Math.ceil(left)}초`;
      if (b) b.style.width = `${(left / LIMIT) * 100}%`;
      if (left <= 0) end();
    }, 200);
    cleanup = () => clearInterval(timer);
    function ask() {
      if (idx >= pool.length) idx = 0;
      const q = pool[idx++];
      const others = shuffle(ERAS.filter((e) => e.id !== q.era)).slice(0, 3);
      const opts = shuffle([eraById(q.era), ...others]);
      const sq = document.getElementById("sq");
      sq.className = "speed-q";
      sq.innerHTML = q.kind === "art" ? `<div class="pic">${ART.item(q.id)}</div><div class="label">${esc(q.label)}</div>` : `<div style="font-size:2.4em">📌</div><div class="label">${esc(q.label)}</div>`;
      document.getElementById("so").innerHTML = opts.map((e) => `<button class="choice" data-era="${e.id}">${e.no}. ${esc(e.name)}</button>`).join("");
      document.querySelectorAll("#so .choice").forEach((b) => b.addEventListener("click", () => {
        if (busy || left <= 0) return;
        busy = true; n++;
        const ok = b.dataset.era === q.era;
        beep(ok);
        if (ok) score++; else missed.push(q);
        document.getElementById("sc").textContent = score;
        sq.classList.add(ok ? "flash-ok" : "flash-no");
        document.querySelectorAll("#so .choice").forEach((x) => { if (x.dataset.era === q.era) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
        setTimeout(() => { busy = false; if (left > 0) ask(); }, ok ? 350 : 900);
      }));
    }
    function end() {
      clearInterval(timer); cleanup = null;
      const g = S.games.speed = S.games.speed || { play: 0, win: 0, best: 0 };
      const record = score > g.best;
      g.play++; g.best = Math.max(g.best, score); studied(); save();
      $app.innerHTML = `<div class="result card"><div class="big">${record ? "🏆" : "⏱️"}</div><h2>${n}문제 중 ${score}개 맞혔어요!</h2>
        ${record ? `<p><b>새 기록이에요!</b></p>` : `<p class="muted">최고 기록: ${g.best}개</p>`}
        ${missed.length ? `<h3>헷갈린 것</h3><ul class="ev-list" style="text-align:left">${missed.slice(0, 8).map((q) => `<li><span class="yr">${esc(eraById(q.era).name)}</span><span>${esc(q.label)}</span></li>`).join("")}</ul>` : ""}
        <div class="btn-row"><button class="btn primary" id="again">다시 하기 ▶</button><a class="btn" href="#/games">미니게임 목록</a></div></div>`;
      document.getElementById("again").addEventListener("click", startSpeed);
    }
    ask();
  }

  // ───────── 부모 화면
  let parentOk = false;
  function screenParent() {
    theme(null); top("👪 부모 화면", "#/");
    if (!parentOk) return parentGate();
    const totalArts = Object.keys(ARTI).length, totalPeople = Object.keys(PEOPLE).length;
    const days = Object.keys(S.days).sort();
    const rows = ERAS.map((e) => {
      let r = 0, w = 0;
      Object.keys(S.stats).forEach((k) => { if (QUESTIONS[k] && QUESTIONS[k].era === e.id) { r += S.stats[k].right; w += S.stats[k].wrong; } });
      const st = eraState(e.id), tot = r + w, pct = tot ? Math.round((r / tot) * 100) : null;
      const arts = e.artifacts.filter((a) => st.arts[a.id]).length;
      return `<tr><td><b>${e.no}. ${esc(e.name)}</b></td><td>${pct == null ? '<span class="muted">-</span>' : `<span class="rbar"><i style="width:${pct}%"></i></span>${pct}% <span class="muted small">(${r}/${tot})</span>`}</td><td>${st.quiz.stars ? starHtml(st.quiz.stars) : "-"}</td><td>${st.story ? "✓" : "-"}</td><td>${arts}/${e.artifacts.length}</td><td>${st.summary ? "✓" : "-"}</td></tr>`;
    }).join("");
    const hard = Object.keys(S.stats).filter((k) => QUESTIONS[k] && S.stats[k].wrong > 0)
      .sort((a, b) => S.stats[b].wrong - S.stats[a].wrong || (S.stats[a].right - S.stats[b].right)).slice(0, 10);
    // 최근 5주 달력 (일요일부터)
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(today.getDate() - today.getDay() - 28);
    let cal = ["일", "월", "화", "수", "목", "금", "토"].map((d) => `<div class="wd">${d}</div>`).join("");
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const k = dayKey(d);
      cal += `<div class="${S.days[k] ? "on" : ""} ${k === dayKey(today) ? "today" : ""}" title="${k}">${d.getDate()}</div>`;
    }
    $app.innerHTML = `
      <div class="stat-grid">
        <div class="stat"><b>${days.length}일</b>학습한 날</div>
        <div class="stat"><b style="font-size:1.1em">${days.length ? days[days.length - 1] : "-"}</b>마지막 학습일</div>
        <div class="stat"><b>${Object.keys(S.artifacts).filter((k) => ARTI[k]).length}/${totalArts}</b>모은 유물</div>
        <div class="stat"><b>${Object.keys(S.people).filter((k) => PEOPLE[k]).length}/${totalPeople}</b>모은 인물</div>
        <div class="stat"><b>${wrongList().length}</b>오답 노트 문제</div>
      </div>
      <h3>시대별 정답률</h3>
      <div class="table-wrap"><table class="rate"><thead><tr><th>시대</th><th>정답률</th><th>별점</th><th>이야기</th><th>탐구</th><th>정리</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h3>자주 틀리는 문항</h3>
      ${hard.length ? `<div class="table-wrap"><table class="rate"><thead><tr><th>시대</th><th>문항</th><th>틀림/푼 횟수</th></tr></thead><tbody>${hard.map((k) => { const q = QUESTIONS[k], s = S.stats[k]; return `<tr><td>${esc(eraById(q.era).name)}</td><td class="q">${esc(q.item.q)}<br><span class="muted small">정답: ${esc(answerText(q.item))}</span></td><td>${s.wrong} / ${s.wrong + s.right}</td></tr>`; }).join("")}</tbody></table></div>` : `<p class="muted">아직 틀린 문항이 없어요.</p>`}
      <h3>학습한 날 (최근 5주)</h3>
      <div class="cal">${cal}</div>
      <h3>설정 안내</h3>
      <p class="small muted">앱 이름과 교과서 단원 연결은 <b>config.js</b>, 시대별 내용과 문제는 <b>data/eras/</b> 폴더에서 고칠 수 있어요. 학습 기록은 이 기기(브라우저)에만 저장돼요.</p>
      <div class="btn-row"><button class="btn danger" id="reset">🗑️ 학습 기록 초기화</button><button class="btn" id="lock">🔒 부모 화면 닫기</button></div>`;
    document.getElementById("reset").addEventListener("click", () => {
      if (!confirm("모든 학습 기록(별점, 도감, 오답 노트, 학습한 날)을 지울까요? 되돌릴 수 없어요.")) return;
      const keep = { sound: S.settings.sound, voice: S.settings.voice, view: S.settings.view };
      S = blank(); S.settings = Object.assign(S.settings, keep); save();
      modal(`<h2>초기화했어요</h2><p>학습 기록을 모두 지웠어요.</p>`);
      screenParent();
    });
    document.getElementById("lock").addEventListener("click", () => { parentOk = false; go("#/"); });
  }
  function parentGate() {
    const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7);
    let input = "";
    $app.innerHTML = `<div class="card center"><h2>어른 확인</h2><p>아래 곱셈의 답을 입력해 주세요.</p>
      <p style="font-size:1.8em;font-weight:800;margin:4px 0">${a} × ${b} = ?</p>
      <div class="gate-display" id="gd">&nbsp;</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}<button data-n="del">⌫</button><button data-n="0">0</button><button data-n="ok" style="background:var(--c);color:#fff">확인</button></div>
      <p class="muted small" id="gmsg"></p></div>`;
    const gd = document.getElementById("gd");
    $app.querySelectorAll("[data-n]").forEach((btn) => btn.addEventListener("click", () => {
      const v = btn.dataset.n;
      if (v === "del") input = input.slice(0, -1);
      else if (v === "ok") {
        if (+input === a * b) { parentOk = true; screenParent(); return; }
        document.getElementById("gmsg").textContent = "답이 달라요. 다시 입력해 주세요."; input = "";
      } else if (input.length < 4) input += v;
      gd.innerHTML = input || "&nbsp;";
    }));
  }

  // ───────── 설치 버튼
  let installPrompt = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; drawInstall(); });
  function drawInstall() {
    const box = document.getElementById("install-box");
    if (!box) return;
    box.hidden = !installPrompt;
    const btn = document.getElementById("install-btn");
    if (btn) btn.onclick = async () => { if (!installPrompt) return; installPrompt.prompt(); try { await installPrompt.userChoice; } catch (e) { /* 무시 */ } installPrompt = null; drawInstall(); };
  }

  // ───────── 시작
  drawSound();
  if (canSpeak) { try { speechSynthesis.getVoices(); } catch (e) { /* 무시 */ } }
  render();
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

  // 개발용 검사: 빠진 그림이나 잘못된 연결이 있으면 콘솔에 경고만 남겨요
  ERAS.forEach((e) => {
    (e.artifacts || []).forEach((a) => { if (!ART.has(a.id)) console.warn("그림 없음:", a.id); });
    (e.quiz || []).forEach((q) => {
      if (q.art && !ART.has(q.art)) console.warn("그림 없음:", q.art);
      if (q.type === "picpick") q.choices.forEach((id) => { if (!ART.has(id)) console.warn("그림 없음:", id); });
      if (q.person && !PEOPLE[q.person]) console.warn("인물 없음:", q.person);
    });
  });
})();
