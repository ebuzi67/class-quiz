// 반짝반짝 회로 공방: 회로 규칙. 아이 화면에는 숫자를 내지 않아요.
// 층 세기: 전지 하나를 지날 때마다 '층'이 한 칸 올라가요(-극에서 +극으로). 기구 양쪽의 층 차이가 0이면 꺼짐, 1이면 켜짐, 2면 더 밝음.
// 층은 전지, 전선, 닫힌 스위치, 통하는 물건으로만 매겨요. 전구 같은 기구는 지나지 않아요.
// 그래서 한 곳의 층이 두 가지로 나오면, 그 길에는 기구가 하나도 없다는 뜻이에요. 이것만 '위험한 지름길'이라고 불러요.
// 끊긴 길, 마주 본 전지, 기구 양쪽이 바로 이어진 것은 층이 두 가지로 나오지 않아서 따로 구별돼요.
(function (root) {
  "use strict";
  const D = root.CircuitPuzzles || require("./puzzles.js");
  const CELL = { cell: 1, bareCell: 1 }, LOAD = { bulb: 1, bareBulb: 1, motor: 1, magnet: 1 }, live = (t) => !t.endsWith(".x"), pass = (thing) => !!(thing && D.THINGS[thing][1]);
  const partsOf = (q, set) => Object.keys(q.parts).filter((k) => set[q.parts[k].kind]), hasKind = (q, kind) => Object.values(q.parts).some((p) => p.kind === kind);
  const terminals = (q) => Object.entries(q.parts).flatMap(([k, p]) => [k + ".1", k + ".2", ...(/^bare/.test(p.kind) ? [k + ".x"] : [])]);

  // ── 놀이 상태와 손질 ── wires 전선, plus 전지마다 +극 자리, gap 이음 자리의 물건, closed 스위치. 손질은 새 상태를 돌려줘요(원래 상태는 그대로).
  function start(q) { const s = { wires: q.wires.map((w) => w.slice()), plus: {}, gap: null, closed: false }; for (const [k, p] of Object.entries(q.parts)) { if (CELL[p.kind]) s.plus[k] = p.plus; if (p.kind === "gap") s.gap = p.put; } return s; }
  const samePair = (w, a, b) => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a);
  // 전선 잇기. 같은 두 단자에 이미 전선이 있으면 새 전선으로 바꿔요. 끊어진 전선을 바꾸는 것도 이 한 번이에요.
  const connect = (s, a, b) => (a === b ? s : { ...s, wires: [...s.wires.filter((w) => !samePair(w, a, b)), [a, b]] });
  const cut = (s, a, b) => ({ ...s, wires: s.wires.filter((w) => !samePair(w, a, b)) }), turn = (s, k) => ({ ...s, plus: { ...s.plus, [k]: 3 - s.plus[k] } }), put = (s, thing) => ({ ...s, gap: thing });

  // ── 회로 살피기 ──
  function group(q, s, o) { // 이어진 곳끼리 한 묶음. 전선을 이은 순서나 겹친 전선은 결과를 바꾸지 않아요
    const up = {}; terminals(q).forEach((t) => { up[t] = t; }); const find = (t) => { while (up[t] !== t) t = up[t]; return t; }, join = (a, b) => { up[find(a)] = find(b); };
    s.wires.forEach(([a, b, broken]) => { if (!broken && live(a) && live(b)) join(a, b); });
    const closed = o && "closed" in o ? o.closed : s.closed, through = o && "pass" in o ? o.pass : pass(s.gap);
    for (const [k, p] of Object.entries(q.parts)) if ((p.kind === "switch" && closed) || (p.kind === "gap" && through)) join(k + ".1", k + ".2");
    return find;
  }
  // { hot 위험한 지름길, hotCells 뜨거워지는 전지, level 기구의 세기 0·1·2, dir 전기가 1에서 2로 가면 1 거꾸로면 -1, linked 기구 양쪽이 같은 전지 묶음에 닿음, same 기구 양쪽이 바로 이어짐 }
  // 지름길이 있어도 다른 전지로 기구가 켜질 수 있어서, level은 지름길에 든 전지를 빼고 따로 매겨요.
  function look(q, s, o) {
    const find = group(q, s, o), load = partsOf(q, LOAD)[0], plus = (k) => find(k + "." + s.plus[k]), minus = (k) => find(k + "." + (3 - s.plus[k])), all = partsOf(q, CELL), alone = all.filter((k) => plus(k) === minus(k)), cells = all.filter((k) => plus(k) !== minus(k));
    const floor = {}, room = {}, bad = new Set();
    cells.forEach((k, i) => {
      if (minus(k) in floor) return; floor[minus(k)] = 0; room[minus(k)] = i; let more = true;
      while (more) { more = false; cells.forEach((c) => { const a = minus(c), b = plus(c); if (a in floor && !(b in floor)) { floor[b] = floor[a] + 1; room[b] = room[a]; more = true; } else if (b in floor && !(a in floor)) { floor[a] = floor[b] - 1; room[a] = room[b]; more = true; } }); }
    });
    cells.forEach((k) => { if (floor[plus(k)] - floor[minus(k)] !== 1) bad.add(room[plus(k)]); });
    const loop = cells.filter((k) => bad.has(room[plus(k)])), a = find(load + ".1"), b = find(load + ".2"), same = a === b, linked = a in floor && b in floor && room[a] === room[b], up = linked && !same && !bad.has(room[a]) ? floor[a] - floor[b] : 0;
    return { hot: alone.length + loop.length > 0, hotCells: [...alone, ...loop], level: Math.abs(up), dir: Math.sign(up), linked, same };
  }
  // 화면에서 깜박일 전선: 하나만 떼면 지름길이 사라지는 전선. 그런 전선이 없으면(지름길이 겹침) 지름길에 든 전지의 묶음에 닿은 전선 모두
  function hotWires(q, s) {
    if (!look(q, s).hot) return []; const good = s.wires.filter(([a, b, broken]) => !broken && live(a) && live(b)), one = good.filter((w) => !look(q, { ...s, wires: s.wires.filter((x) => x !== w) }).hot); if (one.length) return one;
    const find = group(q, s), spots = new Set(look(q, s).hotCells.flatMap((k) => [find(k + ".1"), find(k + ".2")])); return good.filter(([a]) => spots.has(find(a)));
  }
  // 전자석 아래쪽 극. 앞 전선이 왼쪽 아래로 내려오게 감은 못은 전기가 위에서 아래로 갈 때 아래가 N극이에요(오른손으로 감아쥐기).
  // 감은 방향(front)과 위쪽 끝이 이어진 단자(top) 가운데 하나만 바뀌면 극이 바뀌고, 둘 다 바뀌면(그림 전체를 좌우로 뒤집으면) 그대로예요.
  const bottomPole = (magnet, dir) => (!dir ? null : (magnet.front === "left" ? 1 : -1) * (magnet.top === 1 ? 1 : -1) * dir > 0 ? "N" : "S");
  const poleOf = (q, r) => { const k = partsOf(q, { magnet: 1 })[0]; return k ? bottomPole(q.parts[k], r.dir) : null; };

  // ── 판정 ── 이은 모양이 예상과 달라도 과학에 맞으면 모두 맞아요. why는 화면 말의 이름이에요
  function judge(q, s) {
    const g = q.goal, on = {}; if (hasKind(q, "switch")) on.closed = true; if (g.test) on.pass = true;
    const A = look(q, s, on), Z = g.control ? look(q, s, { ...on, closed: false }) : g.test ? look(q, s, { ...on, pass: false }) : null, no = (why) => ({ ok: false, why });
    if (A.hot || (Z && Z.hot)) return no("hot");
    if (!A.level) return no(A.same ? "bypassed" : A.linked ? "facing" : "open");
    if (Z && Z.level) return no(g.test ? "gapSkipped" : "switchSkipped");
    if (A.level < g.level) return no("weak"); if (g.exact && A.level > g.level) return no("strong");
    if (g.pole && poleOf(q, A) !== g.pole) return no("pole");
    return { ok: true, why: "ok" };
  }
  const WHY = ["ok", "open", "facing", "bypassed", "hot", "switchSkipped", "gapSkipped", "weak", "strong", "pole"];

  // ── 도움 ── 정답이 되는 묶음을 문제마다 한 번만 찾아 두고, 도움은 늘 지금 상태에서 새로 계산해요.
  // 손질 한 번 = 전선 하나 잇기, 떼기, 전지 하나 돌리기, 물건 하나 바꾸기. 전선을 다른 단자로 옮기기는 떼기와 잇기라서 두 번, 끊어진 전선을 새것으로 바꾸기는 한 번이에요.
  function partitions(items) { if (!items.length) return [[]]; const [h, ...t] = items, out = []; partitions(t).forEach((p) => { out.push([[h], ...p]); p.forEach((b, i) => out.push(p.map((x, j) => (i === j ? [h, ...x] : x)))); }); return out; }
  const chain = (blocks) => blocks.flatMap((b) => b.slice(1).map((t, i) => [b[i], t])), flips = (q) => partsOf(q, CELL).filter((k) => q.parts[k].flip).reduce((l, k) => l.flatMap((p) => [p, { ...p, [k]: 3 - p[k] }]), [start(q).plus]);
  const store = new Map();
  function solutions(q) { // 서로 다른 정답: 이을 곳을 묶는 모양 × 전지 방향 × 이음 자리가 통하는지. 전선 순서와 겹친 전선은 새 정답이 아니에요
    if (store.has(q)) return store.get(q); const all = partitions(terminals(q).filter(live)), out = [], gaps = hasKind(q, "gap") && !q.goal.test ? ["clip", "chopstick"] : [null];
    flips(q).forEach((plus) => gaps.forEach((gap) => all.forEach((blocks) => { if (judge(q, { wires: chain(blocks), plus, gap, closed: false }).ok) out.push({ blocks, plus, gap: hasKind(q, "gap") && !q.goal.test ? pass(gap) : null }); })));
    store.set(q, out); return out;
  }
  // 가장 적은 손질. 수가 같으면 떼는 전선이 적은 쪽, 그다음 새 전선이 짧은 쪽. far(a, b)는 화면에서 두 단자 사이의 거리(없으면 안 봄)
  function plan(q, s, far) {
    let best = null; const good = s.wires.filter(([a, b, broken]) => !broken && live(a) && live(b));
    solutions(q).forEach((v) => {
      const home = {}; v.blocks.forEach((b, i) => b.forEach((t) => { home[t] = i; })); const remove = good.filter(([a, b]) => home[a] !== home[b]), turnOver = Object.keys(v.plus).filter((k) => v.plus[k] !== s.plus[k]), swap = v.gap !== null && v.gap !== pass(s.gap);
      const up = {}, find = (t) => { while (t in up) t = up[t]; return t; }; good.forEach(([a, b]) => { if (home[a] === home[b]) { a = find(a); b = find(b); if (a !== b) up[a] = b; } });
      const pairs = v.blocks.flatMap((b) => b.flatMap((x, i) => b.slice(i + 1).map((y) => [x, y]))); if (far) pairs.sort((x, y) => far(...x) - far(...y)); const add = []; pairs.forEach(([a, b]) => { const x = find(a), y = find(b); if (x !== y) { add.push([a, b]); up[x] = y; } });
      const cost = remove.length + add.length + turnOver.length + (swap ? 1 : 0), long = far ? add.reduce((n, w) => n + far(...w), 0) : 0;
      if (!best || cost < best.cost || (cost === best.cost && (remove.length < best.remove.length || (remove.length === best.remove.length && long < best.long)))) best = { cost, remove, add, turn: turnOver, swap: swap ? v.gap : null, long };
    });
    return best;
  }
  // 다음 한 가지. 저장해 두고 쓰지 말고, 회로가 바뀔 때마다 다시 불러요
  function next(q, s, far) {
    const p = plan(q, s, far); if (!p.cost) return null; const left = p.cost;
    if (p.remove.length) return { do: "cut", at: p.remove[0].slice(0, 2), left }; if (p.turn.length) return { do: "turn", at: p.turn[0], left };
    if (p.swap !== null) return { do: "put", at: q.tray.find((x) => pass(x) === p.swap), left }; return { do: "connect", at: p.add[0], left };
  }
  const apply = (s, n) => (n.do === "cut" ? cut(s, ...n.at) : n.do === "connect" ? connect(s, ...n.at) : n.do === "turn" ? turn(s, n.at) : put(s, n.at));
  const api = { terminals, live, start, connect, cut, turn, put, look, hotWires, bottomPole, poleOf, judge, WHY, partitions, chain, flips, solutions, plan, next, apply };
  root.CircuitRules = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
