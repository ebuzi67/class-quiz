// 반짝반짝 회로 공방: 회로 문제 20개 (자료만 있어요. 규칙은 rules.js)
// 부품 kind: cell 전지, bulb 전구, bareCell 맨 전지, bareBulb 맨 전구, switch 스위치, gap 이음 자리, motor 전동기, magnet 전자석
// 이을 곳 이름은 부품.자리 예요. 자리는 1(왼쪽/위), 2(오른쪽/아래). x는 전기가 통하지 않는 곳이에요.
// 맨 전구: 1 = 꼭지(밑), 2 = 꼭지쇠(옆), x = 유리. 맨 전지: 1과 2 = 두 극, x = 옆면
// plus: 전지의 ＋극이 있는 자리. at: 회로판의 자리(layout.js). wires: 처음부터 이어진 전선, broken이면 속이 끊어진 전선
// goal.level: 1 켜짐(전지 한 개만큼), 2 더 밝게/세게/빠르게(전지 두 개를 직렬로). min이면 그 이상도 맞음
// goal.control: 스위치를 닫으면 켜지고 열면 꺼져야 함. goal.test: 이음 자리가 통할 때만 켜져야 함. goal.pole: 전자석 아래쪽 극(front와 top으로 계산)
(function (root) {
  "use strict";
  const PLACES = [
    { id: "alley", name: "불 켜기 골목", std: "6과15-01" },
    { id: "repair", name: "고장 수리 거리", std: "6과15-01" },
    { id: "hill", name: "더 밝게 언덕", std: "6과15-02" },
    { id: "magnet", name: "전자석 고물상", std: "6과15-03" },
  ];
  const cell = (at, plus, flip) => ({ kind: "cell", at, plus, flip: !!flip });
  // 전자석. front는 앞에 보이는 전선이 내려오는 쪽: "left" = 오른쪽 위에서 왼쪽 아래로, "right" = 왼쪽 위에서 오른쪽 아래로. top은 감은 전선의 위쪽 끝과 이어진 단자.
  // 그림과 꼭 같아야 해요. 극은 rules.js의 bottomPole이 이 두 값으로 계산하니, 그림이 바뀌면 여기만 고쳐요.
  const magnet = (at) => ({ kind: "magnet", at, front: "left", top: 1 });
  const PUZZLES = [
    // 1. 불 켜기 골목
    { id: "alley-1", scene: "버스 정류장", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 2) }, wires: [["B.2", "L.2"]], goal: { level: 1 }, why: "trace" },
    { id: "alley-2", scene: "우체국", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 1) }, wires: [], goal: { level: 1 }, why: "trace" },
    { id: "alley-3", scene: "도서관", parts: { L: { kind: "bareBulb", at: "bigR" }, B: { kind: "bareCell", at: "bigL", plus: 1 } }, wires: [], goal: { level: 1 }, why: "say" },
    { id: "alley-4", scene: "놀이터", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 2), S: { kind: "switch", at: "right" } }, wires: [], goal: { level: 1, control: true }, why: "say" },
    { id: "alley-5", scene: "보건소", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 1), G: { kind: "gap", at: "left", put: null } }, tray: ["clip", "eraser", "nail", "straw", "foil", "chopstick"], wires: [], goal: { level: 1, test: true }, why: "say" },
    // 2. 고장 수리 거리
    { id: "repair-1", scene: "밥집", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 2), S: { kind: "switch", at: "right" } }, wires: [["B.2", "S.2"], ["S.1", "L.2"], ["L.1", "B.1", "broken"]], goal: { level: 1, control: true }, why: "trace" },
    { id: "repair-2", scene: "소방서", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 1) }, wires: [["B.1", "L.1"], ["L.2", "B.2"], ["L.1", "L.2"]], goal: { level: 1 }, why: "say" },
    { id: "repair-3", scene: "지구대", parts: { L: { kind: "bareBulb", at: "bigR" }, B: { kind: "bareCell", at: "bigL", plus: 1 } }, wires: [["B.1", "L.1"], ["B.2", "L.1"]], goal: { level: 1 }, why: "say" },
    { id: "repair-4", scene: "학교", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 2), S: { kind: "switch", at: "right" } }, wires: [["B.2", "S.2"], ["S.1", "L.2"], ["L.1", "B.1"], ["B.2", "L.2"]], goal: { level: 1, control: true }, why: "say" },
    { id: "repair-5", scene: "시장 가게", parts: { L: { kind: "bulb", at: "top" }, B: cell("bot", 1), S: { kind: "switch", at: "right" }, G: { kind: "gap", at: "left", put: "chopstick" } }, tray: ["clip", "eraser", "nail"], wires: [["B.1", "G.2"], ["G.1", "L.1"], ["L.2", "S.1"], ["S.2", "B.2"], ["B.1", "B.2"]], goal: { level: 1, control: true }, why: "trace" },
    // 3. 더 밝게 언덕
    { id: "hill-1", scene: "온실", parts: { L: { kind: "bulb", at: "top" }, B: cell("botL", 2), C: cell("botR", 2) }, wires: [["B.1", "L.1"], ["B.2", "L.2"]], goal: { level: 2 }, why: "say" },
    { id: "hill-2", scene: "목장", parts: { L: { kind: "bulb", at: "top" }, B: cell("botL", 2, true), C: cell("botR", 1, true) }, wires: [["B.1", "L.1"], ["B.2", "C.1"], ["C.2", "L.2"]], goal: { level: 2 }, why: "say" },
    { id: "hill-3", scene: "닭장", parts: { L: { kind: "bulb", at: "top" }, B: cell("botL", 1), C: cell("botR", 1), S: { kind: "switch", at: "right" } }, wires: [["L.1", "B.1"], ["B.2", "C.1"], ["C.2", "S.2"], ["S.1", "L.2"]], goal: { level: 1, exact: true, control: true }, why: "say" },
    { id: "hill-4", scene: "방앗간", parts: { M: { kind: "motor", at: "top" }, B: cell("botL", 1, true), C: cell("botR", 2, true), S: { kind: "switch", at: "left" } }, wires: [], goal: { level: 2, control: true }, why: "trace" },
    { id: "hill-5", scene: "등대", parts: { L: { kind: "bulb", at: "top" }, B: cell("botL", 2, true), C: cell("botR", 1, true), S: { kind: "switch", at: "right" } }, wires: [["B.1", "L.1"], ["L.1", "S.1"], ["C.2", "S.2", "broken"]], goal: { level: 2, control: true }, why: "say" },
    // 4. 전자석 고물상
    { id: "magnet-1", scene: "못 상자", parts: { E: magnet("top"), B: cell("bot", 2), S: { kind: "switch", at: "right" } }, wires: [], goal: { level: 1, control: true }, crane: { need: 1, load: "nails", sort: ["nails", "bottle"] }, why: "say" },
    { id: "magnet-2", scene: "캔 고르기", parts: { E: magnet("top"), B: cell("bot", 1), S: { kind: "switch", at: "left" } }, wires: [["B.1", "S.2"], ["S.1", "E.1"], ["E.2", "B.2"], ["S.1", "S.2"]], goal: { level: 1, control: true }, crane: { need: 1, load: "steelcan", sort: ["steelcan", "alucan", "steelcan", "bottle"] }, why: "say" },
    { id: "magnet-3", scene: "무거운 쇠 파이프", parts: { E: magnet("top"), B: cell("botL", 1, true), C: cell("botR", 2, true), S: { kind: "switch", at: "right" } }, wires: [["B.1", "E.1"], ["E.2", "S.1"], ["S.2", "B.2"]], goal: { level: 2, control: true }, crane: { need: 2, load: "pipe", sort: ["pipe"] }, why: "say" },
    { id: "magnet-4", scene: "자석 수레", parts: { E: magnet("top"), B: cell("bot", 1, true), S: { kind: "switch", at: "right" } }, wires: [["B.1", "E.1"], ["E.2", "S.1"], ["S.2", "B.2"]], goal: { level: 1, control: true, pole: "S" }, crane: { need: 1, load: "cart", sort: ["cart"] }, why: "say" },
    { id: "magnet-5", scene: "길을 막은 쇠기둥", parts: { E: magnet("top"), B: cell("botL", 1, true), C: cell("botR", 2, true), S: { kind: "switch", at: "left" } }, wires: [["B.2", "C.1"], ["C.2", "E.2"], ["E.1", "E.2"], ["B.1", "S.2", "broken"]], goal: { level: 2, control: true }, crane: { need: 2, load: "beam", sort: ["beam"] }, why: "trace" },
  ];
  // 이음 자리에 넣는 물건. 연필심이나 물처럼 헷갈리는 것은 넣지 않아요.
  const THINGS = { clip: ["철 클립", true], nail: ["쇠못", true], foil: ["알루미늄 포일", true], eraser: ["지우개", false], straw: ["플라스틱 빨대", false], chopstick: ["나무젓가락", false] };
  // 전자석에 붙는 물건
  const LOADS = { nails: ["쇠못 상자", true, 1], steelcan: ["철 캔", true, 1], alucan: ["알루미늄 캔", false, 0], bottle: ["페트병", false, 0], pipe: ["쇠 파이프", true, 2], beam: ["쇠기둥", true, 2], cart: ["자석이 달린 수레", true, 1] };
  const api = { PLACES, PUZZLES, THINGS, LOADS };
  root.CircuitPuzzles = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
