/* 키보드와 손가락을 하나로 합쳐요. 엔진은 VB.Input.read() 하나만 봐요. 손가락 여러 개를 함께 눌러도 돼요. */
(function (VB) {
  'use strict';
  var KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', ArrowDown: 'down', KeyS: 'down', Space: 'ball' };
  var key = {}, fing = {}, I = { touch: false, pads: [], enabled: false }, edge = { jump: 0, ball: 0, call: 0, pick: 0 }, aim = 'hard', used = {};
  function any(n) { if (key[n]) return true; for (var id in fing) if (fing[id].pad === n || (n === 'ball' && (fing[id].pad === 'deep' || fing[id].pad === 'tip'))) return true; return false; }
  I.held = any;
  I.read = function () {
    var o = { left: any('left'), right: any('right'), jump: edge.jump > 0, ballPress: edge.ball > 0, ballHeld: any('ball'), call: edge.call > 0, pick: edge.pick, aim: aim };
    edge.jump = edge.ball = edge.call = edge.pick = 0; return o;
  };
  I.clear = function () { key = {}; fing = {}; edge.jump = edge.ball = edge.call = edge.pick = 0; };
  I.call = function () { edge.call++; }; // 비디오 판독 부르기, 다 쉬었어요
  I.pick = function (n) { edge.pick = n; }; // 쉬는 시간에 작전 고르기(1~3)
  function press(n) {
    if (n === 'jump') edge.jump++;
    else if (n === 'ball') { edge.ball++; aim = key.down ? 'tip' : key.right ? 'deep' : 'hard'; }
    else if (n === 'deep' || n === 'tip') { edge.ball++; aim = n; }
  }
  function padAt(x, y) { var best = null, bd = 1e9; for (var i = 0; i < I.pads.length; i++) { var p = I.pads[i], d = Math.sqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y)) - p.r; if (d < 16 && d < bd) { bd = d; best = p.id; } } return best; }
  I.padAt = padAt;

  I.setup = function (cv, toView) {
    var U = VB.UI;
    window.addEventListener('keydown', function (e) {
      if (VB.Names.on) return; // 이름을 적는 동안에는 글 칸이 키를 받아요
      var n = KEYS[e.code]; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (n || e.code === 'Enter' || e.code === 'Tab') e.preventDefault();
      VB.wake && VB.wake();
      if (e.repeat) { if (!I.enabled && n && n !== 'ball') U.move(n === 'left' || n === 'jump' ? -1 : 1); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { VB.App.back(); return; }
      if (I.type && !I.enabled && (/^(Digit|Numpad)\d$/.test(e.code) || e.code === 'Backspace')) { e.preventDefault(); I.type(e.code === 'Backspace' ? -1 : +e.code.slice(-1)); return; } // 방 번호 적기
      if (I.enabled && I.plan && /^(Digit|Numpad)[123]$/.test(e.code)) { I.pick(+e.code.slice(-1)); return; }
      if (I.enabled) { if (n) { I.touch = false; var was = key[n]; key[n] = true; if (!was) press(n); } if (e.code === 'Tab') U.move(e.shiftKey ? -1 : 1); if (e.code === 'Enter') { if (U.keys && U.focus >= 0) U.press(); else { I.call(); I.asked = true; } } return; }
      if (e.code === 'Enter' || e.code === 'Space') U.press(); else if (e.code === 'Tab') U.move(e.shiftKey ? -1 : 1); else if (n) U.move(n === 'left' || n === 'jump' ? -1 : 1);
    });
    window.addEventListener('keyup', function (e) { var n = KEYS[e.code]; if (n) key[n] = false; });
    window.addEventListener('blur', function () { I.clear(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { I.clear(); VB.App.hide(); } });
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (VB.Names.on) return; VB.wake && VB.wake(); var p = toView(e); if (e.pointerType !== 'mouse') I.touch = true; U.keys = false; U.focus = -1;
      try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      var pad = I.enabled ? padAt(p.x, p.y) : null, hit = pad ? null : U.at(p.x, p.y);
      fing[e.pointerId] = { pad: pad, hit: hit }; if (hit) U.hot = hit; if (pad) press(pad);
    });
    cv.addEventListener('pointermove', function (e) {
      var f = fing[e.pointerId], p = toView(e); if (!f) { cv.style.cursor = e.pointerType === 'mouse' && U.at(p.x, p.y) ? 'pointer' : 'default'; return; }
      if (f.pad === 'left' || f.pad === 'right') { var n = padAt(p.x, p.y); if (n === 'left' || n === 'right') f.pad = n; } // 누른 채 밀면 방향이 바뀌어요
      if (f.hit) U.hot = U.at(p.x, p.y) === f.hit ? f.hit : null;
    });
    function up(e) { var f = fing[e.pointerId]; if (!f) return; delete fing[e.pointerId]; if (f.hit) { var p = toView(e); if (e.type === 'pointerup' && U.at(p.x, p.y) === f.hit) U.clicked = f.hit; U.hot = null; } }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    ['contextmenu', 'gesturestart', 'dblclick'].forEach(function (n) { document.addEventListener(n, function (e) { if (!VB.Names.on) e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { if (!VB.Names.on) e.preventDefault(); }, { passive: false });
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) I.touch = true;
  };
  VB.Input = I;
})(this.VB = this.VB || {});
