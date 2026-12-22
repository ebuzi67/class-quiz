// 햇살 유리창 공방 1단계 검사: node tools/sun-window/check_puzzles.js
// 유리창 20장 자료(js/puzzles.js)와 규칙(js/rules.js)을 확인하고, 일부러 망가뜨린 자료와 규칙을 잡아내는지도 봐요.
// 규칙 파일의 계산을 그대로 믿지 않아요. 처음 모양은 아래 표에서 읽고, 움직임과 풀이는 여기서 다른 방법으로 다시 계산해요.
const fs = require("fs"), path = require("path");
const APP = path.join(__dirname, "../../math/sun-window/js");
const DATA = require(path.join(APP, "puzzles.js"));

// ── 설계서에 적힌 값 ──
const VILLAGE = { library: ["S"], post: ["S", "LR", "UD"], greenhouse: ["S", "R90", "R180", "R270"], market: ["S", "LR", "UD", "R90", "R180", "R270"] };
const SIZE = { library: [5, 4], post: [6, 4], greenhouse: [6, 4], market: [6, 5] };
const TOTAL = { S: 35, LR: 9, UD: 9, R90: 8, R180: 6, R270: 5 };
// 창마다 조각 수와 빈칸 수
const COUNT = {
  library: [[3, 12], [3, 12], [3, 12], [4, 14], [4, 15]], post: [[3, 13], [3, 13], [3, 13], [3, 14], [4, 18]],
  greenhouse: [[3, 13], [3, 14], [3, 14], [4, 17], [4, 18]], market: [[4, 19], [4, 17], [4, 18], [5, 22], [5, 24]],
};
// 뒤집거나 돌려야 하는 조각의 처음 모양. 빗금(/)은 다음 줄이에요. 여기에 없는 조각은 answer와 같은 모양이에요.
const START = {
  "post-1": { A: "#../###" },
  "post-2": { A: "#./#./##" },
  "post-3": { A: "#./#./#./##", B: "#./##/##" },
  "post-4": { A: "####/...#", B: "..#/###", C: ".#/.#/##/.#" },
  "post-5": { A: "####/...#", B: "##/##/.#", C: "..##/###." },
  "greenhouse-1": { A: "#./#./##/.#" },
  "greenhouse-2": { A: ".#/##/#./#." },
  "greenhouse-3": { A: ".#../####", B: "##/#./#./#." },
  "greenhouse-4": { A: "#./#./##", B: "..##/###.", C: "##./###" },
  "greenhouse-5": { A: "####/#...", B: "####/.#..", C: "#./#./##" },
  "market-1": { A: "##../.###", B: "#./#./##/#." },
  "market-2": { A: ".#/.#/##/#.", B: ".#./###/#..", C: "#./#./##" },
  "market-3": { A: "###/..#", B: ".#/##/#./#.", C: "#./#./##/#." },
  "market-4": { A: "##/#./#./#.", B: "###/#..", C: ".#/##/#./#.", D: ".#/##/.#/.#" },
  "market-5": { A: "##./###", B: "##/#./#.", C: "##./.##/.#.", D: ".#/.#/.#/##", E: "#./##/.#/.#" },
};
// 다르게 움직여도 칸이 그대로라, 그림을 봐야 하는 조각 9개와 맑은 유리 조각 2개
const LOOK = ["post-1 C", "post-2 C", "post-3 C", "greenhouse-1 B", "greenhouse-2 B", "market-1 D", "market-2 D", "market-3 D", "market-4 E"];
const CLEAR = ["post-5 D", "greenhouse-5 D"];
// 도서관 별표 조각의 표시 칸: 제자리, 가로 화면 처음과 칸 수, 세로 화면 처음과 칸 수
const SLIDE = {
  "library-1": [[0, 0], [6, 0], 6, [0, 6], 6], "library-2": [[1, 1], [7, 1], 6, [1, 5], 4], "library-3": [[3, 0], [8, 0], 5, [3, 5], 5],
  "library-4": [[1, 2], [8, 2], 7, [1, 6], 4], "library-5": [[4, 0], [8, 0], 4, [4, 5], 5],
};
// 움직임의 뜻을 눈으로 확인하는 보기. ㄴ 모양 하나를 한 번씩 움직인 모습이에요.
const SAMPLE = { S: "#./#./##", LR: ".#/.#/##", UD: "##/#./#.", R90: "###/#..", R180: "##/.#/.#", R270: "..#/###" };

