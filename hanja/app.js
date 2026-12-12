// 나율이 한자 카드 — 화면 동작
// 한자 50자는 data/hanja-8.json 에 있어요. (고친 뒤: node tools/hanja/make_data_js.js)
"use strict";
{
const D = window.HANJA_8 || [];

// 만든 방법(type) → 화면에 보이는 이름
const TYPE_NAME = {
  pictograph: "그림 글자",
  indicative: "표시 글자",
  compound: "합친 글자",
  phonetic: "뜻+소리 글자",
  borrowed: "빌린 글자",
};
// 주제 묶음은 데이터에 나온 순서대로 (숫자, 자연, 사람, 크기·방향, 생활·나라)
const groups = [...new Set(D.map(d => d.group))];

// 표시 저장: localStorage "hanja.marks.v1" = { "山": "know", "火": "notyet" }
const KEY = "hanja.marks.v1";
const CLS = { know: "k", notyet: "n" }; // 표시 → 화면 모양(css 클래스)
let marks = {};
try { marks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
let filter = "all", flipped = false;

// 지금 보는 카드 묶음(deck): D의 번호를 보는 순서대로 담아요.
//  - 보통: 0~49 차례대로 (섞어 보기를 켜면 섞인 순서)
//  - 복습 모드: 시작할 때 "아직이에요"였던 카드만
let order = D.map((_, i) => i);   // 기본 순서 (섞기를 켜면 섞임)
let shuffled = false;
let review = null;                // 복습 중이면 복습할 글자 목록(Set), 아니면 null
let deck = order.slice();
let pos = 0;                      // deck 안에서 지금 위치
const now = () => deck[pos];      // 지금 카드의 D 번호

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const svg = s => `<svg class="pg" viewBox="0 0 120 120" aria-hidden="true">${s}</svg>`;
const hunEum = d => `${d.hun} ${d.eum}`; // 예: "메 산"
function save() { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch (e) {} }

function draw() {
  const d = D[now()], c = esc(d.char), m = marks[d.char], ex = d.example;
  const tag = m ? `<span class="mark-on ${CLS[m]}">${m === "know" ? "알아요" : "아직이에요"}</span>` : "";
  $("front").innerHTML = `${tag}<div class="pic">${svg(d.svg)}</div><div class="big">${c}</div><div class="hint">눌러서 뒤집어 보세요</div>`;
  $("back").innerHTML = `${tag}<div class="row"><div class="mid">${c}</div><div class="hun">${esc(hunEum(d))}</div></div><p class="mean">뜻: ${esc(d.meaning)}</p>
 <div class="facts"><div><span>획수</span><b>${d.strokes}획</b></div><div><span>만든 방법</span><b>${TYPE_NAME[d.type]}</b></div></div>
 <div class="story"><b>그림 이야기</b> ${esc(d.story)}</div>
 <div class="ex"><span class="w">${esc(ex.word)}</span><span class="r">${esc(ex.reading)}</span><p>${esc(ex.meaning)}</p></div>`;
  $("card").classList.toggle("flip", flipped);
  $("card").setAttribute("aria-label", `${d.char} 카드, ${flipped ? "뒷면: " + hunEum(d) : "앞면"}. 눌러서 뒤집기`);
  $("count").innerHTML = review
    ? `복습 ${pos + 1} / ${deck.length}<span class="tagline">아직이에요 카드만 보고 있어요</span>`
    : `${pos + 1} / ${deck.length}`;
  $("mKnow").setAttribute("aria-pressed", m === "know");
  $("mNot").setAttribute("aria-pressed", m === "notyet");
  const k = D.filter(x => marks[x.char] === "know").length;
  $("kn").textContent = k;
  $("bar").style.width = k / D.length * 100 + "%";
  modes();
  grid();
}

function grid() {
  const pass = d => filter === "all" || (filter === "none" ? !marks[d.char] : marks[d.char] === filter);
  const tile = (d, i) => {
    const m = marks[d.char];
    const said = m === "know" ? ", 알아요" : m === "notyet" ? ", 아직이에요" : "";
    return `<button class="tile ${CLS[m] || ""} ${i === now() ? "cur" : ""}" data-i="${i}" aria-label="${esc(d.char + " " + hunEum(d) + said)}">${svg(d.svg)}<span class="c">${esc(d.char)}</span><span class="h">${esc(hunEum(d))}</span></button>`;
  };
  const html = groups.map(g => {
    const items = D.map((d, i) => [d, i]).filter(([d]) => d.group === g && pass(d));
    if (!items.length) return "";
    return `<div class="group"><h3>${esc(g)}</h3><div class="grid">${items.map(([d, i]) => tile(d, i)).join("")}</div></div>`;
  }).join("");
  $("groups").innerHTML = html || `<p class="empty">여기에 해당하는 카드가 아직 없어요.</p>`;
}

// 복습·섞기 버튼 모양
function modes() {
  const left = D.filter(x => marks[x.char] === "notyet").length;
  const r = $("review");
  r.classList.toggle("on", !!review);
  r.innerHTML = review ? "복습 끝내기" : `아직이에요 복습<small>${left}장</small>`;
  r.disabled = !review && left === 0;
  r.title = r.disabled ? "아직이에요로 표시한 카드가 생기면 복습할 수 있어요" : "";
  $("shuffle").setAttribute("aria-pressed", shuffled);
}

function go(n) {
  // 복습 중 마지막 카드에서 다음으로 가면 한 바퀴를 다 본 거예요
  if (review && n >= deck.length) {
    const still = deck.filter(i => marks[D[i].char] === "notyet").length;
    toast(still ? `한 바퀴 다 봤어요! 아직이에요 카드가 ${still}장 남았어요.` : "한 바퀴 다 봤어요! 이제 모두 알아요로 바뀌었어요.");
  }
  pos = (n + deck.length) % deck.length; flipped = false; draw();
}
function makeDeck() { deck = review ? order.filter(i => review.has(D[i].char)) : order.slice(); }
// 지금 보던 카드가 새 묶음에도 있으면 그 자리에서 계속 봐요
function stayOn(i) { const p = deck.indexOf(i); pos = p < 0 ? 0 : p; }

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function toggleShuffle() {
  const was = now();
  shuffled = !shuffled;
  order = shuffled ? shuffle(D.map((_, i) => i)) : D.map((_, i) => i);
  makeDeck();
  if (shuffled) pos = 0; else stayOn(was);
  flipped = false;
  toast(shuffled ? "카드를 섞었어요." : "원래 순서로 돌아왔어요.");
  draw();
}
function toggleReview() {
  const was = now();
  if (review) {
    review = null; makeDeck(); stayOn(was);
    toast("복습을 끝냈어요. 모든 카드를 보여 줘요.");
    flipped = false; draw();
  } else {
    startReview(D.filter(x => marks[x.char] === "notyet").map(x => x.char));
  }
}
// 정해 준 글자들만 복습 (퀴즈에서 틀린 카드 복습할 때도 써요)
function startReview(chars) {
  chars = chars.filter(c => D.some(d => d.char === c));
  if (!chars.length) return;
  review = new Set(chars); makeDeck(); pos = 0; flipped = false;
  toast(`카드 ${chars.length}장을 복습해요.`);
  draw();
}

// 화면 바꾸기: "card"(카드로 익히기) / "quiz"(퀴즈 풀기)
function showView(v) {
  document.body.dataset.view = v;
  $("cardView").hidden = v !== "card";
  $("quizView").hidden = v !== "quiz";
  document.querySelectorAll(".tab").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === v));
  if (v === "quiz" && window.Hanja.openQuiz) window.Hanja.openQuiz();
  if (v === "card") draw();
  scrollTo({ top: 0 });
}

