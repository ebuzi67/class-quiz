// 내용 검사: node tools/market-map/check_data.js
const path = require("path"), fs = require("fs"); global.window = {}; const R0 = path.join(__dirname, "../../market-map");
require(R0 + "/js/data.js"); require(R0 + "/js/rules.js"); const D = window.Data, R = window.Rules; let bad = 0, ok = 0;
const t = (c, m) => { if (c) ok++; else { bad++; console.log("✗", m); } };
const quiet = process.argv.includes("-q");
Object.entries(D.MAPS).forEach(([k, m]) => { const s = new Set(); m.at.forEach(([p, x, y]) => { t(D.PLACES[p], k + " 모르는 곳 " + p); t(R.inside(x, y), k + " 지도 밖 " + p); t(!s.has(x + "," + y), k + " 겹친 칸 " + p); s.add(x + "," + y); t(p === "bridge" || x !== m.river, k + " 냇물 위에 놓임 " + p); }); if (m.high) t(m.high.length === D.H && m.high.every((r) => r.length === D.W), "높이 크기"); });
D.DAYS.forEach((d, i) => {
  const m = R.map(d); if (!quiet) console.log(`\n[${d.n}] ${d.shop} · ${m.n}`);
  t(d.clues.length === 4, "단서 수"); t(d.guests.length === 5, "손님 수");
  d.clues.forEach((c) => {
    const p = R.path(m, c), g = p[p.length - 1], hit = m.at.find((a) => a[1] === g[0] && a[2] === g[1]); if (!quiet) console.log("  -", R.clueText(d, m, c), c.sell.map((s) => D.GOODS[s].n + " " + R.won(D.GOODS[s].p)).join(", "));
    t(p.every(([x, y]) => R.inside(x, y)), "길이 지도 밖"); t(hit && hit[0] === c.at, `${d.n} ${c.at} 단서가 다른 곳(${hit}) ${g}`); t(!d.hide.includes(c.from), "숨긴 곳에서 출발 " + c.from);
    t(m.at.filter((a) => a[0] === c.from).length === 1, "출발하는 곳이 둘 이상 " + c.from); c.sell.forEach((s) => t(D.GOODS[s].p > 0, "값 없음 " + s));
    if (c.up) t(p.slice(0, -1).every(([x, y]) => R.high(m, x, y) < 3), "고동색이 먼저 나옴");
  });
  const items = d.clues.flatMap((c) => c.sell), gives = d.trade.map((x) => x.give); t(new Set(items).size === items.length, "재료 겹침");
  d.menus.forEach((k) => { t(D.MENUS[k], "모르는 차림 " + k); D.MENUS[k].need.forEach((g) => t(items.includes(g) || gives.includes(g), `${k} 재료 ${g} 를 구할 곳이 없음`)); });
  items.concat(gives).forEach((g) => t(d.menus.some((k) => D.MENUS[k].need.includes(g)), "쓸 데 없는 재료 " + g));
  t(d.extra.every((g) => d.trade.some((x) => x.want === g)) && !d.extra.some((g) => items.includes(g)), "나눌 것이 안 맞음"); t(!gives.some((g) => items.includes(g)), "살 수 있는 것을 바꿈");
  t(R.cost(items) > D.BUDGET, "다 살 수 있음"); const wants = d.guests.map((g) => g[1]);
  [3000, 5000, 7000].forEach((B) => {
    const rows = []; for (let b = 1; b < 1 << items.length; b++) { const set = items.filter((_, k) => b >> k & 1); if (R.cost(set) > B) continue; d.trade.forEach((tr) => { const ms = R.canMake(d.menus, [...set, tr.give]); if (ms.length) rows.push([...R.best(ms, wants), set, tr.give]); }); }
    const h = {}; rows.forEach((r) => { h[r[0]] = (h[r[0]] || 0) + 1; }); const top = rows.filter((r) => r[0] === 5), sets = new Set(top.map((r) => r[2].join())), tr = new Set(top.map((r) => r[3]));
    if (!quiet) console.log(`  ${R.won(B)}: 고르는 방법 ${rows.length}가지, 원하던 맛을 받는 손님 수별`, JSON.stringify(h), B === 5000 ? `· 다섯 명 모두인 방법 ${top.length}가지` : "");
    if (B === 5000) { t(top.length >= 3, d.n + " 모두 만족하는 방법이 너무 적음"); t(sets.size >= 2, d.n + " 장보기 정답이 하나뿐"); if (i === 0) t(tr.size === 2, "교환 정답이 하나뿐"); t((h[2] || 0) + (h[3] || 0) + (h[4] || 0) > top.length, "아무거나 골라도 됨"); }
  });
});
[["밭", "이", "가", "밭이"], ["학교", "이", "가", "학교가"], ["고동색", "으로", "로", "고동색으로"], ["쌀", "으로", "로", "쌀로"]].forEach(([w, a, b, r]) => t(R.josa(w, a, b) === r, "조사 " + w));
console.log(`\n확인 ${ok}개, 문제 ${bad}개`); process.exit(bad ? 1 : 0);
