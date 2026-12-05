// 로봇 코비의 탈출 공장 퍼즐 데이터 검사
// 사용법: node tools/escape-factory/check_levels.js
"use strict";
const path = require("path");
const dir = path.join(__dirname, "../../escape-factory/js");
const { LOCKS, COLORS, BEADS, LEVELS, DIRS } = require(path.join(dir, "levels.js"));
global.DIRS = DIRS;
const Logic = require(path.join(dir, "logic.js"));

let bad = 0;
const fail = (where, msg) => { bad++; console.log("✗ " + where + ": " + msg); };
const ok = (where, msg) => console.log("✓ " + where + (msg ? " — " + msg : ""));

function checkMap(where, rows) {
  if (!rows.every((r) => r.length === rows[0].length)) return fail(where, "줄 길이가 서로 달라요"), null;
  if (!/^[.#SK]+$/.test(rows.join(""))) return fail(where, "지도에 . # S K 말고 다른 글자가 있어요"), null;
  const m = Logic.parseMap(rows);
  if (!m.start || !m.key) return fail(where, "S(출발)나 K(열쇠)가 없어요"), null;
  return m;
}

for (const id of ["order", "pixel", "loop", "bug"]) {
  if (!LOCKS.find((l) => l.id === id)) fail(id, "LOCKS에 없어요");
  if (!Array.isArray(LEVELS[id]) || LEVELS[id].length < 1) fail(id, "단계가 없어요");
}

LEVELS.order.forEach((lv, i) => {
  const where = "순서 " + (i + 1) + "단계";
  const m = checkMap(where, lv.map); if (!m) return;
  const d = Logic.distances(m)[m.start[1]][m.start[0]];
  if (d === Infinity) return fail(where, "열쇠까지 갈 수 없어요");
  if (d !== lv.moves) return fail(where, "moves는 " + lv.moves + "인데 가장 짧은 길은 " + d + "칸이에요");
  ok(where, m.w + "×" + m.h + ", 명령 " + d + "개");
});

LEVELS.pixel.forEach((lv, i) => {
  const where = "픽셀 " + (i + 1) + "단계";
  if (!lv.grid.every((r) => r.length === lv.grid.length)) return fail(where, "정사각형이 아니에요");
  const used = new Set(lv.grid.join(""));
  for (const c of used) {
    if (!COLORS[c]) fail(where, "모르는 색 글자 " + c);
    else if (!lv.palette.includes(c)) fail(where, "palette에 " + c + "(" + COLORS[c].name + ")가 없어요");
  }
  if (!lv.palette.includes(".")) fail(where, "palette에 하양(.)이 있어야 지울 수 있어요");
  const painted = lv.grid.join("").replace(/\./g, "").length;
  ok(where, lv.grid.length + "×" + lv.grid.length + ", 색 " + lv.palette.length + "가지, 칠할 칸 " + painted + "개");
});

LEVELS.loop.forEach((lv, i) => {
  const where = "반복 " + (i + 1) + "단계";
  for (const b of lv.target.concat(lv.palette)) if (!BEADS[b]) fail(where, "모르는 구슬 " + b);
  for (const b of lv.target) if (!lv.palette.includes(b)) fail(where, "palette에 " + b + "가 없어요");
  if (lv.slots < lv.target.length) fail(where, "slots가 목걸이보다 짧아서 하나씩 놓아서는 못 만들어요");
  if (!Logic.same(lv.given, lv.target.slice(0, lv.given.length))) fail(where, "given이 목걸이 앞부분과 달라요");
  if (lv.slots !== 7) fail(where, "공장 컨베이어는 7칸이에요(slots: 7)");
  if (lv.repeat) {
    if (!lv.best) fail(where, "🔁 카드를 쓰는 가장 짧은 방법(best)이 없어요");
    else if (!Logic.same(Logic.weave(lv.best, lv.repeat), lv.target)) fail(where, "best로 만들어도 목걸이가 안 돼요");
  }
  ok(where, "구슬 " + lv.target.length + "개, 7칸" + (lv.best ? ", 🔁 " + lv.repeat + "번 카드로 " + lv.best.length + "칸이면 돼요" : ""));
});

LEVELS.bug.forEach((lv, i) => {
  const where = "버그 " + (i + 1) + "단계";
  const m = checkMap(where, lv.map); if (!m) return;
  if (lv.prog.length !== lv.fix.length) return fail(where, "prog와 fix 길이가 달라요");
  const diff = lv.prog.filter((d, j) => d !== lv.fix[j]).length;
  if (diff !== 1) fail(where, "prog와 fix는 카드 하나만 달라야 해요(지금 " + diff + "개)");
  if (Logic.run(m, lv.prog).reached) fail(where, "고장 난 명령(prog)으로도 열쇠에 가요");
  const r = Logic.run(m, lv.fix);
  if (!r.reached || r.blockedAt >= 0) fail(where, "고친 명령(fix)으로 열쇠에 못 가요");
  ok(where, "카드 " + lv.prog.length + "개, " + (lv.prog.findIndex((d, j) => d !== lv.fix[j]) + 1) + "번째 카드가 버그");
});

console.log(bad ? "\n고칠 곳 " + bad + "개" : "\n모두 좋아요!");
process.exit(bad ? 1 : 0);
