// 우리 동네 장터 지도: 규칙 계산(화면 없이도 돌아가서 검사 도구가 그대로 써요)
(function () {
  "use strict";
  const { GOODS, PLATES, MENUS, PLACES, W, H, MAPS, HEIGHTS } = window.Data;
  const DIR = { n: [0, -1, "북쪽"], s: [0, 1, "남쪽"], e: [1, 0, "동쪽"], w: [-1, 0, "서쪽"] };
  const won = (n) => n.toLocaleString("ko-KR") + "원";
  const batchim = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
  const josa = (w, a, b) => w + (batchim(w) && !(a === "으로" && batchim(w) === 8) ? a : b); // 받침에 맞는 조사
  const spot = (map, name) => { const f = map.at.find((p) => p[0] === name); return f && [f[1], f[2]]; };
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const high = (map, x, y) => map.high ? +map.high[y][x] : 0;

  // 단서를 따라 걸어간 칸들(출발 칸 포함)
  function path(map, c) {
    let [x, y] = Array.isArray(c.from) ? c.from : spot(map, c.from); const out = [[x, y]];
    if (c.up) { const top = 3; while (inside(x + DIR[c.up][0], y + DIR[c.up][1])) { x += DIR[c.up][0]; y += DIR[c.up][1]; out.push([x, y]); if (high(map, x, y) === top) break; } return out; }
    c.go.forEach(([d, n]) => { for (let i = 0; i < n; i++) { x += DIR[d][0]; y += DIR[d][1]; out.push([x, y]); } });
    return out;
  }
  const goal = (map, c) => path(map, c).pop();
  const NUM = ["", "한", "두", "세", "네", "다섯", "여섯"];
  function clueText(day, map, c, name) {
    const from = name || PLACES[c.from], to = PLACES[c.at], shade = map.high ? HEIGHTS[high(map, ...goal(map, c))] : "";
    if (c.up) return `${from}에서 ${DIR[c.up][2]}으로 쭉 올라가요. ${shade} 땅이 나오면 멈춰요. 그 칸에 ${josa(to, "이", "가")} 있어요.`;
    const far = (n) => day.m ? (n * day.m).toLocaleString("ko-KR") + "\u00a0m" : NUM[n] + "\u00a0칸";
    const two = c.go.length > 1, way = c.go.map(([d, n], i) => `${i ? "그다음 " : `${from}에서 ${two ? "먼저 " : ""}`}${DIR[d][2]}으로 ${far(n)} 가요.`).join(" ");
    return `${way} ${shade ? shade + " 땅에" : "거기에"} ${josa(to, "이", "가")} 있어요.`;
  }
  const canMake = (list, have) => list.filter((m) => MENUS[m].need.every((g) => have.includes(g)));
  const cost = (set) => set.reduce((a, g) => a + GOODS[g].p, 0);
  // 손님 말: 2 딱 맞음, 1 고맙게 먹음, 0 접시가 없음
  const react = (want, menu) => menu ? (MENUS[menu].t.includes(want) ? 2 : 1) : 0;
  // 가장 많은 손님이 원하던 맛을 받는 방법을 끝까지 따져 봐요(검사용)
  function best(menus, wants) {
    let b = [-1, -1]; const left = {}; menus.forEach((m) => { left[m] = PLATES; });
    (function rec(i, f, s) {
      if (i === wants.length) { if (f > b[0] || (f === b[0] && s > b[1])) b = [f, s]; return; }
      menus.forEach((m) => { if (left[m]) { left[m]--; rec(i + 1, f + (react(wants[i], m) === 2 ? 1 : 0), s + 1); left[m]++; } }); rec(i + 1, f, s);
    })(0, 0, 0);
    return b;
  }
  // 산 것 말고 무엇을 포기했는지: 안 산 재료와, 그 재료 하나가 더 있었으면 만들 수 있던 차림
  function gaveUp(day, bought, have) {
    const all = day.clues.flatMap((c) => c.sell);
    return all.filter((g) => !bought.includes(g)).map((g) => ({ g, menus: canMake(day.menus, [...have, g]).filter((m) => !canMake(day.menus, have).includes(m)) }));
  }
  window.Rules = { DIR, won, josa, spot, inside, high, path, goal, clueText, canMake, cost, react, best, gaveUp, map: (d) => MAPS[d.map] };
})();
