// 앱 아이콘: 구운 그림과 치비 인형을 모아 그려요. node tools/newyear-village/make_icons.js
const fs = require('fs'), path = require('path'), { createCanvas, loadImage } = require('@napi-rs/canvas');
const APP = path.join(__dirname, '../../newyear-village'), { device } = require('./harness.js');
global.window = { NY: {} }; require(APP + '/js/art.js'); const ART = window.NY.ART, img = (n) => loadImage(fs.readFileSync(`${APP}/img/${n}.webp`));
(async () => {
  const d = await device({ w: 1280, h: 720 }); await d.run(.2); const P = d.NY.people;
  const S = 1024, c = createCanvas(S, S), x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#F3DDB8'); g.addColorStop(1, '#FBEBCB'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  // 줄기 햇살은 쓰지 않아요(욱일기처럼 보일 수 있어요). 둥근 종이 빛만
  for (const r of [620, 500, 390]) { x.fillStyle = 'rgba(255,248,226,.42)'; x.beginPath(); x.arc(512, 400, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,253,244,.9)'; x.lineWidth = 6; x.stroke(); }
  x.fillStyle = 'rgba(90,40,20,.18)'; x.beginPath(); x.arc(516, 412, 268, 0, 7); x.fill(); x.fillStyle = '#F0A03C'; x.beginPath(); x.arc(512, 400, 266, 0, 7); x.fill();
  const spr = async (n, X, Y, s) => { const b = ART[n], im = await img(n); x.save(); x.translate(X, Y); x.scale(s, s); x.drawImage(im, b[0], b[1], b[2] - b[0], b[3] - b[1]); x.restore(); };
  await spr('main_day', 512, 850, 1.42); x.fillStyle = '#E4D3B6'; x.beginPath(); x.moveTo(0, 850); x.quadraticCurveTo(512, 800, S, 850); x.lineTo(S, S); x.lineTo(0, S); x.fill(); x.strokeStyle = '#FFF9EC'; x.lineWidth = 7; x.stroke();
  // 앱과 똑같은 인형(손그림 한복)을 크게 그려서 가져와요
  const who = async (code, pose, X, s) => { const [a, b, e, f] = P.BOX.std, q = d.NY.G.svg('icon' + code + pose, () => P.person(code, pose), P.BOX.std, 4); for (let i = 0; i < 200 && !q.cv; i++) { await d.run(.02); await new Promise((r) => setTimeout(r, 10)); } x.fillStyle = 'rgba(58,36,26,.2)'; x.beginPath(); x.ellipse(X, 984, 60 * s, 11 * s, 0, 0, 7); x.fill(); x.drawImage(q.cv, X + a * s, 984 + b * s, (e - a) * s, (f - b) * s); };
  await who('000001', 'up', 318, 2.3); await who('100343', 'front', 706, 2.3);
  fs.mkdirSync(APP + '/icons', { recursive: true }); for (const n of [180, 192, 512]) { const o = createCanvas(n, n), q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n, n); fs.writeFileSync(`${APP}/icons/icon-${n}.png`, o.toBuffer('image/png')); }
  process.exit();
})();