// ── 규칙 파일과 다른 방법으로 하는 계산 ──
// 원점을 축으로 부호를 바꾸거나 돌린 다음, 왼쪽 위로 밀어 붙여요.
const TURN = { S: (x, y) => [x, y], LR: (x, y) => [-x, y], UD: (x, y) => [x, -y], R90: (x, y) => [-y, x], R180: (x, y) => [-x, -y], R270: (x, y) => [y, -x] };
const ALL = Object.keys(TURN);
const corner = (c) => [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1]))];
const name = (c) => c.map((p) => p.join()).sort().join(" ");
const parse = (text, ch = "#") => text.split("/").flatMap((r, y) => [...r].flatMap((k, x) => (k === ch ? [[x, y]] : [])));
const toCorner = (c) => { const [a, b] = corner(c); return c.map(([x, y]) => [x - a, y - b]); };
const turn = (c, m) => toCorner(c.map(([x, y]) => TURN[m](x, y)));
const same = (a, b) => name(a) === name(b);
const show = (c) => { const g = []; toCorner(c).forEach(([x, y]) => { (g[y] ||= [])[x] = "#"; }); const w = Math.max(...g.map((r) => r.length)); return g.map((r) => Array.from({ length: w }, (_, x) => r[x] || ".").join("")).join("/"); };
function oneLump(c) {
  const left = new Set(c.map((p) => p.join())), todo = [c[0]]; left.delete(c[0].join());
  while (todo.length) { const [x, y] = todo.pop(); [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach((q) => { if (left.delete(q.join())) todo.push(q); }); }
  return !left.size;
}
// 빈자리를 채우는 방법을 모두 찾아요. 맨 앞 빈칸부터, 그 칸을 덮을 수 있는 조각을 하나씩 놓아 봐요.
// 움직임이 달라도 놓인 칸이 같으면 같은 방법이에요. 40가지에서 멈춰요.
function solve(hole, W, H, starts, moves) {
  const bit = ([x, y]) => 1n << BigInt(y * W + x), mask = (c) => c.reduce((a, p) => a | bit(p), 0n);
  const keys = Object.keys(starts), found = new Set();
  const spots = keys.map((k) => { const s = new Set(); moves.forEach((m) => { const c = turn(starts[k], m);
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const at = c.map(([x, y]) => [x + a, y + b]); if (at.every(([x, y]) => x < W && y < H)) s.add(mask(at)); } }); return [...s]; });
  (function go(left, used) {
    if (found.size >= 40) return;
    if (!left) { if (used.every(Boolean)) found.add(used.join()); return; }
    const first = left & -left;
    keys.forEach((_, i) => { if (!used[i]) spots[i].forEach((s) => { if ((s & first) && (s & left) === s) { const u = [...used]; u[i] = s; go(left ^ s, u); } }); });
  })(mask(hole), keys.map(() => 0n));
  return found.size;
}

