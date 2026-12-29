// 마을 조각을 newyear-village/img/*.webp 로 굽고, 자리 표 js/art.js 를 만들어요.
//   npm i @resvg/resvg-js @napi-rs/canvas  →  node tools/newyear-village/art/build_art.js [이름...]
// 글꼴: 이 폴더에 SongMyung-Regular.ttf 를 두거나 SONG=경로 로 알려 줘요(OFL, Google Fonts).
const fs = require('fs'), path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { render } = require('./raster'); const list = require('./list');
const out = path.join(__dirname, '../../../newyear-village');
(async () => {
  const only = process.argv.slice(2); let total = 0;
  for (const it of list) {
    const f = path.join(out, 'img', it.name + '.webp');
    if (!only.length || only.includes(it.name)) { let c; if (it.make) c = await it.make(it.box, it.s); else { const im = await loadImage(render(it.svg(), it.box, it.s)); c = createCanvas(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); } fs.writeFileSync(f, c.toBuffer('image/webp', 86)); }
    total += fs.statSync(f).size;
  }
  // 종이 결(화면 전체에 옅게 겹쳐요)
  const g = await loadImage(render('<rect width="360" height="360" fill="#fff"/>', [0, 0, 360, 360], 1)); const c = createCanvas(360, 360), x = c.getContext('2d'); x.drawImage(g, 0, 0); fs.writeFileSync(path.join(out, 'img/grain.webp'), c.toBuffer('image/webp', 70));
  fs.writeFileSync(path.join(out, 'js/art.js'), '// build_art.js 가 만든 자리 표예요. 손으로 고치지 않아요. [왼쪽, 위, 오른쪽, 아래]\n(function(r){r.NY=r.NY||{};r.NY.ART=' + JSON.stringify(Object.fromEntries(list.map((i) => [i.name, i.box]))) + ';})(typeof window!=="undefined"?window:globalThis);\n');
  console.log(list.length, 'pieces', Math.round(total / 1024), 'KB');
})();
