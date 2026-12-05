// 퍼즐 규칙(화면과 상관없는 계산). 검사 스크립트도 이 파일을 같이 써요.
"use strict";

const Logic = (() => {
  const D = (typeof DIRS !== "undefined") ? DIRS : require("./levels.js").DIRS;

  // 지도 글자를 읽어요
  function parseMap(rows) {
    const h = rows.length, w = rows[0].length;
    let start = null, key = null;
    const wall = [];
    rows.forEach((row, y) => {
      wall.push([]);
      [...row].forEach((c, x) => {
        wall[y].push(c === "#");
        if (c === "S") start = [x, y];
        if (c === "K") key = [x, y];
      });
    });
    return { w, h, start, key, wall };
  }
  const inside = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const open = (m, x, y) => inside(m, x, y) && !m.wall[y][x];

  // 열쇠까지 몇 칸인지 모든 칸에 적어요(못 가면 Infinity)
  function distances(m) {
    const dist = m.wall.map((r) => r.map(() => Infinity));
    const q = [m.key];
    dist[m.key[1]][m.key[0]] = 0;
    while (q.length) {
      const [x, y] = q.shift();
      for (const k in D) {
        const nx = x + D[k].dx, ny = y + D[k].dy;
        if (open(m, nx, ny) && dist[ny][nx] === Infinity) { dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]); }
      }
    }
    return dist;
  }

  // 한 칸 가기: {pos, ok}  (ok=false면 상자나 벽에 막혔어요)
  function step(m, pos, dir) {
    const nx = pos[0] + D[dir].dx, ny = pos[1] + D[dir].dy;
    return open(m, nx, ny) ? { pos: [nx, ny], ok: true } : { pos, ok: false };
  }

  // 명령 줄을 끝까지 따라가요 → {path, end, blockedAt(-1이면 안 막힘), reached}
  function run(m, prog) {
    let pos = m.start;
    const path = [pos];
    let blockedAt = -1;
    for (let i = 0; i < prog.length; i++) {
      if (!prog[i]) continue;
      const s = step(m, pos, prog[i]);
      if (!s.ok) { blockedAt = i; break; }
      pos = s.pos; path.push(pos);
    }
    return { path, end: pos, blockedAt, reached: pos[0] === m.key[0] && pos[1] === m.key[1] };
  }

  // 반복 자물쇠: 카드 줄 → 만들어지는 목걸이. 🔁 카드는 앞에 만든 것을 모두 times번으로 늘려요.
  function weave(slots, times) {
    let out = [];
    for (const s of slots) {
      if (!s) continue;
      if (s === "rep") { const one = out.slice(); out = []; for (let i = 0; i < times; i++) out = out.concat(one); }
      else out.push(s);
    }
    return out;
  }
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  return { parseMap, distances, step, run, weave, same, open };
})();

if (typeof module !== "undefined") module.exports = Logic;
