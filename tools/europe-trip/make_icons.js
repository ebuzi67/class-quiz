// 앱 아이콘: 하늘 위로 나래 기장의 비행기가 종이 구름 사이를 날아요. 글자는 넣지 않아요.
// 쓰는 법: NODE_PATH=<@napi-rs/canvas가 있는 node_modules> node tools/europe-trip/make_icons.js
const fs = require('fs'), path = require('path'), { device } = require('./harness.js'), { createCanvas } = require('@napi-rs/canvas'), out = path.join(__dirname, '../../europe/trip/icons'); fs.mkdirSync(out, { recursive: true });
const d = device({ w: 800, h: 600 }); for (const [l, a] of [['it', 'pisa'], ['fr', 'eiffel']]) d.get(fs.readFileSync(path.join(out, '../land', l + '.js'), 'utf8').replace(`LANDS.${l} = {`, `LANDS.${l} = { art: ${a},`)); const S = 1024, big = d.get(`(() => { const S = ${S}, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), P = new Paper(g, 1), r = rng(5); J = rng(3);
  const sky = g.createLinearGradient(0, 0, 0, S); sky.addColorStop(0, '#6fb3cb'); sky.addColorStop(.6, '#a9d6da'); sky.addColorStop(1, '#f6e6c4'); g.fillStyle = sky; g.fillRect(0, 0, S, S);
  const put = (a, x, y, k, rot = 0, f = 1, q = {}) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k * f, k); a[1](new Paper(g, k), rng(4), q); g.restore(); };
  P.L(soft([[-40, 860], [140, 760], [330, 800], [520, 730], [760, 790], [1070, 720], [1070, 1070], [-40, 1070]]), '#8fb573', { d: 22, e: 5 }); P.L(soft([[-40, 940], [240, 880], [520, 930], [820, 870], [1070, 920], [1070, 1070], [-40, 1070]]), '#6f9f6a', { d: 22, e: 5 });
  put(LANDS.it.art, 170, 920, 25, .1); put(LANDS.fr.art, 838, 930, 31);
  for (const [v, x, y, k] of [[0, 220, 230, 54], [1, 850, 320, 44], [2, 560, 840, 66], [1, 60, 520, 40]]) put(A.cloud(v), x, y, k);
  put(A.plane, 540, 560, 104, -.16); return c; })()`);
for (const s of [512, 192, 180]) { const c = createCanvas(s, s), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, s, s); fs.writeFileSync(path.join(out, `icon-${s}.png`), c.toBuffer('image/png')); } console.log('아이콘 3개', d.errors);
