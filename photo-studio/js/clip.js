/* 우리반 찰칵 사진관 — 짧은 영상
   컷마다 찍히기 2초 전부터 찍힌 뒤 0.5초까지를 녹화해 메모리에만 둬요. 소리는 없어요.
   화면에 보이는 그대로(거울·자르기) 남기려고, 그리는 함수(draw)로 작은 캔버스에 그린 걸 녹화해요.

   var rec = Clip.begin(draw)   // draw(ctx, w, h) 가 매 장면을 그려요. 못 쓰면 null
   rec.end()    → Promise<{ blob, url, type, ms } | null>
   rec.cancel()
   MediaRecorder 가 없는 브라우저에서는 조용히 null 만 돌려줘요(사진만 남아요). */
(function () {
  'use strict';

  var W = 640, H = 480, FPS = 30;
  var TYPES = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4;codecs=avc1',
    'video/mp4'
  ];

  var mimeType = (function () {
    if (typeof MediaRecorder === 'undefined') return null;
    if (!MediaRecorder.isTypeSupported) return '';
    for (var i = 0; i < TYPES.length; i++) {
      if (MediaRecorder.isTypeSupported(TYPES[i])) return TYPES[i];
    }
    return '';
  })();

  var canCapture = !!(document.createElement('canvas').captureStream);
  var supported = mimeType !== null && canCapture;

  function begin(draw) {
    if (!supported || !Store.get().saveClip) return null;

    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var raf = 0, alive = true;
    var chunks = [], startAt = 0, stopAt = 0;
    var recorder, cstream;

    function loop() {
      if (!alive) return;
      try { draw(ctx, W, H); } catch (e) { /* 한 장면 못 그려도 계속 */ }
      raf = requestAnimationFrame(loop);
    }

    try {
      draw(ctx, W, H);
      cstream = canvas.captureStream(FPS);
      recorder = new MediaRecorder(cstream, mimeType
        ? { mimeType: mimeType, videoBitsPerSecond: 2500000 }
        : { videoBitsPerSecond: 2500000 });
    } catch (e) {
      return null;
    }

    var done = new Promise(function (resolve) {
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstart = function () { startAt = performance.now(); };
      recorder.onstop = function () {
        stopAt = performance.now();
        alive = false;
        cancelAnimationFrame(raf);
        cstream.getTracks().forEach(function (t) { t.stop(); });
        if (!chunks.length) { resolve(null); return; }
        var type = recorder.mimeType || mimeType || chunks[0].type || 'video/webm';
        var blob = new Blob(chunks, { type: type });
        resolve({ blob: blob, url: URL.createObjectURL(blob), type: type, ms: Math.round(stopAt - startAt) });
      };
      recorder.onerror = function () { resolve(null); };
    });

    try {
      recorder.start();
    } catch (e) {
      alive = false;
      return null;
    }
    startAt = performance.now();
    raf = requestAnimationFrame(loop);

    var cancelled = false;
    return {
      end: function () {
        if (recorder.state !== 'inactive') {
          try { recorder.stop(); } catch (e) { /* 이미 멈춤 */ }
        }
        return done.then(function (r) {
          if (cancelled && r) { URL.revokeObjectURL(r.url); return null; }
          return r;
        });
      },
      cancel: function () {
        cancelled = true;
        alive = false;
        if (recorder.state !== 'inactive') {
          try { recorder.stop(); } catch (e) { /* 이미 멈춤 */ }
        }
      }
    };
  }

  /* 네컷 영상: 칸마다 컷 영상을 재생하고 그 위에 프레임·꾸미기(overlay, 칸 자리는 투명)를 덮어 녹화해요.
     o: { overlay: canvas, scale, cells:[{x,y,w,h}] (base 좌표), clips:[clip|null], stills:[canvas], loops }
     → Promise<{ blob, url, type, ms } | null>  (약 컷 영상 길이 × loops) */
  function composeCells(o) {
    if (!supported) return Promise.resolve(null);
    var W = o.overlay.width, H = o.overlay.height, sc = o.scale, loops = o.loops || 2;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    var vids = o.cells.map(function (cell, i) {
      var c = o.clips[i];
      if (!c) return null;
      var v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
      v.src = c.url;
      v._plays = 0;
      return v;
    });

    function ready(v) {
      return new Promise(function (res) {
        if (!v) { res(); return; }
        if (v.readyState >= 2) { res(); return; }
        var t = setTimeout(res, 4000);
        v.addEventListener('loadeddata', function () { clearTimeout(t); res(); }, { once: true });
        v.addEventListener('error', function () { clearTimeout(t); res(); }, { once: true });
      });
    }

    function paint() {
      ctx.fillStyle = '#FFF8EE';
      ctx.fillRect(0, 0, W, H);
      o.cells.forEach(function (cell, i) {
        var x = cell.x * sc, y = cell.y * sc, w = cell.w * sc, h = cell.h * sc;
        var v = vids[i];
        if (v && v.readyState >= 2 && v.videoWidth) ctx.drawImage(v, x, y, w, h);
        else if (o.stills[i]) ctx.drawImage(o.stills[i], x, y, w, h);
      });
      ctx.drawImage(o.overlay, 0, 0);
    }

    return Promise.all(vids.map(ready)).then(function () {
      paint();
      var stream = cv.captureStream(FPS);
      var rec;
      try {
        rec = new MediaRecorder(stream, mimeType ? { mimeType: mimeType, videoBitsPerSecond: 4000000 } : { videoBitsPerSecond: 4000000 });
      } catch (e) { return null; }
      var chunks = [], t0 = 0, raf = 0, alive = true;
      return new Promise(function (resolve) {
        var safety = 0;
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          alive = false;
          cancelAnimationFrame(raf);
          clearTimeout(safety);
          stream.getTracks().forEach(function (t) { t.stop(); });
          vids.forEach(function (v) { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } });
          if (!chunks.length) { resolve(null); return; }
          var type = rec.mimeType || mimeType || chunks[0].type || 'video/webm';
          var blob = new Blob(chunks, { type: type });
          resolve({ blob: blob, url: URL.createObjectURL(blob), type: type, ms: Math.round(performance.now() - t0) });
        };
        function stop() { if (rec.state !== 'inactive') rec.stop(); }
        function allDone() { return vids.every(function (v) { return !v || v._plays >= loops; }); }
        vids.forEach(function (v) {
          if (!v) return;
          v.addEventListener('ended', function () {
            v._plays += 1;
            if (v._plays < loops) { v.currentTime = 0; v.play().catch(function () {}); }
            if (allDone()) setTimeout(stop, 60);
          });
        });
        function loop() { if (!alive) return; paint(); raf = requestAnimationFrame(loop); }
        rec.start();
        t0 = performance.now();
        vids.forEach(function (v) { if (v) { v.currentTime = 0; v.play().catch(function () { v._plays = loops; }); } });
        raf = requestAnimationFrame(loop);
        // 영상이 멈춰 버려도 7초 뒤에는 끝내요
        safety = setTimeout(stop, 7000);
        if (allDone()) setTimeout(stop, 2500 * loops);
      });
    });
  }

  window.Clip = {
    composeCells: composeCells,
    supported: supported,
    mimeType: mimeType,
    begin: begin,
    /** 파일 이름 끝에 붙일 확장자 */
    ext: function (type) { return /mp4/.test(type || '') ? 'mp4' : 'webm'; }
  };
})();
