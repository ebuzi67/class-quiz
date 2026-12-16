/* 우리반 찰칵 사진관 — 스티커·얼굴 가리기 캐릭터·말풍선 그림
   모두 캔버스 코드로 직접 그려요. 그림 하나는 가운데가 (0,0), 크기 약 100×100 안에 들어가요.
   Stickers.list        [{ id, name, draw(ctx) }]  스티커 24개
   Stickers.chars       [{ id, name, draw(ctx) }]  얼굴 가리기 캐릭터 6개
   Stickers.bubble(ctx, text, measureOnly) → { w, h }  말풍선 (가운데 기준) */
(function () {
  'use strict';

  var C = { ink: '#26344F', paper: '#FFF8EE', coral: '#FF6B5B', mint: '#5DBFA8' };
  var p = {
    line: C.ink,
    col: function (n) { return C[n]; },
    fillStroke: null
  };
  var ctxRef = null;
  p.fillStroke = function (fill, lw) {
    if (fill) { ctxRef.fillStyle = C[fill] || fill; ctxRef.fill(); }
    ctxRef.lineWidth = lw || 5;
    ctxRef.strokeStyle = C.ink;
    ctxRef.stroke();
  };
  function use(ctx) { ctxRef = ctx; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; return p; }
  function fs(ctx, fill, lw) { use(ctx); p.fillStroke(fill, lw); }

  // frames.js 그림을 100 상자에 맞게 줄여 다시 써요
  function fromArt(name, scale, dy, extra) {
    return function (ctx) {
      use(ctx);
      ctx.save();
      ctx.translate(0, dy || 0);
      ctx.scale(scale, scale);
      Frames.ART[name](ctx, p, extra);
      ctx.restore();
    };
  }

  function starPath(ctx, n, r1, r2, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 ? r2 : r1, a = (rot || -Math.PI / 2) + i * Math.PI / n;
      if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function heartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, 38 * s);
    ctx.bezierCurveTo(-60 * s, 0, -44 * s, -44 * s, 0, -20 * s);
    ctx.bezierCurveTo(44 * s, -44 * s, 60 * s, 0, 0, 38 * s);
    ctx.closePath();
  }
  function badge(text, fill) {
    return function (ctx) {
      starPath(ctx, 12, 48, 40, 0); fs(ctx, fill, 5);
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); fs(ctx, 'paper', 4);
      ctx.fillStyle = C.ink; ctx.font = (text.length > 1 ? 26 : 34) + 'px Jua, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2);
    };
  }

  var LIST = [
    { id: 'star', name: '별', draw: function (ctx) { starPath(ctx, 5, 48, 21); fs(ctx, 'coral', 6); ctx.fillStyle = C.paper; ctx.beginPath(); ctx.ellipse(-10, -12, 5, 9, 0.6, 0, 7); ctx.fill(); } },
    { id: 'heart', name: '하트', draw: function (ctx) { heartPath(ctx, 1.15); fs(ctx, 'coral', 6); ctx.fillStyle = C.paper; ctx.beginPath(); ctx.ellipse(-22, -14, 6, 10, 0.7, 0, 7); ctx.fill(); } },
    { id: 'snow', name: '눈송이', draw: fromArt('snowflake', 1.05) },
    { id: 'crown', name: '왕관', draw: function (ctx) {
      ctx.beginPath(); ctx.moveTo(-46, 30); ctx.lineTo(-48, -24); ctx.lineTo(-24, 0); ctx.lineTo(0, -36); ctx.lineTo(24, 0); ctx.lineTo(48, -24); ctx.lineTo(46, 30); ctx.closePath(); fs(ctx, 'coral', 6);
      ctx.beginPath(); ctx.rect(-46, 22, 92, 16); fs(ctx, 'mint', 5);
      [[-48, -28], [0, -40], [48, -28]].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 7); fs(ctx, 'paper', 4); });
    } },
    { id: 'note', name: '음표', draw: function (ctx) {
      ctx.beginPath(); ctx.ellipse(-22, 30, 17, 13, -0.4, 0, 7); fs(ctx, 'ink', 5);
      ctx.beginPath(); ctx.ellipse(26, 18, 17, 13, -0.4, 0, 7); fs(ctx, 'ink', 5);
      use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-8, 26); ctx.lineTo(-8, -38); ctx.lineTo(40, -48); ctx.lineTo(40, 14); ctx.stroke();
      ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-8, -32); ctx.lineTo(40, -42); ctx.stroke();
    } },
    { id: 'sun', name: '해', draw: fromArt('sun', 0.6) },
    { id: 'cloud', name: '구름', draw: fromArt('cloud', 1.5) },
    { id: 'rainbow', name: '무지개', draw: function (ctx) {
      ['coral', 'paper', 'mint', 'ink'].forEach(function (c, i) {
        var r = 46 - i * 9;
        ctx.beginPath(); ctx.arc(0, 22, r, Math.PI, 0); ctx.arc(0, 22, r - 9, 0, Math.PI, true); ctx.closePath(); fs(ctx, c, 3);
      });
      Frames.ART.cloud(ctx, use(ctx));
    } },
    { id: 'blossom', name: '벚꽃', draw: fromArt('blossom', 0.95) },
    { id: 'maple', name: '단풍잎', draw: fromArt('maple', 0.95) },
    { id: 'acorn', name: '도토리', draw: fromArt('acorn', 1.2, 4) },
    { id: 'melon', name: '수박', draw: fromArt('watermelon', 0.52, 6) },
    { id: 'holly', name: '호랑가시', draw: fromArt('holly', 0.62, 22) },
    { id: 'bow', name: '리본', draw: fromArt('bow', 0.8, -8) },
    { id: 'gift', name: '선물', draw: function (ctx) {
      ctx.beginPath(); ctx.rect(-38, -12, 76, 54); fs(ctx, 'mint', 6);
      ctx.beginPath(); ctx.rect(-44, -26, 88, 18); fs(ctx, 'mint', 6);
      ctx.beginPath(); ctx.rect(-8, -26, 16, 68); fs(ctx, 'coral', 5);
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(-30, -56, -40, -28, 0, -26); fs(ctx, 'coral', 5);
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(30, -56, 40, -28, 0, -26); fs(ctx, 'coral', 5);
    } },
    { id: 'cupcake', name: '컵케이크', draw: fromArt('cupcake', 0.5, 22) },
    { id: 'cap', name: '졸업모', draw: fromArt('gradcap', 0.5, 6) },
    { id: 'pouch', name: '복주머니', draw: fromArt('pouch', 0.68, -2) },
    { id: 'sparkle', name: '반짝', draw: function (ctx) {
      starPath(ctx, 4, 46, 12); fs(ctx, 'mint', 5);
      ctx.save(); ctx.translate(30, -30); ctx.scale(0.4, 0.4); starPath(ctx, 4, 46, 12); fs(ctx, 'coral', 10); ctx.restore();
    } },
    { id: 'bolt', name: '번개', draw: function (ctx) {
      ctx.beginPath(); ctx.moveTo(10, -48); ctx.lineTo(-30, 6); ctx.lineTo(-2, 6); ctx.lineTo(-12, 48); ctx.lineTo(30, -10); ctx.lineTo(2, -10); ctx.closePath(); fs(ctx, 'coral', 6);
    } },
    { id: 'tulip', name: '튤립', draw: function (ctx) {
      use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 40); ctx.quadraticCurveTo(-34, 30, -30, 6); ctx.quadraticCurveTo(-6, 16, 0, 40); fs(ctx, 'mint', 5);
      ctx.beginPath(); ctx.moveTo(-26, -40); ctx.lineTo(-12, -24); ctx.lineTo(0, -44); ctx.lineTo(12, -24); ctx.lineTo(26, -40); ctx.quadraticCurveTo(30, 0, 0, 0); ctx.quadraticCurveTo(-30, 0, -26, -40); fs(ctx, 'coral', 5);
    } },
    { id: 'moon', name: '달', draw: function (ctx) {
      ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI * 0.35, Math.PI * 1.65); ctx.arc(22, -6, 34, Math.PI * 1.5, Math.PI * 0.55, true); ctx.closePath(); fs(ctx, 'mint', 6);
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-16, -4, 4, 0, 7); ctx.fill();
      use(ctx); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-14, 10, 8, 0.2, 2.6); ctx.stroke();
    } },
    { id: 'best', name: '최고', draw: badge('최고', 'coral') },
    { id: 'wow', name: '짱', draw: badge('짱', 'mint') },
    { id: 'clover', name: '네잎클로버', draw: function (ctx) {
      for (var k = 0; k < 4; k++) { ctx.save(); ctx.rotate(k * Math.PI / 2); ctx.translate(0, -22); ctx.rotate(Math.PI); heartPath(ctx, 0.6); fs(ctx, 'mint', 5); ctx.restore(); }
      use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, 30, 26, 46); ctx.stroke();
    } }
  ];

  /* ---------- 얼굴 가리기 캐릭터 6명 (동그란 얼굴 + 모자·소품) ---------- */
  function face(ctx, fill, opt) {
    opt = opt || {};
    ctx.beginPath(); ctx.arc(0, 8, 40, 0, Math.PI * 2); fs(ctx, fill, 6);
    var inkFace = fill === 'ink';
    ctx.fillStyle = inkFace ? C.paper : C.ink;
    if (!opt.noEyes) {
      ctx.beginPath(); ctx.arc(-14, 4, 5, 0, 7); ctx.arc(14, 4, 5, 0, 7); ctx.fill();
    }
    ctx.fillStyle = fill === 'coral' ? C.paper : C.coral;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(-24, 16, 6, 0, 7); ctx.arc(24, 16, 6, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    use(ctx); ctx.strokeStyle = inkFace ? C.paper : C.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 14, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  var CHARS = [
    { id: 'bear', name: '곰돌이', draw: function (ctx) {
      [-30, 30].forEach(function (x) { ctx.beginPath(); ctx.arc(x, -26, 15, 0, 7); fs(ctx, 'coral', 6); ctx.beginPath(); ctx.arc(x, -26, 7, 0, 7); fs(ctx, 'paper', 3); });
      face(ctx, 'coral');
      ctx.beginPath(); ctx.ellipse(0, 18, 14, 10, 0, 0, 7); fs(ctx, 'paper', 4);
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.ellipse(0, 13, 5, 4, 0, 0, 7); ctx.fill();
    } },
    { id: 'cat', name: '고양이', draw: function (ctx) {
      [[-1], [1]].forEach(function (q) { var s = q[0]; ctx.beginPath(); ctx.moveTo(s * 36, -12); ctx.lineTo(s * 30, -48); ctx.lineTo(s * 8, -30); ctx.closePath(); fs(ctx, 'mint', 6); });
      face(ctx, 'mint');
      use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.moveTo(s * 20, 12); ctx.lineTo(s * 48, 6); ctx.moveTo(s * 20, 18); ctx.lineTo(s * 48, 22); ctx.stroke(); });
    } },
    { id: 'king', name: '왕관 친구', draw: function (ctx) {
      face(ctx, 'paper');
      ctx.save(); ctx.translate(0, -36); ctx.scale(0.55, 0.55);
      ctx.beginPath(); ctx.moveTo(-46, 30); ctx.lineTo(-48, -24); ctx.lineTo(-24, 0); ctx.lineTo(0, -36); ctx.lineTo(24, 0); ctx.lineTo(48, -24); ctx.lineTo(46, 30); ctx.closePath(); fs(ctx, 'coral', 9);
      ctx.restore();
    } },
    { id: 'wizard', name: '마법사', draw: function (ctx) {
      face(ctx, 'paper');
      ctx.beginPath(); ctx.moveTo(-44, -22); ctx.quadraticCurveTo(0, -12, 44, -22); ctx.lineTo(30, -26); ctx.quadraticCurveTo(14, -50, 26, -62); ctx.quadraticCurveTo(-4, -56, -30, -26); ctx.closePath(); fs(ctx, 'ink', 6);
      ctx.save(); ctx.translate(2, -38); ctx.scale(0.22, 0.22); starPath(ctx, 5, 48, 21); fs(ctx, 'mint', 14); ctx.restore();
    } },
    { id: 'cool', name: '선글라스', draw: function (ctx) {
      face(ctx, 'mint', { noEyes: true });
      ctx.beginPath(); ctx.moveTo(-42, -14); ctx.quadraticCurveTo(-40, -48, 0, -48); ctx.quadraticCurveTo(40, -48, 42, -14); ctx.closePath(); fs(ctx, 'coral', 6);
      ctx.beginPath(); ctx.moveTo(20, -16); ctx.lineTo(58, -14); ctx.lineTo(56, -6); ctx.lineTo(18, -8); ctx.closePath(); fs(ctx, 'coral', 5);
      [-15, 15].forEach(function (x) { ctx.beginPath(); ctx.ellipse(x, 2, 13, 9, 0, 0, 7); fs(ctx, 'ink', 4); });
      use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke();
    } },
    { id: 'bunny', name: '토끼', draw: function (ctx) {
      [-16, 16].forEach(function (x, i) { ctx.save(); ctx.translate(x, -36); ctx.rotate(i ? 0.2 : -0.2); ctx.beginPath(); ctx.ellipse(0, -14, 10, 26, 0, 0, 7); fs(ctx, 'paper', 6); ctx.beginPath(); ctx.ellipse(0, -12, 4, 16, 0, 0, 7); fs(ctx, 'coral', 3); ctx.restore(); });
      ctx.beginPath(); ctx.moveTo(-36, -22); ctx.quadraticCurveTo(0, -42, 36, -22); use(ctx); ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = C.mint; ctx.lineWidth = 4; ctx.stroke();
      face(ctx, 'ink');
    } }
  ];

  /* ---------- 말풍선 ---------- */
  function bubble(ctx, text, measureOnly) {
    var t = (text || '').slice(0, 20);
    ctx.save();
    ctx.font = '30px Jua, sans-serif';
    var tw = Math.max(40, ctx.measureText(t).width);
    var w = tw + 44, h = 64;
    if (!measureOnly) {
      use(ctx);
      var x = -w / 2, y = -h / 2 - 8, r = 26;
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(-w * 0.1, y + h); ctx.lineTo(-w * 0.26, y + h + 22); ctx.lineTo(-w * 0.28, y + h);
      ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath();
      fs(ctx, 'paper', 5);
      ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t, 0, y + h / 2 + 2);
    }
    ctx.restore();
    return { w: w, h: h + 30 };
  }

  window.Stickers = { list: LIST, chars: CHARS, bubble: bubble, starPath: starPath };
})();
