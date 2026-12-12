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
let cur = 0, filter = "all", flipped = false;

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const svg = s => `<svg class="pg" viewBox="0 0 120 120" aria-hidden="true">${s}</svg>`;
const hunEum = d => `${d.hun} ${d.eum}`; // 예: "메 산"
function save() { try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch (e) {} }

function draw() {
  const d = D[cur], c = esc(d.char), m = marks[d.char], ex = d.example;
  const tag = m ? `<span class="mark-on ${CLS[m]}">${m === "know" ? "알아요" : "아직이에요"}</span>` : "";
  $("front").innerHTML = `${tag}<div class="pic">${svg(d.svg)}</div><div class="big">${c}</div><div class="hint">눌러서 뒤집어 보세요</div>`;
  $("back").innerHTML = `${tag}<div class="row"><div class="mid">${c}</div><div class="hun">${esc(hunEum(d))}</div></div><p class="mean">뜻: ${esc(d.meaning)}</p>
 <div class="facts"><div><span>획수</span><b>${d.strokes}획</b></div><div><span>만든 방법</span><b>${TYPE_NAME[d.type]}</b></div></div>
 <div class="story"><b>그림 이야기</b> ${esc(d.story)}</div>
 <div class="ex"><span class="w">${esc(ex.word)}</span><span class="r">${esc(ex.reading)}</span><p>${esc(ex.meaning)}</p></div>`;
  $("card").classList.toggle("flip", flipped);
  $("card").setAttribute("aria-label", `${d.char} 카드, ${flipped ? "뒷면: " + hunEum(d) : "앞면"}. 눌러서 뒤집기`);
  $("count").textContent = `${cur + 1} / ${D.length}`;
  $("mKnow").setAttribute("aria-pressed", m === "know");
  $("mNot").setAttribute("aria-pressed", m === "notyet");
  const k = D.filter(x => marks[x.char] === "know").length;
  $("kn").textContent = k;
  $("bar").style.width = k / D.length * 100 + "%";
  grid();
}

function grid() {
  const pass = d => filter === "all" || (filter === "none" ? !marks[d.char] : marks[d.char] === filter);
  const tile = (d, i) => {
    const m = marks[d.char];
    const said = m === "know" ? ", 알아요" : m === "notyet" ? ", 아직이에요" : "";
    return `<button class="tile ${CLS[m] || ""} ${i === cur ? "cur" : ""}" data-i="${i}" aria-label="${esc(d.char + " " + hunEum(d) + said)}">${svg(d.svg)}<span class="c">${esc(d.char)}</span><span class="h">${esc(hunEum(d))}</span></button>`;
  };
  const html = groups.map(g => {
    const items = D.map((d, i) => [d, i]).filter(([d]) => d.group === g && pass(d));
    if (!items.length) return "";
    return `<div class="group"><h3>${esc(g)}</h3><div class="grid">${items.map(([d, i]) => tile(d, i)).join("")}</div></div>`;
  }).join("");
  $("groups").innerHTML = html || `<p class="empty">여기에 해당하는 카드가 아직 없어요.</p>`;
}

function go(n) { cur = (n + D.length) % D.length; flipped = false; draw(); }
function flip() { flipped = !flipped; draw(); }
function mark(v) {
  const c = D[cur].char;
  if (marks[c] === v) delete marks[c]; else marks[c] = v; // 같은 버튼을 다시 누르면 표시 지우기
  save(); draw();
}

if (!D.length) {
  $("count").textContent = "한자 데이터를 찾지 못했어요. data/hanja-8.js 파일이 있는지 봐 주세요.";
} else {
  $("card").addEventListener("click", flip);
  $("card").addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
  $("prev").addEventListener("click", () => go(cur - 1));
  $("next").addEventListener("click", () => go(cur + 1));
  $("mKnow").addEventListener("click", () => mark("know"));
  $("mNot").addEventListener("click", () => mark("notyet"));
  document.querySelectorAll(".ft").forEach(b => b.addEventListener("click", () => {
    filter = b.dataset.f;
    document.querySelectorAll(".ft").forEach(x => x.setAttribute("aria-pressed", x === b));
    grid();
  }));
  $("groups").addEventListener("click", e => {
    const t = e.target.closest(".tile");
    if (!t) return;
    go(+t.dataset.i);
    if (innerWidth < 900) $("card").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  // 노트북: ← → 로 넘기기, 스페이스로 뒤집기 (버튼·카드 위에서는 그쪽이 처리)
  document.addEventListener("keydown", e => {
    const t = e.target.closest ? e.target : null;
    if (t && t.closest("input,textarea")) return;
    if (e.key === "ArrowLeft") go(cur - 1);
    if (e.key === "ArrowRight") go(cur + 1);
    if (e.key === " " && !(t && t.closest("button,.card"))) { e.preventDefault(); flip(); }
  });
  // 태블릿: 카드를 좌우로 밀어서 넘기기
  let sx = null;
  $("card").addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
  $("card").addEventListener("touchend", e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) { e.preventDefault(); go(dx < 0 ? cur + 1 : cur - 1); }
  });
  draw();
}
}
