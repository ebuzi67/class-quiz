// 로봇 코비의 탈출 공장 — 자물쇠 퍼즐 데이터
// 퍼즐을 더하거나 고칠 때는 이 파일만 바꾸면 돼요.
// 고친 뒤에는 검사를 돌려 보세요:  node tools/escape-factory/check_levels.js
"use strict";

// ───────────── 자물쇠 4개 ─────────────
// short: 공장 지도 문에 쓰는 한 단어   icon: js/icons.js의 아이콘 이름
// spot: 공장 그림(assets/factory.webp) 위에서 이 방 문이 있는 자리(가로 %, 세로 %)
// spot2: 2층 금고 그림(assets/vault.webp) 위에서 도전 방 문이 있는 자리
const LOCKS = [
  { id: "order", name: "순서 자물쇠", short: "순서", icon: "route", concept: "순서대로", color: "#e76f51", room: "room-order", spot: { x: 27, y: 30 }, spot2: { x: 20, y: 31 },
    intro: "화살표 카드를 순서대로 놓아서 코비를 열쇠까지 보내요!",
    introCh: "열쇠가 2개인 길도 있어요. 어느 열쇠부터 주울지 먼저 생각해요!" },
  { id: "pixel", name: "픽셀 자물쇠", short: "픽셀", icon: "grid", concept: "픽셀 그림", color: "#2a9d8f", room: "room-pixel", spot: { x: 72, y: 27 }, spot2: { x: 85, y: 32 },
    intro: "보기 그림이랑 똑같이 칸을 칠해요!",
    introCh: "반쪽만 보이는 그림도 있어요. 거울처럼 반대쪽을 똑같이 칠해요!" },
  { id: "loop", name: "반복 자물쇠", short: "반복", icon: "repeat", concept: "반복", color: "#8e5bd1", room: "room-loop", spot: { x: 22, y: 64 }, spot2: { x: 18, y: 62 },
    intro: "되풀이되는 무늬를 찾아서 목걸이를 만들어요!",
    introCh: "구슬이 칸보다 많아요. 반복 카드를 꼭 써야 해요!" },
  { id: "bug", name: "버그 자물쇠", short: "버그", icon: "bug", concept: "버그 고치기", color: "#e9a400", room: "room-bug", spot: { x: 77, y: 62 }, spot2: { x: 84, y: 66 },
    intro: "코비가 엉뚱한 곳으로 가요. 틀린 카드 하나를 찾아 고쳐요!",
    introCh: "이번엔 틀린 카드가 2개예요. 하나 고치고, 또 하나를 찾아요!" }
];
// 공장 큰 문(탈출구) 자리
const EXIT_SPOT = { x: 52, y: 84 };
// 기본 4개 방(1층) → 도전 4개 방(2층 비밀 금고). 진행의 lock 번호는 0~3이 기본, 4~7이 도전이에요.
const TIERS = [
  { id: "basic", name: "기본", floor: "1층 장난감 공장", map: "factory", key: "key", exit: EXIT_SPOT, door: "1층 문" },
  { id: "challenge", name: "도전", floor: "2층 비밀 금고", map: "vault", key: "key2", exit: { x: 52, y: 82 }, door: "금고 문" }
];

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