let toastTimer = 0;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
function flip() { flipped = !flipped; draw(); }
function mark(v) {
  const c = D[now()].char;
  if (marks[c] === v) delete marks[c]; else marks[c] = v; // 같은 버튼을 다시 누르면 표시 지우기
  save(); draw();
}

if (!D.length) {
  $("count").textContent = "한자 데이터를 찾지 못했어요. data/hanja-8.js 파일이 있는지 봐 주세요.";
} else {
  $("card").addEventListener("click", flip);
  $("card").addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
  $("prev").addEventListener("click", () => go(pos - 1));
  $("next").addEventListener("click", () => go(pos + 1));
  $("mKnow").addEventListener("click", () => mark("know"));
  $("mNot").addEventListener("click", () => mark("notyet"));
  $("review").addEventListener("click", toggleReview);
  $("shuffle").addEventListener("click", toggleShuffle);
  document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
  document.querySelectorAll(".ft").forEach(b => b.addEventListener("click", () => {
    filter = b.dataset.f;
    document.querySelectorAll(".ft").forEach(x => x.setAttribute("aria-pressed", x === b));
    grid();
  }));
  $("groups").addEventListener("click", e => {
    const t = e.target.closest(".tile");
    if (!t) return;
    const i = +t.dataset.i;
    if (review && deck.indexOf(i) < 0) { review = null; makeDeck(); toast("복습을 끝내고 고른 카드로 왔어요."); }
    stayOn(i); flipped = false; draw();
    if (innerWidth < 900) $("card").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  // 노트북: ← → 로 넘기기, 스페이스로 뒤집기 (버튼·카드 위에서는 그쪽이 처리)
  document.addEventListener("keydown", e => {
    const t = e.target.closest ? e.target : null;
    if (t && t.closest("input,textarea")) return;
    if (document.body.dataset.view === "quiz") return; // 퀴즈 화면에서는 quiz.js가 처리
    if (e.key === "ArrowLeft") go(pos - 1);
    if (e.key === "ArrowRight") go(pos + 1);
    if (e.key === " " && !(t && t.closest("button,.card"))) { e.preventDefault(); flip(); }
  });
  // 태블릿: 카드를 좌우로 밀어서 넘기기
  let sx = null;
  $("card").addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
  $("card").addEventListener("touchend", e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) { e.preventDefault(); go(dx < 0 ? pos + 1 : pos - 1); }
  });
  draw();
}

// quiz.js가 함께 쓰는 것들
window.Hanja = {
  D, marks, save, svg, esc, hunEum, toast, TYPE_NAME,
  refresh: draw,                                   // 위쪽 진행 막대 등 다시 그리기
  reviewCards(chars) { showView("card"); startReview(chars); },
  showView,
};
document.body.dataset.view = "card";
}
