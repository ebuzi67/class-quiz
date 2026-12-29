// 확인용: 조각을 한 장에 모아 봐요.  node sheet.js 이름...
const P = require('./pieces'); const { render } = require('./raster'); const fs = require('fs');
const [,, out, ...names] = process.argv;
const spec = require('./list');
const it = names.map((n) => spec.find((s) => s.name === n));
let x = 0, H = 0; const g = it.map((s) => { const [l, t, r, b] = s.box; const o = P.at(x - l, 0, 1, s.svg()); x += r - l + 20; H = Math.max(H, -t); return [o, b]; });
const B = Math.max(...it.map((s) => s.box[3]));
fs.writeFileSync(out, render(`<rect x="0" y="${-H}" width="${x}" height="${H + B}" fill="#E9DFD0"/>` + g.map((q) => q[0]).join(''), [0, -H, x, B], +process.env.S || .8));