// ───────────── 도전 문제 (2층 비밀 금고) ─────────────
// 기본 문제보다 한 번 더 생각해야 해요. 글자 규칙은 기본 문제와 같고, 더 쓰는 것만 적었어요.
//   순서: 지도에 K가 2개면 열쇠 2개를 모두 주워야 해요. moves는 둘 다 줍는 가장 짧은 길이에요.
//   픽셀: mirror: true 면 보기 그림의 왼쪽 반만 보여 줘요(그림은 좌우가 똑같아야 해요).
//   반복: broken 은 고장 난 칸 수(오른쪽 끝부터). 구슬이 놓을 칸보다 많아서 반복 카드를 꼭 써야 해요.
//   버그: 틀린 카드가 2개예요(bugs: 2).
const CHALLENGE = {
  order: [
    { map: ["..#K.",
            "..#..",
            "..#.#",
            ".....",
            "S...."],
      moves: 7, say: "상자 벽 뒤에 열쇠가 있어요. 카드 7개로 가요." },
    { map: [".....",
            ".K#K.",
            ".....",
            "..S.."],
      moves: 7, say: "열쇠 2개를 모두 주워요. 카드 7개로 가요." },
    { map: ["K..#.",
            "##.#.",
            "...K.",
            ".#...",
            "..S.."],
      moves: 8, say: "열쇠 2개를 모두 주워요. 어느 열쇠부터 갈지 생각해요. 카드 8개예요." }
  ],
  pixel: [
    { name: "하트", palette: [".", "r", "p"], mirror: true,
      grid: ["rr..rr",
             "rprrpr",
             "rrrrrr",
             ".rrrr.",
             "..rr..",
             "......"],
      say: "왼쪽 반만 보여요. 거울처럼 오른쪽도 똑같이 칠해요." },
    { name: "우리 집", palette: [".", "r", "y", "b", "n"],
      grid: ["...r...",
             "..rrr..",
             ".rrrrr.",
             ".yyyyy.",
             ".ybyny.",
             ".yyyny.",
             ".yyyny."],
      say: "색이 4가지예요. 줄마다 하나씩 맞춰 칠해요." },
    { name: "나비", palette: [".", "p", "b", "k"], mirror: true,
      grid: ["p.....p",
             "pp...pp",
             "pbpkpbp",
             "ppbkbpp",
             ".ppkpp.",
             "pp.k.pp",
             "p..k..p"],
      say: "나비의 왼쪽 반만 보여요. 가운데 몸통을 기준으로 거울처럼 칠해요." }
  ],
  loop: [
    { target: ["r", "y", "b", "r", "y", "b", "r", "y", "b"], given: [], slots: 7, palette: ["r", "y", "b", "g"], repeat: 3, unit: 3, best: ["r", "y", "b", "rep"],
      say: "구슬이 9개인데 칸은 7칸이에요. 반복 카드를 써야 만들 수 있어요." },
    { target: ["g", "g", "r", "g", "g", "r", "g", "g", "r", "g", "g", "r"], given: [], slots: 7, broken: 3, palette: ["g", "r", "y"], repeat: 4, unit: 3, best: ["g", "g", "r", "rep"],
      say: "고장 난 칸이 있어서 4칸만 쓸 수 있어요. 무엇이 되풀이되는지 찾아요." },
    { target: ["b", "y", "y", "b", "y", "y", "b", "y", "y", "heart", "heart"], given: [], slots: 7, broken: 1, palette: ["b", "y", "heart", "star"], repeat: 3, unit: 3, best: ["b", "y", "y", "rep", "heart", "heart"],
      say: "되풀이되는 무늬 다음에 하트 2개가 있어요. 반복 카드를 어디에 놓을지 생각해요." }
  ],
  bug: [
    { map: [".....",
            "..K..",
            ".....",
            ".....",
            "S...."],
      prog: ["R", "L", "U", "U", "L"], fix: ["R", "R", "U", "U", "U"], bugs: 2,
      say: "틀린 카드가 2개 있어요. 하나씩 찾아 고쳐요." },
    { map: ["K....",
            "##.#.",
            ".....",
            ".#...",
            "...S."],
      prog: ["U", "U", "R", "U", "U", "U", "L"], fix: ["U", "U", "L", "U", "U", "L", "L"], bugs: 2,
      say: "코비가 열쇠와 다른 쪽으로 가요. 틀린 카드 2개를 찾아요." },
    { map: ["....K",
            ".###.",
            ".....",
            "##.#.",
            "S...."],
      prog: ["R", "R", "R", "U", "U", "R", "U", "U"], fix: ["R", "R", "U", "U", "R", "R", "U", "U"], bugs: 2,
      say: "카드가 8개예요. 코비가 상자에 부딪히는 곳을 보고 틀린 카드 2개를 찾아요." }
  ]
};
// 진행 번호(lock 0~7) → 방, 단계 데이터
const lockOf = (n) => LOCKS[n % 4];
const tierOf = (n) => (n >= 4 ? 1 : 0);
const spotOf = (n) => (n >= 4 ? LOCKS[n % 4].spot2 : LOCKS[n % 4].spot);
const levelOf = (n, stage) => (n >= 4 ? CHALLENGE : LEVELS)[LOCKS[n % 4].id][stage];

if (typeof module !== "undefined") module.exports = { LOCKS, EXIT_SPOT, TIERS, DIRS, COLORS, BEADS, LEVELS, CHALLENGE, lockOf, tierOf, spotOf, levelOf };
