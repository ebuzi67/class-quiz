/* 우리반 찰칵 사진관 — 모둠 단체사진
   고르기(모양·모둠 수·인원) → 모둠마다 찍기(완성 그림은 숨겨요) → 다 찍으면 짠! 한꺼번에 공개 → 저장('단체')
   모양 네 가지
     house  우리 반 창문 집: 모둠마다 창문 하나, 공개할 때 창문에 하나씩 불이 켜져요
     pieces 조각 그림: 나무·하트·별·반 숫자를 모둠 수만큼 나눠 조각마다 사진, 공개할 때 조각이 날아와 맞춰져요
     film   필름 띠: 필름 칸마다 모둠 사진, 아래에 모둠 한마디
     whole  반 전체 한 장: 넓은 자리 표시, 10초 타이머
   완성 그림은 가로 2400px (1920px 이상) PNG예요. 사진은 메모리에만 두고, 저장은 Saver로 선생님 폴더에만 해요. */
(function () {
  'use strict';

  var C = { ink: '#26344F', paper: '#FFF8EE', coral: '#FF6B5B', mint: '#5DBFA8' };
  var W = 2400;              // 완성 그림 가로
  var FOOT = 300;            // 아래 글씨 자리
  var SHOT = { w: 1200, h: 900 }, SHOT_WHOLE = { w: 1600, h: 1200 };
  var TIMER = 5, TIMER_WHOLE = 10;
  var TITLE = "Jua, 'PhotoStudioSans', sans-serif";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  function snd() { return window.Booth && Booth.sound; }

  /* ---------- 서는 자리 (사진 가로·세로에 대한 비율) ---------- */
  function spots(n) {
    if (n <= 4) {
      var r = n <= 2 ? 0.13 : n === 3 ? 0.12 : 0.105;
      var span = n === 1 ? 0 : Math.min(0.66, (n - 1) * 0.22);
      var out = [];
      for (var i = 0; i < n; i++) out.push({ x: n === 1 ? 0.5 : 0.5 - span / 2 + i * span / (n - 1), y: 0.4, r: r });
      return out;
    }
    if (n === 5) {
      return [{ x: 0.26, y: 0.33 }, { x: 0.5, y: 0.33 }, { x: 0.74, y: 0.33 }, { x: 0.37, y: 0.57 }, { x: 0.63, y: 0.57 }]
        .map(function (p) { p.r = 0.095; return p; });
    }
    return [{ x: 0.25, y: 0.32 }, { x: 0.5, y: 0.32 }, { x: 0.75, y: 0.32 }, { x: 0.25, y: 0.57 }, { x: 0.5, y: 0.57 }, { x: 0.75, y: 0.57 }]
      .map(function (p) { p.r = 0.09; return p; });
  }

  /* ---------- 반 숫자: '3학년 2반' → '2' ---------- */
  function classNumber(name) {
    name = name || '';
    var m = /(\d+)\s*반/.exec(name) || /(\d+)(?!.*\d)/.exec(name);
    return m ? m[1].slice(-2) : '1';
  }

  /* ---------- 글씨 ---------- */
  function dateText(d) { return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function fit(ctx, text, maxW, size, fam, weight) {
    var s = size;
    do {
      ctx.font = (weight ? weight + ' ' : '') + s + 'px ' + fam;
      if (ctx.measureText(text).width <= maxW) break;
      s -= 2;
    } while (s > 16);
    return s;
  }
  function footer(ctx, y0, settings, date) {
    var lines = [];
    var name = (settings.className || '').trim() || '우리반';
    var msg = (settings.message || '').trim();
    if (settings.showName) lines.push({ t: name, size: 112, fam: TITLE, w: '' });
    if (settings.showMessage && msg) lines.push({ t: msg, size: 54, fam: 'PhotoStudioSans, sans-serif', w: '700' });
    if (settings.showDate) lines.push({ t: dateText(date), size: 42, fam: 'PhotoStudioSans, sans-serif', w: '400' });
    if (!lines.length) return;
    lines.forEach(function (ln) { ln.size = fit(ctx, ln.t, W - 300, ln.size, ln.fam, ln.w); });
    var gap = 14;
    var total = lines.reduce(function (a, ln) { return a + ln.size; }, 0) + gap * (lines.length - 1);
    var y = y0 + (FOOT - total) / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.ink;
    lines.forEach(function (ln) {
      ctx.font = (ln.w ? ln.w + ' ' : '') + ln.size + 'px ' + ln.fam;
      ctx.fillText(ln.t, W / 2, y);
      y += ln.size + gap;
    });
  }
  function label(ctx, text, cx, cy, size, maxW, color) {
    var s = fit(ctx, text, maxW, size, TITLE, '');
    ctx.font = s + 'px ' + TITLE;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || C.ink;
    ctx.fillText(text, cx, cy);
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function line(ctx, lw) { ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function star(ctx, cx, cy, r1, r2, n) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n;
      ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  /* ---------- 사진(또는 미리 보기 자리)을 칸에 꽉 채워 그려요 ---------- */
  function cover(ctx, src, x, y, w, h) {
    var sw = src.width, sh = src.height;
    var sc = Math.max(w / sw, h / sh);
    var dw = sw * sc, dh = sh * sc;
    ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  // 미리 보기용: 민트 바탕에 사람 모양 n개와 모둠 번호
  function placeholder(n, people, whole) {
    var c = canvas(SHOT.w, SHOT.h), ctx = c.getContext('2d');
    ctx.fillStyle = C.mint; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(255,248,238,0.35)';
    for (var yy = 40; yy < c.height; yy += 90) for (var xx = 40 + (yy / 90 % 2) * 45; xx < c.width; xx += 90) { ctx.beginPath(); ctx.arc(xx, yy, 8, 0, 7); ctx.fill(); }
    var sp = whole ? spots(6) : spots(people);
    ctx.fillStyle = C.ink;
    sp.forEach(function (p) {
      var x = p.x * c.width, y = p.y * c.height, r = p.r * c.width * 0.75;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + r * 3.2, r * 1.5, r * 2, 0, Math.PI, 0); ctx.fill();
    });
    if (!whole) {
      ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink;
      rrect(ctx, 30, 30, 300, 120, 30); ctx.fill(); line(ctx, 8);
      label(ctx, n + '모둠', 180, 92, 80, 260);
    }
    return c;
  }

  /* ================= 모양별 배치 ================= */
  // 공통 결과: { W, H, rects:[{x,y,w,h}] (모둠마다 사진 자리), base(ctx), overlay(ctx), pieces? }

  function houseLayout(n, settings) {
    var cols = n <= 4 ? n : Math.ceil(n / 2), rows = n <= 4 ? 1 : 2;
    var hx = 230, hw = W - hx * 2, pad = 90, gx = 70;
    var ww = Math.floor((hw - pad * 2 - gx * (cols - 1)) / cols), wh = Math.round(ww * 3 / 4);
    var plaque = 78, rowH = wh + 30 + plaque + 50;
    var top = 90, roofH = 430, wallY = top + roofH;
    var doorH = 300, wallH = pad + rows * rowH + doorH;
    var groundY = wallY + wallH;
    var H = groundY + 70 + FOOT;
    var rects = [];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
      var c = i - r * cols;
      var rowW = inRow * ww + (inRow - 1) * gx;
      rects.push({ x: Math.round(W / 2 - rowW / 2 + c * (ww + gx)), y: wallY + pad + r * rowH, w: ww, h: wh });
    }
    return {
      W: W, H: H, rects: rects,
      base: function (ctx) {
        ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
        // 하늘 별
        ctx.fillStyle = C.mint;
        [[120, 160], [W - 140, 200], [200, 420], [W - 220, 470], [90, 700]].forEach(function (p, k) { star(ctx, p[0], p[1], 34 - k * 3, 15, 5); ctx.fill(); line(ctx, 5); });
        // 굴뚝
        ctx.fillStyle = C.coral; ctx.beginPath(); ctx.rect(W - 640, top + 90, 130, 260); ctx.fill(); line(ctx, 10);
        // 벽
        ctx.fillStyle = C.coral; ctx.beginPath(); ctx.rect(hx, wallY, hw, wallH); ctx.fill(); line(ctx, 12);
        // 벽돌 무늬 (흑백 인쇄에서도 보이게 가는 선)
        ctx.save(); ctx.beginPath(); ctx.rect(hx, wallY, hw, wallH); ctx.clip();
        ctx.strokeStyle = 'rgba(38,52,79,0.18)'; ctx.lineWidth = 4;
        for (var by = wallY + 60, k = 0; by < groundY; by += 60, k++) {
          for (var bx = hx + (k % 2) * 70; bx < hx + hw; bx += 140) { ctx.beginPath(); ctx.moveTo(bx, by - 60); ctx.lineTo(bx, by); ctx.stroke(); }
          ctx.beginPath(); ctx.moveTo(hx, by); ctx.lineTo(hx + hw, by); ctx.stroke();
        }
        ctx.restore();
        // 지붕
        ctx.fillStyle = C.mint;
        ctx.beginPath(); ctx.moveTo(hx - 110, wallY + 10); ctx.lineTo(W / 2, top); ctx.lineTo(W - hx + 110, wallY + 10); ctx.closePath(); ctx.fill(); line(ctx, 12);
        ctx.save(); ctx.clip();
        ctx.strokeStyle = 'rgba(38,52,79,0.35)'; ctx.lineWidth = 6;
        for (var ry = top + 110; ry < wallY; ry += 80) { ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke(); }
        ctx.restore();
        // 지붕 간판: 반 이름
        var name = (settings.className || '').trim() || '우리반';
        ctx.fillStyle = C.paper; rrect(ctx, W / 2 - 360, top + 220, 720, 150, 40); ctx.fill(); line(ctx, 10);
        label(ctx, name + ' 집', W / 2, top + 296, 96, 640);
        // 창문 틀과 이름표, 꺼진 창문
        rects.forEach(function (r, i) {
          ctx.fillStyle = C.paper; rrect(ctx, r.x - 26, r.y - 26, r.w + 52, r.h + 52, 18); ctx.fill(); line(ctx, 10);
          ctx.fillStyle = C.ink; ctx.fillRect(r.x, r.y, r.w, r.h);
          // 꺼진 창문의 작은 달
          ctx.fillStyle = 'rgba(255,248,238,0.8)';
          ctx.beginPath(); ctx.arc(r.x + r.w * 0.78, r.y + r.h * 0.26, r.h * 0.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.ink;
          ctx.beginPath(); ctx.arc(r.x + r.w * 0.78 + r.h * 0.05, r.y + r.h * 0.23, r.h * 0.09, 0, Math.PI * 2); ctx.fill();
          // 창틀 아래 화분 + 이름표
          ctx.fillStyle = C.paper; rrect(ctx, r.x + r.w / 2 - 120, r.y + r.h + 34, 240, plaque, 16); ctx.fill(); line(ctx, 8);
          label(ctx, (i + 1) + '모둠', r.x + r.w / 2, r.y + r.h + 34 + plaque / 2 + 3, 54, 210);
        });
        // 문
        var dx = W / 2 - 120, dy = groundY - doorH + 40;
        ctx.fillStyle = C.mint; rrect(ctx, dx, dy, 240, doorH - 40, 30); ctx.fill(); line(ctx, 10);
        ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(dx + 196, dy + 140, 14, 0, 7); ctx.fill(); line(ctx, 6);
        // 땅
        ctx.fillStyle = C.mint; ctx.beginPath(); ctx.rect(60, groundY, W - 120, 46); ctx.fill(); line(ctx, 10);
        footer(ctx, groundY + 70, settings, settings._date);
      },
      overlay: function (ctx) {
        // 불 켜진 창문 테두리
        rects.forEach(function (r) {
          ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); line(ctx, 10);
        });
      }
    };
  }

  function filmLayout(n, settings, notes) {
    var rows = n <= 4 ? 1 : 2, cols = Math.ceil(n / rows);
    var sx = 110, sw = W - sx * 2, inner = 56, gx = 44, band = 86;
    var fw = Math.floor((sw - inner * 2 - gx * (cols - 1)) / cols), fh = Math.round(fw * 3 / 4);
    var stripH = band * 2 + fh, noteH = 150, gapY = 60, top = 110;
    var blockH = stripH + noteH + gapY;
    var H = top + rows * blockH + FOOT;
    var rects = [], strips = [];
    for (var r0 = 0; r0 < rows; r0++) {
      // 칸이 적은 줄은 필름을 짧게 잘라 가운데에 둬요
      var inRow = Math.min(cols, n - r0 * cols);
      var rowW = inner * 2 + inRow * fw + (inRow - 1) * gx;
      var rx = Math.round(W / 2 - rowW / 2);
      strips.push({ x: rx, w: rowW, y: top + r0 * blockH });
      for (var c0 = 0; c0 < inRow; c0++) rects.push({ x: rx + inner + c0 * (fw + gx), y: top + r0 * blockH + band, w: fw, h: fh });
    }
    return {
      W: W, H: H, rects: rects,
      base: function (ctx) {
        ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
        strips.forEach(function (st, r) {
          var y = st.y;
          var tilt = r % 2 ? 0.004 : -0.004;
          ctx.save();
          ctx.translate(W / 2, y + stripH / 2); ctx.rotate(tilt); ctx.translate(-W / 2, -(y + stripH / 2));
          ctx.fillStyle = C.ink; ctx.beginPath(); ctx.rect(st.x - 40, y, st.w + 80, stripH); ctx.fill();
          // 구멍
          ctx.fillStyle = C.paper;
          for (var hx = st.x - 10; hx < st.x + st.w + 20; hx += 74) {
            rrect(ctx, hx, y + 24, 40, 40, 8); ctx.fill();
            rrect(ctx, hx, y + stripH - 64, 40, 40, 8); ctx.fill();
          }
          ctx.restore();
        });
        rects.forEach(function (rc, i) {
          ctx.fillStyle = '#3a4a68'; ctx.fillRect(rc.x, rc.y, rc.w, rc.h);
          // 칸 번호 (필름처럼)
          ctx.font = '40px ' + TITLE; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.coral;
          ctx.fillText((i + 1) + 'A', rc.x + 6, rc.y + rc.h + band - 18);
          // 아래 한마디
          var t = (i + 1) + '모둠', note = (notes[i] || '').trim();
          var cx = rc.x + rc.w / 2, ny = rc.y + rc.h + band + 22;
          ctx.fillStyle = C.coral; rrect(ctx, cx - 110, ny, 220, 64, 32); ctx.fill(); line(ctx, 6);
          label(ctx, t, cx, ny + 34, 44, 200);
          if (note) {
            var s = fit(ctx, note, rc.w, 46, 'PhotoStudioSans, sans-serif', '700');
            ctx.font = '700 ' + s + 'px PhotoStudioSans, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.ink;
            ctx.fillText(note, cx, ny + 78);
          }
        });
        footer(ctx, top + rows * blockH - 20, settings, settings._date);
      },
      overlay: function (ctx) {
        rects.forEach(function (r) { ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); line(ctx, 6); });
      }
    };
  }

  function wholeLayout(settings) {
    var m = 120, pw = W - m * 2, ph = Math.round(pw * 3 / 4);
    var top = 110;
    var H = top + ph + 60 + FOOT;
    var rect = { x: m, y: top, w: pw, h: ph };
    return {
      W: W, H: H, rects: [rect],
      base: function (ctx) {
        ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = C.mint; ctx.beginPath(); ctx.rect(m - 40, top - 40, pw + 80, ph + 80); ctx.fill(); line(ctx, 12);
        ctx.fillStyle = C.ink; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        [[m - 40, top - 40], [W - m + 40, top - 40], [m - 40, top + ph + 40], [W - m + 40, top + ph + 40]].forEach(function (p, k) {
          ctx.fillStyle = k % 2 ? C.coral : C.paper; star(ctx, p[0], p[1], 70, 30, 5); ctx.fill(); line(ctx, 8);
        });
        footer(ctx, top + ph + 60, settings, settings._date);
      },
      overlay: function (ctx) { ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); line(ctx, 10); }
    };
  }

  /* ----- 조각 그림 ----- */
  var BOX = { x: 300, y: 110, w: 1800, h: 1720 };
  var LIMIT_Y = BOX.y + BOX.h + 60;   // 조각이 내려올 수 있는 끝 (아래 글씨 바로 위)
  function shapeOf(kind, settings) {
    var b = BOX;
    var X = function (u) { return b.x + u * b.w; }, Y = function (v) { return b.y + v * b.h; };
    if (kind === 'heart') {
      return { path: function (ctx) {
        ctx.beginPath();
        ctx.moveTo(X(0.5), Y(0.24));
        ctx.bezierCurveTo(X(0.36), Y(-0.04), X(0.0), Y(0.0), X(0.02), Y(0.34));
        ctx.bezierCurveTo(X(0.04), Y(0.62), X(0.34), Y(0.8), X(0.5), Y(1.0));
        ctx.bezierCurveTo(X(0.66), Y(0.8), X(0.96), Y(0.62), X(0.98), Y(0.34));
        ctx.bezierCurveTo(X(1.0), Y(0.0), X(0.64), Y(-0.04), X(0.5), Y(0.24));
        ctx.closePath();
      } };
    }
    if (kind === 'star') {
      return { path: function (ctx) {
        var cx = X(0.5), cy = Y(0.55), r1 = b.h * 0.56, r2 = r1 * 0.5;
        star(ctx, cx, cy, r1, r2, 5);
      } };
    }
    if (kind === 'tree') {
      return {
        path: function (ctx) {
          ctx.beginPath();
          [[0.0, 0.36, 0.22], [0.14, 0.6, 0.32], [0.34, 0.86, 0.42]].forEach(function (t) {
            ctx.moveTo(X(0.5), Y(t[0] + 0.04)); ctx.lineTo(X(0.5 + t[2] + 0.06), Y(t[1])); ctx.lineTo(X(0.5 - t[2] - 0.06), Y(t[1])); ctx.closePath();
          });
          ctx.rect(X(0.41), Y(0.84), b.w * 0.18, b.h * 0.16);
        },
        topper: function (ctx) { ctx.fillStyle = C.coral; star(ctx, X(0.5), Y(0.04), 110, 48, 5); ctx.fill(); line(ctx, 12); }
      };
    }
    // 반 숫자
    var num = classNumber(settings.className);
    return {
      text: num,
      draw: function (ctx, mode) {
        var size = b.h * 1.18;
        ctx.font = size + 'px ' + TITLE;
        var w = ctx.measureText(num).width;
        if (w > b.w) { size = size * b.w / w; ctx.font = size + 'px ' + TITLE; }
        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        var y = b.y + b.h * 0.5 + size * 0.36;
        if (mode === 'stroke') ctx.strokeText(num, X(0.5), y); else ctx.fillText(num, X(0.5), y);
      }
    };
  }
  function fillShape(ctx, sh) {
    if (sh.draw) sh.draw(ctx, 'fill'); else { sh.path(ctx); ctx.fill(); }
  }
  function strokeShape(ctx, sh, lw) {
    ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round';
    if (sh.draw) sh.draw(ctx, 'stroke'); else { sh.path(ctx); ctx.stroke(); }
  }

  // 모양 면적이 고르게 나뉘도록 자를 자리를 정해요 (작은 그림으로 세어요)
  // 줄 수(1~4줄)와 줄마다 조각 수를 여러 가지로 해 보고, 조각이 사진(4:3)과 가장 비슷한 모양이 되는 것을 골라요
  function cutPieces(sh, n) {
    var k = 8, cw = Math.ceil(W / k), ch = Math.ceil(LIMIT_Y / k);
    var c = canvas(cw, ch), ctx = c.getContext('2d');
    ctx.scale(1 / k, 1 / k); ctx.fillStyle = '#000'; fillShape(ctx, sh);
    var a = ctx.getImageData(0, 0, cw, ch).data;
    function cell(x, y) { return a[(y * cw + x) * 4 + 3] / 255; }
    var x0 = cw, x1 = 0, y0 = ch, y1 = 0, x, y;
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) if (cell(x, y) > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x1 += 1; y1 += 1;
    var rowArea = [];
    for (y = y0; y < y1; y++) { var t = 0; for (x = x0; x < x1; x++) t += cell(x, y); rowArea.push(t); }
    var total = rowArea.reduce(function (p, q) { return p + q; }, 0);

    // 면적 비율에 맞춰 자를 자리 찾기
    function splits(weights, start, parts) {
      var tot = weights.reduce(function (p, q) { return p + q; }, 0);
      var out = [start], acc = 0, i = 0, cum = 0;
      for (var j = 0; j < parts.length - 1; j++) {
        cum += parts[j];
        var want = tot * cum;
        while (i < weights.length && acc + weights[i] < want) { acc += weights[i]; i++; }
        out.push(start + i);
      }
      out.push(start + weights.length);
      return out;
    }
    function bboxIn(rx0, ry0, rx1, ry1) {
      var bx0 = rx1, bx1 = rx0, by0 = ry1, by1 = ry0, area = 0;
      for (var yy = ry0; yy < ry1; yy++) for (var xx = rx0; xx < rx1; xx++) {
        var v = cell(xx, yy);
        if (v > 0.5) { area += v; if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (yy < by0) by0 = yy; if (yy > by1) by1 = yy; }
      }
      return { w: Math.max(1, bx1 - bx0 + 1), h: Math.max(1, by1 - by0 + 1), area: area };
    }
    function attempt(counts) {
      var rows = counts.length;
      var ys = splits(rowArea, y0, counts.map(function (q) { return q / n; }));
      var pieces = [], cost = 0, areas = [];
      for (var r = 0; r < rows; r++) {
        var ya = ys[r], yb = ys[r + 1];
        if (yb <= ya) return null;
        var col = [];
        for (var xx = x0; xx < x1; xx++) { var t2 = 0; for (var yy = ya; yy < yb; yy++) t2 += cell(xx, yy); col.push(t2); }
        var even = []; for (var j = 0; j < counts[r]; j++) even.push(1 / counts[r]);
        var xs = splits(col, x0, even);
        for (j = 0; j < counts[r]; j++) {
          if (xs[j + 1] <= xs[j]) return null;
          var bb = bboxIn(xs[j], ya, xs[j + 1], yb);
          // 조각이 실제로 차지하는 부분이 사진 모양(4:3)에서 얼마나 먼지
          cost += Math.abs(Math.log((bb.w / bb.h) / (4 / 3)));
          // 꽉 찬 정도가 낮으면(가늘고 뾰족하면) 조금 더 나쁘게
          cost += Math.max(0, 0.55 - bb.area / (bb.w * bb.h)) * 2;
          areas.push(bb.area);
          // 바깥쪽 조각은 그림 끝까지 넓혀서, 모양의 가장자리 픽셀이 하나도 빠지지 않게 해요
          var px0 = j === 0 ? 0 : xs[j] * k, px1 = j === counts[r] - 1 ? W : xs[j + 1] * k;
          var py0 = r === 0 ? 0 : ya * k, py1 = r === rows - 1 ? LIMIT_Y : yb * k;
          pieces.push({ x: px0, y: py0, w: px1 - px0, h: py1 - py0, row: r });
        }
      }
      var mean = areas.reduce(function (p, q) { return p + q; }, 0) / areas.length;
      if (Math.min.apply(null, areas) < mean * 0.6) cost += 10;
      return { pieces: pieces, rowCuts: ys.slice(1, -1).map(function (v) { return v * k; }), cost: cost / n };
    }
    var best = null;
    for (var rows = 1; rows <= Math.min(4, n); rows++) {
      var base = Math.floor(n / rows), extra = n - base * rows;
      var options = [];
      var bottomMore = [], topMore = [];
      for (var r = 0; r < rows; r++) {
        bottomMore.push(base + (r >= rows - extra ? 1 : 0));
        topMore.push(base + (r < extra ? 1 : 0));
      }
      options.push(bottomMore);
      if (extra) options.push(topMore);
      options.forEach(function (cnt) {
        var t3 = attempt(cnt);
        if (t3 && (!best || t3.cost < best.cost - 1e-9)) best = t3;
      });
    }
    return best;
  }

  function piecesLayout(n, settings, shapeKind) {
    var sh = shapeOf(shapeKind, settings);
    var cut = cutPieces(sh, n);
    var H = BOX.y + BOX.h + 60 + FOOT;
    // 조각 안 사진 자리: 조각 안에서 모양이 차지한 부분 (얼굴이 잘 보이게)
    var rects = cut.pieces.map(function (p) { return { x: p.x, y: p.y, w: p.w, h: p.h }; });
    return {
      W: W, H: H, rects: rects, shape: sh, cut: cut,
      base: function (ctx) {
        ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
        // 바탕 점무늬
        ctx.fillStyle = 'rgba(93,191,168,0.45)';
        for (var y = 40; y < H - FOOT; y += 80) for (var x = 40 + (y / 80 % 2) * 40; x < W; x += 80) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
        // 빈 모양 (조각이 들어올 자리): 굵은 테두리 + 옅은 속
        ctx.fillStyle = C.ink; strokeShape(ctx, sh, 30);
        ctx.fillStyle = '#e9e2d6'; fillShape(ctx, sh);
        if (sh.topper) sh.topper(ctx);
        footer(ctx, BOX.y + BOX.h + 60, settings, settings._date);
      },
      overlay: function (ctx, scale) {
        // 조각 사이 선: 자른 자리와 똑같은 좌표로, 모양 안에만
        var c = canvas(W * scale, H * scale), x = c.getContext('2d');
        x.scale(scale, scale);
        x.strokeStyle = C.ink; x.lineWidth = 10; x.lineCap = 'butt';
        x.beginPath();
        cut.rowCuts.forEach(function (yc) { x.moveTo(0, yc); x.lineTo(W, yc); });
        cut.pieces.forEach(function (p, i) {
          var nx = cut.pieces[i + 1];
          if (nx && nx.row === p.row) { x.moveTo(p.x + p.w, p.y); x.lineTo(p.x + p.w, p.y + p.h); }
        });
        x.stroke();
        x.globalCompositeOperation = 'destination-in';
        x.fillStyle = '#000'; fillShape(x, sh);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
        if (sh.topper) { sh.topper(ctx); }
      }
    };
  }

  function layoutFor(o) {
    var s = o.settings;
    if (o.mode === 'whole') return wholeLayout(s);
    if (o.mode === 'film') return filmLayout(o.count, s, o.notes || []);
    if (o.mode === 'pieces') return piecesLayout(o.count, s, o.shape);
    return houseLayout(o.count, s);
  }

  /* ---------- 완성 그림 만들기 ----------
     o: { mode, count, size, shape, notes, shots:[canvas|null], settings, date, scale }
     → { W, H, scale, canvas(완성), base, overlay, parts:[{ x, y, w, h (화면 픽셀), sprite }] } */
  function prepareFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([document.fonts.load('112px Jua'), document.fonts.load('700 54px PhotoStudioSans'), document.fonts.load('400 42px PhotoStudioSans')]).catch(function () {});
  }

  function build(o) {
    var scale = o.scale || 1;
    var s = Object.assign({}, o.settings, { _date: o.date || new Date() });
    var L = layoutFor({ mode: o.mode, count: o.mode === 'whole' ? 1 : o.count, shape: o.shape, notes: o.notes, settings: s });
    var PW = Math.round(L.W * scale), PH = Math.round(L.H * scale);
    var base = canvas(PW, PH), bctx = base.getContext('2d');
    bctx.scale(scale, scale); L.base(bctx);
    var over = canvas(PW, PH), octx = over.getContext('2d');
    octx.scale(scale, scale); L.overlay(octx, scale);
    // 조각 그림이면 모양 마스크
    var mask = null;
    if (L.shape) {
      mask = canvas(PW, PH);
      var m = mask.getContext('2d'); m.scale(scale, scale); m.fillStyle = '#000'; fillShape(m, L.shape);
    }
    var parts = L.rects.map(function (r, i) {
      // 칸 끝을 반올림해서 옆 칸과 딱 맞게 (겹치거나 틈이 생기지 않게)
      var x0 = Math.round(r.x * scale), y0 = Math.round(r.y * scale);
      var x1 = Math.round((r.x + r.w) * scale), y1 = Math.round((r.y + r.h) * scale);
      var sp = canvas(x1 - x0, y1 - y0), sctx = sp.getContext('2d');
      var src = o.shots && o.shots[i] || placeholder(i + 1, o.size, o.mode === 'whole');
      if (mask) {
        // 조각 안의 실제 모양 범위에 맞춰 사진을 채워요
        var b = shapeBoundsIn(mask, x0, y0, x1 - x0, y1 - y0);
        // 2픽셀씩 건너 재서 끝 픽셀을 놓칠 수 있으니 조금 넓혀서 채워요
        coverFace(sctx, src, { x: b.x - 6, y: b.y - 6, w: b.w + 12, h: b.h + 12, fx: b.fx, fy: b.fy });
        sctx.globalCompositeOperation = 'destination-in';
        sctx.drawImage(mask, -x0, -y0);
      } else {
        cover(sctx, src, 0, 0, sp.width, sp.height);
      }
      return { x: x0, y: y0, w: sp.width, h: sp.height, sprite: sp };
    });
    var out = canvas(PW, PH), ctx = out.getContext('2d');
    paint(ctx, { base: base, overlay: over, parts: parts }, null);
    return { W: L.W, H: L.H, scale: scale, canvas: out, base: base, overlay: over, mask: mask, parts: parts, layout: L };
  }

  // 조각 안에서 모양이 차지한 범위와 가장 넓은 줄(얼굴을 둘 곳)
  function shapeBoundsIn(mask, x, y, w, h) {
    var d = mask.getContext('2d').getImageData(x, y, w, h).data;
    var x0 = w, x1 = 0, y0 = h, y1 = 0, bestW = -1, bestY = 0, bestX = 0;
    for (var j = 0; j < h; j += 2) {
      var rx0 = -1, rx1 = -1, cnt = 0;
      for (var i = 0; i < w; i += 2) {
        if (d[(j * w + i) * 4 + 3] > 128) {
          cnt++; if (rx0 < 0) rx0 = i; rx1 = i;
          if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
        }
      }
      if (cnt > bestW) { bestW = cnt; bestY = j; bestX = (rx0 + rx1) / 2; }
    }
    if (x1 <= x0 || y1 <= y0) return { x: 0, y: 0, w: w, h: h, fy: h * 0.42, fx: w / 2 };
    return { x: x0, y: y0, w: x1 - x0 + 2, h: y1 - y0 + 2, fy: bestY, fx: bestX };
  }

  // 사진을 조각 범위에 꽉 채우되, 사진의 얼굴 줄(위에서 42%)이 조각의 가장 넓은 줄에 오게 옮겨요
  function coverFace(ctx, src, b) {
    var sc = Math.max(b.w / src.width, b.h / src.height);
    var dw = src.width * sc, dh = src.height * sc;
    var dx = b.fx - dw / 2, dy = b.fy - dh * 0.42;
    dx = Math.min(b.x, Math.max(b.x + b.w - dw, dx));
    dy = Math.min(b.y, Math.max(b.y + b.h - dh, dy));
    ctx.drawImage(src, dx, dy, dw, dh);
  }

  // 한 장면 그리기: state = 조각마다 { alpha, dx, dy, rot, glow } (없으면 제자리), overlayAlpha
  function paint(ctx, b, st) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(b.base, 0, 0);
    b.parts.forEach(function (p, i) {
      var q = st && st.parts[i];
      if (q && q.alpha <= 0) return;
      ctx.save();
      if (q) {
        ctx.globalAlpha = Math.min(1, q.alpha);
        var cx = p.x + p.w / 2 + (q.dx || 0), cy = p.y + p.h / 2 + (q.dy || 0);
        ctx.translate(cx, cy);
        if (q.rot) ctx.rotate(q.rot);
        if (q.sc && q.sc !== 1) ctx.scale(q.sc, q.sc);
        ctx.drawImage(p.sprite, -p.w / 2, -p.h / 2);
        if (q.glow > 0) {
          ctx.globalAlpha = q.glow * 0.7; ctx.fillStyle = '#FFF3C4';
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
      } else {
        ctx.drawImage(p.sprite, p.x, p.y);
      }
      ctx.restore();
    });
    var oa = st ? st.overlayAlpha : 1;
    if (oa > 0) { ctx.globalAlpha = oa; ctx.drawImage(b.overlay, 0, 0); }
    ctx.restore();
  }

  /* ================= 화면 ================= */
  var video = $('group-video');
  var phase = 'setup';         // setup | live | countdown | review | reveal
  var plan = null;             // { mode, count, size, shape, notes, total, timer }
  var shots = [];              // [{ raw: canvas, chars: {spot: charIndex}, canvas }]
  var index = 0;
  var token = 0;
  var timers = [];
  var notes = [];
  var charMode = false;
  var result = null;           // 완성 { build, blob, date }
  var anim = null;

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function panel(name) {
    $('group-setup').hidden = name !== 'setup';
    $('group-shoot').hidden = name !== 'shoot';
    $('group-reveal').hidden = name !== 'reveal';
  }

  /* ---------- 1) 고르기 ---------- */
  var HELP = {
    house: '모둠마다 창문 하나. 다 찍으면 창문에 하나씩 불이 켜져요.',
    pieces: '모양을 모둠 수만큼 나눠요. 다 찍으면 조각이 날아와 맞춰져요.',
    film: '필름 칸마다 모둠 사진, 아래에 모둠 한마디를 넣어요.',
    whole: '반 친구 모두 한 장에. 넓은 자리 표시와 10초 타이머로 찍어요.'
  };
  var previewJob = 0;
  function paintSetup() {
    var s = Store.get();
    Array.prototype.forEach.call(document.querySelectorAll('#group-setup .choice[data-gkey]'), function (fs) {
      var key = fs.getAttribute('data-gkey');
      Array.prototype.forEach.call(fs.querySelectorAll('.seg-btn'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === String(s[key])));
      });
    });
    var whole = s.groupMode === 'whole';
    $('g-count').hidden = whole;
    $('g-size').hidden = whole;
    $('g-shape').hidden = s.groupMode !== 'pieces';
    $('g-notes').hidden = s.groupMode !== 'film';
    $('g-mode-help').textContent = HELP[s.groupMode];
    $('g-shape-number').textContent = '반 숫자 ' + classNumber(s.className);
    $('group-fake').hidden = !s.fakeCamera;
    paintNotes(s.groupCount);
    var total = whole ? 1 : s.groupCount;
    var secs = whole ? TIMER_WHOLE : total * TIMER;
    $('g-preview-cap').textContent = whole ? '반 전체 한 장 · 10초 타이머' : total + '모둠 · 모둠마다 ' + TIMER + '초 (타이머만 모두 ' + secs + '초)';
    paintPreview();
  }
  function paintNotes(n) {
    var box = $('g-note-list');
    while (box.children.length < n) {
      var i = box.children.length;
      var lab = el('label', 'g-note');
      lab.appendChild(el('span', 'g-note-num', (i + 1) + '모둠'));
      var inp = el('input');
      inp.type = 'text'; inp.maxLength = 16; inp.placeholder = '한마디';
      inp.setAttribute('data-i', String(i));
      inp.value = notes[i] || '';
      lab.appendChild(inp);
      box.appendChild(lab);
    }
    Array.prototype.forEach.call(box.children, function (c, i) { c.hidden = i >= n; });
  }
  $('g-note-list').addEventListener('input', function (e) {
    var i = Number(e.target.getAttribute('data-i'));
    notes[i] = e.target.value;
    clearTimeout(paintNotes.t);
    paintNotes.t = setTimeout(paintPreview, 250);
  });

  function currentPlan() {
    var s = Store.get();
    var whole = s.groupMode === 'whole';
    return {
      mode: s.groupMode, count: whole ? 1 : s.groupCount, size: s.groupSize, shape: s.groupShape,
      notes: notes.slice(0, s.groupCount), timer: whole ? TIMER_WHOLE : TIMER
    };
  }

  function paintPreview() {
    var job = ++previewJob;
    var p = currentPlan();
    prepareFonts().then(function () {
      if (job !== previewJob) return;
      var box = $('group-preview').parentNode;
      var r = build({ mode: p.mode, count: p.count, size: p.size, shape: p.shape, notes: p.notes, shots: [], settings: Store.get(), date: new Date(), scale: 0.25 });
      var cv = $('group-preview');
      cv.width = r.canvas.width; cv.height = r.canvas.height;
      cv.getContext('2d').drawImage(r.canvas, 0, 0);
      void box;
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('#group-setup .choice[data-gkey]'), function (fs) {
    var key = fs.getAttribute('data-gkey');
    fs.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      var raw = b.getAttribute('data-value');
      var patch = {};
      patch[key] = /^\d+$/.test(raw) ? Number(raw) : raw;
      Store.set(patch);
      paintSetup();
    });
  });

  function toSetup() {
    reset();
    phase = 'setup';
    panel('setup');
    paintSetup();
  }

  /* ---------- 2) 찍기 ---------- */
  function startShoot() {
    reset();
    plan = currentPlan();
    plan.total = plan.count;
    shots = new Array(plan.total).fill(null);
    index = 0;
    phase = 'live';
    panel('shoot');
    paintMirror();
    buildSpots();
    paintShoot();
    var sd = snd(); if (sd) sd.ctx();

    var my = token;
    $('group-wait').hidden = false;
    $('group-wait').textContent = '카메라를 켜고 있어요…';
    Camera.start().then(function (stream) {
      if (my !== token) return;
      video.srcObject = stream;
      var pl = video.play(); if (pl && pl.catch) pl.catch(function () {});
      var on = function () {
        if (!video.videoWidth) return;
        video.removeEventListener('loadeddata', on); video.removeEventListener('playing', on);
        if (my === token) $('group-wait').hidden = true;
      };
      if (video.readyState >= 2 && video.videoWidth) on();
      else { video.addEventListener('loadeddata', on); video.addEventListener('playing', on); }
    }, function (err) {
      if (my !== token) return;
      Camera.lastReason = (err && err.reason) || 'unknown';
      App.go('camera');
    });
  }

  function ready() { return video.readyState >= 2 && video.videoWidth > 0; }
  function mirror() { return Store.get().mirror; }
  function paintMirror() {
    video.classList.toggle('mirrored', mirror());
    $('group-mirror').setAttribute('aria-pressed', String(mirror()));
  }

  function buildSpots() {
    var box = $('group-spots');
    box.textContent = '';
    if (plan.mode === 'whole') {
      var w = el('div', 'g-spot-wide');
      w.appendChild(el('span', 'g-spot-label', '모두 이 안에 모여요'));
      box.appendChild(w);
      return;
    }
    spots(plan.size).forEach(function (p, i) {
      var d = el('button', 'g-spot');
      d.type = 'button';
      d.tabIndex = -1;
      d.setAttribute('data-spot', String(i));
      d.setAttribute('aria-label', (i + 1) + '번 자리');
      d.style.left = (p.x * 100) + '%';
      d.style.top = (p.y * 100) + '%';
      d.style.width = (p.r * 200) + '%';
      d.appendChild(el('span', 'g-spot-num', String(i + 1)));
      box.appendChild(d);
    });
  }

  function paintShoot() {
    var whole = plan.mode === 'whole';
    $('group-turn').textContent = whole ? '반 전체 차례' : (index + 1) + '모둠 차례';
    $('group-progress').textContent = whole ? '반 전체 한 장' : (index + 1) + ' / ' + plan.total + ' 모둠';
    var dots = $('group-dots');
    dots.textContent = '';
    for (var i = 0; i < plan.total; i++) {
      var d = el('span', 'dot');
      if (shots[i]) d.classList.add('is-done');
      if (i === index) d.classList.add('is-now');
      dots.appendChild(d);
    }
    var reviewing = phase === 'review';
    $('group-shutter').hidden = reviewing;
    $('group-shutter').disabled = phase === 'countdown';
    $('group-review-btns').hidden = !reviewing;
    $('group-review').hidden = !reviewing;
    video.hidden = reviewing;
    $('group-tip').textContent = reviewing ? '잘 나왔나요? 눈 감은 친구가 있으면 다시 찍어요'
      : whole ? '테두리 안에 모두 들어오게 서요 (10초)' : '동그라미에 얼굴을 맞춰 서요 (' + TIMER + '초)';
    $('group-char').hidden = !reviewing || whole;
    $('group-char').setAttribute('aria-pressed', String(charMode));
    $('group-char').textContent = charMode ? '캐릭터 넣기 끝' : '이 자리 캐릭터로';
    $('group-char-tip').hidden = !(reviewing && charMode);
    $('group-spots').classList.toggle('is-picking', reviewing && charMode);
    $('group-spots').hidden = reviewing && !charMode;
    if (reviewing) {
      $('group-next').textContent = index >= plan.total - 1 ? '짠! 공개하기' : '다음 모둠';
      paintReview();
    }
  }

  function paintReview() {
    var sh = shots[index];
    if (!sh) return;
    var cv = $('group-review');
    cv.width = sh.canvas.width; cv.height = sh.canvas.height;
    cv.getContext('2d').drawImage(sh.canvas, 0, 0);
    Array.prototype.forEach.call($('group-spots').children, function (b) {
      var k = b.getAttribute('data-spot');
      b.classList.toggle('has-char', sh.chars[k] != null);
    });
  }

  function startCountdown() {
    if (phase !== 'live') return;
    if (!ready()) { $('group-wait').hidden = false; return; }
    var sd = snd(); if (sd) sd.ctx();
    phase = 'countdown';
    paintShoot();
    var n = plan.timer, my = token, count = $('group-count');
    function show(k) {
      count.hidden = false;
      count.textContent = String(k);
      count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop');
      if (sd) sd.tick(k === 1);
    }
    show(n);
    for (var k = 1; k < n; k++) {
      (function (left) { later(function () { if (my === token) show(left); }, (n - left) * 1000); })(k);
    }
    later(function () { if (my === token) snap(); }, n * 1000);
  }

  function drawVideo(ctx, w, h) {
    var vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    var want = w / h, sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > want) { sw = vh * want; sx = (vw - sw) / 2; } else { sh = vw / want; sy = (vh - sh) / 2; }
    ctx.save();
    if (mirror()) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
  }

  function snap() {
    $('group-count').hidden = true;
    flash();
    var sd = snd(); if (sd) sd.shutter();
    var size = plan.mode === 'whole' ? SHOT_WHOLE : SHOT;
    var raw = canvas(size.w, size.h);
    var ctx = raw.getContext('2d');
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, size.w, size.h);
    drawVideo(ctx, size.w, size.h);
    shots[index] = { raw: raw, chars: {}, canvas: raw };
    charMode = false;
    phase = 'review';
    paintShoot();
    $('group-next').focus({ preventScroll: true });
  }

  function flash() {
    var f = $('group-flash');
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  // 캐릭터를 얹은 사진을 다시 만들어요
  function renderShot(sh) {
    var keys = Object.keys(sh.chars);
    if (!keys.length) { sh.canvas = sh.raw; return; }
    var c = canvas(sh.raw.width, sh.raw.height), ctx = c.getContext('2d');
    ctx.drawImage(sh.raw, 0, 0);
    var sp = spots(plan.size);
    keys.forEach(function (k) {
      var p = sp[k], ch = Stickers.chars[sh.chars[k]];
      if (!p || !ch) return;
      var size = p.r * 2 * c.width * 1.45;
      ctx.save();
      ctx.translate(p.x * c.width, p.y * c.height + size * 0.08);
      ctx.scale(size / 100, size / 100);
      ch.draw(ctx);
      ctx.restore();
    });
    sh.canvas = c;
  }

  function retake() {
    if (phase !== 'review') return;
    shots[index] = null;
    charMode = false;
    phase = 'live';
    paintShoot();
    $('group-shutter').focus({ preventScroll: true });
  }

  function next() {
    if (phase !== 'review') return;
    charMode = false;
    if (index >= plan.total - 1) { reveal(); return; }
    index += 1;
    phase = 'live';
    paintShoot();
    $('group-shutter').focus({ preventScroll: true });
  }

  /* ---------- 3) 짠! 공개 ---------- */
  function chime(k) {
    var sd = snd();
    if (!sd || !sd.on()) return;
    var ctx = sd.ctx(); if (!ctx) return;
    var t = ctx.currentTime;
    var notesHz = [523.25, 659.25, 783.99, 1046.5];
    var f = notesHz[k % notesHz.length] * (k >= notesHz.length ? 2 : 1);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.4);
  }
  function fanfare() { [0, 1, 2, 3].forEach(function (k) { later(function () { chime(k); }, k * 110); }); }

  var saveBox = Saver.mount($('group-save'), function () {
    if (!result || !result.blob) return Promise.reject(new Error('완성된 사진이 없어요'));
    return Promise.resolve({ kind: '단체', image: result.blob, video: null, date: result.date });
  });

  function reveal() {
    var my = token;
    phase = 'reveal';
    Camera.stop();
    video.srcObject = null;
    panel('reveal');
    saveBox.reset();
    var cv = $('group-canvas');
    var ctx0 = cv.getContext('2d');
    ctx0.clearRect(0, 0, cv.width, cv.height);
    var date = new Date();
    prepareFonts().then(function () {
      if (my !== token) return;
      var full = build({ mode: plan.mode, count: plan.total, size: plan.size, shape: plan.shape, notes: plan.notes,
        shots: shots.map(function (s) { return s.canvas; }), settings: Store.get(), date: date, scale: 1 });
      result = { build: full, blob: null, date: date };
      full.canvas.toBlob(function (b) { if (result && result.build === full) result.blob = b; }, 'image/png');
      cv.width = full.canvas.width; cv.height = full.canvas.height;
      play();
    });
  }

  // 공개 장면 (마음대로 다시 볼 수 있어요)
  function play() {
    if (!result) return;
    stopAnim();
    var b = result.build, cv = $('group-canvas'), ctx = cv.getContext('2d');
    var n = b.parts.length, mode = plan.mode;
    var start = performance.now();
    var my = token;
    var sd = snd();
    var sounded = {};
    // 모양마다 시간표
    var STEP = mode === 'pieces' ? 380 : mode === 'film' ? 520 : 650;
    var DUR = mode === 'pieces' ? 900 : mode === 'film' ? 700 : 450;
    var LEAD = 700;
    var end = mode === 'whole' ? 1600 : LEAD + (n - 1) * STEP + DUR + 500;
    // 조각이 날아올 곳 (늘 같게)
    var from = b.parts.map(function (p, i) {
      var a = (i * 2.399) % (Math.PI * 2);
      return { dx: Math.cos(a) * b.canvas.width * 0.7, dy: Math.sin(a) * b.canvas.height * 0.6 - b.canvas.height * 0.2, rot: (i % 2 ? 1 : -1) * (0.8 + (i % 3) * 0.4) };
    });
    if (sd) sd.shutter();
    flash();
    $('group-replay').disabled = true;
    $('group-done-title').textContent = '짠! 공개합니다';
    function ease(t) { return 1 - Math.pow(1 - t, 3); }
    function back(t) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
    function frame(now) {
      if (my !== token || anim == null) return;
      var t = now - start;
      var st = { parts: [], overlayAlpha: 0 };
      for (var i = 0; i < n; i++) {
        var lt = mode === 'whole' ? (t - 300) / 1000 : (t - LEAD - i * STEP) / DUR;
        var k = Math.max(0, Math.min(1, lt));
        if (lt > 0 && !sounded[i] && mode !== 'whole') { sounded[i] = true; chime(i); }
        if (mode === 'pieces') {
          var e = back(k);
          st.parts.push({ alpha: lt > 0 ? 1 : 0, dx: from[i].dx * (1 - e), dy: from[i].dy * (1 - e), rot: from[i].rot * (1 - ease(k)), sc: 1 });
        } else if (mode === 'house') {
          st.parts.push({ alpha: ease(k), glow: k > 0 ? Math.max(0, 1 - Math.abs(lt - 1) * 1.6) : 0 });
        } else if (mode === 'film') {
          st.parts.push({ alpha: ease(k), glow: 0, sc: 1 + 0.04 * (1 - ease(k)) });
        } else {
          st.parts.push({ alpha: ease(k), sc: 1.03 - 0.03 * ease(k) });
        }
      }
      var allIn = mode === 'whole' ? (t - 300) / 1000 : (t - LEAD - (n - 1) * STEP - DUR) / 300;
      st.overlayAlpha = Math.max(0, Math.min(1, allIn));
      paint(ctx, b, st);
      if (t < end) anim = requestAnimationFrame(frame);
      else finishAnim();
    }
    anim = requestAnimationFrame(frame);
    // 숨은 탭에서는 그림이 멈추니 시간이 지나면 끝 장면으로
    later(function () { if (my === token && anim != null) finishAnim(); }, end + 1500);
  }
  function finishAnim() {
    stopAnim();
    if (!result) return;
    var cv = $('group-canvas');
    var ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(result.build.canvas, 0, 0);
    if (!result.done) { result.done = true; fanfare(); }
    $('group-replay').disabled = false;
    $('group-done-title').textContent = '짠! 우리 반 단체사진';
    $('group-replay').focus({ preventScroll: true });
  }
  function stopAnim() { if (anim != null) cancelAnimationFrame(anim); anim = null; }

  /* ---------- 정리 ---------- */
  function reset() {
    token += 1;
    clearTimers();
    stopAnim();
    shots = [];
    result = null;
    charMode = false;
    $('group-count').hidden = true;
  }
  function leave() {
    reset();
    Camera.stop();
    video.srcObject = null;
    phase = 'setup';
  }

  /* ---------- 버튼과 키 ---------- */
  $('group-go').addEventListener('click', startShoot);
  $('group-shutter').addEventListener('click', startCountdown);
  $('group-retake').addEventListener('click', retake);
  $('group-next').addEventListener('click', next);
  $('group-again').addEventListener('click', toSetup);
  $('group-replay').addEventListener('click', play);
  $('group-reveal-stage').addEventListener('click', function () { if (anim != null) finishAnim(); });
  $('group-mirror').addEventListener('click', function () { Store.set({ mirror: !mirror() }); paintMirror(); });
  $('group-char').addEventListener('click', function () { charMode = !charMode; paintShoot(); });
  $('group-spots').addEventListener('click', function (e) {
    var b = e.target.closest('.g-spot');
    if (!b || phase !== 'review' || !charMode) return;
    var k = b.getAttribute('data-spot');
    toggleCharCycle(k);
  });
  // 자리 하나를 누를 때마다: 캐릭터 1 → 2 → … → 6 → 빼기
  function toggleCharCycle(k) {
    var sh = shots[index];
    if (!sh) return;
    var cur = sh.chars[k];
    if (cur == null) sh.chars[k] = 0;
    else if (cur + 1 < Stickers.chars.length) sh.chars[k] = cur + 1;
    else delete sh.chars[k];
    renderShot(sh);
    paintReview();
  }

  document.addEventListener('keydown', function (e) {
    if (App.current() !== 'group' || $('group-shoot').hidden) return;
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'live') startCountdown();
      else if (phase === 'review') next();
    } else if ((e.key === 'm' || e.key === 'M' || e.code === 'KeyM') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      Store.set({ mirror: !mirror() }); paintMirror();
    }
  });

  App.onScreen(function (name, prev) {
    if (prev === 'group' && name !== 'group') leave();
    if (name === 'group') {
      if (Camera.retry === 'group') { Camera.retry = null; startShoot(); }
      else toSetup();
    }
  });

  window.Group = {
    state: function () {
      return {
        phase: phase, index: index, plan: plan,
        shots: shots.map(function (s) { return s && { chars: Object.assign({}, s.chars) }; }),
        result: result && { w: result.build.canvas.width, h: result.build.canvas.height, hasBlob: !!result.blob, animating: anim != null }
      };
    },
    build: build,
    spots: spots,
    classNumber: classNumber,
    resultCanvas: function () { return result && result.build.canvas; },
    TIMER: TIMER, TIMER_WHOLE: TIMER_WHOLE
  };
})();
