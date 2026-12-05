// 로봇 코비의 탈출 공장 — 자물쇠 퍼즐 데이터
// 퍼즐을 더하거나 고칠 때는 이 파일만 바꾸면 돼요.
// 고친 뒤에는 검사를 돌려 보세요:  node tools/escape-factory/check_levels.js
"use strict";

// ───────────── 자물쇠 4개 ─────────────
// short: 공장 지도 문에 쓰는 한 단어   icon: js/icons.js의 아이콘 이름
// spot: 공장 그림(assets/factory.webp) 위에서 이 방 문이 있는 자리(가로 %, 세로 %)
const LOCKS = [
  { id: "order", name: "순서 자물쇠", short: "순서", icon: "route", concept: "순서대로", color: "#e76f51", room: "room-order", spot: { x: 27, y: 30 },
    intro: "화살표 카드를 순서대로 놓아서 코비를 열쇠까지 보내요!" },
  { id: "pixel", name: "픽셀 자물쇠", short: "픽셀", icon: "grid", concept: "픽셀 그림", color: "#2a9d8f", room: "room-pixel", spot: { x: 72, y: 27 },
    intro: "보기 그림이랑 똑같이 칸을 칠해요!" },
  { id: "loop", name: "반복 자물쇠", short: "반복", icon: "repeat", concept: "반복", color: "#8e5bd1", room: "room-loop", spot: { x: 22, y: 64 },
    intro: "되풀이되는 무늬를 찾아서 목걸이를 만들어요!" },
  { id: "bug", name: "버그 자물쇠", short: "버그", icon: "bug", concept: "버그 고치기", color: "#e9a400", room: "room-bug", spot: { x: 77, y: 62 },
    intro: "코비가 엉뚱한 곳으로 가요. 틀린 카드 하나를 찾아 고쳐요!" }
];
// 공장 큰 문(탈출구) 자리
const EXIT_SPOT = { x: 52, y: 84 };

// ───────────── 화살표 카드 ─────────────
const DIRS = {
  U: { dx: 0, dy: -1, name: "위" },
  D: { dx: 0, dy: 1, name: "아래" },
  L: { dx: -1, dy: 0, name: "왼쪽" },
  R: { dx: 1, dy: 0, name: "오른쪽" }
};

// ───────────── 픽셀 색 ─────────────
// 그림 글자 → 색. "." 은 하양(빈칸)이에요.
const COLORS = {
  ".": { hex: "#ffffff", name: "하양" },
  r: { hex: "#e63946", name: "빨강" },
  y: { hex: "#ffd23f", name: "노랑" },
  g: { hex: "#43aa5b", name: "초록" },
  b: { hex: "#3a86ff", name: "파랑" },
  n: { hex: "#8d5a2b", name: "갈색" },
  k: { hex: "#2b2d42", name: "검정" },
  p: { hex: "#ff8fc7", name: "분홍" },
  s: { hex: "#9aa5b1", name: "회색" }
};

// ───────────── 반복 자물쇠 구슬 ─────────────
const BEADS = {
  r: { color: "#e63946", shape: "circle", name: "빨강" },
  b: { color: "#3a86ff", shape: "circle", name: "파랑" },
  y: { color: "#ffd23f", shape: "circle", name: "노랑" },
  g: { color: "#43aa5b", shape: "circle", name: "초록" },
  star: { color: "#f4a261", shape: "star", name: "별" },
  tri: { color: "#8e5bd1", shape: "triangle", name: "세모" },
  heart: { color: "#ff6fa8", shape: "heart", name: "하트" },
  sq: { color: "#2a9d8f", shape: "square", name: "네모" }
};

