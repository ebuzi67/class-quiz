// 마당의 소나무, 청사초롱 등, 두루미, 구름, 까치, 하트(14-yard2.png, 지피티)
const { cut, board } = require('./painted'), { tint } = require('./hanbok'), F = '14-yard2.png';
const fit = (r, x0, y0, w, h, o = {}) => async (box, s) => { let im = await cut(F, r, o.leaf, !!o.wipe); if (o.wipe) { const y = im.getContext('2d'); o.wipe.forEach((q) => y.clearRect(...q)); } if (o.f) im = tint(im, o.f); return board(box, s, (x) => { x.imageSmoothingQuality = 'high'; if (o.glow) { const [a, b, q] = o.glow, g = x.createRadialGradient(a, b, 4, a, b, q); g.addColorStop(0, 'rgba(255,196,110,.62)'); g.addColorStop(.5, 'rgba(255,176,90,.24)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); } x.drawImage(im, x0, y0, w, h || w * im.height / im.width); }); };
const needle = (r, g, b) => (g > r * 1.1 && g > b ? [r * 1.1 + 12, g * .92 + 4, b * .96 + 8] : null), warm = (r, g, b) => (Math.max(r, b) > 130 && Math.max(r, g, b) - Math.min(r, g, b) > 85 ? [Math.min(255, r * 1.16 + 22), Math.min(255, g * 1.14 + 24), Math.min(255, b * 1.02 + 6)] : null);
module.exports = [
  { name: 'pine_big', box: [-160, -400, 190, 14], s: 1.5, make: fit([10, 40, 392, 445], -157, -392, 342, 402, { leaf: 'pine', f: needle }) },
  { name: 'pine_small', box: [-95, -250, 100, 12], s: 1.6, make: fit([440, 80, 290, 400], -92, -242, 184, 252, { leaf: 'pine', f: needle }) },
  ...['day', 'lit'].map((k) => ({ name: 'lamp_' + k, box: [-40, -205, 90, 12], s: 1.8, make: fit([815, 45, 230, 440], -12, -196, 98, 200, k === 'lit' ? { glow: [62, -114, 46], f: warm } : {}) })),
  { name: 'cloud', box: [-130, -62, 120, 70], s: 1.6, make: fit([395, 610, 390, 220], -124, -66, 238, 0, { wipe: [[0, 0, 56, 90]] }) },
  { name: 'crane1', box: [-140, -124, 146, 66], s: 1.6, make: fit([1105, 70, 425, 350], -136, -118, 218, 0) },
  { name: 'crane2', box: [-140, -124, 146, 66], s: 1.6, make: fit([10, 620, 435, 260], -136, -62, 218, 0, { wipe: [[388, 60, 60, 200]] }) },
  { name: 'heart', box: [-40, -40, 40, 40], s: 2.4, make: fit([1205, 600, 310, 290], -36, -33, 72, 0) },
];
