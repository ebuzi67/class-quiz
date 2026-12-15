/* 우리반 찰칵 사진관 — 인쇄
   네컷: A4 세로 한 장에 8개(2칸 × 4줄), 자르는 선, 넘치면 다음 쪽. 영상은 인쇄하지 않아요.
   단체 포스터: A4 또는 A3, 사진 모양을 보고 가로·세로를 저절로 골라요.
   모든 쪽을 300dpi 그림으로 다시 그린 뒤 인쇄해요. (@page 여백 0, 인쇄 창에서 '실제 크기 100%')
   Print.fourCut([{ file, copies }])   Print.poster({ file }, 'A4'|'A3')
   Print.pages()  → 지금 준비된 쪽 정보 (시험용) */
(function () {
  'use strict';

  var DPI = 300;
  var MM = DPI / 25.4;                    // 1mm = 11.81px
  var PAPER = { A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 } };
  var SAFE = 6;                           // 프린터가 못 찍는 가장자리 (mm)
  var C = { ink: '#26344F', paper: '#FFF8EE' };

  function $(id) { return document.getElementById(id); }
  function px(mm) { return Math.round(mm * MM); }

  var pages = [];      // [{ url, w, h, mmW, mmH, items:[{x,y,w,h}] }]
  var job = null;      // { kind, paper, orient }
  var styleEl = null;

  function loadImage(file) {
    if (window.createImageBitmap) return createImageBitmap(file);
    return new Promise(function (resolve, reject) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { resolve(im); setTimeout(function () { URL.revokeObjectURL(u); }, 0); };
      im.onerror = function () { URL.revokeObjectURL(u); reject(new Error('그림을 열 수 없어요')); };
      im.src = u;
    });
  }
  function toBlobUrl(c) {
    return new Promise(function (resolve) {
      c.toBlob(function (b) { resolve(URL.createObjectURL(b)); }, 'image/jpeg', 0.95);
    });
  }
  function contain(sw, sh, x, y, w, h) {
    var sc = Math.min(w / sw, h / sh), dw = sw * sc, dh = sh * sc;
    return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
  }

  function clearPages() {
    pages.forEach(function (p) { URL.revokeObjectURL(p.url); });
    pages = [];
    $('print-root').textContent = '';
  }

  /* ---------- 네컷: A4 세로 8개 ---------- */
  var COLS = 2, ROWS = 4;
  function fourCut(list) {
    var flat = [];
    list.forEach(function (it) { for (var k = 0; k < (it.copies || 0); k++) flat.push(it); });
    if (!flat.length) return Promise.resolve([]);
    clearPages();
    showDialog('네컷 ' + flat.length + '장을 준비하고 있어요…', 'A4 세로', true);
    // 같은 사진은 한 번만 열어요
    var uniq = [], idx = new Map();
    list.forEach(function (it) { if (!idx.has(it.file)) { idx.set(it.file, uniq.length); uniq.push(it.file); } });
    return Promise.all(uniq.map(loadImage)).then(function (imgs) {
      var W = px(210), H = px(297), s = px(SAFE);
      var cw = (W - s * 2) / COLS, ch = (H - s * 2) / ROWS, pad = px(3);
      var per = COLS * ROWS, chain = Promise.resolve();
      for (var p0 = 0; p0 < flat.length; p0 += per) {
        (function (start) {
          chain = chain.then(function () {
            var c = document.createElement('canvas');
            c.width = W; c.height = H;
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
            ctx.imageSmoothingQuality = 'high';
            var placed = [];
            for (var k = 0; k < per && start + k < flat.length; k++) {
              var col = k % COLS, row = Math.floor(k / COLS);
              var im = imgs[idx.get(flat[start + k].file)];
              var r = contain(im.width, im.height, s + col * cw + pad, s + row * ch + pad, cw - pad * 2, ch - pad * 2);
              ctx.drawImage(im, r.x, r.y, r.w, r.h);
              placed.push(r);
            }
            // 자르는 선: 칸 사이와 바깥 (가는 점선, 흑백에서도 보이게)
            ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.setLineDash([px(2), px(1.5)]);
            ctx.beginPath();
            for (var i = 0; i <= COLS; i++) { var x = Math.round(s + i * cw) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
            for (var j = 0; j <= ROWS; j++) { var y = Math.round(s + j * ch) + 0.5; ctx.moveTo(0, y); ctx.lineTo(W, y); }
            ctx.stroke();
            // 가위 표시
            ctx.setLineDash([]);
            ctx.fillStyle = '#555'; ctx.font = px(4) + 'px sans-serif'; ctx.textBaseline = 'middle';
            ctx.fillText('✂', px(1), s + 1);
            return toBlobUrl(c).then(function (url) {
              pages.push({ url: url, w: W, h: H, mmW: 210, mmH: 297, items: placed, count: placed.length });
            });
          });
        })(p0);
      }
      return chain.then(function () {
        if (imgs[0] && imgs[0].close) imgs.forEach(function (b) { b.close(); });
        job = { kind: 'fourcut', paper: 'A4', orient: 'portrait', count: flat.length };
        mount();
        showDialog('네컷 ' + flat.length + '장 · A4 ' + pages.length + '쪽 (한 쪽에 8개, 점선을 따라 잘라요)', 'A4 세로', false);
        return pages;
      });
    }).catch(function () {
      showDialog('사진을 열지 못했어요. 다시 해 주세요.', 'A4', true);
      return [];
    });
  }

  /* ---------- 단체 포스터 ---------- */
  function poster(item, size) {
    size = PAPER[size] ? size : 'A4';
    clearPages();
    showDialog('포스터를 준비하고 있어요…', size, true);
    return loadImage(item.file).then(function (im) {
      var land = im.width > im.height;
      var mmW = land ? PAPER[size].h : PAPER[size].w, mmH = land ? PAPER[size].w : PAPER[size].h;
      var W = px(mmW), H = px(mmH), s = px(SAFE + 2);
      var c = document.createElement('canvas');
      c.width = W; c.height = H;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.imageSmoothingQuality = 'high';
      var r = contain(im.width, im.height, s, s, W - s * 2, H - s * 2);
      ctx.drawImage(im, r.x, r.y, r.w, r.h);
      if (im.close) im.close();
      return toBlobUrl(c).then(function (url) {
        pages.push({ url: url, w: W, h: H, mmW: mmW, mmH: mmH, items: [r], count: 1 });
        job = { kind: 'poster', paper: size, orient: land ? 'landscape' : 'portrait', count: 1 };
        mount();
        showDialog('단체 포스터 · ' + size + ' ' + (land ? '가로' : '세로') + ' 1쪽', size + ' ' + (land ? '가로' : '세로'), false);
        return pages;
      });
    }).catch(function () {
      showDialog('사진을 열지 못했어요. 다시 해 주세요.', size, true);
      return [];
    });
  }

  /* ---------- 인쇄할 곳에 붙이기 ---------- */
  function mount() {
    var root = $('print-root');
    root.textContent = '';
    pages.forEach(function (p) {
      var d = document.createElement('div');
      d.className = 'print-page';
      d.style.width = p.mmW + 'mm';
      d.style.height = p.mmH + 'mm';
      var im = document.createElement('img');
      im.src = p.url; im.alt = '';
      d.appendChild(im);
      root.appendChild(d);
    });
    // 종이 크기와 방향을 그때그때 정해요 (여백 0)
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'print-page-style'; document.head.appendChild(styleEl); }
    styleEl.textContent = '@page { size: ' + job.paper + ' ' + job.orient + '; margin: 0; }';
    document.body.classList.add('has-print');
  }

  /* ---------- 안내 창 ---------- */
  var lastFocus = null;
  function showDialog(text, paper, busy) {
    var d = $('print-dialog');
    if (d.hidden) lastFocus = document.activeElement;
    d.hidden = false;
    $('print-what').textContent = text;
    $('print-paper').textContent = paper;
    $('print-go').disabled = !!busy || !pages.length;
    $('print-title').textContent = busy ? '인쇄를 준비하고 있어요' : '인쇄 준비가 됐어요';
    if (!busy && pages.length) $('print-go').focus({ preventScroll: true });
  }
  function closeDialog() {
    $('print-dialog').hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $('print-go').addEventListener('click', function () {
    if (!pages.length) return;
    // 그림이 다 그려진 뒤에 인쇄 창을 열어요
    var imgs = Array.prototype.slice.call($('print-root').querySelectorAll('img'));
    Promise.all(imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); })).then(function () {
      window.print();
    });
  });
  $('print-close').addEventListener('click', closeDialog);
  document.addEventListener('keydown', function (e) {
    if ($('print-dialog').hidden) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopImmediatePropagation(); closeDialog(); }
  }, true);

  // 모아 보기를 나가면 인쇄 그림도 비워요
  App.onScreen(function (name, prev) {
    if (prev === 'gallery' && name !== 'gallery') {
      $('print-dialog').hidden = true;
      clearPages();
      document.body.classList.remove('has-print');
    }
  });

  window.Print = {
    fourCut: fourCut,
    poster: poster,
    pages: function () { return pages.map(function (p) { return { w: p.w, h: p.h, mmW: p.mmW, mmH: p.mmH, count: p.count, items: p.items }; }); },
    job: function () { return job; },
    close: closeDialog,
    PER_PAGE: COLS * ROWS
  };
})();
