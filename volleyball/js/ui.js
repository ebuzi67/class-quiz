/* 글자, 종이 카드, 나무 단추. 모두 그림 조각으로 그리고, 눌린 자리는 여기서 한 번에 봐요. */
(function (VB) {
  'use strict';
  var K = VB.COLOR, U = { hits: [], hot: null, focus: -1, clicked: null, t: 0, keys: false };
  var FAM = { title: 'VBTitle, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', text: 'VBText, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif' };
  function font(g, size, f) { g.font = size + 'px ' + FAM[f || 'text']; }
  U.width = function (g, s, size, f) { font(g, size, f); return g.measureText(s).width; };
  // o: font, align, stroke(테두리 색), sw, max(너비가 넘으면 줄여요), alpha
  U.text = function (g, s, x, y, size, color, o) {
    o = o || {}; s = String(s); font(g, size, o.font); var w = g.measureText(s).width;
    if (o.max && w > o.max) { size = size * o.max / w; font(g, size, o.font); }
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; y += size * 0.04;
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.sw || size * 0.2; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = color; g.fillText(s, x, y); return Math.min(w, o.max || w);
  };
  // 낱말 단위로 줄을 바꿔요
  U.wrap = function (g, s, size, max, f) {
    font(g, size, f); var out = [], line = ''; s.split(' ').forEach(function (w) { var t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out;
  };
  U.para = function (g, s, x, y, size, color, max, o) { var L = U.wrap(g, s, size, max, o && o.font), lh = size * 1.34; L.forEach(function (l, i) { U.text(g, l, x, y + i * lh, size, color, o); }); return L.length * lh; };
  // 아홉 조각으로 늘려 그리기: 모서리는 그대로, 가운데만 늘어나요
  U.nine = function (g, img, x, y, w, h, c, k) {
    k = k || 1; var iw = img.width, ih = img.height, d = Math.min(c * k, w / 2, h / 2), xs = [0, c, iw - c, iw], ys = [0, c, ih - c, ih], X = [x, x + d, x + w - d, x + w], Y = [y, y + d, y + h - d, y + h], i, j;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { var sw = xs[i + 1] - xs[i], sh = ys[j + 1] - ys[j], dw = X[i + 1] - X[i], dh = Y[j + 1] - Y[j]; if (dw > 0.3 && dh > 0.3) g.drawImage(img, xs[i], ys[j], sw, sh, X[i], Y[j], dw + (i < 2 ? 0.6 : 0), dh + (j < 2 ? 0.6 : 0)); }
  };
  function drop(g, x, y, w, h, r) { g.fillStyle = 'rgba(62,40,28,.24)'; g.beginPath(); if (g.roundRect) g.roundRect(x + 3, y + 7, w - 6, h - 3, r); else g.rect(x + 3, y + 7, w - 6, h - 3); g.fill(); }
  U.paper = function (g, x, y, w, h) { drop(g, x, y, w, h, 12); U.nine(g, VB.Img['ui/paper'], x, y, w, h, 40, 0.7); };
  U.board = function (g, x, y, w, h) { drop(g, x, y, w, h, 8); U.nine(g, VB.Img['ui/board'], x, y, w, h, 26, 0.62); };

  /* 단추: 누르면 true. style: yellow | white | blue, o: sub(작은 글), size, img(그림), round, off */
  U.begin = function () { U.prev = U.hits; U.hits = []; };
  U.end = function () { U.clicked = null; if (U.focus >= U.hits.length) U.focus = U.hits.length - 1; };
  U.button = function (g, id, x, y, w, h, label, style, o) {
    o = o || {}; var i = U.hits.length; U.hits.push({ id: id, x: x, y: y, w: w, h: h, off: o.off });
    var down = U.hot === id, foc = U.keys && U.focus === i, dy = down ? 4 : 0, im = VB.Img[style === 'white' ? 'ui/button_white' : style === 'blue' ? 'ui/button_blue' : 'ui/button'];
    g.save(); if (o.off) g.globalAlpha = 0.5;
    if (!down) drop(g, x, y, w, h, 18);
    y += dy; U.nine(g, im, x, y, w, h, 34, Math.min(0.62, h / 100));
    if (foc) { g.strokeStyle = K.navy; g.lineWidth = 5; g.setLineDash([12, 7]); g.beginPath(); if (g.roundRect) g.roundRect(x - 6, y - 6, w + 12, h + 12, 20); else g.rect(x - 6, y - 6, w + 12, h + 12); g.stroke(); g.setLineDash([]); }
    var c = style === 'blue' ? '#FFFAF0' : K.navy, size = o.size || Math.min(34, h * 0.42), left = 0;
    if (o.draw) { o.draw(g, x, y, w, h); left = o.left || 0; }
    if (label) { var tx = x + left + (w - left) / 2, mx = w - left - 26; if (o.sub) { U.text(g, label, tx, y + h * 0.38, size, c, { font: 'title', max: mx }); U.text(g, o.sub, tx, y + h * 0.7, o.subSize || size * 0.62, c, { max: mx }); } else U.text(g, label, tx, y + h * 0.5, size, c, { font: o.font || 'title', max: mx }); }
    g.restore();
    return !o.off && U.clicked === id;
  };
  // 둥근 그림 단추
  U.round = function (g, id, x, y, r, icon, label, o) {
    o = o || {}; var i = U.hits.length; U.hits.push({ id: id, x: x - r, y: y - r, w: r * 2, h: r * 2 + (label ? 26 : 0) });
    var down = U.hot === id, dy = down ? 3 : 0, foc = U.keys && U.focus === i;
    if (!down) { g.fillStyle = 'rgba(62,40,28,.26)'; g.beginPath(); g.arc(x, y + 5, r * 0.96, 0, 6.3); g.fill(); }
    g.drawImage(VB.Img['ui/round_' + (o.style || 'white')], x - r, y - r + dy, r * 2, r * 2); U.icon(g, icon, x, y + dy, r * 0.5, o.color || K.navy);
    if (foc) { g.strokeStyle = K.navy; g.lineWidth = 4; g.setLineDash([9, 6]); g.beginPath(); g.arc(x, y, r + 5, 0, 6.3); g.stroke(); g.setLineDash([]); }
    if (label) U.text(g, label, x, y + r + 16, 18, K.navy, { stroke: '#FFFAF0', sw: 5 });
    return U.clicked === id;
  };
  // 고쳐 쓸 수 있는 이름: 글 옆에 작은 연필. 누르면 true. o: align(left면 왼쪽부터), font, stroke, sw
  U.write = function (g, id, x, y, w, h, s, size, color, o) {
    o = o || {}; var i = U.hits.length, p = size * 0.36, max = w - p * 2 - 14, tw = Math.min(max, U.width(g, s, size, o.font || 'title')), all = tw + p * 2 + 8, x0 = o.align === 'left' ? x + 2 : x + (w - all) / 2, dy = U.hot === id ? 2 : 0; U.hits.push({ id: id, x: x, y: y, w: w, h: h });
    U.text(g, s, x0, y + h / 2 + dy, size, color, { font: o.font || 'title', align: 'left', max: max, stroke: o.stroke, sw: o.sw }); U.icon(g, 'pen', x0 + tw + p + 8, y + h / 2 + dy, p, color);
    if (U.keys && U.focus === i) { g.save(); g.strokeStyle = K.navy; g.lineWidth = 4; g.setLineDash([9, 6]); g.strokeRect(x, y, w, h); g.restore(); }
    return U.clicked === id;
  };
  U.icon = function (g, n, x, y, r, c) {
    g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.strokeStyle = g.fillStyle = c; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    if (n === 'left' || n === 'right') { var d = n === 'left' ? -1 : 1; g.moveTo(d * 9, 0); g.quadraticCurveTo(d * 8, 1.6, -d * 5, 9); g.quadraticCurveTo(-d * 7, 9.4, -d * 7, 7); g.lineTo(-d * 7, -7); g.quadraticCurveTo(-d * 7, -9.4, -d * 5, -9); g.quadraticCurveTo(d * 8, -1.6, d * 9, 0); g.fill(); }
    else if (n === 'pause') { g.lineWidth = 5; g.moveTo(-4, -7); g.lineTo(-4, 7); g.moveTo(4, -7); g.lineTo(4, 7); g.stroke(); }
    else if (n === 'again') { g.arc(0, 0, 8, -0.4, 4.6); g.stroke(); g.beginPath(); g.moveTo(-2, -12.5); g.lineTo(5.5, -8); g.lineTo(-2, -3.4); g.closePath(); g.fill(); }
    else if (n === 'sound' || n === 'mute') { g.moveTo(-10, -3.5); g.lineTo(-5.5, -3.5); g.lineTo(0, -8.5); g.lineTo(0, 8.5); g.lineTo(-5.5, 3.5); g.lineTo(-10, 3.5); g.closePath(); g.fill(); g.beginPath(); g.lineWidth = 2.6; if (n === 'sound') { g.arc(0.5, 0, 5.2, -0.8, 0.8); g.moveTo(6.8, -7); g.arc(0.5, 0, 9.4, -0.82, 0.82); } else { g.moveTo(4, -4); g.lineTo(10, 4); g.moveTo(10, -4); g.lineTo(4, 4); } g.stroke(); }
    else if (n === 'book') { g.lineWidth = 2.8; g.moveTo(0, -6.5); g.quadraticCurveTo(-5, -9.5, -10, -7.5); g.lineTo(-10, 6.5); g.quadraticCurveTo(-5, 4.8, 0, 8); g.quadraticCurveTo(5, 4.8, 10, 6.5); g.lineTo(10, -7.5); g.quadraticCurveTo(5, -9.5, 0, -6.5); g.lineTo(0, 8); g.stroke(); }
    else if (n === 'down') { g.moveTo(0, -9); g.lineTo(0, 3); g.moveTo(-5.5, -2); g.lineTo(0, 3.6); g.lineTo(5.5, -2); g.moveTo(-9, 4); g.lineTo(-9, 9); g.lineTo(9, 9); g.lineTo(9, 4); g.stroke(); }
    else if (n === 'pen') { g.lineWidth = 2.6; g.moveTo(-9, 9); g.lineTo(-7, 2.5); g.lineTo(4.5, -9); g.lineTo(9, -4.5); g.lineTo(-2.5, 7); g.closePath(); g.moveTo(1.5, -6); g.lineTo(6, -1.5); g.stroke(); }
    else if (n === 'home') { g.moveTo(-9.5, 0); g.lineTo(0, -9); g.lineTo(9.5, 0); g.moveTo(-6.5, -1); g.lineTo(-6.5, 8); g.lineTo(6.5, 8); g.lineTo(6.5, -1); g.stroke(); }
    else if (n === 'back') { g.moveTo(8, 0); g.lineTo(-8, 0); g.moveTo(-1.5, -6.5); g.lineTo(-8, 0); g.lineTo(-1.5, 6.5); g.stroke(); }
    else if (n === 'play') { g.moveTo(-5, -8); g.lineTo(8.5, 0); g.lineTo(-5, 8); g.closePath(); g.fill(); g.stroke(); }
    else if (n === 'fast') { g.lineWidth = 2; g.moveTo(-8, -6.5); g.lineTo(0, 0); g.lineTo(-8, 6.5); g.closePath(); g.moveTo(1, -6.5); g.lineTo(9, 0); g.lineTo(1, 6.5); g.closePath(); g.fill(); g.stroke(); }
    else if (n === 'check') { g.lineWidth = 4.4; g.moveTo(-7, 0.5); g.lineTo(-1.8, 6); g.lineTo(7.5, -5.5); g.stroke(); }
    g.restore();
  };
  U.stars = function (g, x, y, n, size, gap) { for (var i = 0; i < 3; i++) { var on = i < n; g.drawImage(VB.Img[on ? 'ui/star' : 'ui/star_off'], x + i * (size + gap), y, size, size); } };
  // 말풍선 같은 종이쪽지
  U.note = function (g, x, y, lines, size, o) {
    o = o || {}; var w = 0, i; lines.forEach(function (l) { w = Math.max(w, U.width(g, l, size)); }); w = Math.max(o.min || 0, w + size * 1.8); var h = lines.length * size * 1.34 + size * 0.9; if (o.right) x -= w; else if (!o.left) x -= w / 2;
    U.paper(g, x, y, w, h); for (i = 0; i < lines.length; i++) U.text(g, lines[i], x + w / 2, y + size * 1.12 + i * size * 1.34, size, o.color || K.navy, {}); return h;
  };
  U.at = function (x, y) { for (var i = U.prev ? U.hits.length - 1 : -1; i >= 0; i--) { var b = U.hits[i]; if (!b.off && x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) return b.id; } return null; };
  U.move = function (d) { if (!U.hits.length) return; U.keys = true; var n = U.hits.length, i = U.focus; do { i = (i + d + n) % n; } while (U.hits[i].off && i !== U.focus); U.focus = i; };
  U.press = function () { if (U.keys && U.hits[U.focus]) U.clicked = U.hits[U.focus].id; };
  VB.UI = U;
})(this.VB = this.VB || {});
