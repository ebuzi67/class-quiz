/* 경기 위에 얹는 것: 고리, 노란 자리, 터치 버튼, 점수판, 튀는 효과. 노랑은 "지금 여기"라는 뜻으로만 써요. */
(function (VB) {
  'use strict';
  var C = VB.CFG, K = VB.COLOR, V = VB.View, U = VB.UI, W = VB.W, S = VB.Sound, H = { pops: [], parts: [], trail: [], shake: 0, bar: null, hot: 0, t: 0 }, PB = 'ui/round_';
  H.reset = function () { H.pops = []; H.parts = []; H.trail = []; H.shake = 0; H.bar = null; H.hot = 0; V.rot = 0; V.netShake = 0; V.cheer = [0, 0]; H.combo = 0; };
  H.pop = function (t, x, y, color, size, life) { H.pops.push({ t: t, x: x, y: y, c: color || K.blue, s: size || 40, a: 0, l: life || 0.95 }); if (H.pops.length > 4) H.pops.shift(); };
  function burst(x, y, n, color, sp, len) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + Math.random() * 0.3; H.parts.push({ k: 'line', x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0.3, a: 0, len: len, c: color }); } }
  function dust(x, y, n) { for (var i = 0; i < n; i++) H.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 26, y: y, vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 40, l: 0.42, a: 0, r: 5 + Math.random() * 6 }); }
  H.confetti = function (color, n) { for (var i = 0; i < n; i++) H.parts.push({ k: 'conf', x: Math.random() * 1280, y: -20 - Math.random() * 240, vx: (Math.random() - 0.5) * 60, vy: 130 + Math.random() * 130, l: 3.4, a: 0, r: Math.random() * 6, c: [color, K.yellow, '#FFFAF0', color][i % 4] }); };

  // 엔진이 알려 준 일을 소리와 효과로 바꿔요
  H.event = function (m, e, o) {
    o = o || {}; var x, y;
    switch (e.type) {
      case 'touch':
        x = V.X(e.x, e.z); y = V.Y(e.z, e.h);
        if (e.skill === 'atk') { if (e.weak) S.play('tip'); else if (e.kind === 'tip') S.play('tip'); else S.play(e.perfect && e.human ? 'perfect' : 'spike', 0.55 + 0.45 * e.q); }
        else S.play(e.skill === 'over' ? 'set' : e.skill, 0.6 + 0.4 * e.q);
        if (e.skill === 'atk' && !e.weak && e.kind !== 'tip') { H.hot = 1; burst(x, y, e.perfect ? 14 : 8, e.perfect ? K.yellow : '#FFFAF0', e.perfect ? 420 : 260, e.perfect ? 26 : 16); H.shake = Math.max(H.shake, e.human ? (e.perfect ? 9 : 5) : 3); if (e.human && navigator.vibrate) try { navigator.vibrate(e.perfect ? 40 : 18); } catch (z) { } }
        else H.hot = 0;
        if (e.human) { H.bar = m.lastErr; if (H.bar && e.skill === 'atk' && m.last && m.last.noJump) H.bar.nojump = true; if (e.skill !== 'atk' && e.perfect) burst(x, y, 9, K.yellow, 220, 13); H.pop(e.weak && e.skill === 'atk' && m.last && m.last.noJump ? W.pop.nojump : e.perfect && !e.weak ? W.pop.perfect : e.good ? W.pop.good : e.err < 0 ? W.pop.early : W.pop.late, x - 90, y - 58, e.perfect ? K.blue : e.good ? K.blue : K.coral, e.perfect ? 46 : 36); }
        break;
      case 'serve': S.play('serve'); H.hot = 0.4; break;
      case 'block': x = V.X(e.x, e.z); y = V.Y(e.z, e.h); S.play('block'); H.shake = 7; V.netShake = 1; H.hot = 0; burst(x, y, 12, e.human ? K.yellow : '#FFFAF0', 330, 20); if (e.human) H.pop(e.stuff ? W.pop.block : W.pop.touchBlock, x - 110, y - 60, K.blue, 44); break;
      case 'net': S.play('net'); V.netShake = 1; break;
      case 'land': x = V.X(e.x, e.z); y = V.Y(e.z, 0); S.play('floor', H.hot ? 1 : 0.6); dust(x, y, H.hot ? 9 : 5); H.shake = Math.max(H.shake, H.hot * 5); H.hot = 0; break;
      case 'jump': S.play('jump'); dust(V.X(e.p.x, e.p.z), V.Y(e.p.z, 0), 3); break;
      case 'foot': S.play('foot'); dust(V.X(e.p.x, e.p.z), V.Y(e.p.z, 0), 2); break;
      case 'early': H.pop(W.pop.early, V.X(e.p.x, e.p.z) - 60, V.Y(e.p.z, 2.3), K.coral, 34); break;
      case 'miss': H.pop(W.pop.miss, V.X(e.p.x, e.p.z) - 60, V.Y(e.p.z, 2.2), K.coral, 34); break;
      case 'far': H.pop(W.pop.far, V.X(e.p.x, e.p.z) - 60, V.Y(e.p.z, 2.2), K.coral, 34); break;
      case 'save': H.pop(W.pop.save, V.X(e.p.x, e.p.z), V.Y(e.p.z, 2.2), K.blue, 34); break;
      case 'charge': S.play('charge'); break;
      case 'review': S.play('whistle'); break;
      case 'verdict': S.play(e.changed ? 'star' : 'click'); V.cheer[e.win === m.my ? 0 : 1] = 1; S.play('cheer', 0.8); break;
      case 'rest': S.play('whistle'); break;
      case 'bye': S.play('win'); break;
      case 'ready': S.play('whistle', 0.5); break;
      case 'point': if (!o.drill) { S.play('whistle'); V.cheer[e.win === m.my ? 0 : 1] = 1; S.play('cheer', e.win === m.my || !m.human ? 1 : 0.55); if (m.human && e.win !== m.my) S.play('aww'); } break;
    }
  };
  H.update = function (m, dt) {
    var i; H.t += dt; V.t += dt; H.shake *= Math.exp(-dt * 9); V.netShake *= Math.exp(-dt * 6); V.cheer[0] = Math.max(0, V.cheer[0] - dt * 0.38); V.cheer[1] = Math.max(0, V.cheer[1] - dt * 0.38);
    for (i = H.pops.length - 1; i >= 0; i--) { H.pops[i].a += dt; if (H.pops[i].a > H.pops[i].l) H.pops.splice(i, 1); }
    for (i = H.parts.length - 1; i >= 0; i--) { var p = H.parts[i]; p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'line') { p.vx *= 0.9; p.vy *= 0.9; } if (p.a > p.l) H.parts.splice(i, 1); }
    var b = m && m.ball; if (b && !b.held) { V.rot = (V.rot || 0) + dt * (m.f ? VB.clamp(m.f.vx * (V.flip ? -1.6 : 1.6), -16, 16) : 0); H.trail.push([V.X(b.x, b.z), V.Y(b.z, b.h), V.kz(b.z)]); if (H.trail.length > 15) H.trail.shift(); } else H.trail.length = 0;
  };
  H.drawTrail = function (g) {
    var T = H.trail, n = T.length, i; if (n < 3) return; g.save();
    if (H.hot > 0.5) { g.fillStyle = K.yellow; for (i = 1; i < n; i++) { var a = T[i - 1], b = T[i], d = Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.57, w0 = 14 * (i - 1) / n, w1 = 14 * i / n; g.globalAlpha = 0.55 * i / n; g.beginPath(); g.moveTo(a[0] + Math.cos(d) * w0, a[1] + Math.sin(d) * w0); g.lineTo(b[0] + Math.cos(d) * w1, b[1] + Math.sin(d) * w1); g.lineTo(b[0] - Math.cos(d) * w1, b[1] - Math.sin(d) * w1); g.lineTo(a[0] - Math.cos(d) * w0, a[1] - Math.sin(d) * w0); g.fill(); } }
    else for (i = 0; i < n - 1; i += 2) { g.globalAlpha = 0.6 * (i + 1) / n; g.fillStyle = '#FFFAF0'; g.beginPath(); g.arc(T[i][0], T[i][1], 3 + 4 * i / n, 0, 6.3); g.fill(); }
    g.restore();
  };
  H.drawFx = function (g) {
    var i, p; g.save(); g.lineCap = 'round';
    for (i = 0; i < H.parts.length; i++) {
      p = H.parts[i]; var k = 1 - p.a / p.l;
      if (p.k === 'line') { g.globalAlpha = Math.min(1, k * 1.6); var v = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1; g.strokeStyle = 'rgba(74,54,52,.5)'; g.lineWidth = 7 * k + 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.vx / v * p.len * k, p.y + p.vy / v * p.len * k); g.stroke(); g.strokeStyle = p.c; g.lineWidth = 5 * k + 1; g.stroke(); }
      else if (p.k === 'dust') { g.globalAlpha = 0.45 * k; g.fillStyle = '#FBE6C4'; g.beginPath(); g.ellipse(p.x, p.y, p.r * (1.6 - k * 0.6), p.r * 0.6, 0, 0, 6.3); g.fill(); }
      else { g.globalAlpha = Math.min(1, k * 3); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a * 3 + p.r); g.scale(1, Math.abs(Math.cos(p.a * 5 + p.r))); g.fillRect(-5, -7, 10, 14); g.restore(); }
    }
    g.globalAlpha = 1;
    for (i = 0; i < H.pops.length; i++) { p = H.pops[i]; var s = p.a < 0.1 ? 0.6 + p.a * 5 : p.a < 0.18 ? 1.1 - (p.a - 0.1) * 1.25 : 1, y = p.y - p.a * 26; g.globalAlpha = Math.min(1, (p.l - p.a) * 5); U.text(g, p.t, VB.clamp(p.x, 150, 1130), Math.max(170, y), p.s * s, p.c, { font: 'title', stroke: '#FFFAF0', sw: p.s * 0.24 }); }
    g.restore();
  };

  // ---------- 바닥 표시: 설 자리와 내 선수 ----------
  H.under = function (g, m) {
    if (!m.human) return; var nx = m.next, me = m.me;
    if (nx && nx.human && nx.team === m.my && !nx.done) { var x = m.standX(nx.c, nx.skill, nx.team), pul = 1 + Math.sin(H.t * 9) * 0.05; g.save(); g.globalAlpha = 0.34; g.fillStyle = K.yellow; g.beginPath(); g.ellipse(V.X(x, nx.c.z), V.Y(nx.c.z, 0), 50 * pul, 13.5 * pul, 0, 0, 6.3); g.fill(); g.restore(); V.ring(g, x, nx.c.z, 50 * pul, K.yellow, 5); }
    if (me && !me.off && (m.phase === 'rally' || m.phase === 'serve')) V.ring(g, me.x, me.z, 33, '#FFFAF0', 3.5);
  };
  // 공 둘레의 줄어드는 고리
  function closing(g, x, y, r0, left, span, w, ok) {
    var k = VB.clamp(left / span, 0, 1), r = r0 + 58 * k, hit = Math.abs(left) <= w.perfect, fade = left < 0 ? Math.max(0, 1 + left / w.ok) : 1; g.save(); g.globalAlpha = fade;
    g.strokeStyle = 'rgba(255,250,240,.95)'; g.lineWidth = 3; g.setLineDash([7, 5]); g.beginPath(); g.arc(x, y, r0, 0, 6.3); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(74,54,52,.6)'; g.lineWidth = hit ? 12 : 8.5; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.stroke(); g.strokeStyle = K.yellow; g.lineWidth = hit ? 8.5 : 5.5; g.stroke(); g.restore(); return hit;
  }
  H.over = function (g, m) {
    if (!m.human) return; var nx = m.next, me = m.me, w = m.win(true), t = m.bt;
    if (nx && nx.human && nx.team === m.my && !nx.done && nx.err === null && m.phase === 'rally') {
      var b = m.ball, left = nx.tc - t, x = V.X(b.x, b.z), y = V.Y(b.z, b.h);
      if (left < 1.05) { var hit = closing(g, x, y, 27, left, 1.0, w); if (hit) U.text(g, W.pop.now, x - 84, y - 26, 38, K.blue, { font: 'title', stroke: '#FFFAF0', sw: 9 }); }
      if (nx.skill === 'atk' && me.jt < 0) { var tj = nx.tc - 0.38 - t; if (Math.abs(tj) < 0.17) H.jumpCue(g, me); H.jumpNow = Math.abs(tj) < 0.2; } else H.jumpNow = false;
    } else H.jumpNow = false;
    // 막기: 뛸 때를 내 선수 둘레의 고리로 알려요
    if (m.mine(m.my, 'block') && m.atkInfo && m.atkInfo.team !== m.my && nx && nx.skill === 'atk' && me && me === m.blocker && me.jt < 0) {
      var lj = nx.tc - 0.27 - t; if (lj < 0.8 && lj > -0.3) { closing(g, V.X(me.x, me.z), V.Y(me.z, 0.95), 46, lj, 0.8, { perfect: 0.1, ok: 0.3 }); if (Math.abs(lj) < 0.13) H.jumpCue(g, me); } H.jumpNow = Math.abs(lj) < 0.16;
    }
    // 서브: 떨어질 자리가 코트 위에서 움직여요
    if (m.phase === 'serve' && m.power >= 0 && m.sv.team === m.my && m.mine(m.my, 'serve')) {
      var lx = VB.Match.serveX(m.power), cx = VB.clamp(lx, -0.4, 8.6) * (m.my ? -1 : 1), inn = lx > 1 && lx < 6.5; V.ring(g, cx, 3.2, 40, inn ? K.yellow : K.coral, 6); V.drawBall(g, V.X(cx, 3.2), V.Y(3.2, 0.12), 11, 0);
      var x0 = V.X(me.x, me.z) - 66, y0 = V.Y(me.z, 1.9), hh = 130; g.fillStyle = 'rgba(38,52,92,.85)'; g.beginPath(); g.roundRect ? g.roundRect(x0 - 11, y0, 22, hh, 11) : g.rect(x0 - 11, y0, 22, hh); g.fill(); g.fillStyle = inn ? K.yellow : K.coral; var fh = (hh - 8) * m.power; g.fillRect(x0 - 7, y0 + hh - 4 - fh, 14, fh);
    }
    if (me && !me.off && m.phase !== 'end' && m.phase !== 'point' && !H.noMe) { var ax = V.X(me.x, me.z), ay = V.Y(me.z, m.lift(me)) - 196 * V.kz(me.z) - Math.abs(Math.sin(H.t * 4)) * 5; g.fillStyle = K.yellow; g.strokeStyle = K.ink; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax - 11, ay - 12); g.lineTo(ax + 11, ay - 12); g.lineTo(ax, ay + 3); g.closePath(); g.stroke(); g.fill(); }
  };
  H.jumpCue = function (g, p) { U.text(g, W.pop.jump, V.X(p.x, p.z) - 76, V.Y(p.z, 1.25), 38, K.blue, { font: 'title', stroke: '#FFFAF0', sw: 9 }); };

  // ---------- 손가락 버튼 ----------
  H.controls = function (g, m, need) {
    var I = VB.Input, y = V.h - V.oy, l = -V.ox, r = V.w - V.ox, pads = [];
    if (!I.touch) { I.pads = []; return; }
    if (need.move) { pads.push({ id: 'left', x: l + 80, y: y - 78, r: 54, i: 'left' }, { id: 'right', x: l + 206, y: y - 78, r: 54, i: 'right' }); }
    if (need.jump) pads.push({ id: 'jump', x: r - 236, y: y - 72, r: 52, t: '점프', glow: H.jumpNow });
    if (need.ball) pads.push({ id: 'ball', x: r - 92, y: y - 96, r: 70, ball: 1 });
    if (need.aim) { pads.push({ id: 'deep', x: r - 172, y: y - 208, r: 42, t: '깊게' }, { id: 'tip', x: r - 66, y: y - 218, r: 42, t: '살짝' }); }
    I.pads = pads;
    pads.forEach(function (p) {
      var on = I.held(p.id) && p.id !== 'ball' || (p.id === 'ball' && I.held('ball')), dy = on ? 4 : 0; g.save(); g.globalAlpha = p.id === 'jump' && need.jumpOff ? 0.45 : 0.95;
      if (!on) { g.fillStyle = 'rgba(62,40,28,.28)'; g.beginPath(); g.arc(p.x, p.y + 6, p.r * 0.97, 0, 6.3); g.fill(); }
      if (p.glow) { g.strokeStyle = K.yellow; g.lineWidth = 9; g.beginPath(); g.arc(p.x, p.y, p.r + 6, 0, 6.3); g.stroke(); }
      g.drawImage(VB.Img[PB + (p.ball ? 'yellow' : 'white')], p.x - p.r, p.y - p.r + dy, p.r * 2, p.r * 2);
      if (p.i) U.icon(g, p.i, p.x, p.y + dy, p.r * 0.42, K.navy); else if (p.ball) { V.drawBall(g, p.x, p.y - 13 + dy, 30, -0.3); U.text(g, need.ballText || '공', p.x, p.y + 37 + dy, 27, K.navy, { font: 'title', max: 92 }); } else U.text(g, p.t, p.x, p.y + dy, p.r * 0.56, K.navy, { font: 'title' });
      g.restore();
    });
  };
  function keycap(g, x, y, t, w) { U.nine(g, VB.Img['ui/button_white'], x, y, w, 38, 34, 0.3); U.text(g, t, x + w / 2, y + 18, 20, K.navy, {}); return w; }
  H.keys = function (g, list, y) { // [[키, 하는 일], ...]
    var tot = 0, i; list.forEach(function (a) { a[2] = Math.max(40, U.width(g, a[0], 20) + 24); a[3] = U.width(g, a[1], 21); tot += a[2] + a[3] + 34; }); var x = 640 - tot / 2; g.fillStyle = 'rgba(255,250,240,.86)'; g.beginPath(); if (g.roundRect) g.roundRect(x - 14, y - 8, tot + 10, 54, 16); else g.rect(x - 14, y - 8, tot + 10, 54); g.fill();
    for (i = 0; i < list.length; i++) { var a = list[i]; keycap(g, x, y, a[0], a[2]); U.text(g, a[1], x + a[2] + 9, y + 19, 21, K.navy, { align: 'left' }); x += a[2] + a[3] + 34; }
  };

  // ---------- 점수판 ----------
  H.score = function (g, m, o) {
    o = o || {}; var t = m.teams, y = -V.oy + 12, sv = m.sv.team; if (y < -40) y = -40; U.board(g, 392, y, 496, 84); // 이 화면을 보는 아이의 팀이 늘 왼쪽이에요
    [0, 1].forEach(function (k) {
      var i = m.my ? 1 - k : k, x = k ? 655 : 575, c = t[i].color; g.save(); g.fillStyle = '#FFFAF0'; g.beginPath(); if (g.roundRect) g.roundRect(x - 1, y + 14, 52, 56, 7); else g.rect(x - 1, y + 14, 52, 56); g.fill(); g.restore(); U.text(g, m.score[i], x + 25, y + 43, 44, c, { font: 'title', max: 48 });
      var own = VB.Mascot.own(t[i]) ? 8 : 0; U.text(g, t[i].name, k ? 798 - own / 2 : 482 + own / 2, y + 43, 25, '#FFFAF0', { font: 'title', max: 130 - own }); VB.Mascot.draw(g, t[i], k ? 852 + own : 356 - own, y + 8, 66); // 고른 그림은 동물보다 넓어서 이름을 조금 비켜요
    });
    if (m.phase !== 'end') { V.drawBall(g, sv !== m.my ? 713 : 567, y + 14, 9, 0.4); }
    if (o.left && m.phase !== 'end') [0, 1].forEach(function (k) { // 남은 비디오 판독
      var i = m.my ? 1 - k : k, x = k ? 798 : 482, n; if (o.mp === i) return; U.text(g, '판독', x - 14, y + 69, 15, '#C9CFDE'); for (n = 0; n < C.CALL.LEFT; n++) { g.fillStyle = n < m.left[i] ? K.yellow : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x + 12 + n * 13, y + 68, 4.6, 0, 6.3); g.fill(); }
    });
    if (m.phase !== 'end' && m.phase !== 'point') [0, 1].forEach(function (k) { // 지금 두 팀의 작전
      var i = m.my ? 1 - k : k, n = m.tac[i], cy = y + 92, s, w; if (!n || m.drill) return; s = W.plan[n].n; w = U.width(g, s, 19, 'title') + 74; var x0 = k ? 816 : 464 - w; g.save(); g.globalAlpha = 0.93; U.nine(g, VB.Img['ui/button_white'], x0, cy, w, 40, 34, 0.3); g.restore(); U.text(g, '작전', x0 + 32, cy + 19, 16, '#5C688C'); U.text(g, s, x0 + 54, cy + 19, 19, V.mix(t[i].color, K.navy, 0.3), { font: 'title', align: 'left' });
    });
    if (o.mp >= 0) U.text(g, '한 점이면 이겨요!', o.mp !== m.my ? 798 : 482, y + 68, 17, K.yellow, { max: 150 });
  };
  // 받기, 올리기, 때리기: 세 번 안에 넘겨요
  H.steps = function (g, m) {
    var n = m.count[m.my], y = -V.oy + 104, on = m.phase === 'rally' && ((m.next && m.next.team === m.my) || (m.last && m.last.team === m.my && m.tNet < 0)), L = ['받기', '올리기', '때리기'], i; if (y < 50) y = 50; g.save(); g.globalAlpha = on ? 1 : 0.62; U.nine(g, VB.Img['ui/button_white'], 474, y, 332, 42, 34, 0.32);
    for (i = 0; i < 3; i++) { var x = 502 + i * 104, st = on && i < n ? 2 : on && i === n ? 1 : 0; g.fillStyle = st === 2 ? K.blue : st === 1 ? K.yellow : '#E8DFD0'; g.strokeStyle = K.ink; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 20, 10.5, 0, 6.3); g.fill(); g.stroke(); if (st === 2) U.icon(g, 'check', x, y + 20, 6, '#FFFAF0'); U.text(g, L[i], x + 18, y + 21, 20, K.navy, { align: 'left' }); }
    g.restore();
  };
  // 일찍, 딱, 늦게 띠
  H.timing = function (g, x, y, w, e) {
    if (e && !e.w) e = null; var h = 30, wp = e ? e.w.perfect : 0.12, wo = e ? e.w.ok : 0.33, half = wo * 1.45, px = function (v) { return x + w / 2 + VB.clamp(v / half, -1, 1) * w / 2; };
    g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 15); else g.rect(x, y, w, h); g.save(); g.clip(); g.fillStyle = '#E3E1DC'; g.fillRect(x, y, w, h); g.fillStyle = '#A9C8F2'; g.fillRect(px(-wo), y, px(wo) - px(-wo), h); g.fillStyle = K.blue; g.fillRect(px(-wp), y, px(wp) - px(-wp), h); g.restore(); g.strokeStyle = K.ink; g.lineWidth = 2.5; g.stroke();
    U.text(g, '일찍', x + 34, y - 15, 19, K.navy); U.text(g, '딱', x + w / 2, y - 15, 21, K.blue, { font: 'title' }); U.text(g, '늦게', x + w - 34, y - 15, 19, K.navy);
    if (e && e.nojump) { U.text(g, '점프하고 쳐야 해요!', x + w / 2, y + h / 2 + 1, 22, '#FFFAF0', { font: 'title', stroke: K.ink, sw: 6 }); g.restore(); return; }
    if (e && e.err != null) { var n = px(e.err); g.fillStyle = K.coral; g.strokeStyle = K.ink; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(n - 11, y - 5); g.lineTo(n + 11, y - 5); g.lineTo(n + 3, y + 8); g.lineTo(n + 3, y + h + 6); g.lineTo(n - 3, y + h + 6); g.lineTo(n - 3, y + 8); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  };
  VB.Hud = H;
})(this.VB = this.VB || {});
