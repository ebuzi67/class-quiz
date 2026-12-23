/* 앱 아이콘: 체육관에서 뛰어올라 공을 때리는 순간. CANVAS=<@napi-rs/canvas 폴더> node tools/volleyball/make_icons.js */
const path = require('path'), fs = require('fs'), lib = require(process.env.CANVAS), sim = require('./app_sim.js'), out = path.join(__dirname, '../../volleyball/icons/');
sim(1280, 720).then(T => {
  const V = T.VB, N = 1024, c = lib.createCanvas(N, N), g = c.getContext('2d'); g.drawImage(V.Img.gym, 330, 150, 620, 620, 0, 0, N, N); let q = g.createRadialGradient(560, 330, 60, 520, 480, 640); q.addColorStop(0, 'rgba(255,248,225,.75)'); q.addColorStop(1, 'rgba(47,111,214,.72)'); g.fillStyle = q; g.fillRect(0, 0, N, N);
  g.save(); g.translate(690, 285); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2, r = 178, l = i % 2 ? 62 : 96; g.strokeStyle = '#4A3634'; g.lineWidth = 30; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + l), Math.sin(a) * (r + l)); g.stroke(); g.strokeStyle = '#F6C52F'; g.lineWidth = 19; g.stroke(); } g.restore();
  V.Puppet.draw(g, { x: 400, y: 1010, s: 4.5, face: 1, a: V.Pose.A.windup, info: { look: 0, no: 7, left: false }, color: '#2F6FD6', joy: true, open: true }); V.View.drawBall(g, 690, 285, 142, 0.5);
  fs.mkdirSync(out, { recursive: true }); for (const n of [512, 192, 180]) { const d = lib.createCanvas(n, n), h = d.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(c, 0, 0, n, n); fs.writeFileSync(out + 'icon-' + n + '.png', d.toBuffer('image/png')); } process.exit(0);
});
