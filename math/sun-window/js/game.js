// 햇살 유리창 공방: 유리창 한 장을 고치는 동안의 상태와 규칙. 화면은 모르고, 화면(js/shop.js)이 이것을 불러 써요.
// 조각은 늘 세 곳 가운데 한 곳에만 있어요: 창(placed), 작업대(bench), 나머지는 선반.
(function (root) {
  "use strict";
  const R = root.SunRules || require("./rules.js"), P = root.SunPuzzles || require("./puzzles.js");
  const ALL = ["LR", "UD", "R90", "R180", "R270", "S"], ROT = ["S", "R90", "R180", "R270"], same = (a, b) => a.length === b.length && a.every(([x, y]) => b.some((c) => c[0] === x && c[1] === y));
  const hash = (t) => { let n = 7; for (const c of t) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; };
  const PRESS = { right: "LR", left: "LR", up: "UD", down: "UD", cw: "R", ccw: "R" };
  // 작업대 조각이 처음 모양에서 한 움직임. t는 돌리기 횟수(시계 방향 +, 시계 반대 방향 -)
  const codeOf = (b) => (b.kind === "R" ? ROT[((b.t % 4) + 4) % 4] : b.kind);
  // 누른 다음의 움직임. 다른 움직임을 누르면 처음 모양에서 다시 시작해요(again).
  function pressed(b, p) {
    const kind = PRESS[p], again = b.kind !== "S" && b.kind !== kind;
    if (kind === "R") { let t = (again || b.kind === "S" ? 0 : b.t) + (p === "cw" ? 1 : -1); if (Math.abs(t) === 4) t = 0; return { kind: t ? "R" : "S", t, dir: t ? p : null, again }; }
    return b.kind === kind ? { kind: "S", t: 0, dir: null, again: false } : { kind, t: 0, dir: p, again };
  }
  const START = () => ({ kind: "S", t: 0, dir: null });

  class Game {
    // recall: 떠올리기를 star(별표 조각만), all(모든 조각), off(끄기)
    constructor(q, recall) {
      this.q = q; this.recall = recall || "star"; this.place = R.placeOf(q); this.slides = this.place.id === "library"; this.keys = R.pieceKeys(q); this.size = R.size(q); this.clear = R.isClear(q);
      this.holes = []; q.answer.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ".") this.holes.push([x, y]); })); this.isHole = new Set(this.holes.map((c) => c.join()));
      this.placed = {}; this.bench = null; this.asked = new Set(); this.marks = new Set(); this.slid = {}; this.misses = 0; this.help = 0; this.tap = null; this.ask = null; this.moves = 0;
      this.raise(this.keys.find((k) => k !== q.star));
    }
    get code() { return this.bench ? codeOf(this.bench) : "S"; }
    get shelf() { return this.keys.filter((k) => !this.placed[k] && !(this.bench && this.bench.key === k)); }
    get done() { return R.judge(this.q, this.placed).done; }
    get full() { return R.judge(this.q, this.placed).full; }
    cells(key) { const p = this.placed[key]; return p ? R.movedCells(this.q, key, p.move).map(([x, y]) => [x + p.x, y + p.y]) : []; }
    benchCells() { return this.bench ? R.movedCells(this.q, this.bench.key, this.code) : []; }
    at(x, y) { return this.keys.find((k) => this.cells(k).some((c) => c[0] === x && c[1] === y)) || null; }

    // 작업대에 올려요. 있던 조각은 처음 모양으로 선반에 돌아가요.
    raise(key) {
      this.bench = key ? { key, ...START() } : null; this.help = 0; this.tap = null; this.ask = null;
      if (key && this.slides && this.wants(key)) this.askSteps(key, false);
    }
    wants(key) { return !this.asked.has(key) && this.recall !== "off" && (this.recall === "all" || key === this.q.star); }

    // ── 끼우기 ──
    // 조각의 네모 왼쪽 위를 (x, y) 칸에 놓을 수 있는지. 자기 자신은 비켜 줘요.
    fits(key, move, x, y) { const taken = new Set(this.keys.filter((k) => k !== key).flatMap((k) => this.cells(k)).map((c) => c.join())); return R.movedCells(this.q, key, move).every(([a, b]) => { const c = [a + x, b + y].join(); return this.isHole.has(c) && !taken.has(c); }); }
    spots(key, move) { const l = []; for (let y = 0; y < this.size.H; y++) for (let x = 0; x < this.size.W; x++) if (this.fits(key, move, x, y)) l.push([x, y]); return l; }
    // 끌어 온 자리(칸 단위의 소수)에서 가장 가까운 놓을 자리. 너무 멀면 null
    near(key, move, fx, fy) { let best = null, d = .86; this.spots(key, move).forEach(([x, y]) => { const n = Math.hypot(x - fx, y - fy); if (n < d) { d = n; best = [x, y]; } }); return best; }
    put(key, move, x, y) {
      if (this.bench && this.bench.key === key) this.bench = null; this.placed[key] = { move, x, y }; this.tap = null; this.moves++; this.judge();
      if (!this.bench && this.shelf.length === 1) this.raise(this.shelf[0]); return true;
    }
    drop(x, y) { const k = this.bench.key, m = this.code; return this.fits(k, m, x, y) && this.put(k, m, x, y); }
    miss() { this.misses++; }
    // 빈칸 누르기: 그 칸을 덮는 자리에 끼우고, 바로 또 누르면 다음 자리, 다 돌면 작업대로
    tapCell(x, y) {
      const t = this.tap;
      if (t && t.x === x && t.y === y && this.placed[t.key]) {
        t.i++; const old = this.placed[t.key]; delete this.placed[t.key];
        if (t.i < t.list.length) { const [a, b] = t.list[t.i]; this.placed[t.key] = { ...old, x: a, y: b }; this.judge(); return "next"; }
        this.bench = { key: t.key, ...t.was }; this.tap = null; this.ask = null; this.judge(); return "back";
      }
      if (!this.bench || this.at(x, y)) return null; const { key } = this.bench, move = this.code, was = { kind: this.bench.kind, t: this.bench.t, dir: this.bench.dir }, on = R.movedCells(this.q, key, move);
      const list = this.spots(key, move).filter(([a, b]) => on.some(([c, d]) => c + a === x && d + b === y)); if (!list.length) return "miss";
      this.put(key, move, ...list[0]); this.tap = { key, x, y, list, i: 0, was }; return "in";
    }
    // 끼운 조각을 빼요. 작업대에 처음 모양으로 놓여요.
    take(key) { delete this.placed[key]; this.marks.delete(key); this.raise(key); this.judge(); }
    shift(key, x, y) { const p = this.placed[key]; if (!this.fits(key, p.move, x, y)) return false; this.placed[key] = { ...p, x, y }; this.tap = null; this.judge(); return true; }
    // 끼우거나 뺄 때마다 지금 창만 보고 다시 판정해요. 테두리는 다 찼을 때 새로 정하고, 빈자리가 생기면 남은 조각의 것만 남겨요.
    judge() { const j = R.judge(this.q, this.placed); if (j.full) this.marks = new Set(this.keys.filter((k) => j.pieces[k] === R.STATE.PICTURE)); else this.marks.forEach((k) => { if (!this.placed[k]) this.marks.delete(k); }); return j; }

    // ── 움직이기 ──
    press(p) {
      if (!this.bench || !this.canPress(p)) return null; this.tap = null; const b = this.bench, to = pressed(b, p);
      if (this.wants(b.key) && b.kind === "S") { const o = this.options(b.key, to); if (o) { this.ask = { type: "shape", key: b.key, press: p, to, options: o }; return { ask: true }; } }
      const from = codeOf(b); Object.assign(b, { kind: to.kind, t: to.t, dir: to.dir }); this.moves++; return { from, to: this.code, press: p, again: to.again };
    }
    canPress(p) { const m = this.place.moves; return PRESS[p] === "R" ? m.includes("R90") : m.includes(PRESS[p]); }
    reset() { if (this.bench) Object.assign(this.bench, START()); this.tap = null; }

    // ── 떠올리기 ──
    // 누른 움직임의 결과와, 다른 움직임의 결과 둘. 셋 다 다른 모양이 안 되면 묻지 않아요.
    options(key, to) {
      const good = R.movedCells(this.q, key, codeOf(to)), list = [good], use = this.place.moves.filter((m) => m !== "S");
      [...use, ...ALL].forEach((m) => { const c = R.movedCells(this.q, key, m); if (list.length < 3 && !list.some((l) => same(l, c))) list.push(c); }); if (list.length < 3) return null;
      const n = hash(this.q.id + key + codeOf(to)), at = n % 3, rest = list.slice(1); if (n % 2) rest.reverse(); rest.splice(at, 0, good);
      return rest.map((cells) => ({ cells, move: ALL.find((m) => same(R.movedCells(this.q, key, m), cells)), right: cells === good }));
    }
    choose(i) { const a = this.ask, o = a.options[i], from = this.code; Object.assign(this.bench, { kind: a.to.kind, t: a.to.t, dir: a.to.dir }); this.asked.add(a.key); this.ask = null; this.moves++; return { right: o.right, chosen: o.cells, from, to: this.code, press: a.press }; }
    // 도서관: 제자리까지 몇 칸 밀까. 이어진 숫자 셋, 맞는 수의 자리는 창마다 달라요.
    askSteps(key, portrait) {
      const s = R.slide(this.q, key, portrait), no = Number(this.q.id.split("-")[1]), spin = [0, 2, 1, 0, 2][no - 1], at = key === this.q.star ? spin : (spin + this.keys.indexOf(key) + 1) % 3, first = Math.max(1, s.steps - at);
      this.ask = { type: "steps", key, portrait, answer: s.steps, options: [first, first + 1, first + 2] };
    }
    turnScreen(portrait) { if (this.ask && this.ask.type === "steps" && this.ask.portrait !== portrait) { this.askSteps(this.ask.key, portrait); return true; } return false; }
    chooseSteps(n) {
      const a = this.ask, right = n === a.answer, out = { right, key: a.key, steps: n, portrait: a.portrait }; if (!right) return out;
      const at = R.home(this.q, a.key), home = new Set(at.cells.map((c) => c.join())); this.keys.forEach((k) => { if (k !== a.key && this.cells(k).some((c) => home.has(c.join()))) { delete this.placed[k]; this.marks.delete(k); } });
      this.ask = null; this.asked.add(a.key); this.slid[a.key] = { dir: a.portrait ? "위쪽" : "왼쪽", steps: n }; this.bench = null; this.put(a.key, "S", at.x, at.y); return out;
    }

    // ── 도움 ── 누를 때마다 자리, 움직임의 종류, 움직이는 모습
    hint() {
      if (!this.bench) return { step: 0, marks: this.marks.size > 0 }; this.help = Math.min(3, this.help + 1); this.misses = 0; const key = this.bench.key, at = R.home(this.q, key), home = new Set(at.cells.map((c) => c.join()));
      const block = this.keys.filter((k) => k !== key && this.cells(k).some((c) => home.has(c.join()))), need = this.q.moves[key]; return { step: this.help, key, at, need, kind: need === "S" ? "밀기" : need[0] === "R" ? "돌리기" : "뒤집기", block };
    }
    // 세 번째 도움: 알맞은 움직임으로 바꿔 줘요. 끼우는 것은 아이가 해요.
    solve() { const b = this.bench, need = this.q.moves[b.key], from = this.code; this.ask = null; this.asked.add(b.key); Object.assign(b, need === "S" ? START() : need[0] === "R" ? { kind: "R", t: need === "R270" ? -1 : ROT.indexOf(need), dir: need === "R270" ? "ccw" : "cw" } : { kind: need, t: 0, dir: need === "LR" ? "right" : "down" }); return { from, to: this.code }; }
  }
  // 바뀐 것을 말로
  const say = (b) => (b.kind === "LR" ? "왼쪽 ↔ 오른쪽" : b.kind === "UD" ? "위쪽 ↔ 아래쪽" : b.kind === "R" ? `${b.t > 0 ? "시계 방향" : "시계 반대 방향"} ${Math.abs(b.t) * 90}°` : "");

  // ── 창 이야기 ── 별표 조각을 어떻게 움직였는지. 맞는 답은 여러 가지일 수 있어요.
  function story(q, slid, portrait) {
    const m = q.moves[q.star];
    if (m === "S") {
      const s = slid || { dir: portrait ? "위쪽" : "왼쪽", steps: R.slide(q, q.star, portrait).steps }, n = s.steps, first = Math.max(1, n - hash(q.id) % 3);
      return { text: ["조각을 ", 0, "으로 ", 1, " 밀었더니 ", 2, "만 바뀌고 모양과 방향은 그대로예요."], slots: [["왼쪽", "오른쪽", "위쪽", "아래쪽"], [first, first + 1, first + 2].map((v) => v + "칸"), ["모양", "위치", "방향"]], right: ([a, b, c]) => a === s.dir && b === n + "칸" && c === "위치", sample: [s.dir, n + "칸", "위치"] };
    }
    if (m === "LR" || m === "UD") {
      const ok = m === "LR" ? ["오른쪽", "왼쪽"] : ["위쪽", "아래쪽"], what = m === "LR" ? "왼쪽과 오른쪽" : "위쪽과 아래쪽";
      return { text: ["조각을 ", 0, "으로 뒤집었더니 ", 1, "이 바뀌었어요."], slots: [["오른쪽", "왼쪽", "위쪽", "아래쪽"], ["왼쪽과 오른쪽", "위쪽과 아래쪽"]], right: ([a, b]) => ok.includes(a) && b === what, sample: [ok[0], what] };
    }
    const deg = { R90: 90, R180: 180, R270: 270 }[m], to = { R90: "오른쪽", R180: "아래쪽", R270: "왼쪽" }[m];
    return { text: ["조각을 ", 0, "으로 ", 1, " 돌렸더니 위쪽이 ", 2, "으로 갔어요."], slots: [["시계 방향", "시계 반대 방향"], ["90°", "180°", "270°"], ["오른쪽", "아래쪽", "왼쪽"]], right: ([a, b, c]) => b === (a === "시계 방향" ? deg : 360 - deg) + "°" && c === to, sample: m === "R270" ? ["시계 반대 방향", "90°", to] : ["시계 방향", deg + "°", to] };
  }
  const tell = (s, words) => s.text.map((t) => (typeof t === "number" ? words[t] : t)).join("");

  const api = { Game, pressed, codeOf, say, story, tell, PRESS, ROT };
  root.SunGame = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
