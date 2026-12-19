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
  document.title = CLASS.title + " 교실 화면";

  /* ── 날짜·시계 ── */
  let lastDate = "";
  function tick() {
    const now = new Date();
    const hh = now.getHours(), mm = String(now.getMinutes()).padStart(2, "0");
    const ampm = hh < 12 ? "오전" : "오후";
    $("clock").textContent = ampm + " " + (hh % 12 || 12) + ":" + mm;
    const dateText = (now.getMonth() + 1) + "월 " + now.getDate() + "일 " + DAYS[now.getDay()] + "요일";
    if (dateText !== lastDate) { // 자정이 지나면 시간표도 오늘 것으로
      lastDate = dateText;
      $("today").textContent = dateText;
      showDay(todayKey());
    }
  }

  /* ── 시간표 ── */
  function todayKey() {
    const d = DAYS[new Date().getDay()];
    return WEEK.includes(d) ? d : CLASS.weekendDay;
  }
  function isWeekend() { const g = new Date().getDay(); return g === 0 || g === 6; }

  WEEK.forEach((d) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = d;
    b.dataset.day = d;
    b.addEventListener("click", () => showDay(d));
    $("dayBtns").appendChild(b);
  });

  function showDay(day) {
    const list = CLASS.timetable[day] || [];
    const tKey = todayKey();
    let label;
    if (day === tKey) label = isWeekend() ? "다음 " + day + "요일" : "오늘";
    else label = day + "요일";
    $("ttDay").textContent = label;
    const ol = $("ttList");
    ol.innerHTML = "";
    list.forEach((subject, i) => {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.textContent = (i + 1) + "교시";
      li.append(b, document.createTextNode(subject));
      ol.appendChild(li);
    });
    $("dayBtns").querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.day === day));
    });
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