// ───────────── 단계별 퍼즐 ─────────────
// 지도 글자:  .  빈칸   #  상자(못 지나가요)   S  코비 출발   K  열쇠
const LEVELS = {
  // 1. 순서 자물쇠: 칸 수(명령 수)는 출발에서 열쇠까지 가장 짧은 길이에요. 검사가 계산해서 맞는지 봐 줘요.
  order: [
    { map: ["....",
            "..K.",
            "....",
            ".S.."],
      moves: 3, say: "화살표 카드 3개로 코비를 열쇠까지 보내요." },
    { map: [".....",
            "..K#.",
            ".#.#.",
            ".....",
            "...S."],
      moves: 4, say: "상자는 지나갈 수 없어요. 카드 4개로 가요." },
    { map: ["K....",
            "##...",
            "S....",
            ".....",
            "....."],
      moves: 6, say: "상자를 빙 돌아서 가요. 카드 6개가 필요해요." }
  ],

  // 2. 픽셀 자물쇠: palette는 고를 수 있는 색이에요("." 하양은 지우개처럼 써요).
  pixel: [
    { name: "웃는 얼굴", palette: [".", "r"],
      grid: [".....",
             ".r.r.",
             ".....",
             "r...r",
             ".rrr."],
      say: "보기 그림처럼 빨강으로 칠해요." },
    { name: "나무", palette: [".", "g", "n"],
      grid: ["..gg..",
             ".gggg.",
             "gggggg",
             ".gggg.",
             "..nn..",
             "..nn.."],
      say: "초록과 갈색으로 나무를 칠해요." },
    { name: "로봇 코비", palette: [".", "s", "b", "r"],
      grid: ["...r...",
             "...s...",
             ".sssss.",
             ".sbsbs.",
             ".sssss.",
             ".srrrs.",
             ".sssss."],
      say: "회색, 파랑, 빨강으로 코비 얼굴을 칠해요." }
  ],

  // 3. 반복 자물쇠: target 목걸이를 만들어요. 공장 컨베이어가 7칸이라 놓는 칸(slots)은 모두 7칸이에요.
  //    given: 처음부터 놓여 있는 구슬(이어 가기)
  //    repeat: 반복 카드가 몇 번 반복하는지(없으면 카드가 안 나와요). 반복 카드는 "앞에 놓은 구슬을 모두 N번" 만들어요.
  //    unit: 되풀이되는 묶음 길이(힌트에 써요)   best: 반복 카드로 가장 짧게 만드는 방법(검사에 써요)
  loop: [
    { target: ["r", "b", "r", "b", "r", "b", "r"], given: ["r", "b", "r", "b", "r"], slots: 7, palette: ["r", "b", "y"], unit: 2,
      say: "빨강, 파랑이 되풀이돼요. 다음 구슬 2개를 이어서 놓아요." },
    { target: ["y", "g", "y", "g", "y", "g"], given: [], slots: 7, palette: ["y", "g", "r"], repeat: 3, unit: 2, best: ["y", "g", "rep"],
      say: "목걸이를 만들어요. 반복 카드를 쓰면 별을 하나 더 받아요." },
    { target: ["star", "tri", "star", "tri", "star", "tri", "heart"], given: [], slots: 7, palette: ["star", "tri", "heart", "sq"], repeat: 3, unit: 2, best: ["star", "tri", "rep", "heart"],
      say: "별, 세모가 3번 되풀이되고 마지막에 하트가 있어요. 반복 카드로 짧게 만들어 봐요." }
  ],

  // 4. 버그 자물쇠: prog는 고장 난 명령 줄, fix는 고친 명령 줄이에요(카드 하나만 달라야 해요).
  bug: [
    { map: ["....",
            ".K..",
            "....",
            "S..."],
      prog: ["R", "U", "R"], fix: ["R", "U", "U"],
      say: "코비가 열쇠를 지나쳐요. 틀린 카드 하나를 찾아 고쳐요." },
    { map: [".....",
            ".....",
            "...K.",
            ".....",
            "S...."],
      prog: ["R", "R", "L", "U", "U"], fix: ["R", "R", "R", "U", "U"],
      say: "거꾸로 가는 카드가 있어요. 찾아서 고쳐요." },
    { map: ["....K",
            ".###.",
            ".....",
            ".S...",
            "....."],
      prog: ["R", "R", "R", "U", "L", "U"], fix: ["R", "R", "R", "U", "U", "U"],
      say: "코비가 상자에 부딪혀요. 틀린 카드를 찾아 고쳐요." }
  ]
};

if (typeof module !== "undefined") module.exports = { LOCKS, EXIT_SPOT, DIRS, COLORS, BEADS, LEVELS };
