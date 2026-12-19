// 우리 반 교실 화면
// 저장은 이 컴퓨터(브라우저) 안에만 해요: 알림장 글, 뽑힌 번호, 소리 켜기.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const KEY = { notice: "classroom.notice", picked: "classroom.picked", sound: "classroom.sound" };
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const WEEK = ["월", "화", "수", "목", "금"];

  function load(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장 못 해도 화면은 그대로 써요 */ }
  }

  $("classTitle").textContent = CLASS.title;
  $("ttTitle").textContent = CLASS.title + " 주간";
  document.title = CLASS.title + " 교실 화면";

  /* ── 날짜·시계·안내 띠 ── */
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const P = CLASS.periods.map(([s, e]) => ({ s: toMin(s), e: toMin(e), label: s + "~" + e }));
  let lastMinute = "";

  function tick() {
    const now = new Date();
    const hh = now.getHours(), mm = String(now.getMinutes()).padStart(2, "0");
    $("date").textContent = (now.getMonth() + 1) + "월 " + now.getDate() + "일 (" + DAYS[now.getDay()] + ")";
    $("clock").textContent = (hh < 12 ? "오전 " : "오후 ") + (hh % 12 || 12) + ":" + mm;
    const key = now.toDateString() + hh + mm;
    if (key !== lastMinute) { lastMinute = key; drawTimetable(now); }
  }

  /* 지금이 몇 교시인지: { now: 진행 중 교시 번호, next: 다음 교시 번호 } (0부터) */
  function where(now, count) {
    const t = now.getHours() * 60 + now.getMinutes();
    for (let i = 0; i < count && i < P.length; i++) {
      if (t < P[i].s) return { now: -1, next: i, left: P[i].s - t };
      if (t < P[i].e) return { now: i, next: -1, left: P[i].e - t };
    }
    return { now: -1, next: -1, left: 0 };
  }
  function nextSchoolDay(dayIdx) { // 내일 시간표 요일
    for (let k = 1; k <= 7; k++) { const d = DAYS[(dayIdx + k) % 7]; if (WEEK.includes(d)) return d; }
    return "월";
  }
  function minText(n) { return n >= 60 ? Math.floor(n / 60) + "시간 " + (n % 60 ? (n % 60) + "분" : "") : n + "분"; }

  /* ── 주간 시간표 ── */
  function drawTimetable(now) {
    const dayName = DAYS[now.getDay()];
    const weekend = !WEEK.includes(dayName);
    const hiDay = weekend ? CLASS.weekendDay : dayName;
    const subjects = CLASS.timetable[hiDay] || [];
    const pos = weekend ? { now: -1, next: -1 } : where(now, subjects.length);

    // 안내 띠
    let msg;
    if (weekend) {
      msg = "즐거운 주말! " + hiDay + "요일 1교시는 " + (subjects[0] || "-") + "예요";
    } else if (pos.now >= 0) {
      msg = "지금 " + (pos.now + 1) + "교시 " + subjects[pos.now] + " · " + minText(pos.left) + " 남았어요";
    } else if (pos.next >= 0) {
      const nextName = (pos.next + 1) + "교시 " + subjects[pos.next];
      if (pos.next === 0 && pos.left > 60) msg = "좋은 아침! 오늘 1교시는 " + subjects[0] + " (" + CLASS.periods[0][0] + ")";
      else if (pos.next === CLASS.lunchAfter) msg = "점심시간 · " + nextName + " " + minText(pos.left) + " 후 시작";
      else if (pos.next === 0) msg = nextName + " " + minText(pos.left) + " 후 시작. 준비해요!";
      else msg = "쉬는 시간 · " + nextName + " " + minText(pos.left) + " 후 시작. 화장실 다녀오고 준비!";
    } else {
      const tom = nextSchoolDay(now.getDay());
      msg = "오늘 수업 끝! " + (tom === DAYS[(now.getDay() + 1) % 7] ? "내일" : tom + "요일") + " 1교시는 " + ((CLASS.timetable[tom] || [])[0] || "-");
    }
    $("banner").textContent = msg;

    // 표
    const rows = Math.max(...WEEK.map((d) => (CLASS.timetable[d] || []).length));
    const table = $("tt");
    table.innerHTML = "";
    const head = table.insertRow();
    const th0 = document.createElement("th"); th0.textContent = "시간"; th0.className = "time-col"; head.appendChild(th0);
    WEEK.forEach((d) => {
      const th = document.createElement("th");
      th.textContent = d + "요일";
      if (d === hiDay) { th.className = "today"; if (weekend) th.textContent = "다음 " + d; }
      head.appendChild(th);
    });
    for (let i = 0; i < rows; i++) {
      if (i === CLASS.lunchAfter) {
        const lr = table.insertRow(); lr.className = "lunch";
        const c0 = lr.insertCell(); c0.className = "time-col";
        WEEK.forEach((d) => { const c = lr.insertCell(); c.textContent = "점심시간"; if (d === hiDay) c.classList.add("today"); });
      }
      const tr = table.insertRow();
      const c0 = document.createElement("th"); c0.className = "time-col";
      c0.innerHTML = "<b>" + (i + 1) + "교시</b>" + (P[i] ? "<small>" + P[i].label + "</small>" : "");
      tr.appendChild(c0);
      WEEK.forEach((d) => {
        const c = tr.insertCell();
        const sub = (CLASS.timetable[d] || [])[i];
        if (sub) { const span = document.createElement("span"); span.textContent = sub; c.appendChild(span); }
        if (d === hiDay) {
          c.classList.add("today");
          if (i === pos.now) c.classList.add("now");
          if (i === pos.next && pos.now < 0 && !(i === 0 && pos.left > 60)) c.classList.add("next");
        }
      });
    }
  }

  /* ── 알림장 ── */
  let notice = load(KEY.notice, null) || CLASS.notice.slice();
  function drawNotice() {
    const ul = $("noticeList");
    ul.innerHTML = "";
    if (!notice.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "오늘 알림장은 비어 있어요.";
      ul.appendChild(li);
      return;
    }
    notice.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    });
  }
  function openEditor(open) {
    $("editor").hidden = !open;
    $("noticeList").hidden = open;
    $("editBtn").hidden = open;
    if (open) { $("noticeText").value = notice.join("\n"); $("noticeText").focus(); }
  }
  $("editBtn").addEventListener("click", () => openEditor(true));
  $("cancelBtn").addEventListener("click", () => openEditor(false));
  $("saveBtn").addEventListener("click", () => {
    notice = $("noticeText").value.split("\n").map((s) => s.replace(/^\s*[-•·]\s*/, "").trim()).filter(Boolean);
    save(KEY.notice, notice);
    drawNotice();
    openEditor(false);
  });
  $("resetNoticeBtn").addEventListener("click", () => {
    $("noticeText").value = CLASS.notice.join("\n");
  });

  /* ── 발표 뽑기 ── */
  const ALL = [];
  for (let n = CLASS.first; n <= CLASS.last; n++) ALL.push(n);
  let picked = (load(KEY.picked, []) || []).filter((n) => ALL.includes(n));
  let rolling = false;

  function remaining() { return ALL.filter((n) => !picked.includes(n)); }
  function drawPicker() {
    const left = remaining().length;
    $("pickLeft").textContent = "남은 번호 " + left + "개";
    $("pickBtn").disabled = left === 0 || rolling;
    $("pickedList").textContent = picked.length ? "뽑힌 번호: " + picked.join(", ") : "";
    if (left === 0 && !rolling) {
      $("pickNum").className = "big-number done";
      $("pickNum").textContent = "모두 뽑았어요!";
    }
  }
  $("pickBtn").addEventListener("click", () => {
    const pool = remaining();
    if (!pool.length || rolling) return;
    const choice = pool[Math.floor(Math.random() * pool.length)];
    picked.push(choice);           // 먼저 저장해서 새로 고침해도 다시 안 나와요
    save(KEY.picked, picked);
    rolling = true;
    drawPicker();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = $("pickNum");
    el.className = "big-number rolling";
    let count = reduce ? 0 : 14;
    (function spin() {
      if (count-- > 0) {
        el.textContent = pool[Math.floor(Math.random() * pool.length)];
        setTimeout(spin, 60 + (14 - count) * 8);
        return;
      }
      el.textContent = choice;
      el.className = "big-number";
      void el.offsetWidth;
      el.className = "big-number pop";
      rolling = false;
      drawPicker();
      if (remaining().length === 0) { // 마지막 번호는 잠깐 보여 준 뒤 '모두 뽑았어요'
        $("pickNum").className = "big-number pop";
        $("pickNum").textContent = choice;
      }
    })();
  });
  $("pickReset").addEventListener("click", () => {
    if (rolling) return;
    if (picked.length && !confirm("뽑힌 번호를 모두 지우고 처음부터 할까요?")) return;
    picked = [];
    save(KEY.picked, picked);
    $("pickNum").className = "big-number";
    $("pickNum").textContent = "?";
    drawPicker();
  });

  /* ── 타이머 ── */
  let total = 0, endAt = 0, leftMs = 0, timerId = null;
  let soundOn = load(KEY.sound, !!CLASS.soundOnStart);

  function fmt(ms) {
    const s = Math.ceil(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function setTimeClass(name) { $("timeText").className = "time" + (name ? " " + name : ""); }

  CLASS.timers.forEach((min) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ghost";
    b.textContent = min + "분";
    b.dataset.min = min;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => choose(min));
    $("timerBtns").appendChild(b);
  });

  function choose(min) {
    stopTick();
    total = leftMs = min * 60000;
    document.body.classList.remove("time-up");
    setTimeClass("");
    $("timeText").textContent = fmt(leftMs);
    $("startBtn").disabled = false;
    $("startBtn").textContent = "시작";
    $("stopBtn").disabled = false;
    $("timerBtns").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.min === min)));
  }
  function stopTick() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function running() { return timerId !== null; }

  $("startBtn").addEventListener("click", () => {
    if (!total) return;
    if (running()) { // 멈춤
      leftMs = Math.max(0, endAt - Date.now());
      stopTick();
      $("startBtn").textContent = "계속";
      setTimeClass("");
      return;
    }
    if (leftMs <= 0) leftMs = total;
    unlockAudio();
    document.body.classList.remove("time-up");
    endAt = Date.now() + leftMs;
    $("startBtn").textContent = "멈춤";
    update();
    timerId = setInterval(update, 200);
  });
  $("stopBtn").addEventListener("click", () => {
    if (!total) return;
    stopTick();
    leftMs = total;
    document.body.classList.remove("time-up");
    setTimeClass("");
    $("timeText").textContent = fmt(leftMs);
    $("startBtn").textContent = "시작";
  });

  function update() {
    const ms = Math.max(0, endAt - Date.now());
    $("timeText").textContent = fmt(ms);
    if (ms <= 0) {
      stopTick();
      leftMs = 0;
      setTimeClass("finished");
      document.body.classList.add("time-up");
      $("timeText").textContent = "끝!";
      $("startBtn").textContent = "시작";
      if (soundOn) ding();
      return;
    }
    setTimeClass(ms <= 30000 ? "ending" : "running"); // 30초 남으면 빨간색
  }

  /* 소리: 짧은 '띵' 두 번. 파일 없이 브라우저가 만들어요. */
  let ctx = null;
  function unlockAudio() {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
    } catch (e) { ctx = null; }
  }
  function ding() {
    unlockAudio();
    if (!ctx) return;
    [0, 0.45].forEach((delay) => {
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(880, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
  }
  function drawSound() {
    $("soundBtn").textContent = soundOn ? "소리 켜짐" : "소리 꺼짐";
    $("soundBtn").setAttribute("aria-pressed", String(soundOn));
  }
  $("soundBtn").addEventListener("click", () => {
    soundOn = !soundOn;
    save(KEY.sound, soundOn);
    drawSound();
    if (soundOn) { unlockAudio(); ding(); } // 켤 때 한 번 들려줘요
  });

  /* ── 전체 화면 ── */
  const fullBtn = $("fullBtn");
  if (!document.documentElement.requestFullscreen) fullBtn.hidden = true;
  fullBtn.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    fullBtn.textContent = document.fullscreenElement ? "작게 보기" : "전체 화면";
  });

  /* ── 시작 ── */
  tick();
  setInterval(tick, 1000);
  drawNotice();
  drawPicker();
  drawSound();

  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
