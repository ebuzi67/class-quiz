// 나율이 한자 카드 — 시간 제한 없는 퀴즈
//  - 그림 보고 한자 4개 중 고르기 / 한자 보고 훈음 4개 중 고르기
//  - 틀리면 그 카드의 그림 이야기를 보여 주고 "아직이에요"로 표시해요
//  - 타이머·점수 순위는 없어요
"use strict";
{
const H = window.Hanja;
if (H && H.D.length) {
const { D, marks, esc, svg, hunEum } = H;
const $ = id => document.getElementById(id);
const view = $("quizView");

const KINDS = { pic: "그림 보고 한자 고르기", han: "한자 보고 훈음 고르기", mix: "섞어서" };
const QUIZ_SIZE = 10; // "10문제"를 고르면 나오는 문제 수

// 고른 설정 (다시 풀기에도 그대로 써요)
const opt = { kind: "pic", range: "all", size: "ten" };
let quiz = null; // 푸는 중이면 { list:[{d, kind, choices, picked}], at }

const shuffle = list => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// 받침이 있으면 "이에요", 없으면 "예요" (흰 백이에요 / 두 이예요)
const ieyo = word => { const c = word.charCodeAt(word.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? "이에요" : "예요"; };
const notyetCount = () => D.filter(d => marks[d.char] === "notyet").length;

// ---------- 1. 시작 화면: 문제 고르기 ----------
function pill(group, value, label, disabled) {
  return `<button class="qo" data-g="${group}" data-v="${value}" aria-pressed="${opt[group] === value}"${disabled ? " disabled" : ""}>${label}</button>`;
}
function rangeSize() { return opt.range === "notyet" ? notyetCount() : D.length; }

function setup() {
  quiz = null;
  const left = notyetCount();
  if (opt.range === "notyet" && !left) opt.range = "all";
  const all = rangeSize();
  view.innerHTML = `<section class="qpanel">
   <h2 class="qtitle" tabindex="-1">퀴즈 풀기</h2>
   <p class="qlead">시간 제한은 없어요. 천천히 생각하고 골라요.</p>
   <h3 class="qh">문제 종류</h3>
   <div class="qopts" role="group" aria-label="문제 종류">${pill("kind", "pic", KINDS.pic)}${pill("kind", "han", KINDS.han)}${pill("kind", "mix", KINDS.mix)}</div>
   <h3 class="qh">어떤 카드로</h3>
   <div class="qopts" role="group" aria-label="어떤 카드로">${pill("range", "all", `전체 ${D.length}자`)}${pill("range", "notyet", `아직이에요 카드만 <small>${left}장</small>`, !left)}</div>
   <h3 class="qh">몇 문제</h3>
   <div class="qopts" role="group" aria-label="몇 문제">${pill("size", "ten", `${Math.min(QUIZ_SIZE, all)}문제`)}${pill("size", "all", `전부 <small>${all}문제</small>`)}</div>
   <button class="qbtn" id="qStart">퀴즈 시작</button>
  </section>`;
}

// ---------- 2. 문제 만들기 ----------
// 보기 3개는 되도록 같은 주제에서 골라요 (너무 쉽지 않게)
function choicesFor(d, kind) {
  const label = x => kind === "pic" ? x.char : hunEum(x);
  const others = D.filter(x => x !== d && label(x) !== label(d));
  const same = shuffle(others.filter(x => x.group === d.group));
  const rest = shuffle(others.filter(x => x.group !== d.group));
  const picks = [];
  for (const x of [...same, ...rest]) {
    if (picks.length === 3) break;
    if (!picks.some(p => label(p) === label(x))) picks.push(x);
  }
  return shuffle([d, ...picks]);
}
function start() {
  const pool = opt.range === "notyet" ? D.filter(d => marks[d.char] === "notyet") : D;
  if (!pool.length) { setup(); return; }
  const n = opt.size === "ten" ? Math.min(QUIZ_SIZE, pool.length) : pool.length;
  const list = shuffle(pool).slice(0, n).map((d, i) => {
    const kind = opt.kind === "mix" ? (i % 2 ? "han" : "pic") : opt.kind; // 섞어서: 번갈아 (문제 순서는 이미 섞여 있어요)
    return { d, kind, choices: choicesFor(d, kind), picked: null };
  });
  quiz = { list, at: 0 };
  ask();
}

// ---------- 3. 문제 화면 ----------
function ask() {
  const q = quiz.list[quiz.at], d = q.d, total = quiz.list.length;
  const answered = q.picked !== null;
  const prompt = q.kind === "pic" ? "이 그림은 어떤 한자일까요?" : "이 한자의 훈과 음은 무엇일까요?";
  const visual = q.kind === "pic"
    ? `<div class="qvis">${svg(d.svg)}</div>`
    : `<div class="qvis"><span class="big">${esc(d.char)}</span></div>`;
  const btns = q.choices.map((c, i) => {
    const label = q.kind === "pic" ? esc(c.char) : esc(hunEum(c));
    let cls = q.kind === "pic" ? "ch han" : "ch txt", note = "";
    if (answered) {
      if (c === d) { cls += " right"; note = `<small>정답</small>`; }
      else if (c === q.picked) { cls += " wrong"; note = `<small>내가 고른 답</small>`; }
      else cls += " dim";
    }
    return `<button class="${cls}" data-k="${i}"${answered ? " disabled" : ""}>${label}${note}</button>`;
  }).join("");
  view.innerHTML = `<section class="qpanel">
   <div class="qhead">
    <span class="qstep">문제 ${quiz.at + 1} / ${total}</span>
    <button class="qstop" id="qStop">그만하기</button>
   </div>
   <div class="qbar" aria-hidden="true"><i style="width:${(quiz.at + (answered ? 1 : 0)) / total * 100}%"></i></div>
   <h2 class="qprompt" tabindex="-1">${prompt}</h2>
   ${visual}
   <div class="choices" role="group" aria-label="보기">${btns}</div>
   <div class="fbwrap" role="status">${answered ? feedback(q) : ""}</div>
  </section>`;
}

function feedback(q) {
  const d = q.d, ok = q.picked === d, last = quiz.at === quiz.list.length - 1;
  const ex = d.example;
  const head = ok
    ? `<h3>맞았어요!</h3><p><span class="fbhan">${esc(d.char)}</span> ${esc(hunEum(d))} · 뜻: ${esc(d.meaning)}</p>`
    : `<h3>아쉬워요. 정답은 <span class="fbhan">${esc(d.char)}</span> ${esc(hunEum(d))}${ieyo(hunEum(d))}.</h3>
       <div class="fbstory">${svg(d.svg)}<p><b>그림 이야기</b> ${esc(d.story)}</p></div>
       <p class="fbex"><span class="w">${esc(ex.word)}</span> ${esc(ex.reading)} · ${esc(ex.meaning)}</p>
       <p class="fbnote">이 카드를 "아직이에요"로 표시했어요. 카드로 다시 익혀 봐요.</p>`;
  return `<div class="fb ${ok ? "ok" : "no"}">${head}</div>
   <button class="qbtn" id="qNext">${last ? "결과 보기" : "다음 문제"}</button>`;
}

function pick(k) {
  const q = quiz.list[quiz.at];
  if (q.picked !== null) return;
  q.picked = q.choices[k];
  if (q.picked !== q.d) { marks[q.d.char] = "notyet"; H.save(); H.refresh(); }
  ask();
  const next = $("qNext");
  next.focus({ preventScroll: true });
  next.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function next() {
  if (quiz.at < quiz.list.length - 1) { quiz.at++; ask(); view.querySelector(".qprompt").focus({ preventScroll: true }); scrollTo({ top: 0, behavior: "smooth" }); }
  else result();
}

// ---------- 4. 다 풀었을 때 ----------
function result() {
  const total = quiz.list.length;
  const wrong = quiz.list.filter(q => q.picked !== q.d).map(q => q.d);
  const right = total - wrong.length;
  const msg = !wrong.length ? "모두 맞혔어요! 정말 잘했어요."
    : right >= total / 2 ? "잘했어요! 틀린 카드만 한 번 더 보면 돼요." : "괜찮아요. 틀린 카드를 천천히 다시 익혀 봐요.";
  const tiles = wrong.map(d => `<div class="tile n">${svg(d.svg)}<span class="c">${esc(d.char)}</span><span class="h">${esc(hunEum(d))}</span></div>`).join("");
  view.innerHTML = `<section class="qpanel">
   <h2 class="qtitle" tabindex="-1">다 풀었어요!</h2>
   <p class="qscore">${total}문제 중 <b>${right}</b>문제를 맞혔어요.</p>
   <p class="qlead">${msg}</p>
   ${wrong.length ? `<h3 class="qh">다시 볼 카드 (${wrong.length}장, 아직이에요로 표시했어요)</h3><div class="grid">${tiles}</div>
     <button class="qbtn" id="qReview" data-chars="${esc(wrong.map(d => d.char).join(""))}">틀린 카드 복습하기</button>` : ""}
   <div class="qrow">
    <button class="qbtn line" id="qAgain">다시 풀기</button>
    <button class="qbtn line" id="qHome">퀴즈 처음으로</button>
   </div>
  </section>`;
  quiz.done = true;
  view.querySelector(".qtitle").focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- 누르기 ----------
view.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.classList.contains("qo")) { opt[b.dataset.g] = b.dataset.v; setup(); view.querySelector(`.qo[data-g="${b.dataset.g}"][data-v="${b.dataset.v}"]`).focus(); return; }
  if (b.classList.contains("ch")) { pick(+b.dataset.k); return; }
  switch (b.id) {
    case "qStart": case "qAgain": start(); view.querySelector(".qprompt").focus({ preventScroll: true }); break;
    case "qNext": next(); break;
    case "qStop": case "qHome": setup(); view.querySelector(".qtitle").focus({ preventScroll: true }); break;
    case "qReview": H.reviewCards([...b.dataset.chars]); break;
  }
});
// 노트북: 숫자 1~4로 보기 고르기 (키보드는 없어도 돼요)
document.addEventListener("keydown", e => {
  if (document.body.dataset.view !== "quiz" || !quiz || quiz.done) return;
  const k = "1234".indexOf(e.key);
  if (k >= 0 && quiz.list[quiz.at].picked === null) pick(k);
});

// 퀴즈 탭을 열 때: 푸는 중이면 이어서, 아니면 시작 화면
H.openQuiz = () => { if (!quiz || quiz.done) setup(); else ask(); };
}
}
