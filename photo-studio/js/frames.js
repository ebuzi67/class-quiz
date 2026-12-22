/* 우리반 찰칵 사진관 — 네컷 프레임 8가지
   그림 파일 없이 캔버스 코드로 직접 그려요. 흑백으로 인쇄해도 보이게 모든 그림에 남색 굵은 선을 둘러요.

   Frames.list                       [{ id, name }]
   Frames.recommend(date)            → 오늘 날짜에 맞는 순서의 id 목록 (앞쪽이 추천)
   Frames.layout(cuts)               → { W, H, cells, ... }  2컷·4컷·6컷 자리
   Frames.compose(opts)              → Promise<{ canvas, layout, artRects }>
       opts: { cuts:[canvas...], frameId, settings(Store.get()), date, scale, placeholder }
   Frames.draw(ctx, opts)            → 이미 준비된 캔버스에 그려요 (꾸미기·영상에서 다시 써요) */
(function () {
  'use strict';

  var C = { ink: '#26344F', paper: '#FFF8EE', coral: '#FF6B5B', mint: '#5DBFA8' };
  var LW = 6; // 기본 선 굵기

  var LIST = [
    { id: 'spring', name: '봄' },
    { id: 'summer', name: '여름' },
    { id: 'autumn', name: '가을' },
    { id: 'winter', name: '겨울' },
    { id: 'christmas', name: '크리스마스' },
    { id: 'newyear', name: '새해·겨울방학' },
    { id: 'birthday', name: '생일' },
    { id: 'graduation', name: '종업식·졸업' }
  ];

  /* ---------- 오늘 날짜로 추천 ---------- */
  function recommend(date) {
    var d = date || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    var first;
    if (m === 12 && day <= 25) first = ['christmas', 'winter'];
    else if ((m === 12 && day > 25) || m === 1) first = ['newyear', 'winter'];
    else if (m === 2) first = ['graduation', 'winter', 'newyear'];
    else if (m >= 3 && m <= 5) first = ['spring'];
    else if (m >= 6 && m <= 8) first = ['summer'];
    else first = ['autumn'];
    var rest = LIST.map(function (f) { return f.id; }).filter(function (id) { return first.indexOf(id) < 0; });
    return first.concat(rest);
  }

  /* ---------- 자리 나누기 ---------- */
  var CW = 800, CH = 600, G = 36, S = 120, T = 270, F = 350, P = 230, M = 30;
  function layout(cuts) {
    var cols = cuts === 6 ? 3 : 2;
    var rows = cuts === 2 ? 1 : 2;
    var W = cols * CW + (cols - 1) * G + 2 * S;
    var H = T + rows * CH + (rows - 1) * G + F;
    var cells = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        cells.push({ x: S + c * (CW + G), y: T + r * (CH + G), w: CW, h: CH });
      }
    }
    var footY = H - F;
    // 모서리 자리: 우리 반 그림이 먼저, 남는 곳에 프레임 큰 그림
    var slots = {
      BL: { x: M, y: H - P - M, w: P, h: P },
      BR: { x: W - M - P, y: H - P - M, w: P, h: P },
      TL: { x: M, y: (T - P) / 2, w: P, h: P },
      TR: { x: W - M - P, y: (T - P) / 2, w: P, h: P },
      BL2: { x: M + P + 24, y: H - P - M, w: P, h: P },
      BR2: { x: W - M - 2 * P - 24, y: H - P - M, w: P, h: P }
    };
    return { W: W, H: H, cols: cols, rows: rows, cells: cells, T: T, F: F, S: S, footY: footY, slots: slots,
             order: ['BL', 'BR', 'TL', 'TR', 'BL2', 'BR2'] };
  }

  /* ---------- 작은 도구 ---------- */
  function rng(seed) {
    var a = 0;
    for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hit(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }

  // 바탕과 같은 색이면 다른 색으로 바꿔 그려요 (강조색 바탕에서도 보이게)
  var SWAP = { coral: C.paper, mint: C.paper, paper: C.mint, ink: C.paper };
  function painter(ctx, bgName) {
    var bg = C[bgName];
    function col(name) { return C[name] === bg ? SWAP[name] : C[name]; }
    return {
      bg: bg,
      text: bgName === 'ink' ? C.paper : C.ink,
      line: bgName === 'ink' ? C.paper : C.ink,
      col: col,
      fillStroke: function (fill, lw) {
        if (fill) { ctx.fillStyle = col(fill); ctx.fill(); }
        ctx.lineWidth = lw || LW;
        ctx.strokeStyle = C.ink;
        ctx.stroke();
      }
    };
  }

  function begin(ctx, x, y, rot, s) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (s) ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  }

  /* ---------- 그림 조각들 (가운데가 0,0, 크기 약 100) ---------- */
  var ART = {
    blossom: function (ctx, p) {
      for (var i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI * 2 / 5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-30, -18, -22, -50, -6, -48);
        ctx.lineTo(0, -40);
        ctx.lineTo(6, -48);
        ctx.bezierCurveTo(22, -50, 30, -18, 0, 0);
        p.fillStroke('coral', 5);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); p.fillStroke('paper', 5);
      ctx.fillStyle = C.ink;
      for (var k = 0; k < 5; k++) {
        var a = k * Math.PI * 2 / 5 + 0.6;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 20, Math.sin(a) * 20, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    },
    petal: function (ctx, p) {
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.bezierCurveTo(-26, 6, -16, -26, -4, -24);
      ctx.lineTo(0, -16);
      ctx.lineTo(4, -24);
      ctx.bezierCurveTo(16, -26, 26, 6, 0, 26);
      p.fillStroke('coral', 4);
    },
    branch: function (ctx, p) { // 모서리에서 뻗는 벚꽃 가지 (0,0 이 모서리, 오른쪽 아래로 자라요)
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.bezierCurveTo(40, 30, 80, 40, 170, 60); ctx.stroke();
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(60, 34); ctx.quadraticCurveTo(80, 80, 70, 150); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(120, 50); ctx.quadraticCurveTo(140, 20, 175, 10); ctx.stroke();
      [[170, 60, 0.75], [70, 150, 0.65], [175, 12, 0.55], [110, 48, 0.5], [40, 100, 0.45]].forEach(function (b, i) {
        begin(ctx, b[0], b[1], i * 0.7, b[2]); ART.blossom(ctx, p); ctx.restore();
      });
    },
    wave: function (ctx, p, x0, x1, y, amp, fill) {
      ctx.beginPath();
      ctx.moveTo(x0, y + 60);
      ctx.lineTo(x0, y);
      var step = 90;
      for (var x = x0; x < x1; x += step) {
        ctx.quadraticCurveTo(x + step / 4, y - amp, x + step / 2, y);
        ctx.quadraticCurveTo(x + step * 3 / 4, y + amp, Math.min(x + step, x1), y);
      }
      ctx.lineTo(x1, y + 60);
      ctx.closePath();
      p.fillStroke(fill, 5);
    },
    watermelon: function (ctx, p) {
      ctx.beginPath(); ctx.moveTo(-90, -20); ctx.arc(0, -20, 90, 0, Math.PI); ctx.closePath(); p.fillStroke('mint', 6);
      ctx.beginPath(); ctx.moveTo(-74, -20); ctx.arc(0, -20, 74, 0, Math.PI); ctx.closePath(); p.fillStroke('paper', 4);
      ctx.beginPath(); ctx.moveTo(-64, -20); ctx.arc(0, -20, 64, 0, Math.PI); ctx.closePath(); p.fillStroke('coral', 5);
      ctx.fillStyle = C.ink;
      [[-30, 0], [0, 14], [30, 0], [-14, 26], [16, 28], [0, -6]].forEach(function (s) {
        ctx.beginPath(); ctx.ellipse(s[0], s[1], 4, 7, 0, 0, Math.PI * 2); ctx.fill();
      });
    },
    sun: function (ctx, p) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); ctx.lineTo(Math.cos(a) * 82, Math.sin(a) * 82); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); p.fillStroke('coral', 6);
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(-15, -6, 5, 0, Math.PI * 2); ctx.arc(15, -6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 6, 16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 5; ctx.stroke();
    },
    drop: function (ctx, p) {
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(16, -4, 18, 8, 0, 20); ctx.bezierCurveTo(-18, 8, -16, -4, 0, -26);
      p.fillStroke('mint', 4);
    },
    maple: function (ctx, p, fill) {
      var pts = [[0, -50], [10, -26], [30, -34], [24, -12], [48, -10], [30, 6], [38, 22], [12, 18], [4, 34], [-4, 34], [-12, 18], [-38, 22], [-30, 6], [-48, -10], [-24, -12], [-30, -34], [-10, -26]];
      ctx.beginPath();
      pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.closePath();
      p.fillStroke(fill || 'coral', 5);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(0, -30); ctx.moveTo(0, 8); ctx.lineTo(-24, -6); ctx.moveTo(0, 8); ctx.lineTo(24, -6); ctx.stroke();
    },
    acorn: function (ctx, p) {
      ctx.beginPath(); ctx.ellipse(0, 10, 24, 30, 0, 0, Math.PI * 2); p.fillStroke('coral', 5);
      ctx.beginPath(); ctx.moveTo(-30, -6); ctx.quadraticCurveTo(0, -40, 30, -6); ctx.closePath(); p.fillStroke('ink', 5);
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(-6, -22); ctx.moveTo(0, -8); ctx.lineTo(10, -22); ctx.moveTo(14, -8); ctx.lineTo(20, -16); ctx.stroke();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(4, -38); ctx.stroke();
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.ellipse(-9, 8, 4, 9, 0.3, 0, Math.PI * 2); ctx.fill();
    },
    snowflake: function (ctx, p) {
      ctx.strokeStyle = p.line === C.paper ? C.paper : C.ink;
      ctx.lineWidth = 6;
      for (var i = 0; i < 6; i++) {
        ctx.save(); ctx.rotate(i * Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44);
        ctx.moveTo(0, -22); ctx.lineTo(-12, -32); ctx.moveTo(0, -22); ctx.lineTo(12, -32);
        ctx.moveTo(0, -34); ctx.lineTo(-7, -41); ctx.moveTo(0, -34); ctx.lineTo(7, -41);
        ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); p.fillStroke('mint', 4);
    },
    beanie: function (ctx, p) {
      ctx.beginPath(); ctx.moveTo(-70, 30); ctx.bezierCurveTo(-70, -60, 70, -60, 70, 30); ctx.closePath(); p.fillStroke('coral', 6);
      ctx.save(); ctx.clip();
      ctx.strokeStyle = C.paper; ctx.lineWidth = 9;
      [-8, -28].forEach(function (yy) { ctx.beginPath(); ctx.moveTo(-80, yy); ctx.lineTo(80, yy); ctx.stroke(); });
      ctx.restore();
      // 접은 단 (세로 줄무늬)
      ctx.beginPath(); ctx.rect(-78, 24, 156, 34); p.fillStroke('mint', 6);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
      for (var x = -62; x <= 62; x += 18) { ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x, 54); ctx.stroke(); }
      // 털실 방울
      ctx.beginPath(); ctx.arc(0, -52, 22, 0, Math.PI * 2); p.fillStroke('paper', 6);
      ctx.lineWidth = 3;
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8, -52 + Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * 18, -52 + Math.sin(a) * 18); ctx.stroke(); }
    },
    holly: function (ctx, p) {
      function leaf(rot) {
        ctx.save(); ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        var pts = [[14, -10], [12, -24], [26, -30], [22, -46], [38, -52], [30, -66], [44, -78], [24, -80], [16, -66], [4, -70], [6, -52], [-8, -48], [-2, -32], [-14, -24], [-6, -10]];
        pts.forEach(function (q) { ctx.lineTo(q[0], q[1]); });
        ctx.closePath();
        p.fillStroke('mint', 5);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(2, -4); ctx.quadraticCurveTo(14, -40, 32, -76); ctx.stroke();
        ctx.restore();
      }
      leaf(-0.9); leaf(0.5); leaf(-0.2);
      [[-8, 6], [12, 10], [2, -10]].forEach(function (b) {
        ctx.beginPath(); ctx.arc(b[0], b[1], 13, 0, Math.PI * 2); p.fillStroke('coral', 5);
        ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(b[0] - 4, b[1] - 4, 3, 0, Math.PI * 2); ctx.fill();
      });
    },
    bow: function (ctx, p) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-60, -50, -80, 30, 0, 0); p.fillStroke('coral', 6);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(60, -50, 80, 30, 0, 0); p.fillStroke('coral', 6);
      ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-30, 60); ctx.lineTo(-14, 54); ctx.lineTo(-6, 68); ctx.lineTo(4, 6); p.fillStroke('coral', 5);
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(30, 60); ctx.lineTo(14, 54); ctx.lineTo(6, 68); ctx.lineTo(-4, 6); p.fillStroke('coral', 5);
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 16, 0, 0, Math.PI * 2); p.fillStroke('paper', 6);
    },
    kite: function (ctx, p) { // 방패연
      ctx.beginPath(); ctx.rect(-55, -70, 110, 140); p.fillStroke('paper', 6);
      ctx.save(); ctx.beginPath(); ctx.rect(-55, -70, 110, 140); ctx.clip();
      ctx.fillStyle = p.col('coral'); ctx.fillRect(-55, -70, 110, 34);
      ctx.fillStyle = p.col('mint'); ctx.beginPath(); ctx.moveTo(-55, 70); ctx.lineTo(-55, 20); ctx.lineTo(-5, 70); ctx.fill();
      ctx.beginPath(); ctx.moveTo(55, 70); ctx.lineTo(55, 20); ctx.lineTo(5, 70); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.rect(-55, -70, 110, 140); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-55, -70); ctx.lineTo(55, 70); ctx.moveTo(55, -70); ctx.lineTo(-55, 70); ctx.moveTo(0, -70); ctx.lineTo(0, 70); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); p.fillStroke('paper', 5);
      ctx.beginPath(); ctx.moveTo(-50, 70); ctx.quadraticCurveTo(-60, 100, -40, 120); ctx.moveTo(50, 70); ctx.quadraticCurveTo(60, 100, 40, 120);
      ctx.lineWidth = 5; ctx.stroke();
    },
    pouch: function (ctx, p) { // 복주머니
      ctx.beginPath();
      ctx.moveTo(-30, -38);
      ctx.bezierCurveTo(-90, -10, -80, 70, 0, 70);
      ctx.bezierCurveTo(80, 70, 90, -10, 30, -38);
      ctx.closePath();
      p.fillStroke('coral', 6);
      ctx.beginPath(); ctx.moveTo(-30, -38); ctx.quadraticCurveTo(-40, -70, -16, -62); ctx.lineTo(0, -50); ctx.lineTo(16, -62); ctx.quadraticCurveTo(40, -70, 30, -38); ctx.closePath();
      p.fillStroke('coral', 6);
      ctx.beginPath(); ctx.moveTo(-36, -36); ctx.lineTo(36, -36); ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 18, 30, 0, Math.PI * 2); p.fillStroke('paper', 5);
      ctx.fillStyle = C.ink; ctx.font = '40px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('복', 0, 20);
      ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(-22, 0); ctx.moveTo(10, -36); ctx.lineTo(22, 0); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    },
    cloud: function (ctx, p) {
      ctx.beginPath();
      ctx.arc(-24, 4, 18, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(-4, -10, 22, Math.PI, Math.PI * 1.9);
      ctx.arc(22, 0, 18, Math.PI * 1.3, Math.PI * 0.5);
      ctx.closePath();
      p.fillStroke('paper', 4);
    },
    flag: function (ctx, p, fill) {
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(0, 54); ctx.closePath(); p.fillStroke(fill, 5);
    },
    cupcake: function (ctx, p) {
      // 컵
      ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(44, 74); ctx.lineTo(-44, 74); ctx.closePath(); p.fillStroke('mint', 6);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
      for (var x = -36; x <= 36; x += 18) { ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x * 0.8, 70); ctx.stroke(); }
      // 크림
      ctx.beginPath();
      ctx.moveTo(-66, 2);
      ctx.bezierCurveTo(-80, -30, -40, -40, -30, -36);
      ctx.bezierCurveTo(-30, -66, 30, -66, 30, -36);
      ctx.bezierCurveTo(40, -40, 80, -30, 66, 2);
      ctx.closePath();
      p.fillStroke('paper', 6);
      ctx.fillStyle = p.col('coral');
      [[-30, -16], [12, -30], [30, -10], [-6, -6]].forEach(function (s, i) {
        ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(i); ctx.fillRect(-7, -3, 14, 6); ctx.restore();
      });
      // 초
      ctx.beginPath(); ctx.rect(-8, -100, 16, 50); p.fillStroke('coral', 5);
      ctx.strokeStyle = C.paper; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-6, -88); ctx.lineTo(6, -94); ctx.moveTo(-6, -72); ctx.lineTo(6, -78); ctx.stroke();
      // 불꽃
      ctx.beginPath(); ctx.moveTo(0, -134); ctx.bezierCurveTo(16, -116, 12, -102, 0, -102); ctx.bezierCurveTo(-12, -102, -16, -116, 0, -134);
      p.fillStroke('coral', 5);
      ctx.beginPath(); ctx.ellipse(0, -110, 4, 7, 0, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill();
    },
    star: function (ctx, p, fill) {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 ? 12 : 28, a = -Math.PI / 2 + i * Math.PI / 5;
        if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      p.fillStroke(fill || 'mint', 4);
    },
    confetti: function (ctx, p, kind, fill) {
      ctx.beginPath();
      if (kind === 0) ctx.rect(-14, -7, 28, 14);
      else if (kind === 1) ctx.arc(0, 0, 9, 0, Math.PI * 2);
      else { ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-5, -16, 2, -4); ctx.quadraticCurveTo(8, 8, 16, -2); ctx.lineWidth = 0; }
      if (kind === 2) { ctx.strokeStyle = C.ink; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = p.col(fill); ctx.lineWidth = 5; ctx.stroke(); }
      else p.fillStroke(fill, 4);
    },
    tape: function (ctx, p, w) { // 무지개 마스킹테이프 (0,0 가운데, 가로 w)
      var h = 46;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      for (var x = -w / 2; x < w / 2; x += 10) ctx.lineTo(x + 5, -h / 2 + (x / 10 % 2 ? 3 : -3));
      ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2 - 6, 0); ctx.lineTo(w / 2, h / 2);
      for (var x2 = w / 2; x2 > -w / 2; x2 -= 10) ctx.lineTo(x2 - 5, h / 2 + (x2 / 10 % 2 ? 3 : -3));
      ctx.lineTo(-w / 2, h / 2); ctx.lineTo(-w / 2 + 6, 0); ctx.closePath();
      ctx.save(); ctx.clip();
      var cols = ['coral', 'paper', 'mint', 'ink', 'paper'];
      var sw = 22;
      for (var i = -2, k = 0; i * sw < w + h; i++, k++) {
        ctx.fillStyle = p.col(cols[k % cols.length]);
        ctx.beginPath();
        var x0 = -w / 2 - h + i * sw;
        ctx.moveTo(x0, h / 2 + 4); ctx.lineTo(x0 + sw, h / 2 + 4); ctx.lineTo(x0 + sw + h + 8, -h / 2 - 4); ctx.lineTo(x0 + h + 8, -h / 2 - 4);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();
    },
    gradcap: function (ctx, p) {
      ctx.beginPath(); ctx.moveTo(-48, -4); ctx.lineTo(-48, 34); ctx.quadraticCurveTo(0, 56, 48, 34); ctx.lineTo(48, -4); ctx.closePath(); p.fillStroke('ink', 6);
      ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(90, -14); ctx.lineTo(0, 18); ctx.lineTo(-90, -14); ctx.closePath(); p.fillStroke('ink', 6);
      ctx.strokeStyle = C.paper; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(80, -14); ctx.lineTo(0, 12); ctx.lineTo(-80, -14); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -14, 8, 0, Math.PI * 2); p.fillStroke('coral', 4);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(64, 4); ctx.lineTo(64, 40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(56, 40); ctx.lineTo(72, 40); ctx.lineTo(76, 66); ctx.lineTo(52, 66); ctx.closePath(); p.fillStroke('coral', 4);
    }
  };

  /* ---------- 프레임마다: 위 띠(band), 모서리 큰 그림(corners), 흩뿌림(scatter) ---------- */
  function scatterItems(ctx, L, avoid, p, seed, n, drawOne) {
    var rand = rng(seed);
    var placed = [];
    var tries = 0;
    var regions = [
      { x: 6, y: L.T - 20, w: L.S - 12, h: L.H - L.T - L.F + 40 },
      { x: L.W - L.S + 6, y: L.T - 20, w: L.S - 12, h: L.H - L.T - L.F + 40 },
      { x: L.S, y: 8, w: L.W - 2 * L.S, h: L.T - 20 },
      { x: L.S, y: L.footY + 8, w: L.W - 2 * L.S, h: L.F - 16 }
    ];
    var area = regions.map(function (r) { return r.w * r.h; });
    var total = area.reduce(function (a, b) { return a + b; }, 0);
    while (placed.length < n && tries < n * 60) {
      tries++;
      var pick = rand() * total, ri = 0;
      while (pick > area[ri]) { pick -= area[ri]; ri++; }
      var r = regions[ri];
      var size = 44 + rand() * 24;
      var x = r.x + rand() * r.w, y = r.y + rand() * r.h;
      var box = { x: x - size / 2, y: y - size / 2, w: size, h: size };
      if (box.x < 2 || box.y < 2 || box.x + box.w > L.W - 2 || box.y + box.h > L.H - 2) continue;
      if (avoid.some(function (a) { return hit(a, box); })) continue;
      if (placed.some(function (q) { return Math.hypot(q.x - x, q.y - y) < size + q.size * 0.6; })) continue;
      placed.push({ x: x, y: y, size: size });
      begin(ctx, x, y, rand() * Math.PI * 2, size / 60);
      drawOne(ctx, p, placed.length - 1, rand);
      ctx.restore();
    }
  }

  // 위 띠 가로 범위 (모서리를 쓰고 있으면 피해요)
  function bandSpan(L, used) {
    var x0 = 16, x1 = L.W - 16;
    if (used.TL) x0 = used.TL.x + used.TL.w + 16;
    if (used.TR) x1 = used.TR.x - 16;
    return [x0, x1];
  }

  var FRAMES = {
    spring: {
      corners: ['TL', 'BR'],
      corner: function (ctx, p, s, which, k) {
        // 가지는 모서리에서 안쪽으로 자라게 방향을 맞춰요
        var flipX = which.charAt(1) === 'R', flipY = which.charAt(0) === 'B';
        ctx.save();
        ctx.translate(flipX ? s.x + s.w : s.x, flipY ? s.y + s.h : s.y);
        ctx.scale((flipX ? -1 : 1) * s.w / 190, (flipY ? -1 : 1) * s.h / 170);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ART.branch(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        var y = L.T / 2;
        ctx.strokeStyle = p.line; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y);
        for (var x = x0; x < x1; x += 160) ctx.quadraticCurveTo(x + 80, y + (x / 160 % 2 ? 30 : -30), Math.min(x + 160, x1), y);
        ctx.stroke();
        var n = Math.max(2, Math.floor((x1 - x0) / 220));
        for (var i = 0; i < n; i++) {
          var bx = x0 + (i + 0.5) * (x1 - x0) / n;
          begin(ctx, bx, y + (i % 2 ? 10 : -8), i, 0.55); ART.blossom(ctx, p); ctx.restore();
        }
      },
      scatter: 26,
      item: function (ctx, p) { ART.petal(ctx, p); }
    },
    summer: {
      corners: ['BL', 'BR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2, k ? 0 : -0.25, s.w / 200);
        if (k === 0) ART.watermelon(ctx, p); else ART.sun(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        ctx.lineJoin = 'round';
        ART.wave(ctx, p, x0, x1, L.T * 0.42, 22, 'mint');
        ART.wave(ctx, p, x0, x1, L.T * 0.66, 18, 'paper');
      },
      scatter: 18,
      item: function (ctx, p) { ART.drop(ctx, p); }
    },
    autumn: {
      corners: ['BL', 'BR', 'TL', 'TR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2, 0, s.w / 200);
        if (k % 2 === 0) {
          begin(ctx, -16, -10, -0.4, 1.6); ART.maple(ctx, p, 'coral'); ctx.restore();
          begin(ctx, 50, 50, 0.3, 0.9); ART.acorn(ctx, p); ctx.restore();
        } else {
          begin(ctx, 16, -10, 0.4, 1.6); ART.maple(ctx, p, 'mint'); ctx.restore();
          begin(ctx, -52, 50, -0.3, 0.9); ART.acorn(ctx, p); ctx.restore();
        }
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        var n = Math.max(3, Math.floor((x1 - x0) / 150));
        for (var i = 0; i < n; i++) {
          var x = x0 + (i + 0.5) * (x1 - x0) / n, y = L.T / 2 + (i % 2 ? 14 : -14);
          begin(ctx, x, y, (i % 3 - 1) * 0.4, 0.9);
          if (i % 3 === 2) ART.acorn(ctx, p); else ART.maple(ctx, p, i % 3 ? 'mint' : 'coral');
          ctx.restore();
        }
      },
      scatter: 30,
      item: function (ctx, p, i) { if (i % 3 === 2) ART.acorn(ctx, p); else ART.maple(ctx, p, i % 2 ? 'mint' : 'coral'); }
    },
    winter: {
      corners: ['TL', 'TR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2 + 10, k ? 0.15 : -0.15, s.w / 190);
        if (k === 0) ART.beanie(ctx, p); else { ctx.scale(1.6, 1.6); ART.snowflake(ctx, p); }
        ctx.restore();
      },
      under: function (ctx, p, L) { // 아래쪽 눈 쌓인 땅
        var y = L.H - 62;
        ctx.beginPath();
        ctx.moveTo(0, L.H);
        ctx.lineTo(0, y + 20);
        for (var x = 0; x < L.W; x += 240) ctx.bezierCurveTo(x + 60, y - 22, x + 180, y - 22, x + 240, y + 12);
        ctx.lineTo(L.W, L.H);
        ctx.closePath();
        p.fillStroke('paper', 7);
        ctx.fillStyle = C.ink; ctx.globalAlpha = 0.25;
        for (var d = 40; d < L.W; d += 90) { ctx.beginPath(); ctx.arc(d, L.H - 26 + (d % 3) * 6, 5, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      },
      band: function (ctx, p, L, x0, x1) {
        var n = Math.max(3, Math.floor((x1 - x0) / 200));
        for (var i = 0; i < n; i++) {
          begin(ctx, x0 + (i + 0.5) * (x1 - x0) / n, L.T / 2 + (i % 2 ? 18 : -18), i * 0.3, i % 2 ? 1.2 : 1.6);
          ART.snowflake(ctx, p); ctx.restore();
        }
      },
      scatter: 26,
      item: function (ctx, p) { ART.snowflake(ctx, p); }
    },
    christmas: {
      corners: ['BL', 'BR', 'TL', 'TR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2 + 30, k % 2 ? 0.3 : -0.3, s.w / 160);
        ART.holly(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        var y = L.T * 0.42;
        ctx.beginPath(); ctx.rect(x0, y - 38, x1 - x0, 76); p.fillStroke('coral', 7);
        ctx.strokeStyle = C.paper; ctx.lineWidth = 5; ctx.setLineDash([20, 14]);
        ctx.beginPath(); ctx.moveTo(x0 + 10, y - 22); ctx.lineTo(x1 - 10, y - 22); ctx.moveTo(x0 + 10, y + 22); ctx.lineTo(x1 - 10, y + 22); ctx.stroke();
        ctx.setLineDash([]);
        begin(ctx, (x0 + x1) / 2, y, 0, 1.9); ART.bow(ctx, p); ctx.restore();
      },
      scatter: 16,
      item: function (ctx, p, i) {
        if (i % 2) { ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); p.fillStroke('coral', 4); }
        else { ctx.scale(0.5, 0.5); ART.holly(ctx, p); }
      }
    },
    newyear: {
      corners: ['BL', 'BR', 'TL'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2, k === 1 ? 0.2 : -0.15, s.w / 210);
        if (k === 1) ART.kite(ctx, p); else ART.pouch(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        var cx = (x0 + x1) / 2, hy = L.T * 0.82;
        // 해돋이: 지평선 위로 반쯤 뜬 해와 퍼지는 선
        ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (var i = 0; i < 9; i++) {
          var a = Math.PI + (i + 0.5) * Math.PI / 9;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 100, hy + Math.sin(a) * 100); ctx.lineTo(cx + Math.cos(a) * 160, hy + Math.sin(a) * 160); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(cx, hy, 84, Math.PI, 0); ctx.closePath(); p.fillStroke('coral', 7);
        ctx.beginPath(); ctx.moveTo(x0, hy); ctx.lineTo(x1, hy); ctx.lineWidth = 8; ctx.stroke();
        ctx.lineWidth = 5;
        [[0.62, 24], [0.75, 44]].forEach(function (q) {
          ctx.beginPath(); ctx.moveTo(x0 + 20, hy + q[1] * 0.4); ctx.lineTo(cx - 140, hy + q[1] * 0.4); ctx.moveTo(cx + 140, hy + q[1] * 0.4); ctx.lineTo(x1 - 20, hy + q[1] * 0.4); ctx.stroke();
        });
        var span = (x1 - x0) / 2 - 200;
        if (span > 120) {
          begin(ctx, x0 + span / 2 + 20, L.T * 0.35, 0, 1.4); ART.cloud(ctx, p); ctx.restore();
          begin(ctx, x1 - span / 2 - 20, L.T * 0.3, 0, 1.2); ART.cloud(ctx, p); ctx.restore();
        }
      },
      scatter: 10,
      item: function (ctx, p) { ART.cloud(ctx, p); }
    },
    birthday: {
      corners: ['BL', 'BR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2 + 40, k ? 0.08 : -0.08, s.w / 230);
        ART.cupcake(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        var y0 = 34, sag = 60;
        function yAt(t) { return y0 + Math.sin(t * Math.PI) * sag; }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 6;
        ctx.beginPath();
        for (var t = 0; t <= 1.0001; t += 0.02) { var x = x0 + t * (x1 - x0); if (t) ctx.lineTo(x, yAt(t)); else ctx.moveTo(x, yAt(t)); }
        ctx.stroke();
        var n = Math.max(4, Math.floor((x1 - x0) / 100));
        var fills = ['coral', 'mint', 'paper', 'ink'];
        for (var i = 0; i < n; i++) {
          var tt = (i + 0.5) / n;
          var fx = x0 + tt * (x1 - x0);
          var slope = Math.cos(tt * Math.PI) * sag * Math.PI / (x1 - x0);
          begin(ctx, fx, yAt(tt), Math.atan(slope), 1.3); ART.flag(ctx, p, fills[i % 4]); ctx.restore();
        }
      },
      scatter: 18,
      item: function (ctx, p, i) { ART.star(ctx, p, i % 2 ? 'coral' : 'mint'); }
    },
    graduation: {
      corners: ['BL', 'BR'],
      corner: function (ctx, p, s, which, k) {
        begin(ctx, s.x + s.w / 2, s.y + s.h / 2 + 10, k ? 0.2 : -0.2, s.w / 200);
        ART.gradcap(ctx, p);
        ctx.restore();
      },
      band: function (ctx, p, L, x0, x1) {
        // 위쪽 사진 모서리에 붙인 무지개 마스킹테이프
        L.cells.forEach(function (c, i) {
          if (c.y !== L.T) return;
          begin(ctx, c.x + 40, c.y + 8, -0.6, 1); ART.tape(ctx, p, 170); ctx.restore();
          begin(ctx, c.x + c.w - 40, c.y + 8, 0.6, 1); ART.tape(ctx, p, 170); ctx.restore();
        });
        var n = Math.max(4, Math.floor((x1 - x0) / 110));
        var r = rng('grad-band');
        for (var i = 0; i < n; i++) {
          begin(ctx, x0 + (i + 0.5) * (x1 - x0) / n, 40 + r() * (L.T - 120), r() * 6, 1.3);
          ART.confetti(ctx, p, i % 3, ['coral', 'mint', 'ink', 'paper'][i % 4]); ctx.restore();
        }
      },
      scatter: 36,
      item: function (ctx, p, i) { ART.confetti(ctx, p, i % 3, ['coral', 'mint', 'ink', 'paper'][i % 4]); }
    }
  };

  /* ---------- 날짜와 글씨 ---------- */
  function dateText(d) {
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }

  function fitText(ctx, text, maxW, size, family, weight) {
    var s = size;
    do {
      ctx.font = (weight ? weight + ' ' : '') + s + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      s -= 2;
    } while (s > 18);
    return s;
  }

  function drawFooter(ctx, p, L, s, d, x0, x1) {
    var lines = [];
    var name = (s.className || '').trim() || '우리반';
    var msg = (s.message || '').trim();
    if (s.showName) lines.push({ t: name, size: 96, fam: "Jua, 'PhotoStudioSans', sans-serif", w: '' });
    if (s.showMessage && msg) lines.push({ t: msg, size: 50, fam: "PhotoStudioSans, sans-serif", w: '700' });
    if (s.showDate) lines.push({ t: dateText(d), size: 40, fam: "PhotoStudioSans, sans-serif", w: '400' });
    if (!lines.length) return;
    var maxW = x1 - x0;
    lines.forEach(function (ln) { ln.size = fitText(ctx, ln.t, maxW, ln.size, ln.fam, ln.w); });
    var gap = 14;
    var total = lines.reduce(function (a, ln) { return a + ln.size; }, 0) + gap * (lines.length - 1);
    var y = L.footY + (L.F - total) / 2 - (s._groundLift || 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = p.text;
    lines.forEach(function (ln) {
      ctx.font = (ln.w ? ln.w + ' ' : '') + ln.size + 'px ' + ln.fam;
      ctx.fillText(ln.t, (x0 + x1) / 2, y);
      y += ln.size + gap;
    });
  }

  /* ---------- 그리기 ---------- */
  var artCache = {};
  function loadImg(src) {
    if (artCache[src]) return artCache[src];
    artCache[src] = new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
    return artCache[src];
  }

  function prepare(settings) {
    var arts = settings.showArt ? settings.classArt : [];
    var fonts = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load('96px Jua'), document.fonts.load('700 50px PhotoStudioSans'), document.fonts.load('400 40px PhotoStudioSans')]).catch(function () {})
      : Promise.resolve();
    return Promise.all([fonts, Promise.all(arts.map(function (a) { return loadImg(a.data); }))]).then(function (r) { return r[1].filter(Boolean); });
  }

  /** 프레임과 컷을 그려요. images = 이미 불러온 우리 반 그림 */
  function draw(ctx, o, images) {
    var L = o.layout || layout(o.cuts.length || o.count);
    var s = o.settings;
    var f = FRAMES[o.frameId] || FRAMES.spring;
    var p = painter(ctx, s.accent);
    var d = o.date || new Date();

    ctx.save();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, L.W, L.H);

    // 모서리 자리 나누기: 우리 반 그림 먼저
    var used = {}, artRects = [];
    var free = L.order.slice();
    (images || []).forEach(function (im) {
      var key = free.shift();
      if (!key) return;
      var slot = L.slots[key];
      var sc = Math.min((slot.w - 24) / im.width, (slot.h - 24) / im.height);
      var w = im.width * sc, h = im.height * sc;
      var r = { x: slot.x + (slot.w - w) / 2, y: slot.y + (slot.h - h) / 2, w: w, h: h, key: key, img: im };
      used[key] = r;
      artRects.push(r);
    });
    var cornerKeys = [];
    f.corners.forEach(function (want) {
      var key = !used[want] ? want : free.filter(function (k) { return !used[k] && k.length === 2; })[0];
      if (!key || used[key]) return;
      used[key] = L.slots[key];
      free = free.filter(function (k) { return k !== key; });
      cornerKeys.push(key);
    });

    if (f.under) f.under(ctx, p, L);

    // 컷 (또는 빈 자리)
    L.cells.forEach(function (c, i) {
      var cut = o.cuts[i];
      ctx.fillStyle = C.ink;
      ctx.fillRect(c.x - 7, c.y - 7, c.w + 14, c.h + 14);
      if (cut) ctx.drawImage(cut, c.x, c.y, c.w, c.h);
      else {
        ctx.fillStyle = C.paper; ctx.fillRect(c.x, c.y, c.w, c.h);
        if (o.placeholder) o.placeholder(ctx, c, i);
      }
      if (s.accent === 'ink') { ctx.strokeStyle = C.paper; ctx.lineWidth = 4; ctx.strokeRect(c.x - 9, c.y - 9, c.w + 18, c.h + 18); }
    });

    // 위 띠
    var span = bandSpan(L, used);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    f.band(ctx, p, L, span[0], span[1]);
    ctx.restore();

    // 글씨 자리: 아래쪽 모서리를 쓴 만큼 안쪽으로
    var tx0 = L.S, tx1 = L.W - L.S;
    ['BL', 'BL2'].forEach(function (k) { if (used[k]) tx0 = Math.max(tx0, used[k].x + used[k].w + 20); });
    ['BR', 'BR2'].forEach(function (k) { if (used[k]) tx1 = Math.min(tx1, used[k].x - 20); });
    var textBox = { x: tx0, y: L.footY + 10, w: tx1 - tx0, h: L.F - 20 };

    // 흩뿌림: 사진·모서리·글씨를 피해요
    var avoid = L.cells.map(function (c) { return { x: c.x - 14, y: c.y - 14, w: c.w + 28, h: c.h + 28 }; })
      .concat(Object.keys(used).map(function (k) { var u = used[k]; return { x: u.x - 18, y: u.y - 18, w: u.w + 36, h: u.h + 36 }; }))
      .concat([textBox]);
    if (f.band) avoid.push({ x: span[0], y: 0, w: span[1] - span[0], h: L.T - 30 });
    scatterItems(ctx, L, avoid, p, o.frameId + L.cells.length, Math.round(f.scatter * L.W / 1816), f.item);

    cornerKeys.forEach(function (key, k) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      f.corner(ctx, p, L.slots[key], key, k);
      ctx.restore();
    });

    artRects.forEach(function (r) {
      // 크림이 아닌 바탕에서는 크림 받침을 깔아 그림이 묻히지 않게 해요
      if (s.accent !== 'paper') {
        var pad = 12, rr = 22, bx = r.x - pad, by = r.y - pad, bw = r.w + pad * 2, bh = r.h + pad * 2;
        ctx.beginPath();
        ctx.moveTo(bx + rr, by); ctx.arcTo(bx + bw, by, bx + bw, by + bh, rr); ctx.arcTo(bx + bw, by + bh, bx, by + bh, rr);
        ctx.arcTo(bx, by + bh, bx, by, rr); ctx.arcTo(bx, by, bx + bw, by, rr); ctx.closePath();
        ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke();
      }
      ctx.drawImage(r.img, r.x, r.y, r.w, r.h);
    });

    drawFooter(ctx, p, L, Object.assign({}, s, { _groundLift: o.frameId === 'winter' ? 40 : 0 }), d, textBox.x, textBox.x + textBox.w);
    ctx.restore();
    return { layout: L, artRects: artRects.map(function (r) { return { x: r.x, y: r.y, w: r.w, h: r.h, key: r.key }; }), textBox: textBox };
  }

  function compose(o) {
    var L = layout(o.count || o.cuts.length);
    return prepare(o.settings).then(function (images) {
      var sc = o.scale || 1;
      var cv = document.createElement('canvas');
      cv.width = Math.round(L.W * sc); cv.height = Math.round(L.H * sc);
      var ctx = cv.getContext('2d');
      ctx.scale(sc, sc);
      var meta = draw(ctx, Object.assign({}, o, { layout: L }), images);
      return { canvas: cv, layout: L, artRects: meta.artRects, textBox: meta.textBox };
    });
  }

  window.Frames = {
    list: LIST,
    recommend: recommend,
    layout: layout,
    compose: compose,
    prepare: prepare,
    draw: draw,
    name: function (id) { var f = LIST.filter(function (x) { return x.id === id; })[0]; return f ? f.name : ''; },
    COLORS: C,
    ART: ART
  };
})();
