// 지도 자료 줄이기: node tools/europe-trip/make_map.js <map.json> → europe/trip/js/mapdata.js
// map.json은 Natural Earth(공공 저작물) 나라 모양을 그림 좌표로 바꾼 것이에요.
const fs = require('fs'), path = require('path'), m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const ID = { 영국: 'uk', 프랑스: 'fr', 스페인: 'es', 이탈리아: 'it', 헝가리: 'hu', 오스트리아: 'at', 체코: 'cz', 독일: 'de', 덴마크: 'dk', 노르웨이: 'no' };
const rings = (d) => d.split('M').slice(1).map((s) => s.replace('Z', '').split('L').map((p) => p.trim().split(/\s+/).map(Number)));
const area = (a) => Math.abs(a.reduce((s, p, i) => { const q = a[(i + 1) % a.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const dp = (a, t) => { if (a.length < 4) return a; let k = 0, best = 0; const [p, q] = [a[0], a[a.length - 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); a.forEach((c, i) => { const d = L < 1e-6 ? Math.hypot(c[0] - p[0], c[1] - p[1]) : Math.abs((q[0] - p[0]) * (p[1] - c[1]) - (p[0] - c[0]) * (q[1] - p[1])) / L; if (d > best) { best = d; k = i; } }); return best > t ? [...dp(a.slice(0, k + 1), t).slice(0, -1), ...dp(a.slice(k), t)] : [p, q]; };
const clip = (a) => a.map(([x, y]) => [Math.max(-620, Math.min(560, x)), Math.max(-520, Math.min(440, y))]);
const slim = (d, t, min) => rings(d).filter((a) => a.some(([x, y]) => x > -620 && x < 560 && y > -520 && y < 440) && area(a) > min).map((a) => { const c = clip(a), h = c.length >> 1, s = [...dp(c.slice(0, h + 1), t).slice(0, -1), ...dp(c.slice(h), t)]; return s.length > 2 ? 'M' + s.map((p) => p.map((v) => Math.round(v * 10) / 10).join(' ')).join('L') + 'Z' : ''; }).join('');
const out = { land: slim(m.land, .9, 9), ten: {}, city: {} }; for (const k in ID) { out.ten[ID[k]] = slim(m.countries[k], .6, 4); out.city[ID[k]] = m.cities[k].p; }
const f = path.join(__dirname, '../../europe/trip/js/mapdata.js'); fs.writeFileSync(f, '// Natural Earth(공공 저작물)에서 만든 실제 나라 모양. tools/europe-trip/make_map.js 가 만들어요.\nconst MAP = ' + JSON.stringify(out) + ';\n'); console.log(Math.round(fs.statSync(f).size / 1024) + 'KB', out.city);
const bb = {}; for (const k in out.ten) { const p = rings(out.ten[k]).flat(); bb[k] = [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))].map(Math.round); } console.log(bb);
