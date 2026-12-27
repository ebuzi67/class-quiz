/* 시작하는 곳: 화면 크기, 1초에 60번 계산, 화면 바꾸기, 물어보기 */
(function (VB) {
  'use strict';
  var V = VB.View, U = VB.UI, S = VB.Sound, I = VB.Input, Sc = VB.Screens, A = { box: null, note: null, ready: false, fade: 0, fine: 1 }, cv, g, last = 0, acc = 0, STEP = 1 / 60;
  function name(n) { return Sc[n]; }
  A.go = function (n, p) { VB.Names.close(); if (A.cur && A.cur.exit) A.cur.exit(); A.name = n; A.cur = name(n); A.box = null; U.focus = -1; U.clicked = null; I.enabled = false; I.type = null; V.flip = false; I.pads = []; I.clear(); if (A.shown) S.play('click'); A.shown = true; A.fade = 1; A.cur.enter(p || {}); };
  A.back = function () { if (A.box) { A.box = null; return; } A.cur.back(); };
  A.hide = function () { if (A.cur && A.cur.hide) A.cur.hide(); };
  A.ask = function (lines, yes, fn) { A.box = { l: lines, yes: yes, fn: fn }; U.focus = -1; };
  A.tell = function (lines, head) { A.box = { l: lines, yes: null, head: !!head }; U.focus = -1; };
  A.toast = function (t) { A.note = { t: t, a: 0 }; };
  A.toggleSound = function () { var d = VB.Store.d; d.sound = !d.sound; S.set(d.sound); VB.Store.save(); if (d.sound) S.play('click'); };
  function box(g) {
    var b = A.box, h = 150 + b.l.length * 40, big = b.yes || b.head; Sc.wash(g, 0.6); U.hits.length = 0; var y = 330 - h / 2; U.paper(g, 300, y, 680, h + 20);
    b.l.forEach(function (l, i) { U.text(g, l, 640, y + 48 + i * 42, i || !big ? 26 : 34, VB.COLOR.navy, { font: i || !big ? 'text' : 'title', max: 610 }); }); var by = y + h - 72;
    if (b.yes) { if (U.button(g, 'byes', 650, by, 250, 70, b.yes, 'yellow', { size: 28 })) { A.box = null; b.fn(); } if (U.button(g, 'bno', 380, by, 250, 70, '아니요', 'white', { size: 28 })) A.box = null; } else if (U.button(g, 'bok', 515, by, 250, 70, '알겠어요', 'yellow', { size: 28 })) A.box = null;
  }
  A.tick = function () { if (A.box || VB.Names.on) I.enabled = false; else A.cur.tick(); if (A.fade > 0) A.fade = Math.max(0, A.fade - 0.09); if (A.note && (A.note.a += STEP) > 2.2) A.note = null; };
  A.draw = function (g) {
    g.save(); g.beginPath(); g.rect(0, 0, V.w, V.h); g.clip(); g.translate(V.ox, V.oy); var c = U.clicked; if (A.box) U.clicked = null; U.begin(); A.cur.draw(g); if (A.box) { U.clicked = c; box(g); }
    U.end(); if (A.note) { var k = Math.min(1, A.note.a * 6, (2.2 - A.note.a) * 4), w = U.width(g, A.note.t, 30, 'title') + 80; g.globalAlpha = Math.max(0, k); U.paper(g, 640 - w / 2, 300, w, 72); U.text(g, A.note.t, 640, 337, 30, VB.COLOR.navy, { font: 'title' }); g.globalAlpha = 1; }
    if (A.fade > 0) Sc.wash(g, A.fade); g.restore();
  };
  function size() { if (VB.Names.on) return; var d = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight; if (w * d > 2200) d = 2200 / w; d = Math.max(Math.min(d, 1), d * A.fine); cv.width = Math.round(w * d); cv.height = Math.round(h * d); A.cw = w; A.ch = h; A.d = d; V.resize(w, h); }
  A.size = size;
  function toView(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - V.px) / V.s - V.ox, y: (e.clientY - r.top - V.py) / V.s - V.oy }; }
  function paint() {
    var k = V.s * A.d; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = VB.COLOR.navy; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, V.px * A.d, V.py * A.d);
    if (A.ch > A.cw * 1.02 && !A.portrait && !VB.Names.on) { turn(); return; } A.draw(g);
  }
  // 세로로 들면 돌려 달라고 말해요
  function turn() { g.setTransform(A.d, 0, 0, A.d, 0, 0); var x = A.cw / 2, y = A.ch / 2, s = Math.min(1, A.cw / 520); g.drawImage(VB.Img.gym, 300, 200, 700, 700 * A.ch / A.cw, 0, 0, A.cw, A.ch); g.fillStyle = 'rgba(244,236,218,.7)'; g.fillRect(0, 0, A.cw, A.ch); V.drawBall(g, x, y - 120 * s, 62 * s, Date.now() / 900); U.text(g, '옆으로 돌려 주세요', x, y + 10 * s, 44 * s, VB.COLOR.navy, { font: 'title' }); U.text(g, '가로로 들면 코트가 넓게 보여요', x, y + 62 * s, 25 * s, VB.COLOR.navy, {}); if (A.cur.hide) A.cur.hide(); }
  // 느린 기기에서는 그림을 조금 덜 촘촘하게 그려서 움직임이 끊기지 않게 해요
  var sum = 0, cnt = 0;
  function slow(dt) { if (dt >= 0.1 || dt <= 0) { sum = cnt = 0; return; } sum += dt; if (++cnt < 150) return; var avg = sum / cnt; sum = cnt = 0; if (avg > 1 / 36 && A.fine > 0.6) { A.fine -= 0.2; size(); } }
  function loop(t) {
    var dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; acc += dt; slow(dt); var n = 0; while (acc >= STEP - 0.002 && n < 6) { A.tick(); acc -= STEP; n++; } if (n === 6) acc = 0; if (acc < 0) acc = 0; paint(); requestAnimationFrame(loop);
  }
  A.start = function () {
    cv = document.getElementById('game'); g = cv.getContext('2d'); size(); window.addEventListener('resize', size); VB.Store.load(); VB.Mascot.load(); S.on = VB.Store.d.sound; I.setup(cv, toView);
    var bar = document.getElementById('bar'), say = document.getElementById('say'), fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('40px VBTitle', '팡팡배구단'), document.fonts.load('20px VBText', '공')]).catch(function () { }) : Promise.resolve();
    VB.loadImages(function (k) { if (bar) bar.style.width = Math.round(k * 100) + '%'; }, function (bad) {
      if (bad.length) { say.textContent = '그림을 다 가져오지 못했어요. 새로 고침을 눌러 주세요.'; return; }
      var timer = new Promise(function (r) { setTimeout(r, 2500); }); Promise.race([fonts, timer]).then(function () { Sc.bind(A); document.getElementById('load').style.display = 'none'; A.ready = true; var c = VB.Store.d.cur; A.go('title'); if (Sc.duelBack()) { } else if (c && c.score && c.l === VB.Store.d.league && c.score[0] + c.score[1] > 0) A.ask(['하던 경기를 이어 할까요?', c.score[0] + ' 대 ' + c.score[1] + '에서 멈췄어요.'], '이어 하기', function () { A.go('play', c.watch ? { watch: true, a: c.a, b: c.b, goal: c.goal, cheer: c.cheer, score: c.score, sv: c.sv, left: c.left, tac: c.tac, tour: c.tour } : { mine: c.a, opp: c.b, score: c.score, sv: c.sv, left: c.left, tac: c.tac, goal: c.goal, skills: c.skills, speed: c.speed, tour: c.tour }); }); requestAnimationFrame(loop); });
    });
    // 더블클릭으로 연 파일(file://)에서는 설치 기능을 조용히 건너뛰어요
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(function () { });
  };
  VB.App = A;
})(this.VB = this.VB || {});
