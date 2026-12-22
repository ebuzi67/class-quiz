// 자리 검사: node tools/market-map/layout_test.js  (여러 태블릿 크기에서 겹치거나 화면 밖으로 나가는 자리가 없는지)
global.window = {}; require("../../market-map/js/layout.js"); const L = window.Layout; let ok = 0, bad = 0;
const SIZES = [[962, 601], [1280, 505], [1536, 630], [960, 540], [1024, 768], [1024, 600], [1080, 700], [1180, 820], [1194, 834], [1280, 720], [1280, 800], [1366, 768], [1368, 912], [1920, 1080], [800, 1280], [820, 1180], [768, 1024], [601, 962], [600, 1024], [912, 1368]];
const OVER = { shop: [["awning", "*"], ["counter", "plates"]], story: [["wide", "*"]], title: [["name", "start"], ["name", "scene"], ["scene", "start"]] }; // 일부러 겹치는 것
const MIN = { map: { clue: [250, 118], legend: [215, 145], go: [200, 62] }, buy: { goods: [400, 150], menus: [400, 118], purse: [200, 125], news: [400, 88] }, trade: { info: [260, 200], extras: [320, 100] }, shop: { say: [250, 130], guest: [150, 180], plates: [500, 160], queue: [150, 60] }, story: { choice: [380, 300], guests: [380, 340], b1: [180, 62] }, make: { tray: [260, 170], tip: [200, 60] }, days: { d0: [250, 180], redo: [150, 60], mine: [185, 60] } };
const hit = (a, b) => a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1;
let cellMin = 999;
for (const [w, h] of SIZES) for (const s of ["map", "buy", "trade", "shop", "story", "days", "make", "title", "book"]) {
  const R = L[s](w, h), K = Object.keys(R).filter((k) => Array.isArray(R[k])), at = `${s} ${w}×${h}`;
  const t = (c, m) => { if (c) ok++; else { bad++; console.log("✗", at, m); } };
  K.forEach((k) => { const [x, y, a, b] = R[k]; t(a > 0 && b > 0 && [x, y, a, b].every(Number.isFinite), `${k} 크기 ${R[k]}`); t(x >= 0 && y >= 0 && x + a <= w + 1 && y + b <= h + 1, `${k} 화면 밖 ${R[k]}`); const m = MIN[s] && MIN[s][k]; if (m) t(a >= m[0] && b >= m[1], `${k} 너무 작음 ${a}×${b} (적어도 ${m})`); });
  if (s === "map") { const u = R.u, h1 = R.legend[3], ic = Math.max(u * .86 * 1.12, Math.min((h1 - 32 - u * 2.25) / 5, u * .86 * 1.55)), row = Math.max(ic, u * .86 * 1.15); t(row * 5 + u * 1.1 + u * .92 * 1.2 + 30 <= h1 + .5, "범례 글이 겹침 " + (row * 5 + u * 2.2 + 30).toFixed(0) + " / " + h1); }
  K.forEach((a, i) => K.slice(i + 1).forEach((b) => { if ((OVER[s] || []).some(([p, q]) => (p === a && (q === b || q === "*")) || (p === b && (q === a || q === "*")))) return; t(!hit(R[a], R[b]), `${a} 와 ${b} 겹침 ${R[a]} / ${R[b]}`); }));
  if (R.map) { const c = L.cell(R.map, 0, 0)[2]; cellMin = Math.min(cellMin, c); t(c >= 66, "지도 칸이 작음 " + c.toFixed(0)); }
}
console.log(`확인 ${ok}개, 문제 ${bad}개, 가장 작은 지도 칸 ${cellMin.toFixed(0)}px`); process.exit(bad ? 1 : 0);
