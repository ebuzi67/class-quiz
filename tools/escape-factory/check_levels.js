// 로봇 코비의 탈출 공장 퍼즐 데이터 검사 (기본 문제 + 도전 문제)
// 사용법: node tools/escape-factory/check_levels.js
"use strict";
const path = require("path");
const dir = path.join(__dirname, "../../escape-factory/js");
const { LOCKS, COLORS, BEADS, LEVELS, CHALLENGE, DIRS } = require(path.join(dir, "levels.js"));
global.DIRS = DIRS;
const Logic = require(path.join(dir, "logic.js"));

let bad = 0;
const fail = (where, msg) => { bad++; console.log("✗ " + where + ": " + msg); };
const ok = (where, msg) => console.log("✓ " + where + (msg ? " — " + msg : ""));

function checkMap(where, rows, maxKeys) {
  if (!rows.every((r) => r.length === rows[0].length)) return fail(where, "줄 길이가 서로 달라요"), null;
  if (!/^[.#SK]+$/.test(rows.join(""))) return fail(where, "지도에 . # S K 말고 다른 글자가 있어요"), null;
  const m = Logic.parseMap(rows);
  if (!m.start || !m.key) return fail(where, "S(출발)나 K(열쇠)가 없어요"), null;
  if (m.keys.length > maxKeys) return fail(where, "열쇠(K)는 " + maxKeys + "개까지예요"), null;
  return m;
}

for (const [set, SET, tier] of [["기본", LEVELS, 0], ["도전", CHALLENGE, 1]]) {
  console.log("── " + set + " 문제");
  for (const L of LOCKS) if (!Array.isArray(SET[L.id]) || SET[L.id].length !== 3) fail(set + " " + L.name, "단계가 3개여야 해요");

  SET.order.forEach((lv, i) => {
    const where = set + " 순서 " + (i + 1) + "단계";
    const m = checkMap(where, lv.map, tier ? 2 : 1); if (!m) return;
    const d = Logic.remain(m, m.start, 0);
    if (d === Infinity) return fail(where, "열쇠까지 갈 수 없어요");
    if (d !== lv.moves) return fail(where, "moves는 " + lv.moves + "인데 가장 짧은 길은 " + d + "칸이에요");
    if (d > 8) fail(where, "카드가 8개보다 많으면 칸이 너무 작아져요");
    ok(where, m.w + "×" + m.h + ", 열쇠 " + m.keys.length + "개, 명령 " + d + "개");
  });

  SET.pixel.forEach((lv, i) => {
    const where = set + " 픽셀 " + (i + 1) + "단계";
    if (!lv.grid.every((r) => r.length === lv.grid.length)) return fail(where, "정사각형이 아니에요");
    const used = new Set(lv.grid.join(""));
    for (const c of used) {
      if (!COLORS[c]) fail(where, "모르는 색 글자 " + c);
      else if (!lv.palette.includes(c)) fail(where, "palette에 " + c + "(" + COLORS[c].name + ")가 없어요");
    }
    if (!lv.palette.includes(".")) fail(where, "palette에 하양(.)이 있어야 지울 수 있어요");
    if (lv.mirror && !lv.grid.every((r) => r === [...r].reverse().join(""))) fail(where, "mirror 그림은 좌우가 똑같아야 해요");
    const painted = lv.grid.join("").replace(/\./g, "").length;
    ok(where, lv.grid.length + "×" + lv.grid.length + ", 색 " + (lv.palette.length - 1) + "가지, 칠할 칸 " + painted + "개" + (lv.mirror ? ", 반쪽만 보여 줌" : ""));
  });

  SET.loop.forEach((lv, i) => {
    const where = set + " 반복 " + (i + 1) + "단계";
    for (const b of lv.target.concat(lv.palette)) if (!BEADS[b]) fail(where, "모르는 구슬 " + b);
    for (const b of lv.target) if (!lv.palette.includes(b)) fail(where, "palette에 " + b + "가 없어요");
    if (lv.slots !== 7) fail(where, "공장 컨베이어는 7칸이에요(slots: 7)");
    const usable = lv.slots - (lv.broken || 0);
    if (!Logic.same(lv.given, lv.target.slice(0, lv.given.length))) fail(where, "given이 목걸이 앞부분과 달라요");
    if (!tier && usable < lv.target.length && !lv.repeat) fail(where, "칸이 모자라서 하나씩 놓아서는 못 만들어요");
    if (tier && usable >= lv.target.length) fail(where, "도전은 구슬이 칸보다 많아서 반복 카드를 꼭 써야 해요");
    if (lv.repeat) {
      if (!lv.best) fail(where, "반복 카드를 쓰는 가장 짧은 방법(best)이 없어요");
      else if (!Logic.same(Logic.weave(lv.best, lv.repeat), lv.target)) fail(where, "best로 만들어도 목걸이가 안 돼요");
      else if (lv.best.length > usable) fail(where, "best가 쓸 수 있는 칸(" + usable + "칸)보다 길어요");
    }
    ok(where, "구슬 " + lv.target.length + "개, 쓸 수 있는 칸 " + usable + "칸" + (lv.best ? ", 반복 " + lv.repeat + "번 카드로 " + lv.best.length + "칸이면 돼요" : ""));
  });

  SET.bug.forEach((lv, i) => {
    const where = set + " 버그 " + (i + 1) + "단계";
    const m = checkMap(where, lv.map, 1); if (!m) return;
    if (lv.prog.length !== lv.fix.length) return fail(where, "prog와 fix 길이가 달라요");
    const want = lv.bugs || 1;
    const diff = lv.prog.filter((d, j) => d !== lv.fix[j]).length;
    if (diff !== want) fail(where, "prog와 fix는 카드 " + want + "개만 달라야 해요(지금 " + diff + "개)");
    const p = Logic.run(m, lv.prog);
    if (p.reached && p.blockedAt < 0) fail(where, "고장 난 명령(prog)으로도 열쇠에 가요");
    const r = Logic.run(m, lv.fix);
    if (!r.reached || r.blockedAt >= 0) fail(where, "고친 명령(fix)으로 열쇠에 못 가요");
    if (lv.prog.length > 8) fail(where, "카드가 8개보다 많으면 칸이 너무 작아져요");
    ok(where, "카드 " + lv.prog.length + "개, 버그 " + lv.prog.map((d, j) => d !== lv.fix[j] ? j + 1 : 0).filter(Boolean).join("·") + "번째");
  });
}

console.log(bad ? "\n고칠 곳 " + bad + "개" : "\n모두 좋아요!");
process.exit(bad ? 1 : 0);
