// 햇살 유리창 공방: 조각을 움직이는 규칙과 판정
// 화면이나 그림은 쓰지 않고, 칸 목록([x, y])으로만 계산해요. x는 오른쪽, y는 아래쪽이 +예요.
// 고치면 node tools/sun-window/check_puzzles.js 로 확인해요.
(function (root) {
  "use strict";
  const { PLACES } = typeof module !== "undefined" ? require("./puzzles.js") : root.SunPuzzles;

  // 너비 w, 높이 h인 조각에서 칸 (x, y)가 옮겨 가는 곳. 축은 조각을 둘러싼 네모의 가운데예요.
  const MOVES = {
    S: (x, y) => [x, y],
    LR: (x, y, w) => [w - 1 - x, y],
    UD: (x, y, w, h) => [x, h - 1 - y],
    R90: (x, y, w, h) => [h - 1 - y, x],
    R180: (x, y, w, h) => [w - 1 - x, h - 1 - y],
    R270: (x, y, w) => [y, w - 1 - x],
  };
  // 거꾸로 된 움직임. 90도와 270도는 서로 거꾸로이고, 나머지는 자기 자신이에요.
  const BACK = { S: "S", LR: "LR", UD: "UD", R90: "R270", R180: "R180", R270: "R90" };
  const STATE = { OK: "맞음", PICTURE: "그림이 다름", AWAY: "다른 자리", OUT: "안 끼움" };

  const boxSize = (cells) => ({ w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 });
  const moveCells = (cells, move) => { const { w, h } = boxSize(cells); return cells.map(([x, y]) => MOVES[move](x, y, w, h)); };
  const sameCells = (a, b) => a.length === b.length && a.every(([x, y]) => b.some((c) => c[0] === x && c[1] === y));

  // 유리창의 크기. 작업대도 늘 이 크기를 따라가요(5x4, 6x4, 6x5).
  const size = (puzzle) => ({ W: puzzle.answer[0].length, H: puzzle.answer.length });
  const placeOf = (puzzle) => PLACES.find((p) => p.id === puzzle.id.split("-")[0]);
  const isClear = (puzzle) => puzzle.id.split("-")[1] === "5";
  const pieceKeys = (puzzle) => Object.keys(puzzle.moves).sort();

  // 제자리: 창에서 조각이 차지하는 칸(cells)과, 그 칸을 둘러싼 네모의 왼쪽 위(x, y)
  function home(puzzle, key) {
    const cells = [];
    puzzle.answer.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === key) cells.push([x, y]); }));
    return { x: Math.min(...cells.map((c) => c[0])), y: Math.min(...cells.map((c) => c[1])), cells };
  }
  // 처음 모양: 제자리 모양에 거꾸로 된 움직임을 해서 만들어요.
  function startCells(puzzle, key) {
    const at = home(puzzle, key);
    return moveCells(at.cells.map(([x, y]) => [x - at.x, y - at.y]), BACK[puzzle.moves[key]]);
  }
  // 처음 모양에서 move를 한 번 한 모양
  const movedCells = (puzzle, key, move) => moveCells(startCells(puzzle, key), move);

  // 표시 칸: 처음 모양의 맨 윗줄에서 가장 왼쪽 칸이에요.
  // 움직인 뒤에도 처음에 정한 그 칸을 따라가요. 맨 윗줄 왼쪽 칸을 새로 찾지 않아요.
  function markCell(puzzle, key, move) {
    const cells = startCells(puzzle, key), { w, h } = boxSize(cells);
    const [x, y] = cells.reduce((a, b) => (b[1] < a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
    return MOVES[move](x, y, w, h);
  }

  // 도서관의 밀기 거리. 유리창과 작업대는 한 칸 띄고 이어지고, 창의 맨 왼쪽 위 칸이 (0, 0)이에요.
  // 가로 화면은 왼쪽으로, 세로 화면은 위쪽으로 밀어요. from과 to는 표시 칸의 처음 자리와 제자리예요.
  function slide(puzzle, key, portrait) {
    const { W, H } = size(puzzle), { w, h } = boxSize(startCells(puzzle, key));
    const at = home(puzzle, key), [mx, my] = markCell(puzzle, key, "S");
    const to = [at.x + mx, at.y + my];
    // 작업대 가운데에 놓고, 반 칸이 남으면 왼쪽이나 위쪽으로 붙여요.
    const from = portrait ? [to[0], H + 1 + Math.floor((H - h) / 2) + my] : [W + 1 + Math.floor((W - w) / 2) + mx, to[1]];
    return { from, to, steps: portrait ? from[1] - to[1] : from[0] - to[0] };
  }

  // 판정. placed에는 지금 창에 끼워진 조각만 넣어요: { A: { move, x, y } }
  // move는 처음 모양에서 한 움직임, x와 y는 조각을 둘러싼 네모의 왼쪽 위 칸이에요.
  // 앞의 판정을 기억하지 않아요. 조각을 끼우거나 뺄 때마다 다시 부르면 지금 창만 보고 답해요.
  // pieces: 조각마다의 상태, full: 빈자리가 다 찼는지, done: 모두 '맞음'이라 완성인지
  function judge(puzzle, placed) {
    const pieces = {}, filled = new Set();
    pieceKeys(puzzle).forEach((key) => {
      const p = placed[key];
      if (!p) { pieces[key] = STATE.OUT; return; }
      const cells = movedCells(puzzle, key, p.move).map(([x, y]) => [x + p.x, y + p.y]);
      cells.forEach((c) => filled.add(c.join()));
      if (!sameCells(cells, home(puzzle, key).cells)) pieces[key] = STATE.AWAY;
      else pieces[key] = isClear(puzzle) || p.move === puzzle.moves[key] ? STATE.OK : STATE.PICTURE;
    });
    const full = puzzle.answer.every((row, y) => [...row].every((ch, x) => ch === "." || filled.has(x + "," + y)));
    return { pieces, full, done: Object.values(pieces).every((s) => s === STATE.OK) };
  }

  const api = { STATE, size, placeOf, isClear, pieceKeys, home, startCells, movedCells, markCell, slide, judge };
  root.SunRules = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
