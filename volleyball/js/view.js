/* 경기장 그리기. 엔진이 준 숫자(미터)를 화면 자리로 바꿔요. 느리게 다시 보기도 같은 그리기를 써요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, K = VB.COLOR, PH = 112, V = { w: 1280, h: 720, ox: 0, oy: 0, s: 1, shake: 0, cheer: [0, 0], t: 0 };
  // 화면 자리. tools/volleyball/art/build_art.py 의 proj 와 같은 계산이에요.
  function kz(z) { return 1.06 - 0.12 * z / 6.5; }
  V.flip = false; // 맞대결에서 오른쪽 팀이 되면 거울처럼 뒤집어, 내 팀이 늘 왼쪽에 보여요
  function X(x, z) { if (V.flip) x = -x; return 640 + x * (84.9 - 10.1 * z / 6.5) + (z - 3.25) * 7.5; }
  function Y(z, h) { return 600 - 128 * z / 6.5 - (h || 0) * PH * kz(z); }
  V.X = X; V.Y = Y; V.kz = kz;
  // 화면 크기에 맞춰 무대를 놓아요. 1280x720은 늘 다 보이고, 남는 자리는 체육관이 더 보여요.
  V.resize = function (cw, ch) {
    var s = Math.min(cw / 1280, ch / 720); V.w = Math.min(1760, cw / s); V.h = Math.min(960, ch / s); V.s = s; V.px = (cw - V.w * s) / 2; V.py = (ch - V.h * s) / 2;
    V.ox = (V.w - 1280) / 2; V.oy = (V.h - 720) * 0.3;
  };
  function mixHex(a, b, k) { var r = '#'; for (var i = 1; i < 7; i += 2) { var v = Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k); r += (v < 16 ? '0' : '') + v.toString(16); } return r; }
  V.mix = mixHex;

  // ---------- 관중 ----------
  var seats = null;
  function makeSeats() {
    seats = []; var r = VB.rng(11), n = VB.CROWD.length;
    for (var row = 0; row < 2; row++) { var x = -236 + row * 26, i = row * 4; while (x < 1500) { var who = VB.CROWD[(i * 7 + row * 3) % n], im = VB.Img['crowd/' + who], kid = who === 'girl' || who === 'boy', h = (kid ? 124 : 152) + row * 8; seats.push({ who: who, x: x, y: (row ? 398 : 352) + (kid ? 0 : 6), h: h, p: r() * 6.3, row: row, kid: kid, j: r() }); x += im.width * h / 210 * 0.86 + 6 + r() * 20; i++; } }
  }
  function crowd(g) {
    if (!seats) makeSeats(); var I = VB.Img;
    for (var i = 0; i < seats.length; i++) {
      var s = seats[i], c = V.cheer[s.x < 620 ? 0 : 1], hap = c > 0.25 + s.j * 0.45 && I['crowd/' + s.who + '_h'], im = hap || I['crowd/' + s.who], hop = Math.abs(Math.sin(V.t * (6 + s.j * 2) + s.p)) * 15 * c + Math.sin(V.t * 1.3 + s.p) * 0.8, w = im.width * s.h / 210;
      g.drawImage(im, s.x + (I['crowd/' + s.who].width * s.h / 210 - w) / 2, s.y - s.h - hop, w, s.h);
    }
  }
  function cloth(g, x, y, w, h, color, text, wave) {
    g.save(); g.beginPath(); g.moveTo(x, y);
    var i, n = 12; for (i = 0; i <= n; i++) g.lineTo(x + w * i / n, y + Math.sin(i * 1.1 + wave) * 1.6); for (i = n; i >= 0; i--) g.lineTo(x + w * i / n, y + h + Math.sin(i * 1.1 + wave + 0.5) * 2.2 + (i % 3 === 0 ? 1 : 0)); g.closePath();
    g.fillStyle = color; g.globalAlpha = 0.94; g.fill(); g.clip(); g.globalAlpha = 0.13; g.fillStyle = '#fff'; for (i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + w * (i + 0.2) / 6, y - 4); g.lineTo(x + w * (i + 0.5) / 6, y - 4); g.lineTo(x + w * (i + 0.3) / 6, y + h + 6); g.lineTo(x + w * (i + 0.1) / 6, y + h + 6); g.fill(); }
    g.globalAlpha = 0.16; g.fillStyle = '#26345C'; g.fillRect(x, y + h - 7, w, 9); g.restore();
    VB.UI.text(g, text, x + w / 2, y + h / 2 + 1, 24, '#FFFAF0', { font: 'title' });
  }
  V.banners = null; // [{color, text}, {color, text}]

  V.backdrop = function (g, dim) {
    var I = VB.Img; g.drawImage(I.gym, -240, -242); crowd(g);
    // 관중 앞 낮은 벽은 다시 덮어요
    g.drawImage(I.gym, 0, 584, 1760, 92, -240, 342, 1760, 92);
    if (V.banners) { cloth(g, 96, 366, 340, 44, V.banners[0].color, V.banners[0].text, 0.4); cloth(g, 844, 366, 340, 44, V.banners[1].color, V.banners[1].text, 2.2); }
  };

  // ---------- 네트 ----------
  function net(g) {
    var z0 = -0.25, z1 = 6.75, i, a, b, lo = 0.98, hi = C.NET;
    g.save(); g.lineCap = 'round';
    g.fillStyle = 'rgba(255,250,240,0.20)'; g.beginPath(); g.moveTo(X(0, z0), Y(z0, lo)); g.lineTo(X(0, z1), Y(z1, lo)); g.lineTo(X(0, z1), Y(z1, hi)); g.lineTo(X(0, z0), Y(z0, hi)); g.fill();
    g.strokeStyle = 'rgba(52,62,92,0.55)'; g.lineWidth = 1.2; g.beginPath();
    for (i = 1; i < 8; i++) { a = lo + (hi - lo) * i / 8; g.moveTo(X(0, z0), Y(z0, a)); g.lineTo(X(0, z1), Y(z1, a)); }
    for (i = 1; i < 14; i++) { b = z0 + (z1 - z0) * i / 14; g.moveTo(X(0, b), Y(b, lo)); g.lineTo(X(0, b), Y(b, hi)); }
    g.stroke();
    function tape(h, w) { g.strokeStyle = '#5C4234'; g.lineWidth = w + 3; g.beginPath(); g.moveTo(X(0, z0), Y(z0, h)); g.lineTo(X(0, z1), Y(z1, h)); g.stroke(); g.strokeStyle = '#FBF6EA'; g.lineWidth = w; g.stroke(); }
    tape(lo, 3); tape(hi - 0.03, 8 + V.netShake * 2);
    g.restore();
  }
  V.netShake = 0;
  function post(g, z) { var im = VB.Img.post, h = (Y(z, 0) - Y(z, C.NET)) * 1.13, w = im.width * h / im.height; g.drawImage(im, X(0, z) - w * 0.44, Y(z, 0) - h + 7, w, h); }

  function shadow(g, x, z, l, w) { var k = Math.max(0.45, 1 - l * 0.35); g.fillStyle = 'rgba(84,48,24,' + (0.34 * k).toFixed(2) + ')'; g.beginPath(); g.ellipse(X(x, z), Y(z, 0) + 1, w * k, w * k * 0.24, 0, 0, 6.3); g.fill(); }
  V.shadow = shadow;
  V.ring = function (g, x, z, r, color, w, dash) { g.save(); g.strokeStyle = 'rgba(74,54,52,.45)'; g.lineWidth = w + 3; if (dash) g.setLineDash(dash); g.beginPath(); g.ellipse(X(x, z), Y(z, 0), r, r * 0.27, 0, 0, 6.3); g.stroke(); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.restore(); };

  // ---------- 한 장면의 숫자 묶음 ----------
  V.frame = function (m) {
    var b = m.ball, f = { pl: [], ball: { x: b.x, z: b.z, h: b.h, held: !!b.held, rot: V.rot || 0 }, phase: m.phase };
    for (var i = 0; i < 8; i++) { var p = m.all[i]; if (p.off) continue; var nm = p.pose || 'stand'; f.pl.push({ x: p.x, z: p.z, l: m.lift(p), a: (p.a || VB.Pose.A.stand).slice(), face: p.face, info: p.info, color: m.teams[p.t].color, t: p.t, i: p.i, joy: nm === 'cheer' || nm === 'cheer2', fist: !!VB.Pose.FIST[nm], open: nm !== 'run' && nm !== 'stand' && nm !== 'sad' && nm !== 'hold' && nm !== 'ready', me: p === m.me && !!m.human }); }
    return f;
  };
  function drawPlayer(g, p) {
    var k = kz(p.z), s = 1.1 * k;
    VB.Puppet.draw(g, { x: X(p.x, p.z), y: Y(p.z, p.l), s: s, face: V.flip ? -p.face : p.face, a: p.a, info: p.info, color: p.color, joy: p.joy, fist: p.fist, open: p.open });
  }
  V.R = 16.5;
  V.drawBall = function (g, x, y, r, rot) { var im = VB.Img.ball; g.save(); g.translate(x, y); g.rotate(rot || 0); g.drawImage(im, -r, -r, r * 2, r * 2); g.restore(); };
  // 선수, 네트, 공을 앞뒤 차례대로
  V.scene = function (g, f, o) {
    o = o || {}; var L = [], Rr = [], i, p, b = f.ball, I = VB.Img;
    for (i = 0; i < f.pl.length; i++) { p = f.pl[i]; shadow(g, p.x, p.z, p.l, 34 * kz(p.z)); ((V.flip ? p.x > 0 : p.x < 0) ? L : Rr).push(p); }
    if (!b.held) shadow(g, b.x, b.z, Math.min(b.h * 0.5, 1.6), 19);
    if (o.under) o.under(g);
    // 심판은 네트 먼 끝에 서 있어요
    var im = o.sign ? I['ref_' + o.sign] : f.phase === 'point' && o.refDir ? I.ref_point : I.ref_stand, rh = 168, rx = X(0, 7.3), ry = 452;
    g.save(); g.translate(rx + 6, ry); if (o.refDir < 0 && im === I.ref_point) g.scale(-1, 1); g.drawImage(im, -im.width * rh / im.height * (im === I.ref_point ? 0.3 : 0.5), -rh, im.width * rh / im.height, rh); g.restore();
    post(g, 6.85);
    function byZ(a, c) { return c.z - a.z; } L.sort(byZ); Rr.sort(byZ);
    for (i = 0; i < L.length; i++) drawPlayer(g, L[i]);
    net(g); post(g, -0.4);
    for (i = 0; i < Rr.length; i++) drawPlayer(g, Rr[i]);
    if (o.mid) o.mid(g);
    if (o.trail) o.trail(g);
    var r = V.R * kz(b.z); V.drawBall(g, X(b.x, b.z), Y(b.z, b.h), r, b.rot);
    if (o.over) o.over(g);
  };
  VB.View = V;
})(this.VB = this.VB || {});
