// 검사기가 잘못을 정말 잡아내는지: 자료나 규칙을 일부러 망가뜨린 사본으로 검사를 돌려요. node tools/circuit-workshop/check_planted.js
const fs = require("fs"), os = require("os"), path = require("path"), { execFile } = require("child_process"), DIR = path.join(__dirname, "../../circuit-workshop/js"), P = fs.readFileSync(DIR + "/puzzles.js", "utf8"), R = fs.readFileSync(DIR + "/rules.js", "utf8");
const cases = [
  ["처음부터 풀린 문제", "p", 'wires: [["B.2", "L.2"]], goal', 'wires: [["B.2", "L.2"], ["B.1", "L.1"]], goal'],
  ["전구가 두 개인 문제", "p", '{ L: { kind: "bulb", at: "top" }, B: cell("bot", 1) }, wires: [], goal', '{ L: { kind: "bulb", at: "top" }, K: { kind: "bulb", at: "left" }, B: cell("bot", 1) }, wires: [], goal'],
  ["전지가 모자란 문제", "p", 'B: cell("botL", 2), C: cell("botR", 2) }, wires: [["B.1", "L.1"], ["B.2", "L.2"]]', 'B: cell("botL", 2) }, wires: [["B.1", "L.1"]]'],
  ["틀린 단자 이름", "p", '["L.1", "L.2"]], goal', '["L.1", "L.9"]], goal'],
  ["스위치 없는 켜고 끄기", "p", 'S: { kind: "switch", at: "right" } }, wires: [], goal: { level: 1, control: true }, why', 'S: { kind: "gap", at: "right", put: "clip" } }, wires: [], goal: { level: 1, control: true }, why'],
  ["기준과 다르게 바뀐 처음 전선", "p", '["L.2", "B.2"], ["L.1", "L.2"]]', '["L.1", "L.2"]]'],
  ["나무젓가락이 전기를 통함", "p", '["나무젓가락", false]', '["나무젓가락", true]'],
  ["그림과 다른 감은 방향", "p", 'front: "left", top: 1', 'front: "right", top: 1'],
  ["끊어진 전선이 전기를 통함", "r", "if (!broken && live(a) && live(b)) join", "if (live(a) && live(b)) join"],
  ["유리가 전기를 통함", "r", "if (!broken && live(a) && live(b)) join", "if (!broken) join"],
  ["마주 본 전지를 더 밝게 봄", "r", "floor[a] - floor[b] : 0;", "floor[a] - floor[b] || 2 : 0;"],
  ["지름길을 놓침", "r", "floor[plus(k)] - floor[minus(k)] !== 1", "false"],
  ["마주 본 전지를 지름길로 봄", "r", "floor[plus(k)] - floor[minus(k)] !== 1", "floor[plus(k)] - floor[minus(k)] !== 1 || (cells.length === 2 && Object.values(floor).filter((x) => x === 1).length === 2)"],
  ["혼자 뜨거워진 전지를 놓침", "r", "hot: alone.length + loop.length > 0", "hot: loop.length > 0"],
  ["스위치를 건너뛴 회로를 맞다고 함", "r", "if (Z && Z.level)", "if (false)"],
  ["감은 방향을 거꾸로 봄", "r", 'magnet.front === "left" ? 1 : -1', 'magnet.front === "left" ? -1 : 1'],
  ["위쪽 단자를 안 봄", "r", "(magnet.top === 1 ? 1 : -1)", "1"],
  ["더 밝아도 되는 문제로 착각", "r", "if (g.exact && A.level > g.level)", "if (false)"],
  ["도움이 전선을 떼라고 하지 않음", "r", "remove = good.filter(([a, b]) => home[a] !== home[b])", "remove = []"],
  ["도움이 옛 계획을 다시 말함", "r", "const p = plan(q, s, far); if", "const p = (next.old = next.old || {})[q.id] = (next.old[q.id] || plan(q, s, far)); if"],
  ["깜박일 전선이 틀림", "r", "if (one.length) return one;", "if (one.length) return good.slice(0, 1);"],
];
let miss = 0; const queue = cases.slice(); // 네 개씩 나란히 돌려요
const one = ([name, f, a, b]) => new Promise((done) => { const src = f === "p" ? P : R; if (!src.includes(a)) { console.log("바꿀 곳을 못 찾음:", name); miss++; return done(); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "circuit-")); fs.writeFileSync(d + "/puzzles.js", f === "p" ? src.replace(a, b) : P); fs.writeFileSync(d + "/rules.js", f === "r" ? src.replace(a, b) : R);
  execFile("node", [path.join(__dirname, "check_circuits.js")], { env: { ...process.env, DATA: d } }, (e, out) => { const got = e && /문제: (.*)/.exec(out); if (!got) miss++; console.log((got ? "잡음  " : "놓침  ") + name + (got ? "  ← " + got[1].slice(0, 60) : "")); done(); }); });
const worker = async () => { while (queue.length) await one(queue.shift()); };
Promise.all([1, 2, 3, 4].map(worker)).then(() => { console.log(`일부러 넣은 잘못 ${cases.length}개 가운데 ${cases.length - miss}개를 잡음`); process.exit(miss ? 1 : 0); });
