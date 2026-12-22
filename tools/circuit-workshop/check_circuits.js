// 회로 문제 20개 검사: node tools/circuit-workshop/check_circuits.js        (보고서가 기준과 달라지면 알려 줘요)
// 문제나 규칙을 일부러 바꿨을 때만: node tools/circuit-workshop/check_circuits.js --write   (기준 보고서 report.md를 새로 써요)
// 앱의 규칙(층 세기)을 전혀 다른 방법(저항과 전압을 넣은 회로 방정식)으로 다시 계산해 견주어요. 숫자는 검사에만 쓰고 아이 화면에는 내지 않아요.
const fs = require("fs"), path = require("path"), DIR = process.env.DATA || path.join(__dirname, "../../circuit-workshop/js"), D = require(path.join(DIR, "puzzles.js")), R = require(path.join(DIR, "rules.js")), REPORT = path.join(__dirname, "report.md");
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log("문제:", typeof m === "function" ? m() : m); if (process.env.DATA) process.exit(1); } }; // DATA는 check_planted.js가 망가뜨린 사본을 넣을 때만 써요. 그때는 첫 잘못에서 멈춰요
const OHM = { bulb: 10, bareBulb: 10, motor: 8, magnet: 3 }, WIRE = .01, INNER = .5, VOLT = 1.5;
let seed = 7; const rnd = (m) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * m); }, pick = (l) => l[rnd(l.length)];
function solve(A, b) { const N = b.length; for (let i = 0; i < N; i++) { let p = i; for (let j = i + 1; j < N; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let j = i + 1; j < N; j++) { const f = A[j][i] / A[i][i]; if (f) { for (let k = i; k < N; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } } } const x = Array(N); for (let i = N - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < N; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x; }
function physics(q, s, o) { // 마디마다 전압을 구해요
  const T = R.terminals(q), id = Object.fromEntries(T.map((t, i) => [t, i])), N = T.length, A = T.map(() => Array(N).fill(0)), b = Array(N).fill(0), link = (x, y, g) => { x = id[x]; y = id[y]; A[x][x] += g; A[y][y] += g; A[x][y] -= g; A[y][x] -= g; }; T.forEach((_, i) => { A[i][i] += 1e-9; });
  s.wires.forEach(([x, y, broken]) => { if (!broken && !/x$/.test(x + "") && !/x$/.test(y + "")) link(x, y, 1 / WIRE); }); let load; const cells = [];
  for (const [k, p] of Object.entries(q.parts)) { const a = k + ".1", c = k + ".2";
    if (p.kind === "switch") { if (o && "closed" in o ? o.closed : s.closed) link(a, c, 1 / WIRE); } else if (p.kind === "gap") { if (o && "pass" in o ? o.pass : ["clip", "nail", "foil"].includes(s.gap)) link(a, c, 1 / WIRE); }
    else if (OHM[p.kind]) { link(a, c, 1 / OHM[p.kind]); load = [a, c, OHM[p.kind], p]; } else { const P = k + "." + s.plus[k], M = k + "." + (3 - s.plus[k]); link(P, M, 1 / INNER); b[id[P]] += VOLT / INNER; b[id[M]] -= VOLT / INNER; cells.push([k, P, M]); } }
  const v = solve(A, b), I = (v[id[load[0]]] - v[id[load[1]]]) / load[2], ratio = Math.abs(I) / (VOLT / (load[2] + INNER)), hotCells = cells.filter(([, P, M]) => Math.abs((VOLT - (v[id[P]] - v[id[M]])) / INNER) > 1.2).map((c) => c[0]), level = ratio < .3 ? 0 : ratio < 1.4 ? 1 : 2, dir = level ? Math.sign(I) : 0;
  return { hot: hotCells.length > 0, hotCells: hotCells.sort().join(), level, dir, ratio, pole: load[3].kind === "magnet" ? bottom(load[3].front, load[3].top, dir) : null };
}
// 전자석의 극도 따로: 감은 전선을 잘게 나눠 놓고, 전기가 만드는 자기장이 못 가운데에서 위로 가는지 아래로 가는지 더해 봐요(비오와 사바르의 법칙). x 오른쪽, y 위, z 보는 사람 쪽
function bottom(front, top, dir) {
  if (!dir) return null; const turns = 6, step = 24, at = (i) => { const t = i / step * 2 * Math.PI, side = front === "left" ? 1 : -1; return [side * Math.cos(t), 3 - i / (turns * step) * 6, Math.sin(t)]; }; let up = 0; // 위에서 아래로 내려가는 전선. 앞(z > 0)에서 left면 오른쪽에서 왼쪽으로
  for (let i = 0; i < turns * step; i++) { const p = at(i), c = at(i + 1), d = c.map((x, k) => x - p[k]), r = p.map((x, k) => -(x + c[k]) / 2), len = Math.hypot(...r); up += (d[2] * r[0] - d[0] * r[2]) / len ** 3; }
  const down = (top === 1) === (dir > 0) ? 1 : -1; return up * down < 0 ? "N" : "S"; // 자기장이 나오는 쪽이 N극
}
const same = (q, s, o, note) => { const a = R.look(q, s, o), P = physics(q, s, o), say = (w) => () => `${q.id} ${w} ${note || ""} ${JSON.stringify(s)} ${JSON.stringify(a)} ${JSON.stringify(P)}`; states++; ok(a.hot === P.hot && a.hotCells.slice().sort().join() === P.hotCells, say("지름길이 다름")); ok(a.level === P.level && a.dir === P.dir, say("세기나 방향이 다름")); ok(R.poleOf(q, a) === P.pole, say("극이 다름")); if (P.level && !P.hot) { ratios[P.level][0] = Math.min(ratios[P.level][0], P.ratio); ratios[P.level][1] = Math.max(ratios[P.level][1], P.ratio); } return P; };
const count = Object.fromEntries(R.WHY.map((w) => [w, 0])), ratios = { 1: [9, 0], 2: [9, 0] }, rows = []; let states = 0, layouts = 0, fixes = 0;
ok(D.PUZZLES.length === 20 && D.PLACES.every((p) => D.PUZZLES.filter((q) => q.id.startsWith(p.id + "-")).length === 5), "문제는 네 곳에 5개씩 20개"); ok(new Set(D.PUZZLES.map((q) => q.scene)).size === 20, "장면 이름이 겹침");
// 0) 감은 방향과 단자: 하나만 바뀌면 극이 바뀌고, 그림 전체를 뒤집으면 그대로
for (const front of ["left", "right"]) for (const top of [1, 2]) for (const dir of [1, -1, 0]) ok(R.bottomPole({ front, top }, dir) === bottom(front, top, dir), `감은 방향 ${front}, 위쪽 단자 ${top}, 전기 ${dir}의 극이 다름`);
const SAY = { ok: "풀림", open: "끊김", facing: "마주 본 전지", bypassed: "기구를 비켜 감", hot: "위험한 지름길", switchSkipped: "스위치를 건너뜀", gapSkipped: "이음 자리를 건너뜀", weak: "약함", strong: "너무 밝음", pole: "극이 반대" };
ok(R.WHY.every((w) => SAY[w]), "까닭 이름이 빠짐");
const applied = (q, s) => { const p = R.plan(q, s); return { rewire: p.remove.length + p.add.length, turn: p.turn.length, swap: p.swap === null ? 0 : 1 }; };
for (const q of D.PUZZLES) {
  const kinds = Object.values(q.parts).map((p) => p.kind), T = R.terminals(q), cells = kinds.filter((k) => /ell$/.test(k)).length, s0 = R.start(q), g = q.goal;
  ok(kinds.filter((k) => OHM[k]).length === 1, q.id + " 쓰는 기구는 하나여야 함(고시: 전구의 직렬과 병렬은 다루지 않음)"); ok(cells === (q.id.startsWith("hill") || ["magnet-3", "magnet-5"].includes(q.id) ? 2 : 1), q.id + " 전지 수"); ok(new Set(Object.values(q.parts).map((p) => p.at)).size === kinds.length, q.id + " 자리가 겹침");
  ok(q.wires.every(([a, b]) => T.includes(a) && T.includes(b) && a !== b), q.id + " 전선 이름"); ok(!g.control || kinds.includes("switch"), q.id + " 스위치가 없음"); ok(!R.judge(q, s0).ok, q.id + " 처음부터 풀려 있음"); ok(!kinds.includes("gap") || (q.tray.every((x) => D.THINGS[x]) && q.tray.some((x) => D.THINGS[x][1]) && q.tray.some((x) => !D.THINGS[x][1])), q.id + " 물건 쟁반"); ok(["trace", "say"].includes(q.why), q.id + " 설명 방법");
  // 1) 가능한 모든 회로. 상태 하나 = 이을 곳을 묶은 모양(안 이은 곳은 혼자 한 묶음) × 전지 방향 × 이음 자리(통함, 안 통함) × 스위치(닫힘, 열림)
  const parts = R.partitions(T.filter(R.live)), gaps = kinds.includes("gap") ? ["clip", "eraser"] : [null], sw = kinds.includes("switch") ? [true, false] : [false], answers = new Set(); let total = 0;
  for (const plus of R.flips(q)) for (const gap of gaps) for (const blocks of parts) {
    const wires = R.chain(blocks), base = { wires, plus, gap, closed: false }; for (const closed of sw) same(q, { ...base, closed });
    // 2) 판정: 회로 방정식으로 직접 확인한 정답과 같은지, 까닭 말이 맞는지
    const j = R.judge(q, base), on = physics(q, base, { closed: true, ...(g.test ? { pass: true } : {}) }), off = g.control ? physics(q, base, { closed: false }) : g.test ? physics(q, base, { pass: false }) : null, why = () => `${q.id} 판정이 다름 ${JSON.stringify(base)} ${j.why}`;
    ok(j.ok === (!on.hot && (g.exact ? on.level === g.level : on.level >= g.level) && (!off || (!off.hot && !off.level)) && (!g.pole || on.pole === g.pole)), why); ok(j.ok === (j.why === "ok") && R.WHY.includes(j.why), why); ok((j.why === "hot") === (on.hot || !!(off && off.hot)), why);
    if (["open", "facing", "bypassed"].includes(j.why)) { const all = Object.keys(plus).reduce((l, k) => l.flatMap((p) => [p, { ...p, [k]: 3 - p[k] }]), [plus]), lit = all.some((p) => { const x = physics(q, { ...base, plus: p }, { closed: true, ...(g.test ? { pass: true } : {}) }); return x.level > 0; }); ok(on.level === 0 && (j.why === "facing") === lit, why); }
    count[j.why]++; total++; if (j.ok) answers.add(blocks.map((b) => b.slice().sort().join("+")).sort().join(" ") + JSON.stringify(plus) + (g.test ? "" : gap && D.THINGS[gap][1]));
  }
  layouts += total; ok(answers.size > 0, q.id + " 풀 수 없음"); ok(R.solutions(q).length === answers.size, `${q.id} 정답 수가 다름 ${R.solutions(q).length}/${answers.size}`);
  // 3) 끊어진 전선, 통하지 않는 곳(유리, 전지 옆면), 겹친 전선, 이은 순서는 결과를 바꾸지 않는지
  const base = JSON.stringify(R.look(q, s0)); T.forEach((a) => T.forEach((b) => { if (a < b && !s0.wires.some((w) => w.includes(a) && w.includes(b))) ok(JSON.stringify(R.look(q, { ...s0, wires: [...s0.wires, [a, b, "broken"]] })) === base, q.id + " 끊어진 전선이 전기를 통함"); if (a !== b && !R.live(b)) ok(JSON.stringify(R.look(q, { ...s0, wires: [...s0.wires, [a, b]] })) === base, q.id + " 통하지 않는 곳이 전기를 통함"); }));
  ok(JSON.stringify(R.look(q, { ...s0, wires: [...s0.wires, ...s0.wires].reverse().map(([a, b, x]) => (x ? [b, a, x] : [b, a])) })) === base, q.id + " 겹친 전선이나 순서에 따라 달라짐");
  // 4) 가장 적은 손질이 정말 가장 적은지: 그보다 한 번 적게 고쳐서 풀리는 길이 하나도 없는지 모두 해 봐요
  const cost = R.plan(q, s0).cost, moves = []; T.forEach((a, i) => T.slice(i + 1).forEach((b) => { if (R.live(a) && R.live(b)) moves.push(s0.wires.some((w) => !w[2] && w.includes(a) && w.includes(b)) ? (s) => R.cut(s, a, b) : (s) => R.connect(s, a, b)); })); Object.keys(s0.plus).forEach((k) => { if (q.parts[k].flip) moves.push((s) => R.turn(s, k)); }); if (kinds.includes("gap") && !g.test) moves.push((s) => R.put(s, q.tray.find((x) => D.THINGS[x][1] !== !!(s.gap && D.THINGS[s.gap][1]))));
  const sooner = (s, from, left) => (left > 0 ? moves.slice(from).some((m, i) => { const t = m(s); return R.judge(q, t).ok || sooner(t, from + i + 1, left - 1); }) : false); ok(!sooner(s0, 0, cost - 1), q.id + " 더 적은 손질로 풀림"); ok(sooner(s0, 0, cost), q.id + " 이 손질 수로는 안 풀림");
  // 5) 도움: 아무렇게나 이은 회로 300개. 알려 준 대로 하면 남은 수가 꼭 1씩 줄고, 뗀 전선을 다시 잇게 하거나 같은 말을 되풀이하지 않는지. 중간에 아이가 회로를 바꿔도 새로 맞는 도움을 주는지
  const mess = (s) => { const a = pick(T), b = pick(T.filter((t) => t !== a)), k = pick(Object.keys(s.plus)); return [() => R.connect(s, a, b), () => (s.wires.length ? R.cut(s, ...pick(s.wires).slice(0, 2)) : s), () => (q.parts[k].flip ? R.turn(s, k) : s), () => (q.tray ? R.put(s, pick([null, ...q.tray])) : s)][rnd(4)](); };
  for (let c = 0; c < 300; c++) {
    let s = s0; if (c) { s = { ...s0, wires: [] }; for (let k = rnd(9); k--;) s = mess(s); } if (c % 3 === 0 && c) s = { ...s, wires: s.wires.map((w, i) => (i ? w : [w[0], w[1], "broken"])) };
    let left = R.plan(q, s).cost, told = new Set(), turnAt = c % 2 ? 1 + rnd(3) : -1;
    for (let k = 0; k < 30; k++) {
      if (k === turnAt) { s = mess(s); left = R.plan(q, s).cost; told = new Set(); } // 아이가 도움과 다르게 바꿈
      const h = R.next(q, s), before = JSON.stringify(s); if (!h) break; const key = h.at instanceof Array ? h.at.slice().sort().join() : h.do + h.at; ok(!told.has(key), () => `${q.id} 같은 곳을 두 번 말함 ${key}`); told.add(key); ok(h.do !== "cut" || s.wires.some((w) => !w[2] && w.includes(h.at[0]) && w.includes(h.at[1])), q.id + " 없는 전선을 떼라고 함"); ok(h.do !== "turn" || q.parts[h.at].flip, q.id + " 돌릴 수 없는 전지"); ok(h.do !== "connect" || h.at.every(R.live), q.id + " 통하지 않는 곳에 이으라고 함");
      s = R.apply(s, h); fixes++; const m = R.plan(q, s).cost; ok(m === left - 1, () => `${q.id} 도움이 돌아감 ${left}→${m}`); left = m; ok(before !== JSON.stringify(s), q.id + " 도움대로 해도 그대로");
    }
    ok(R.judge(q, s).ok && !R.next(q, s), q.id + " 도움대로 했는데 풀리지 않음");
  }
  const f = applied(q, s0), first = R.judge(q, s0).why; rows.push([q.id, q.scene, q.wires.length ? q.wires.map(([a, b, x]) => `${a}–${b}${x ? "(끊어짐)" : ""}`).join(", ") : "전선 없음", SAY[first], cost, [f.rewire ? `전선 ${f.rewire}` : "", f.turn ? `전지 ${f.turn}` : "", f.swap ? `물건 ${f.swap}` : ""].filter(Boolean).join(", "), answers.size, total]);
}
// 6) 자유 회로판: 전지 두 개를 마음대로 이을 때. 두 전지 + 기구 + 스위치 + 이음 자리에 전선을 0~9개 아무렇게나
for (const kind of ["bulb", "motor", "magnet"]) { const q = { id: "free-" + kind, parts: { L: kind === "magnet" ? { ...D.PUZZLES[15].parts.E } : { kind }, B: { kind: "cell", plus: 1, flip: true }, C: { kind: "cell", plus: 1, flip: true }, S: { kind: "switch" }, G: { kind: "gap", put: null } } }, T = R.terminals(q);
  for (let c = 0; c < 8000; c++) { let s = { wires: [], plus: { B: 1 + rnd(2), C: 1 + rnd(2) }, gap: pick([null, "clip", "eraser"]), closed: !rnd(2) }; for (let k = rnd(10); k--;) { const a = pick(T); s = R.connect(s, a, pick(T.filter((t) => t !== a))); } same(q, s, undefined, "자유 회로판");
    const hot = R.hotWires(q, s); ok((hot.length > 0) === R.look(q, s).hot, "깜박일 전선이 없거나 남음"); if (hot.length) { ok(hot.every((w) => s.wires.includes(w)), "없는 전선이 깜박임"); ok(!R.look(q, { ...s, wires: s.wires.filter((w) => !hot.includes(w)) }).hot, "깜박이는 전선을 떼도 지름길이 남음"); } } }
{ // 이름을 붙인 경우들: 지름길과 지름길이 아닌 것을 헷갈리지 않는지
  const q = { id: "이름", parts: { L: { kind: "bulb" }, B: { kind: "cell" }, C: { kind: "cell" } } }, W = (t) => t.split(" ").filter(Boolean).map((w) => w.split("-")), t = (name, wires, plus, hot, level) => { const s = { wires: W(wires), plus, gap: null, closed: false }, a = R.look(q, s); ok(a.hot === hot && a.level === level, `${name}: ${JSON.stringify(a)}`); same(q, s, undefined, name); };
  t("두 전지를 차례로", "B.1-L.1 B.2-C.1 C.2-L.2", { B: 2, C: 2 }, false, 2); t("마주 본 두 전지", "B.1-L.1 B.2-C.1 C.2-L.2", { B: 2, C: 1 }, false, 0); t("나란히 같은 방향", "B.1-L.1 B.2-L.2 C.1-L.1 C.2-L.2", { B: 2, C: 2 }, false, 1); t("나란히 반대 방향", "B.1-L.1 B.2-L.2 C.1-L.1 C.2-L.2", { B: 2, C: 1 }, true, 0); t("전구만 비켜 가고 전지는 떨어져 있음", "L.1-L.2 B.1-L.1", { B: 2, C: 2 }, false, 0); t("한 전지는 지름길, 다른 전지는 전구를 켬", "B.1-B.2 C.1-L.1 C.2-L.2", { B: 2, C: 2 }, true, 1); t("마주 본 두 전지끼리 고리", "B.1-C.1 B.2-C.2", { B: 2, C: 2 }, false, 0); t("차례로 이은 두 전지끼리 고리", "B.2-C.1 C.2-B.1", { B: 2, C: 2 }, true, 0); }
const text = ["# 회로 20개 검사 보고서", "", "`check_circuits.js`가 만든 기준이에요. 다음 검사 때 결과가 이 표와 다르면 검사가 멈춰요.", "", "- **손질 한 번**: 전선 하나 잇기, 전선 하나 떼기, 전지 하나 돌리기, 물건 하나 바꾸기. 전선을 다른 단자로 옮기면 두 번, 끊어진 전선을 새것으로 바꾸면 한 번이에요.", "- **회로 모양 하나**: 이을 곳을 묶은 모양 × 전지 방향 × 이음 자리가 통하는지. 전선을 이은 순서나 겹친 전선은 따로 세지 않아요.", "- **정답 수**: 그 가운데 문제의 목표에 맞는 회로 모양의 수예요.", "", "| 번호 | 장면 | 처음 이어진 전선 | 처음 판정 | 가장 적은 손질 | 그 내용 | 정답 수 | 살펴본 모양 |", "|---|---|---|---|---|---|---|---|", ...rows.map((r) => `| ${r.join(" | ")} |`), "", "## 까닭마다 나온 횟수", "", ...R.WHY.map((w) => `- ${SAY[w]}: ${count[w]}`), ""].join("\n");
if (process.argv.includes("--write")) fs.writeFileSync(REPORT, text); else { const old = fs.existsSync(REPORT) ? fs.readFileSync(REPORT, "utf8") : ""; ok(old === text, "기준 보고서와 다름. 일부러 바꾼 것이면 --write로 새로 써요"); if (old !== text) { const a = old.split("\n"); text.split("\n").forEach((l, i) => { if (l !== a[i]) console.log("  전:", a[i], "\n  후:", l); }); } }
console.log(`전지 한 개일 때를 1로 하면, 켜짐 ${ratios[1].map((x) => x.toFixed(2)).join("~")}, 더 밝음 ${ratios[2].map((x) => x.toFixed(2)).join("~")}`);
console.log(`회로 상태 ${states}개를 두 방법으로 견줌. 정답을 가린 모양 ${layouts}개, 도움 ${fixes}번. 검사 ${n}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