// ── 검사 ── 문제마다 [검사 번호, 어디, 무엇]을 모아요.
const TITLE = { 1: "칸 배치가 하나", 2: "한 번의 움직임으로 맞음", 3: "꼭 필요한 움직임", 4: "움직임이 하나", 5: "합계", 6: "한 덩어리, 창 안", 7: "처음 모양 표", 8: "모양이 그대로인 조각 11개", 9: "끼우고 뺄 때의 판정", 10: "도서관 밀기 거리와 표시 칸", 11: "창과 작업대 크기" };
function check(PUZZLES, PLACES, R, table = START) {
  const bad = [], add = (n, where, what) => bad.push([n, where, what]), lines = [], total = {}, symmetric = [];
  let pieces = 0, only = 0, moved = 0;
  // 규칙 파일이 뜻대로 움직이는지 먼저 ㄴ 모양으로 봐요.
  const sample = { id: "post-0", answer: SAMPLE.S.split("/").map((r) => r.replace(/#/g, "A")), moves: { A: "S" }, star: "A" };
  ALL.forEach((m) => { if (show(R.movedCells(sample, "A", m)) !== SAMPLE[m]) add(2, "ㄴ 모양 보기", `${m} 결과가 ${show(R.movedCells(sample, "A", m))}예요. ${SAMPLE[m]}이어야 해요`); });
  Object.keys(VILLAGE).forEach((v) => { const p = PLACES.find((q) => q.id === v); if (!p || [...p.moves].sort().join() !== [...VILLAGE[v]].sort().join()) add(4, v, "쓸 수 있는 움직임이 설계서와 달라요"); });
  const ids = Object.keys(VILLAGE).flatMap((v) => [1, 2, 3, 4, 5].map((n) => `${v}-${n}`));
  if (PUZZLES.map((q) => q.id).join() !== ids.join()) add(5, "전체", `창이 ${PUZZLES.length}장이거나 차례와 이름이 달라요. 20장이어야 해요`);

  PUZZLES.forEach((q) => {
    const [v, n] = q.id.split("-"), [W, H] = SIZE[v], own = VILLAGE[v], keys = Object.keys(q.moves).sort(), clear = n === "5";
    // 6, 11: 창의 크기와 칸
    if (q.answer.length !== H || q.answer.some((r) => r.length !== W)) { add(6, q.id, `창이 ${W}x${H}칸이 아니에요`); return; }
    const s = R.size(q); if (s.W !== W || s.H !== H) add(11, q.id, `크기가 ${s.W}x${s.H}로 나와요. ${W}x${H}이어야 해요`);
    const letters = [...new Set(q.answer.join("").replace(/\./g, ""))].sort();
    if (letters.join() !== keys.join()) { add(6, q.id, `answer의 조각(${letters})과 moves의 조각(${keys})이 달라요`); return; }
    const home = {}, start = {}, hole = [];
    keys.forEach((k) => { home[k] = parse(q.answer.join("/"), k); hole.push(...home[k]); start[k] = table[q.id]?.[k] ? parse(table[q.id][k]) : toCorner(home[k]); });
    const [np, nc] = COUNT[v][n - 1];
    if (keys.length !== np || hole.length !== nc) add(5, q.id, `조각 ${keys.length}개, 빈칸 ${hole.length}칸이에요. ${np}개, ${nc}칸이어야 해요`);
    if (!keys.includes(q.star) || (v === "library") !== (q.moves[q.star] === "S")) add(4, q.id, `별표 조각(${q.star})이 알맞지 않아요`);
    // 1, 3: 풀이 세기
    const mine = solve(hole, W, H, start, own), six = v === "library" ? mine : solve(hole, W, H, start, ALL);
    if (mine !== 1) add(1, q.id, `그 마을의 움직임으로 채우는 방법이 ${mine}가지예요`);
    if (six !== 1) add(1, q.id, `여섯 움직임으로 채우는 방법이 ${six}가지예요`);
    if (v !== "library" && solve(hole, W, H, start, ["S"])) add(3, q.id, "밀기만으로 풀려요");
    if (v === "market" && solve(hole, W, H, start, ["S", "LR", "UD"])) add(3, q.id, "뒤집기만으로 풀려요");
    if (v === "market" && solve(hole, W, H, start, ["S", "R90", "R180", "R270"])) add(3, q.id, "돌리기만으로 풀려요");

    const right = {}; keys.forEach((k) => { const [x, y] = corner(home[k]); right[k] = { move: q.moves[k], x, y }; });
    keys.forEach((k) => {
      const at = `${q.id} ${k}`, m = q.moves[k], goal = toCorner(home[k]); pieces++; total[m] = (total[m] || 0) + 1;
      if (!ALL.includes(m)) { add(4, at, `모르는 움직임 ${m}`); return; }
      if (!oneLump(home[k])) add(6, at, "조각이 떨어져 있어요");
      // 2, 4, 7, 8: 움직임
      if (!same(turn(start[k], m), goal)) add(2, at, `처음 모양에서 ${m} 한 번으로 제자리에 맞지 않아요`);
      const got = R.startCells(q, k); if (!same(got, start[k])) add(7, at, `처음 모양이 ${show(got)}예요. 표에는 ${show(start[k])}예요`);
      const fits = own.filter((o) => same(turn(start[k], o), goal)); if (fits.length === 1) only++;
      if (m !== "S") { moved++;
        if (new Set(ALL.map((o) => name(turn(start[k], o)))).size !== 6) add(4, at, "움직임 여섯 개의 결과가 서로 다르지 않아요");
        const all = ALL.filter((o) => same(turn(start[k], o), goal)); if (all.join() !== m) add(4, at, `맞는 움직임이 ${all.join(", ") || "없어요"}`);
      } else if (fits.length > 1) symmetric.push(at);
      // 규칙 파일의 계산을 여섯 움직임 모두 견주어요. 표시 칸은 처음 칸을 따라가야 해요.
      const mark = [...start[k]].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
      ALL.forEach((o) => {
        const raw = start[k].map(([x, y]) => TURN[o](x, y)), [cx, cy] = corner(raw), [mx, my] = TURN[o](...mark);
        if (!same(R.movedCells(q, k, o), turn(start[k], o))) add(2, at, `규칙 파일의 ${o} 결과가 달라요`);
        if (R.markCell(q, k, o).join() !== [mx - cx, my - cy].join()) add(10, at, `${o} 다음의 표시 칸이 처음 칸을 따라가지 않아요`);
      });
      own.forEach((o) => { const c = turn(start[k], o); if (c.some(([x, y]) => x >= W || y >= H)) add(11, at, `${o} 다음에 작업대 ${W}x${H}칸을 벗어나요`); });
      // 8, 9: 제자리에 다르게 움직여 끼웠을 때
      own.filter((o) => o !== m).forEach((o) => {
        const j = R.judge(q, { ...right, [k]: { ...right[k], move: o } }), want = !fits.includes(o) ? "다른 자리" : clear ? "맞음" : "그림이 다름";
        if (j.pieces[k] !== want || j.done !== (want === "맞음")) add(8, at, `${o}로 끼우면 '${j.pieces[k]}'${j.done ? ", 완성" : ""}이 나와요. '${want}'이어야 해요`);
        if (fits.includes(o) && !j.full) add(8, at, `${o}로 끼워도 빈자리는 다 찬 것이어야 해요`);
        keys.filter((x) => x !== k).forEach((x) => { if (j.pieces[x] !== "맞음") add(9, at, `다른 조각 ${x}의 판정까지 바뀌어요`); });
      });
      const off = R.judge(q, { [k]: { ...right[k], x: right[k].x + 1 } }); if (off.pieces[k] !== "다른 자리" || off.done) add(9, at, "한 칸 옆에 놓아도 제자리라고 해요");
    });

    // 9: 하나씩 끼우고, 하나씩 빼고, 다시 끼우면서 지금 창만 보고 답하는지
    const now = {}, look = (when) => {
      const j = R.judge(q, now), all = keys.every((k) => now[k]);
      keys.forEach((k) => { const want = now[k] ? "맞음" : "안 끼움"; if (j.pieces[k] !== want) add(9, `${q.id} ${k}`, `${when}: '${j.pieces[k]}'이 나와요. '${want}'이어야 해요`); });
      if (j.full !== all || j.done !== all) add(9, q.id, `${when}: 다 찼는지나 완성인지가 틀려요`);
    };
    look("빈 창"); keys.forEach((k) => { now[k] = right[k]; look(`${k}를 끼운 뒤`); });
    keys.forEach((k) => { delete now[k]; look(`${k}를 뺀 뒤`); now[k] = right[k]; look(`${k}를 다시 끼운 뒤`); });
    // 잘못 돌린 조각이 있다가, 빼서 바르게 다시 끼우면 완성으로 바뀌는지
    keys.forEach((k) => own.filter((o) => o !== q.moves[k]).forEach((o) => { R.judge(q, { ...now, [k]: { ...right[k], move: o } }); look(`${k}를 ${o}에서 바르게 고친 뒤`); }));

    if (v === "library") [false, true].forEach((portrait) => {
      const r = R.slide(q, q.star, portrait), w = SLIDE[q.id], want = [w[0], w[portrait ? 3 : 1], w[portrait ? 4 : 2]];
      if (JSON.stringify([r.to, r.from, r.steps]) !== JSON.stringify(want)) add(10, `${q.id} ${q.star}`, `${portrait ? "세로" : "가로"} 화면에서 ${r.from}부터 ${r.to}까지 ${r.steps}칸이 나와요. ${want[1]}부터 ${want[0]}까지 ${want[2]}칸이어야 해요`);
    });
    lines.push(`${q.id.padEnd(13)} ${W}x${H}  조각 ${keys.length}개  빈칸 ${String(hole.length).padStart(2)}칸  채우는 방법 ${mine}가지${v === "library" ? "" : `, 여섯 움직임으로도 ${six}가지`}`);
  });
  if (pieces !== 72) add(5, "전체", `조각이 ${pieces}개예요. 72개이어야 해요`);
  ALL.forEach((m) => { if ((total[m] || 0) !== TOTAL[m]) add(5, "전체", `${m} 조각이 ${total[m] || 0}개예요. ${TOTAL[m]}개이어야 해요`); });
  if ([...symmetric].sort().join() !== [...LOOK, ...CLEAR].sort().join()) add(8, "전체", `모양이 그대로인 조각이 ${symmetric.length}개예요: ${symmetric.join(", ")}`);
  return { bad, lines, total, pieces, only, moved, symmetric };
}

// 규칙 파일을 읽어요. from을 to로 바꾸면 일부러 틀린 규칙이 돼요.
function loadRules(from, to) {
  let code = fs.readFileSync(path.join(APP, "rules.js"), "utf8");
  if (from) { if (!code.includes(from)) throw new Error("바꿀 곳이 없어요: " + from); code = code.replace(from, () => to); }
  const m = { exports: {} }; new Function("module", "require", code)(m, () => DATA); return m.exports;
}

// ── 일부러 망가뜨리기 ── [무엇을, 잡아야 하는 검사 번호, 망가뜨리는 법]
const BREAK = [
  ["움직임을 틀리게 적음 (우체국 1번 A를 LR에서 UD로)", [2, 4, 5, 7], (d) => { d.get("post-1").moves.A = "UD"; }],
  ["90도와 270도를 바꿔 적음 (온실 1번 A)", [2, 4, 5, 7], (d) => { d.get("greenhouse-1").moves.A = "R270"; }],
  ["조각의 칸 하나가 빠짐 (도서관 1번 B)", [5], (d) => { d.get("library-1").answer[3] = "..AB."; }],
  ["움직이는 조각의 칸 하나가 빠짐 (장터 5번 E)", [2, 5, 7], (d) => { d.get("market-5").answer[0] = "DDEE.C"; }],
  ["답이 두 가지 (도서관 1번에 똑같은 네모 두 개)", [1], (d) => { d.get("library-1").answer = ["AABB.", "AABB.", "CCCC.", "....."]; }],
  ["화면에 없는 화살표를 쓰면 답이 둘 (우체국 1번)", [1], (d) => { Object.assign(d.get("post-1"), SIXONLY.puzzle); d.table["post-1"] = SIXONLY.start; }],
  ["네모 조각을 돌려야 한다고 적음 (장터 1번 D)", [4, 5, 8], (d) => { d.get("market-1").moves.D = "R90"; }],
  ["밀기만으로 풀리는 창 (우체국 1번)", [3], (d) => { d.get("post-1").moves.A = "S"; d.table["post-1"] = {}; }],
  ["뒤집기만으로 풀리는 장터 창 (장터 1번)", [3], (d) => remake(d, "market-1", "B", "LR")],
  ["돌리기만으로 풀리는 장터 창 (장터 1번)", [3], (d) => remake(d, "market-1", "A", "R90")],
  ["두 덩어리로 떨어진 조각 (도서관 1번 A)", [6], (d) => { d.get("library-1").answer = ["CCCCA", "..AC.", "..ABB", "...BB"]; }],
  ["줄 하나가 짧은 창 (온실 3번)", [6], (d) => { d.get("greenhouse-3").answer[0] = "A...."; }],
  ["창 하나가 빠짐 (장터 5번)", [5], (d) => { d.list.pop(); }],
  ["별표가 밀기 조각에 붙음 (우체국 1번)", [4], (d) => { d.get("post-1").star = "C"; }],
  ["규칙: 시계 방향과 반대 방향이 바뀜", [2], ["R90: (x, y, w, h) => [h - 1 - y, x]", "R90: (x, y, w, h) => [y, w - 1 - x]"]],
  ["규칙: 다르게 돌린 네모를 '맞음'이라고 함", [8], ["p.move === puzzle.moves[key]", "true"]],
  ["규칙: 맑은 유리에서도 그림을 따짐", [8], ["isClear(puzzle) || p.move", "p.move"]],
  ["규칙: 처음 한 판정을 계속 기억함", [9], ["const pieces = {}, filled = new Set();", "const pieces = (judge.old ||= {})[puzzle.id] ||= {}, filled = new Set(); if (Object.keys(pieces).length) return { pieces, full: false, done: false };"]],
  ["규칙: 다 차기만 하면 완성이라고 함", [8], ["done: Object.values(pieces).every((s) => s === STATE.OK)", "done: full"]],
  ["규칙: 표시 칸을 움직인 뒤에 새로 찾음", [10], ["const cells = startCells(puzzle, key), { w, h } = boxSize(cells);", "const cells = movedCells(puzzle, key, move), { w, h } = boxSize(cells); move = \"S\";"]],
  ["규칙: 창과 작업대를 늘 5x4칸으로 봄", [11], ["({ W: puzzle.answer[0].length, H: puzzle.answer.length })", "({ W: 5, H: 4 })"]],
  ["규칙: 유리창과 작업대 사이의 한 칸을 빼먹음", [10], ["[W + 1 + Math", "[W + Math"]],
];
// 조각의 움직임을 바꾸고, 처음 모양 표도 거기에 맞게 고쳐요. 3번 검사만 걸리는지 보려는 것이에요.
function remake(d, id, k, move) {
  const q = d.get(id), back = { R90: "R270", R270: "R90" }[move] || move;
  q.moves[k] = move; d.table[id][k] = show(turn(parse(q.answer.join("/"), k), back));
}
// 뒤집기만 쓰면 답이 하나인데, 돌리기까지 쓰면 답이 둘인 창
const SIXONLY = { puzzle: { answer: [".B.CCC", ".B...C", "BB...A", "B..AAA"], moves: { A: "LR", B: "S", C: "S" }, star: "A" }, start: { A: "#../###" } };

module.exports = { solve, turn, toCorner, parse, show, oneLump, check, ALL };
if (require.main === module) {
  const r = check(DATA.PUZZLES, DATA.PLACES, loadRules());
  r.lines.forEach((l) => console.log(l));
  console.log(`\n창 ${r.lines.length}장, 조각 ${r.pieces}개 (${ALL.map((m) => `${m} ${r.total[m]}`).join(", ")})`);
  console.log(`뒤집거나 돌리는 조각 ${r.moved}개, 그 마을에서 맞는 움직임이 하나뿐인 조각 ${r.only}개`);
  console.log(`모양이 그대로인 밀기 조각 ${r.symmetric.length}개: ${r.symmetric.join(", ")}\n`);
  Object.keys(TITLE).forEach((n) => { const b = r.bad.filter((x) => x[0] === +n); console.log(`${b.length ? "✗" : "✓"} ${n}) ${TITLE[n]}${b.length ? `: 문제 ${b.length}개` : ""}`); b.slice(0, 8).forEach((x) => console.log("    ", x[1], x[2])); });

  console.log("\n일부러 망가뜨린 사본");
  let missed = 0;
  BREAK.forEach(([what, want, how]) => {
    const list = JSON.parse(JSON.stringify(DATA.PUZZLES)), table = JSON.parse(JSON.stringify(START));
    let rules; if (Array.isArray(how)) rules = loadRules(...how); else { rules = loadRules(); how({ list, table, get: (id) => list.find((q) => q.id === id) }); }
    const b = check(list, DATA.PLACES, rules, table).bad, got = [...new Set(b.map((x) => x[0]))].sort((x, y) => x - y), ok = want.every((n) => got.includes(n));
    if (!ok) missed++;
    const first = b.find((x) => x[0] === want[0]) || b[0];
    console.log(`${ok ? "✓ 잡음" : "✗ 놓침"}  ${what}\n        검사 ${got.join(", ") || "없음"}번${first ? `: ${first[1]} ${first[2]}` : ""}`);
  });
  console.log(`\n자료와 규칙의 문제 ${r.bad.length}개, 일부러 망가뜨린 ${BREAK.length}가지 가운데 놓친 것 ${missed}개`);
  process.exit(r.bad.length || missed ? 1 : 0);
}
