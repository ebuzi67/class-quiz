// 교실 학습 앱 모음 소개 (온보딩 3장 + 아래 다이얼)
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slides = $("slides");
  const pages = [...slides.children];
  const dial = $("dial");
  let page = 0;

  /* ── 단계 점 ── */
  pages.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", (i + 1) + "번째 화면");
    b.addEventListener("click", () => goTo(i));
    $("dots").appendChild(b);
  });

  function goTo(i) {
    slides.scrollTo({ left: i * slides.clientWidth, behavior: reduce ? "auto" : "smooth" });
    setPage(i);
  }
  function setPage(i) {
    if (i === page && $("dots").children[i].getAttribute("aria-selected") === "true") return;
    page = i;
    [...$("dots").children].forEach((b, k) => b.setAttribute("aria-selected", String(k === i)));
    pages.forEach((p, k) => p.setAttribute("aria-hidden", String(k !== i)));
    const last = i === pages.length - 1;
    $("foot").classList.toggle("gone", last);
    pages[pages.length - 1].classList.toggle("show", last);
    openDial(last);
  }
  let scrollTimer;
  slides.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => setPage(Math.round(slides.scrollLeft / slides.clientWidth)), 60);
  });
  $("nextBtn").addEventListener("click", () => goTo(Math.min(page + 1, pages.length - 1)));
  $("skipBtn").addEventListener("click", () => goTo(pages.length - 1));
  addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest(".dial")) return;
    if (e.key === "ArrowRight") goTo(Math.min(page + 1, pages.length - 1));
    if (e.key === "ArrowLeft") goTo(Math.max(page - 1, 0));
  });
  addEventListener("resize", () => { slides.scrollLeft = page * slides.clientWidth; layout(); });

  /* ── 3번 화면 말풍선 (누르면 그 앱으로) ── */
  const TALKS = [
    ["유럽 탐방", "사회 시간, 유럽 여행 떠나기"],
    ["체육시간", "비 오는 날 교실에서 체육"],
    ["로봇 코비의 탈출 공장", "짝꿍과 말로 푸는 코딩 방탈출"],
    ["레이싱퀴즈", "단원 끝, 퀴즈 경주로 복습"],
  ];
  TALKS.forEach(([name, text]) => {
    const app = APPS.find((a) => a.name === name);
    if (!app) return;
    const a = document.createElement("a");
    a.className = "talk";
    a.href = app.path;
    const img = document.createElement("img");
    img.src = app.icon; img.alt = "";
    a.append(img, document.createTextNode(text));
    $("talks").appendChild(a);
  });

  /* ── 다이얼 ── */
  const STEP = 360 / APPS.length;
  const items = APPS.map((app) => {
    const a = document.createElement("a");
    a.className = "app";
    a.href = app.path;
    a.setAttribute("aria-label", app.name + " (" + app.subject + ")");
    a.innerHTML = '<span class="pic"><img alt="" draggable="false"></span><span class="nm"></span>';
    a.querySelector("img").src = app.icon;
    a.querySelector(".nm").textContent = app.short;
    $("ring").appendChild(a);
    return a;
  });
  let rot = 0, target = 0, anim = null, topIdx = -1;

  const norm = (d) => { d = ((d % 360) + 360) % 360; return d > 180 ? d - 360 : d; };

  function layout() {
    const W = dial.clientWidth, H = dial.clientHeight;
    const cx = W / 2, cy = H - 61;
    const R = Math.min(W / 2 - 44, 170);
    let best = 999, bestI = 0;
    items.forEach((el, i) => {
      const a = norm(i * STEP + rot);
      const rad = a * 0.85 * Math.PI / 180; // 양 끝 아이콘이 화면 밖으로 나가지 않게 조금 모아요
      const x = cx + R * Math.sin(rad), y = cy - R * Math.cos(rad);
      el.style.transform = "translate(" + (x - 38) + "px," + (y - 31) + "px)";
      const vis = Math.abs(a) <= 100;
      el.style.opacity = vis ? String(1 - Math.max(0, Math.abs(a) - 70) / 40) : "0";
      el.style.pointerEvents = vis ? "" : "none";
      el.tabIndex = dial.classList.contains("open") ? 0 : -1;
      if (Math.abs(a) < best) { best = Math.abs(a); bestI = i; }
    });
    if (bestI !== topIdx) {
      topIdx = bestI;
      items.forEach((el, i) => el.classList.toggle("top", i === bestI));
      const app = APPS[bestI];
      $("nowApp").innerHTML = "";
      const b = document.createElement("b"); b.textContent = app.name;
      const i = document.createElement("i"); i.textContent = " · " + app.subject;
      $("nowApp").append(b, i, document.createElement("br"), document.createTextNode(app.desc));
    }
  }

  function animateTo(t) {
    target = t;
    if (reduce) { rot = target; layout(); return; }
    if (anim) return;
    (function step() {
      rot += (target - rot) * 0.18;
      if (Math.abs(target - rot) < 0.2) { rot = target; anim = null; layout(); return; }
      layout();
      anim = requestAnimationFrame(step);
    })();
  }
  const snap = () => animateTo(Math.round(rot / STEP) * STEP);
  function bringToTop(i) { // 가장 가까운 쪽으로 돌려서 i번 앱을 맨 위로
    const want = -i * STEP;
    animateTo(rot + norm(want - rot));
  }

  $("turnL").addEventListener("click", () => animateTo(Math.round(target / STEP) * STEP + STEP)); // 왼쪽 앱이 위로
  $("turnR").addEventListener("click", () => animateTo(Math.round(target / STEP) * STEP - STEP)); // 오른쪽 앱이 위로
  items.forEach((el, i) => el.addEventListener("focus", () => bringToTop(i)));
  dial.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const next = (topIdx + (e.key === "ArrowRight" ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    }
  });

  /* 손가락·마우스로 돌리기: 조금이라도 끌면 클릭(이동)은 막아요 */
  let down = null, dragged = false;
  dial.addEventListener("pointerdown", (e) => {
    if (!dial.classList.contains("open") || e.target.closest(".hub, .turn")) return;
    down = { x: e.clientX, rot: rot };
    dragged = false;
  });
  addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 8) dragged = true;
    if (dragged) {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      rot = target = down.rot + dx * 0.45;
      layout();
    }
  });
  addEventListener("pointerup", () => { if (down) { down = null; if (dragged) snap(); } });
  addEventListener("pointercancel", () => { if (down) { down = null; snap(); } });
  dial.addEventListener("click", (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  dial.addEventListener("wheel", (e) => {
    if (!dial.classList.contains("open")) return;
    e.preventDefault();
    animateTo(Math.round(target / STEP) * STEP + (e.deltaY + e.deltaX > 0 ? STEP : -STEP));
  }, { passive: false });
  dial.addEventListener("dragstart", (e) => e.preventDefault());

  /* 가운데 동그라미: 닫혀 있으면 다이얼 열기, 열려 있으면 문의하기 */
  $("hub").addEventListener("click", () => {
    if (!dial.classList.contains("open")) goTo(pages.length - 1);
    else openAsk();
  });
  function openDial(open) {
    dial.classList.toggle("open", open);
    dial.classList.toggle("closed", !open);
    $("hubLabel").textContent = open ? "문의하기" : "앱 보기";
    $("hub").setAttribute("aria-label", open ? "문의하기 창 열기" : "앱 다이얼 열기");
    layout();
  }

  /* ── 문의하기 창 ── */
  const sheet = $("askSheet");
  FAQ.forEach(([q, a]) => {
    const d = document.createElement("details");
    const sm = document.createElement("summary"); sm.textContent = q;
    const p = document.createElement("p"); p.textContent = a;
    d.append(sm, p);
    $("faq").appendChild(d);
  });
  if (CONTACT_FORM) $("askLink").href = CONTACT_FORM;
  else $("askBox").hidden = true;
  function openAsk() {
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", "");
  }
  $("askClose").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); }); // 바깥을 누르면 닫기

  setPage(0);
  layout();

  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
