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

  window.Clip = {
    supported: supported,
    mimeType: mimeType,
    begin: begin,
    /** 파일 이름 끝에 붙일 확장자 */
    ext: function (type) { return /mp4/.test(type || '') ? 'mp4' : 'webm'; }
  };
})();
