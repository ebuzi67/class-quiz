/* 비디오 판독 화면과 테크니컬 타임 화면. 무엇이 일어났는지는 call.js가 정하고, 여기서는 그리기만 해요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, K = VB.COLOR, V = VB.View, U = VB.UI, W = VB.W, P = VB.Puppet, A = VB.Pose.A, X = {}, NAVY = K.navy, SOFT = '#5C688C', CA = C.CALL, T = C.REST;
  function L() { return -V.ox; } function Rt() { return V.w - V.ox; } function Tp() { return -V.oy; } function Bt() { return V.h - V.oy; }
  function wash(g, a) { g.fillStyle = 'rgba(38,52,92,' + a + ')'; g.fillRect(L(), Tp(), V.w, V.h); }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; } function soft(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function im(g, n, x, y, h, o) { var i = VB.Img[n], w = i.width * h / i.height; o = o || {}; g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); if (o.rot) g.rotate(o.rot); g.drawImage(i, -w / 2, -h, w, h); g.restore(); return w; } // (x, y)는 발이 닿는 곳
  // 말풍선. (tx, ty)는 꼬리가 가리키는 곳
  function bubble(g, x, y, w, h, tx, ty) {
    g.save(); g.fillStyle = K.paper; g.strokeStyle = K.ink; g.lineWidth = 3; g.lineJoin = 'round'; var cx = Math.max(x + 40, Math.min(x + w - 40, tx)), up = ty < y, by = up ? y : y + h; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 22); else g.rect(x, y, w, h); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - 17, by); g.lineTo(tx, ty); g.lineTo(cx + 17, by); g.fill(); g.stroke(); g.fillRect(cx - 15.5, up ? by - 1 : by - 4, 31, 5); g.restore();
  }

  // ---------- 심판 수신호: 들어옴, 나감, 손에 맞음 ----------
  X.sign = function (m) {
    if (m.phase === 'review') return m.rf < CA.SHOW ? 'box' : null; if (m.phase !== 'point' || !m.point || m.pt < 0.12 || m.pt > 1.25) return null;
    var pt = m.point, L = m.last; if (L.net) return null; return pt.why === 'blockOut' ? 'touch' : pt.why === 'atkOut' || pt.why === 'serveOut' || pt.why === 'drop' && !pt.at.inn ? 'out' : 'in';
  };

  // ---------- 비디오 판독 ----------
  X.review = function (g, m) {
    var o = m.point.review, f = m.rf, t = m.teams[o.team], left = (o.team === m.my), k;
    if (f < CA.SIGN) { // 감독님이 손가락으로 네모를 그려 판독을 불러요
      k = soft(f / 12); wash(g, 0.3 * k); var x = left ? 190 : 1090, tx = left ? 330 : 950; im(g, 'coach/box', x, 720 + 460 * (1 - k), 440);
      if (f > 12) { bubble(g, left ? 270 : 570, 250, 440, 104, left ? x + 62 : x - 62, 372); VB.Mascot.draw(g, t, left ? 288 : 588, 268, 66); U.text(g, t.name, left ? 520 : 820, 280, 22, t.color, { font: 'title', max: 320 }); U.text(g, W.call.ask, left ? 520 : 820, 318, 31, NAVY, { font: 'title', max: 330 }); } return;
    }
    wash(g, 0.62); var y = Tp() + 8 < 4 ? 4 : 12, done = f >= CA.SHOW, sx = 303, sy = y + 22, sw = 674, sh = 372, tv = VB.Img['ui/tv'], q = 740 / 376; g.drawImage(tv, 640 - 740 / 2, y - 6, 740, tv.height * q * 0.92); // 화면 받침은 아래 종이 뒤로
    g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip(); if (o.type === 'line') line(g, o, f, sx, sy, sw, sh); else touch(g, m, o, f, sx, sy, sw, sh);
    g.fillStyle = 'rgba(38,52,92,.82)'; g.fillRect(sx, sy, sw, 44); U.text(g, done ? '판독 끝' : '느린 화면', sx + 74, sy + 24, 22, done ? K.yellow : '#FFFAF0', { font: 'title' }); U.text(g, W.call[o.type], sx + sw / 2 + 30, sy + 24, 25, '#FFFAF0', { font: 'title' }); if (!done && f % 40 < 24) { g.fillStyle = K.coral; g.beginPath(); g.arc(sx + 20, sy + 22, 7, 0, 6.3); g.fill(); }
    if (done) { k = soft((f - CA.SHOW) / 10); var s = W.call[(o.yes ? 'yes' : 'no') + (o.type === 'line' ? 'Line' : 'Touch')]; g.save(); g.translate(sx + sw / 2, sy + sh - 50); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); U.text(g, s, 0, 0, 42, K.navy, { font: 'title', stroke: '#FFFAF0', sw: 13, max: sw - 40 }); g.restore(); } g.restore();
    var py = Math.min(Bt() - 128, 560); U.paper(g, 260, py, 760, 112); im(g, done ? o.type === 'touch' && o.yes ? 'ref_touch' : (o.type === 'line' ? o.yes : false) ? 'ref_in' : 'ref_out' : 'ref_box', 164, py + 116, 300); im(g, done ? o.changed ? 'coach/fist' : 'coach/clap' : 'coach/box', 1120, py + 116, 330, { flip: done && !o.changed });
    if (done) { s = W.verdict(m, o); U.text(g, s[0], 640, py + 40, 36, o.changed ? K.coral : K.blue, { font: 'title', max: 700 }); U.text(g, s[1], 640, py + 80, 23, NAVY, { max: 700 }); }
    else { U.text(g, W.j(t.name, '이', '가') + ' 비디오 판독을 불렀어요', 640, py + 40, 29, NAVY, { font: 'title', max: 700 }); U.text(g, o.type === 'line' ? '선에 조금이라도 닿으면 들어온 공이에요.' : '막는 손에 맞고 나가면 때린 팀의 점수예요.', 640, py + 80, 22, SOFT, { max: 700 }); }
  };
  // 바로 위에서 내려다본 선. 공이 안쪽(왼쪽)에서 날아와요. o.out은 선 바깥 끝에서 공까지의 거리(미터)
  function line(g, o, f, x, y, w, h) {
    var I = VB.Img.line, M = 330, z = 1 + 0.35 * soft((f - 210) / 70), r = 0.11 * M, u = (f - CA.TAPE + 85) / 125, k = clamp(u), edge = x + w * 496 / 960, out = Math.max(-0.62, Math.min(0.62, o.out)), bx = edge + out * M + r, by = y + h * 0.56, px, py, up;
    g.save(); g.translate(edge, by); g.scale(z, z); g.translate(-edge, -by); g.drawImage(I, x, y, w, h);
    px = u < 1 ? bx - (1 - k) * 330 : bx; py = by - (1 - k) * 60; up = (1 - k); // 높이 있을수록 크게 보여요
    if (u >= 1) { g.fillStyle = 'rgba(62,40,28,.20)'; g.beginPath(); g.arc(bx, by, r * 1.12, 0, 6.3); g.fill(); }
    else { g.fillStyle = 'rgba(62,40,28,' + (0.12 + 0.16 * k).toFixed(2) + ')'; g.beginPath(); g.ellipse(px + up * 30, py + up * 70, r, r * 0.92, 0, 0, 6.3); g.fill(); }
    V.drawBall(g, px, py, r * (1 + up * 0.55), u < 1 ? k * 5 : 5);
    if (u >= 1) { // 닿은 자리를 보여 줘요
      var c = soft((u - 1) * 3), hit = o.out <= 0; g.strokeStyle = f >= CA.SHOW ? hit ? K.blue : K.coral : K.navy; g.lineWidth = 3.4; g.globalAlpha = c; g.beginPath(); g.arc(bx, by, r + 5, 0, 6.3); g.stroke(); g.setLineDash([8, 6]); g.beginPath(); g.moveTo(edge, by - 115); g.lineTo(edge, by + 95); g.stroke(); g.setLineDash([]);
    }
    g.restore();
  }
  // 네트 위의 손. 공이 왼쪽 위에서 와서 손끝을 지나가요
  function touch(g, m, o, f, x, y, w, h) {
    var i = VB.Img['ui/hands'], hh = 330, hw = i.width * hh / i.height, mid = x + w * 0.5, cx = mid + hw * 0.29, u = (f - 90) / 300, r = 40, tip = y + h * 0.40, gap = o.yes ? -7 : Math.min(74, 12 + o.gap * 170), at = (cx - x + 70) / (w + 140), k = clamp(u), hit = o.yes && k >= at, bx = x - 70 + (w + 140) * k, d = Math.abs(k - at), base = tip - r - gap + 260 * d * d, by = hit ? base - (k - at) * 210 : base, sk = VB.PARTS.heads[m.last.graze ? m.last.graze.p.info.look : 0].skin, bg = VB.Img.gym;
    g.drawImage(bg, 420, 60, 674, 380, x, y, w, h); g.fillStyle = 'rgba(255,250,240,.28)'; g.fillRect(x, y, w, h);
    var jig = hit && k < at + 0.09 ? Math.sin(f * 1.3) * 3 : 0; if (!X.hand || X.hs !== sk) { X.hand = P.tint(i, sk === '#ecb07d' || sk === '#ebaf7a' ? '#e9c19c' : null); X.hs = sk; } g.drawImage(X.hand, mid - hw / 2 + jig, tip - 2, hw, hh);
    if (f < CA.SHOW) V.drawBall(g, bx, by, r, k * 9);
    if (hit) { var a = f >= CA.SHOW ? 0.3 : clamp((k - at) * 4); g.save(); g.globalAlpha = 1 - a; g.strokeStyle = K.yellow; g.lineWidth = 6; g.lineCap = 'round'; for (var n = 0; n < 9; n++) { var q = n / 9 * 6.283, r0 = 18 + a * 22; g.beginPath(); g.moveTo(cx + Math.cos(q) * r0, tip + Math.sin(q) * r0 * 0.8); g.lineTo(cx + Math.cos(q) * (r0 + 17), tip + Math.sin(q) * (r0 + 17) * 0.8); g.stroke(); } g.restore(); }
    if (f >= CA.SHOW) { by = tip - r - gap; V.drawBall(g, cx, by, r, 4.5); g.strokeStyle = o.yes ? K.blue : K.coral; g.lineWidth = 4; g.beginPath(); g.arc(cx, by, r + 6, 0, 6.3); g.stroke(); if (!o.yes) { g.setLineDash([7, 5]); g.beginPath(); g.moveTo(cx - 90, tip); g.lineTo(cx + 90, tip); g.stroke(); g.setLineDash([]); } }
  }

  // ---------- 테크니컬 타임 ----------
  function bottle(tilt) { return function (g) { var i = VB.Img['ui/bottle'], h = 34, w = i.width * h / i.height; g.rotate(tilt); g.drawImage(i, -w * 0.42, -h * 0.62, w, h); }; }
  function towel(rub) { return function (g) { var i = VB.Img['ui/towel'], h = 46, w = i.width * h / i.height; g.rotate(rub); g.drawImage(i, -w / 2, -6, w, h); }; }
  // 땀방울. 얼굴 위에 있으면 눈물처럼 보여서, 머리 뒤쪽 바깥으로만 튀어요
  function sweat(g, x, y, s, t) { for (var i = 0; i < 3; i++) { var k = (t * 0.7 + i * 0.37) % 1, px = x + ([19, 27, 23][i] + k * 5) * s, py = y + (k * 26 - 4) * s; g.save(); g.globalAlpha = 0.9 * (1 - k * k); g.fillStyle = '#8CCBF0'; g.strokeStyle = 'rgba(74,54,52,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py - 6 * s); g.quadraticCurveTo(px + 4.4 * s, py, px, py + 2.6 * s); g.quadraticCurveTo(px - 4.4 * s, py, px, py - 6 * s); g.fill(); g.stroke(); g.restore(); } }
  function mix(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
  // 선수마다 하는 일이 차례로 바뀌어요: 물 마시기, 땀 닦기. 맨 앞이 아이의 선수예요
  var DO = [['drink', 'wipe', 'drink'], ['wipe', 'drink', 'wipe'], ['wipe', 'wipe', 'drink'], ['sitDrink', 'sit', 'sitDrink']], TURN = 330;
  function mate(g, m, t, i, x, y, s, f) {
    var p = m.teams[t].players[i], n = Math.floor((f + i * 60) / TURN), c = (f + i * 60) % TURN, now = DO[i][n % 3], was = DO[i][(n + 2) % 3], k = soft(c / 26), a = mix(A[was], A[now], f + i * 60 < TURN ? 1 : k), tt = f / 60, prop = null, lifted;
    if (now === 'drink' || now === 'sitDrink') { lifted = soft((c - 26) / 24) * (1 - soft((c - 230) / 30)); a = mix(mix(a, A.listen, 0), a, 1); a = a.slice(); a[4] = 34 + (a[4] - 34) * lifted; a[5] = 84 + (a[5] - 84) * lifted; a[1] -= lifted * 6 + Math.sin(tt * 7) * 1.5 * lifted; prop = bottle(-1.95 * lifted + 0.1); }
    else if (now === 'wipe') { a = a.slice(); var w = Math.sin(tt * 6 + i); a[4] += w * 5; a[5] += w * 9; prop = towel(w * 0.16); }
    else { a = a.slice(); a[0] += Math.sin(tt * 2 + i) * 1.2; a[1] += Math.max(0, Math.sin(tt * 3.4 + i)) * 7; } // 고개를 끄덕여요
    g.fillStyle = 'rgba(84,48,24,.24)'; g.beginPath(); g.ellipse(x, y + 1, 40 * s / 1.6, 9 * s / 1.6, 0, 0, 6.3); g.fill();
    P.draw(g, { x: x, y: y, s: s, face: -1, a: a, info: p, color: m.teams[t].color, joy: false, open: false, held: prop }); if (now !== 'wipe' && f < 700 || now === 'wipe' && c < 90) { var hy = i === 3 ? 122 : 158; sweat(g, x + (i === 3 ? 2 : 5) * s, y - hy * s, s * 0.8, tt + i * 0.3); }
  }
  // 작전판: 위에서 본 코트. 왼쪽이 우리. pk: 고른 작전, k: 새 자리로 옮겨 가는 만큼(0~1)
  var SPOT = [[4.1, 5.2], [2.2, 2.6], [0.75, 3.8], [5.1, 1.3]], PICK = [SPOT, [[5.6, 5], [3.3, 2.8], [0.75, 3.8], [5.8, 1.3]], [[2.7, 5.4], [1.9, 2.2], [0.75, 3.8], [3.2, 0.9]], [[4.8, 5.3], [0.75, 2.2], [0.75, 3.8], [5.2, 1.1]]];
  function moved(n, i) { return PICK[n || 0][i]; }
  function dots(g, x, y, w, h, n, k, color, r, lw) { SPOT.forEach(function (p, i) { var q = moved(n, i), d = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k, px = x + w * (1 - d / 6.5), py = y + h * (1 - z / 6.5); g.strokeStyle = color; g.fillStyle = K.paper; g.lineWidth = lw; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); g.stroke(); }); }
  function plan(g, tip, x, y, w, h, tm, f, pk, k) {
    var at = tip[2], q = Math.sin(f / 60 * 5) * 0.5 + 0.5; g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = NAVY; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.lineWidth = 5; g.beginPath(); g.moveTo(x + w / 2, y - 8); g.lineTo(x + w / 2, y + h + 8); g.stroke(); g.lineWidth = 1.8; g.beginPath(); [0.33, 0.67].forEach(function (k) { g.moveTo(x + w * k, y); g.lineTo(x + w * k, y + h); }); g.stroke();
    if (pk) at = { side: 0, k: ['', 'back', 'front', 'net'][pk] };
    if (at) { var p = { back: 0.93, mid: 0.76, front: 0.62, net: 0.54 }[at.k], ex = x + w * (at.side ? p : 1 - p), ey = y + h * (at.k === 'net' ? 0.6 : 0.5); g.fillStyle = K.yellow; g.globalAlpha = 0.45 + 0.4 * q; g.beginPath(); g.ellipse(ex, ey, at.k === 'net' ? 15 : 21, at.k === 'net' ? 44 : 27, 0, 0, 6.3); g.fill(); g.globalAlpha = 1; }
    if (pk) SPOT.forEach(function (s, i) { var e = moved(pk, i), a = [x + w / 2 * (1 - s[0] / 6.5), y + h * (1 - s[1] / 6.5)], b = [x + w / 2 * (1 - e[0] / 6.5), y + h * (1 - e[1] / 6.5)]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 14) return; g.strokeStyle = K.coral; g.lineWidth = 3.5; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); });
    dots(g, x, y, w / 2, h, pk, k, tm[0], 9.5, 4.5);
    [[0.12, 0.25], [0.12, 0.75], [0.38, 0.3], [0.38, 0.72]].forEach(function (p) { g.strokeStyle = '#6B7694'; g.lineWidth = 4.5; var a = x + w * (1 - p[0]), b = y + h * p[1]; g.beginPath(); g.moveTo(a - 8, b - 8); g.lineTo(a + 8, b + 8); g.moveTo(a + 8, b - 8); g.lineTo(a - 8, b + 8); g.stroke(); });
    if (at && !pk) { var sx = x + w * (at.side ? 0.36 : 0.64), d = at.side ? 1 : -1; g.strokeStyle = K.coral; g.lineWidth = 5; g.setLineDash([12, 8]); g.lineDashOffset = -f * 0.5; g.beginPath(); g.moveTo(sx, ey); g.quadraticCurveTo((sx + ex) / 2, ey - h * 0.42, ex, ey - 4); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(ex - 13 * d, ey - 17); g.lineTo(ex, ey - 3); g.lineTo(ex + 3 * d, ey - 21); g.stroke(); }
    g.restore();
  }
  // 작전 단추 셋. 작은 그림은 네트(오른쪽 굵은 선) 앞에 친구들이 서는 자리예요
  function plans(g, m, t, y, pk) {
    var rec = m.coach(t), my = m.teams[t].color;
    [1, 2, 3].forEach(function (n, i) {
      var x = 22 + i * 312, on = pk === n, p = W.plan[n];
      if (U.button(g, 'plan' + n, x, y, 300, 82, p.n, on ? 'blue' : 'white', { sub: p.s, size: 26, subSize: 18, left: 74, draw: function (g, x, y) {
        var a = x + 16, b = y + 14; g.fillStyle = K.paper; g.strokeStyle = NAVY; g.lineWidth = 2; g.fillRect(a, b, 56, 50); g.strokeRect(a, b, 56, 50); g.lineWidth = 5; g.beginPath(); g.moveTo(a + 56, b - 3); g.lineTo(a + 56, b + 53); g.stroke(); dots(g, a, b, 56, 50, n, 1, my, 4.6, 3.2);
      } }) && !on) { VB.Sound.play('click'); VB.Input.pick(n); }
      if (n === rec) { var w = 118; g.fillStyle = K.coral; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x + 291 - w, y - 17, w, 27, 13); else g.rect(x + 291 - w, y - 17, w, 27); g.fill(); g.stroke(); U.text(g, '감독님 추천', x + 291 - w / 2, y - 3, 17, '#FFFAF0', { font: 'title' }); }
      if (on) { g.fillStyle = K.yellow; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); g.arc(x + 6, y + 4, 14, 0, 6.3); g.fill(); g.stroke(); U.icon(g, 'check', x + 6, y + 4, 7.5, NAVY); }
    });
  }
  // 작전대로 받거나 막았을 때
  X.worked = function (m, e, side) { if (e.team !== side) return; VB.Hud.pop('작전 성공!', V.X(m.ball.x, m.ball.z), V.Y(m.ball.z, Math.max(m.ball.h, 2.3)) - 84, K.blue, 38, 1.2); };
  // t: 보여 줄 팀. 돌려주는 값이 true면 '다 쉬었어요'를 눌렀어요
  X.rest = function (g, m, t, o) {
    var f = m.rf, bye = f >= T.TIME - T.BYE, tips = o.tips, sec = Math.max(0, Math.ceil((T.TIME - f) / 60)), n = Math.min(2, Math.floor(f / ((T.TIME - T.BYE) / 3))), pk = m.picked[t] ? m.tac[t] : 0, tip = pk ? ['좋아요! ' + W.j(W.plan[pk].n, '으로', '로') + ' 가요.', W.plan[pk].c] : tips[n], pr = false, y0 = Math.max(Tp(), -30), tm = [m.teams[t].color], i, lead = m.score[0] > m.score[1] ? 0 : 1, by = Math.min(Bt() - 10, 740), fl = 604; if (m.rf < 3) { X.pk = 0; X.at = 0; } if (X.pk !== pk) { X.pk = pk; X.at = f; }
    g.drawImage(VB.Img.bench, -240, -82); im(g, 'ui/cooler', 1190, 530, 92);
    if (!bye) {
      mate(g, m, t, 3, 1092, 526, 1.78, f); im(g, 'ui/tactic', 446, fl - 8, 340); plan(g, tip, 327, 270, 238, 132, tm, f, pk, soft((f - X.at) / 40)); U.text(g, pk ? W.plan[pk].n : '작전을 골라요!', 446, 428, 25, pk ? tm[0] : K.coral, { font: 'title', max: 230 }); im(g, f % 700 < 560 ? 'coach/talk' : 'coach/clap', 206, fl + 6, 400);
      mate(g, m, t, 0, 680, fl + 4, 1.72, f); mate(g, m, t, 2, 964, fl + 2, 1.72, f); mate(g, m, t, 1, 828, fl + 10, 1.72, f);
      var k = pk ? soft((f - X.at) / 14) : soft((f % ((T.TIME - T.BYE) / 3)) / 14); g.save(); g.globalAlpha = k; bubble(g, 262, y0 + 118, 500, 96, 250, y0 + 246); U.text(g, tip[0], 512, y0 + 149, 27, K.blue, { font: 'title', max: 460 }); U.text(g, tip[1], 512, y0 + 185, 25, NAVY, { max: 460 }); g.restore();
    } else { // 손을 모으고 파이팅!
      var q = (f - T.TIME + T.BYE) / T.BYE, up = q > 0.45; im(g, 'coach/fist', 640, fl - 20, 410); for (i = 0; i < 4; i++) { var L4 = i < 2, x = [430, 545, 745, 860][i], hop = up ? Math.abs(Math.sin((q - 0.45) * 11 + i)) * 34 : 0; g.fillStyle = 'rgba(84,48,24,.24)'; g.beginPath(); g.ellipse(x, fl + 8, 42, 10, 0, 0, 6.3); g.fill(); P.draw(g, { x: x, y: fl + 6 - hop, s: 1.78, face: L4 ? 1 : -1, a: up ? A[i % 2 ? 'cheer' : 'cheer2'] : A.hands, info: m.teams[t].players[i], color: m.teams[t].color, joy: true, open: true }); }
      U.text(g, up ? m.teams[t].name + ' 파이팅!' : '하나, 둘, 셋!', 640, fl + 66, up ? 60 : 48, up ? m.teams[t].color : NAVY, { font: 'title', stroke: '#FFFAF0', sw: 15, max: 1100 }); U.text(g, (m.picked[t] ? '우리 작전은 ' : '감독님이 고른 작전은 ') + W.plan[m.tac[t] || 1].n, 640, y0 + 142, 28, NAVY, { font: 'title', stroke: '#FFFAF0', sw: 9 });
    }
    // 위: 무슨 시간인지, 점수, 남은 시간
    U.board(g, 300, y0 + 12, 680, 92); VB.Mascot.draw(g, m.teams[lead], 316, y0 + 20, 74); U.text(g, '테크니컬 타임', 560, y0 + 43, 33, K.yellow, { font: 'title' }); U.text(g, W.j(m.teams[lead].name, '이', '가') + ' ' + T.AT[m.goal][m.rests - 1] + '점에 먼저 닿았어요', 560, y0 + 80, 19, '#FFFAF0', { max: 330 });
    var a = m.my ? 1 : 0; U.text(g, m.score[a] + ' 대 ' + m.score[1 - a], 812, y0 + 58, 34, '#FFFAF0', { font: 'title', max: 130 }); g.save(); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(930, y0 + 57, 27, 0, 6.3); g.stroke(); g.strokeStyle = K.yellow; g.beginPath(); g.arc(930, y0 + 57, 27, -1.571, -1.571 + 6.283 * (1 - f / T.TIME)); g.stroke(); g.restore(); U.text(g, sec, 930, y0 + 59, 25, '#FFFAF0', { font: 'title' });
    if (!bye) plans(g, m, t, by - 84, pk);
    if (!bye && f > 40) { if (o.ready) { U.paper(g, 968, by - 76, 284, 66); U.text(g, '친구를 기다려요', 1110, by - 42, 25, NAVY, { font: 'title' }); } else pr = U.button(g, 'rested', 960, by - 84, 298, 82, '다 쉬었어요!', 'yellow', { size: 28, sub: VB.Input.touch ? null : 'Enter 키', subSize: 15 }); }
    return pr;
  };
  // 점수를 잃은 뒤 아슬아슬한 공이면 나오는 단추. 누르면 true
  X.ask = function (g, m, by) { if (!m.canCall(m.my)) return false; return U.button(g, 'var', 480, by - 196, 320, 84, '비디오 판독', 'yellow', { size: 32, sub: m.left[m.my] + '번 남았어요' + (VB.Input.touch ? '' : ' (Enter 키)'), subSize: 18 }); };
  // 판독 단추가 언제 나오는지: 처음 한 번 9초, 그 뒤로는 단추가 없을 때 Enter를 누르면 4초. 코트 아래 빈 바닥에 보여요
  X.hint = function (g, m, by, off) {
    var s = VB.Store.d.seen, now = VB.Hud.t, I = VB.Input; if (I.asked) { I.asked = false; X.till = now + 4; }
    if (!s.call) { if (!X.first) X.first = now + 9; X.till = X.first; if (now >= X.first) { s.call = 1; X.first = 0; VB.Store.save(); } }
    if (off || !(now < X.till) || m.phase !== 'serve' && m.phase !== 'rally') return; var t = W.callWhen, w = U.width(g, t, 23) + 44, y = by - 104; g.save(); g.fillStyle = 'rgba(255,250,240,.93)'; g.strokeStyle = K.blue; g.lineWidth = 2.5; g.beginPath(); if (g.roundRect) g.roundRect(640 - w / 2, y, w, 42, 16); else g.rect(640 - w / 2, y, w, 42); g.fill(); g.stroke(); g.restore(); U.text(g, t, 640, y + 22, 23, NAVY, {});
  };
  VB.Show = X;
})(this.VB = this.VB || {});
