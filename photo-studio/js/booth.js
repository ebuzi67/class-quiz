/* 우리반 찰칵 사진관 — 자유 네컷 부스
   고르기(인원·컷 수·타이머·포즈 힌트) → 찍기(카운트다운·번쩍·셔터 소리·다시 찍기) → 미리보기
   키보드: Space = 찍기 / 다음 컷, M = 좌우 반전, Esc = 처음 화면
   카메라를 못 켜면 #camera (카메라 준비) 화면으로 보내요. */
(function () {
  'use strict';

  var PHOTO_W = 1200, PHOTO_H = 900;   // 한 컷 크기 (4:3)
  var CLIP_BEFORE = 2000;              // 찍히기 2초 전부터
  var CLIP_AFTER = 500;                // 찍힌 뒤 0.5초까지
  var C = { ink: '#26344F', paper: '#FFF8EE', coral: '#FF6B5B', mint: '#5DBFA8' };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- 포즈 힌트 (그림은 SVG로 직접) ---------- */
  var S = 'stroke="var(--ink)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
  var POSES = [
    { id: 'star', name: '손가락 별', svg:
      '<path d="M50 10l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="var(--coral)" ' + S + '/>' +
      '<circle cx="50" cy="50" r="6" fill="var(--paper)" ' + S + '/>' },
    { id: 'wow', name: '깜짝 놀란 얼굴', svg:
      '<circle cx="50" cy="50" r="34" fill="var(--paper)" ' + S + '/>' +
      '<circle cx="38" cy="42" r="6" fill="var(--ink)"/><circle cx="62" cy="42" r="6" fill="var(--ink)"/>' +
      '<ellipse cx="50" cy="66" rx="8" ry="11" fill="var(--ink)"/>' +
      '<path d="M10 58q2-14 12-14M90 58q-2-14-12-14" fill="none" ' + S + '/>' },
    { id: 'friends', name: '어깨동무', minPeople: 2, svg:
      '<circle cx="32" cy="34" r="13" fill="var(--mint)" ' + S + '/><circle cx="68" cy="34" r="13" fill="var(--coral)" ' + S + '/>' +
      '<path d="M14 92q0-34 18-34t18 34M50 92q0-34 18-34t18 34" fill="var(--paper)" ' + S + '/>' +
      '<path d="M30 64q20-10 40 0" fill="none" ' + S + '/>' },
    { id: 'sky', name: '하늘 가리키기', svg:
      '<circle cx="42" cy="54" r="13" fill="var(--mint)" ' + S + '/>' +
      '<path d="M24 96q0-26 18-26t18 26" fill="var(--paper)" ' + S + '/>' +
      '<path d="M56 76l20-48" fill="none" ' + S + '/><path d="M64 30l12-20 8 22" fill="none" stroke="var(--coral)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'heart', name: '볼 하트', svg:
      '<circle cx="44" cy="52" r="32" fill="var(--paper)" ' + S + '/>' +
      '<circle cx="34" cy="46" r="5" fill="var(--ink)"/><circle cx="56" cy="46" r="5" fill="var(--ink)"/>' +
      '<path d="M36 64q8 8 16 0" fill="none" ' + S + '/>' +
      '<path d="M80 74c-14-8-14-22-6-24 4-1 6 2 6 4 0-2 2-5 6-4 8 2 8 16-6 24z" fill="var(--coral)" ' + S + '/>' },
    { id: 'jump', name: '점프 준비', svg:
      '<circle cx="50" cy="30" r="13" fill="var(--coral)" ' + S + '/>' +
      '<path d="M30 56l20-10 20 10M50 46v18l-14 12v14M50 64l14 12v14" fill="none" ' + S + '/>' +
      '<path d="M18 30v-14M82 30v-14M10 44v-10M90 44v-10" fill="none" stroke="var(--mint)" stroke-width="5" stroke-linecap="round"/>' }
  ];

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- 셔터 소리 (Web Audio로 직접 만들어요) ---------- */
  var audio = null;
  function ac() {
    if (!audio) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }
  function soundOn() { return Store.get().shutterSound; }

  function noiseBuffer(ctx, sec) {
    var len = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    return buf;
  }
  // 찰-칵: 짧은 잡음 두 번 + 낮은 '툭'
  function playShutter() {
    if (!soundOn()) return;
    var ctx = ac(); if (!ctx) return;
    var t = ctx.currentTime;
    [0, 0.085].forEach(function (dt, k) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, 0.06);
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = k ? 2600 : 3800; bp.Q.value = 0.9;
      var g = ctx.createGain();
      g.gain.setValueAtTime(k ? 0.8 : 1.0, t + dt);
      g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.06);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(t + dt);
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(180, t + dt);
      o.frequency.exponentialRampToValueAtTime(60, t + dt + 0.05);
      og.gain.setValueAtTime(0.5, t + dt);
      og.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.06);
      o.connect(og); og.connect(ctx.destination);
      o.start(t + dt); o.stop(t + dt + 0.07);
    });
  }
  // 카운트다운 '삑'
  function playTick(last) {
    if (!soundOn()) return;
    var ctx = ac(); if (!ctx) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = last ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.16);
  }

  /* ---------- 상태 ---------- */
  var video = $('booth-video');
  var opts = null;      // { people, cuts, timer, poseHint }
  var shots = [];       // [{ blob, url, clip, clipPending, pose }]
  var poses = [];
  var index = 0;        // 지금 찍는 컷
  var phase = 'setup';  // setup | live | countdown | review | done
  var timers = [];
  var rec = null;       // 녹화 중인 짧은 영상
  var token = 0;        // 화면을 나가면 늘어나서, 늦게 끝난 일을 버려요
  var stripUrl = null;
  var final = null;     // 완성 이미지 { canvas, blob, layout, artRects }

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function panel(name) {
    $('booth-setup').hidden = name !== 'setup';
    $('booth-shoot').hidden = name !== 'shoot';
    $('booth-done').hidden = name !== 'done';
    $('booth-decorate').hidden = name !== 'decorate';
    $('booth-progress').hidden = name !== 'shoot';
    $('booth-mirror').hidden = name !== 'shoot';
  }

  /* ---------- 1) 고르기 ---------- */
  function paintChoices() {
    var s = Store.get();
    Array.prototype.forEach.call(document.querySelectorAll('#booth-setup .choice[data-key]'), function (fs) {
      var key = fs.getAttribute('data-key');
      Array.prototype.forEach.call(fs.querySelectorAll('.seg-btn'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === String(s[key])));
      });
    });
    $('setup-fake').hidden = !s.fakeCamera;
  }

  Array.prototype.forEach.call(document.querySelectorAll('#booth-setup .choice[data-key]'), function (fs) {
    var key = fs.getAttribute('data-key');
    fs.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      var raw = b.getAttribute('data-value');
      var patch = {};
      patch[key] = raw === 'true' ? true : raw === 'false' ? false : Number(raw);
      Store.set(patch);
      paintChoices();
      if (key === 'cuts') paintFrames();
    });
  });

  /* 프레임 고르기: 오늘 날짜에 맞는 프레임이 맨 앞 (추천) */
  var chosenFrame = null; // 이번에 켠 동안 고른 프레임 (안 골랐으면 추천)
  var thumbJob = 0;
  function currentFrame() { return chosenFrame || Frames.recommend()[0]; }

  function thumbPlaceholder(ctx, c) {
    ctx.save();
    ctx.fillStyle = C.mint; ctx.globalAlpha = 0.45; ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.globalAlpha = 1; ctx.fillStyle = C.ink;
    [[0.35, 0.5], [0.65, 0.5]].forEach(function (q) {
      ctx.beginPath(); ctx.arc(c.x + c.w * q[0], c.y + c.h * q[1], c.h * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(c.x + c.w * q[0], c.y + c.h * 0.98, c.h * 0.26, c.h * 0.3, 0, Math.PI, 0); ctx.fill();
    });
    ctx.restore();
  }

  function paintFrames() {
    var box = $('frame-pick');
    var order = Frames.recommend();
    var cur = currentFrame();
    var s = Store.get();
    var job = ++thumbJob;
    box.textContent = '';
    order.forEach(function (id, i) {
      var b = el('button', 'frame-btn');
      b.type = 'button';
      b.setAttribute('data-frame', id);
      b.setAttribute('aria-pressed', String(id === cur));
      var holder = el('span', 'frame-thumb');
      b.appendChild(holder);
      var name = el('span', 'frame-name', Frames.name(id));
      b.appendChild(name);
      if (i === 0) b.appendChild(el('span', 'frame-rec', '오늘 추천'));
      box.appendChild(b);
      var L = Frames.layout(s.cuts);
      Frames.compose({ count: s.cuts, cuts: [], frameId: id, settings: s, scale: 260 / Math.max(L.W, L.H), placeholder: thumbPlaceholder })
        .then(function (r) { if (job === thumbJob) holder.appendChild(r.canvas); });
    });
  }

  $('frame-pick').addEventListener('click', function (e) {
    var b = e.target.closest('.frame-btn');
    if (!b) return;
    chosenFrame = b.getAttribute('data-frame');
    Array.prototype.forEach.call($('frame-pick').children, function (x) {
      x.setAttribute('aria-pressed', String(x === b));
    });
  });

  function toSetup() {
    resetShots();
    phase = 'setup';
    panel('setup');
    paintChoices();
    paintFrames();
  }

  /* ---------- 2) 찍기 ---------- */
  function startShoot() {
    var s = Store.get();
    opts = { people: s.people, cuts: s.cuts, timer: s.timer, poseHint: s.poseHint, frame: currentFrame() };
    resetShots();
    shots = new Array(opts.cuts).fill(null);
    poses = shuffle(POSES.filter(function (p) { return !p.minPeople || opts.people >= p.minPeople; }).slice());
    index = 0;
    phase = 'live';
    panel('shoot');
    paintMirror();
    buildSlots();
    paintShoot();
    ac(); // 사용자가 누른 순간에 소리 준비 (아이패드는 이때만 허락돼요)

    var my = token;
    $('booth-wait').hidden = false;
    $('booth-wait').textContent = '카메라를 켜고 있어요…';
    Camera.start().then(function (stream) {
      if (my !== token) return;
      video.srcObject = stream;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      waitVideo(function () { if (my === token) $('booth-wait').hidden = true; });
    }, function (err) {
      if (my !== token) return;
      Camera.lastReason = (err && err.reason) || 'unknown';
      App.go('camera');
    });
  }

  function waitVideo(fn) {
    if (video.readyState >= 2 && video.videoWidth) { fn(); return; }
    var on = function () {
      if (!video.videoWidth) return;
      video.removeEventListener('loadeddata', on);
      video.removeEventListener('playing', on);
      fn();
    };
    video.addEventListener('loadeddata', on);
    video.addEventListener('playing', on);
  }

  function ready() { return video.readyState >= 2 && video.videoWidth > 0; }

  function mirror() { return Store.get().mirror; }
  function paintMirror() {
    var on = mirror();
    video.classList.toggle('mirrored', on);
    $('booth-mirror').setAttribute('aria-pressed', String(on));
  }
  function toggleMirror() {
    Store.set({ mirror: !mirror() });
    paintMirror();
  }

  // 카메라 화면을 보이는 그대로(가운데 4:3으로 자르고, 거울이면 뒤집어) 그려요
  function drawFrame(ctx, w, h) {
    var vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;
    var want = w / h, sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > want) { sw = vh * want; sx = (vw - sw) / 2; }
    else { sh = vw / want; sy = (vh - sh) / 2; }
    ctx.save();
    if (mirror()) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
  }

  function paintShoot() {
    var done = shots.filter(Boolean).length;
    $('booth-progress-text').textContent = (index + 1) + ' / ' + opts.cuts;
    var dots = $('booth-progress-dots');
    dots.textContent = '';
    for (var i = 0; i < opts.cuts; i++) {
      var d = el('span', 'dot');
      if (shots[i]) d.classList.add('is-done');
      if (i === index) d.classList.add('is-now');
      dots.appendChild(d);
    }
    // 포즈 힌트
    var pose = poses[index % poses.length];
    var showPose = opts.poseHint && (phase === 'live' || phase === 'countdown');
    $('booth-pose').hidden = !showPose;
    if (showPose) {
      $('booth-pose-art').innerHTML = '<svg viewBox="0 0 100 100">' + pose.svg + '</svg>';
      $('booth-pose-name').textContent = pose.name;
    }
    // 아래쪽 버튼
    var reviewing = phase === 'review';
    $('booth-shutter').hidden = reviewing;
    $('booth-shutter').disabled = phase === 'countdown';
    $('booth-review-btns').hidden = !reviewing;
    $('booth-review').hidden = !reviewing;
    video.hidden = reviewing;
    if (reviewing) {
      $('booth-review').src = shots[index].url;
      $('booth-next').textContent = nextEmpty() < 0 ? '다 찍었어요' : '다음 컷';
    }
    paintSlots();
    void done;
  }

  function buildSlots() {
    var list = $('booth-slots');
    list.textContent = '';
    list.setAttribute('data-count', String(opts.cuts));
    for (var i = 0; i < opts.cuts; i++) {
      var li = el('li', 'slot');
      var num = el('span', 'slot-num', String(i + 1));
      var thumb = el('img', 'slot-thumb');
      thumb.alt = (i + 1) + '번째 컷';
      var btn = el('button', 'btn slot-retake', '다시 찍기');
      btn.type = 'button';
      btn.setAttribute('data-i', String(i));
      li.appendChild(num); li.appendChild(thumb); li.appendChild(btn);
      list.appendChild(li);
    }
  }

  function paintSlots() {
    var items = $('booth-slots').children;
    for (var i = 0; i < items.length; i++) {
      var li = items[i], s = shots[i];
      li.classList.toggle('is-now', i === index);
      li.classList.toggle('is-done', !!s);
      var img = li.querySelector('.slot-thumb');
      if (s) { if (img.getAttribute('src') !== s.url) img.src = s.url; img.hidden = false; }
      else { img.removeAttribute('src'); img.hidden = true; }
      var b = li.querySelector('.slot-retake');
      b.hidden = !s;
      b.disabled = phase === 'countdown';
    }
  }

  function nextEmpty() {
    for (var i = 0; i < shots.length; i++) if (!shots[i]) return i;
    return -1;
  }

  function startCountdown() {
    if (phase !== 'live') return;
    if (!ready()) { $('booth-wait').hidden = false; return; }
    ac();
    phase = 'countdown';
    paintShoot();
    var n = opts.timer;
    var my = token;
    var count = $('booth-count');

    function show(k) {
      count.hidden = false;
      count.textContent = String(k);
      count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop');
      playTick(k === 1);
    }
    show(n);
    for (var k = 1; k < n; k++) {
      (function (left) { later(function () { if (my === token) show(left); }, (n - left) * 1000); })(k);
    }
    // 찍히기 2초 전부터 짧은 영상 녹화
    later(function () {
      if (my !== token) return;
      if (rec) rec.cancel();
      rec = Clip.begin(drawFrame);
    }, Math.max(0, n * 1000 - CLIP_BEFORE));
    later(function () { if (my === token) snap(); }, n * 1000);
  }

  function snap() {
    var i = index;
    $('booth-count').hidden = true;
    flash();
    playShutter();

    var cv = document.createElement('canvas');
    cv.width = PHOTO_W; cv.height = PHOTO_H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, PHOTO_W, PHOTO_H);
    drawFrame(ctx, PHOTO_W, PHOTO_H);

    var old = shots[i];
    if (old) dropShot(old);
    var shot = { blob: null, url: cv.toDataURL('image/jpeg', 0.92), canvas: cv, clip: null, clipPending: false,
                 pose: opts.poseHint ? poses[i % poses.length].id : null };
    shots[i] = shot;
    // 사진 파일(Blob)은 뒤에서 천천히 만들어요
    cv.toBlob(function (b) { shot.blob = b; }, 'image/jpeg', 0.92);

    // 찍힌 뒤 0.5초 더 녹화하고 멈춰요
    var r = rec; rec = null;
    if (r) {
      shot.clipPending = true;
      var my = token;
      later(function () {
        r.end().then(function (clip) {
          shot.clipPending = false;
          if (my !== token || shots[i] !== shot) { if (clip) URL.revokeObjectURL(clip.url); return; }
          shot.clip = clip;
        });
      }, CLIP_AFTER);
    }

    phase = 'review';
    paintShoot();
    $('booth-next').focus({ preventScroll: true });
  }

  function flash() {
    var f = $('booth-flash');
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  function dropShot(s) {
    if (s.clip) URL.revokeObjectURL(s.clip.url);
    s.clip = null;
  }

  function retake(i) {
    if (phase === 'countdown') return;
    if (i == null) i = index;
    index = i;
    phase = 'live';
    paintShoot();
  }

  function next() {
    if (phase !== 'review') return;
    var n = nextEmpty();
    if (n < 0) { finish(); return; }
    index = n;
    phase = 'live';
    paintShoot();
    $('booth-shutter').focus({ preventScroll: true });
  }

  /* ---------- 3) 미리보기: 컷을 세로로 이어 붙여요 (프레임은 다음 단계) ---------- */
  function finish() {
    phase = 'done';
    var my = token;
    // 마지막 컷의 영상이 다 만들어질 때까지 잠깐 기다려요
    var wait = function () {
      if (my !== token) return;
      if (shots.some(function (s) { return s && s.clipPending; })) { later(wait, 100); return; }
      Camera.stop();
      video.srcObject = null;
      phase = 'decorate';
      panel('decorate');
      Decorate.open({
        cuts: shots.map(function (x) { return x.canvas; }),
        clips: shots.map(function (x) { return x.clip; }),
        frameId: opts.frame,
        date: new Date(),
        onFrame: function (id) { opts.frame = id; },
        onDone: function (r) { if (my === token) showDone(r); }
      });
    };
    wait();
  }

  /* ---------- 4) 완성: 사진과 네컷 영상을 나란히 ---------- */
  function clearFinal() {
    if (stripUrl) { URL.revokeObjectURL(stripUrl); stripUrl = null; }
    if (final && final.clip) URL.revokeObjectURL(final.clip.url);
    final = null;
    $('booth-strip').removeAttribute('src');
    var fv = $('booth-final-video');
    fv.pause(); fv.removeAttribute('src'); fv.load();
  }

  var saveBox = Saver.mount($('booth-save'), function () {
    var f = final;
    if (!f) return Promise.reject(new Error('완성된 사진이 없어요'));
    return (f.video || Promise.resolve(null)).then(function (clip) {
      return { kind: '네컷', image: f.blob, video: clip ? { blob: clip.blob, type: clip.type } : null, date: f.date || new Date() };
    });
  });

  function showDone(r) {
    var my = token;
    saveBox.reset();
    clearFinal();
    phase = 'done';
    final = r;
    final.date = new Date();
    final.clip = null;
    final.videoPending = !!r.video;
    stripUrl = URL.createObjectURL(r.blob);
    $('booth-strip').src = stripUrl;
    var clips = shots.filter(function (s) { return s.clip; }).length;
    var box = $('booth-video-box');
    box.hidden = !clips;
    $('booth-video-wait').hidden = false;
    $('booth-final-video').hidden = true;
    $('booth-clip-note').textContent = clips ? '네컷 영상도 만들고 있어요' : '';
    panel('done');
    $('booth-again').focus({ preventScroll: true });
    (r.video || Promise.resolve(null)).then(function (clip) {
      if (my !== token || final !== r) { if (clip) URL.revokeObjectURL(clip.url); return; }
      final.videoPending = false;
      final.clip = clip;
      $('booth-video-wait').hidden = true;
      if (!clip) { box.hidden = true; $('booth-clip-note').textContent = ''; return; }
      var fv = $('booth-final-video');
      fv.hidden = false;
      fv.src = clip.url;
      var pl = fv.play(); if (pl && pl.catch) pl.catch(function () {});
      $('booth-clip-note').textContent = '사진과 네컷 영상(' + (clip.ms / 1000).toFixed(1) + '초)이 준비됐어요';
    });
  }

  /* ---------- 정리 ---------- */
  function resetShots() {
    token += 1;
    clearTimers();
    if (rec) { rec.cancel(); rec = null; }
    shots.forEach(function (s) { if (s) dropShot(s); });
    shots = [];
    $('booth-count').hidden = true;
    clearFinal();
    Decorate.close();
  }

  function leave() {
    resetShots();
    Camera.stop();
    video.srcObject = null;
    phase = 'setup';
  }

  /* ---------- 버튼과 키 ---------- */
  $('booth-go').addEventListener('click', startShoot);
  $('booth-shutter').addEventListener('click', startCountdown);
  $('booth-retake').addEventListener('click', function () { retake(index); });
  $('booth-next').addEventListener('click', next);
  $('booth-again').addEventListener('click', toSetup);
  $('booth-redeco').addEventListener('click', function () {
    if (phase !== 'done' || !final) return;
    clearFinal();
    phase = 'decorate';
    panel('decorate');
    Decorate.resume();
  });
  $('booth-mirror').addEventListener('click', toggleMirror);
  $('booth-slots').addEventListener('click', function (e) {
    var b = e.target.closest('.slot-retake');
    if (b) retake(Number(b.getAttribute('data-i')));
  });

  document.addEventListener('keydown', function (e) {
    if (App.current() !== 'free' || $('booth-shoot').hidden) return;
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'live') startCountdown();
      else if (phase === 'review') next();
    } else if ((e.key === 'm' || e.key === 'M' || e.code === 'KeyM') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggleMirror();
    }
  });

  /* ---------- 카메라 준비 화면 ---------- */
  var WHY = {
    denied: '카메라 사용을 허용하지 않았어요. 아래처럼 허용해 주세요.',
    none: '카메라를 찾지 못했어요. 웹캠이 꽂혀 있는지 봐 주세요. 없으면 체험 모드로 연습할 수 있어요.',
    busy: '다른 프로그램(줌, 팀즈 등)이 카메라를 쓰고 있어요. 그 프로그램을 끄고 다시 해 보세요.',
    insecure: '카메라는 https 주소에서만 켤 수 있어요. 학습 앱 모음 주소로 열어 주세요.',
    unknown: '카메라를 켜지 못했어요. 아래처럼 허용됐는지 봐 주세요.'
  };

  function paintHelp() {
    var reason = Camera.lastReason || 'unknown';
    $('camhelp-why').textContent = WHY[reason] || WHY.unknown;
    var b = Camera.browser();
    Array.prototype.forEach.call(document.querySelectorAll('.howto'), function (card) {
      var mine = card.getAttribute('data-browser') === b;
      card.classList.toggle('is-mine', mine);
      var tag = card.querySelector('.howto-mine');
      if (mine && !tag) card.querySelector('.howto-name').appendChild(el('span', 'howto-mine', '지금 쓰는 브라우저'));
      if (!mine && tag) tag.remove();
    });
    // 카메라가 없으면 체험 모드를 앞에 세워요
    var fakeFirst = reason === 'none' || reason === 'insecure';
    $('camhelp-fake').classList.toggle('btn-go', fakeFirst);
    $('camhelp-retry').classList.toggle('btn-go', !fakeFirst);
    $('camhelp-fake').parentNode.insertBefore(fakeFirst ? $('camhelp-fake') : $('camhelp-retry'),
      $('camhelp-fake').parentNode.firstChild);
  }

  // 카메라 준비 화면에서 [다시 해 보기]를 누르면 온 곳(자유 네컷·모둠 단체사진)으로 돌아가 바로 다시 켜요
  var helpFrom = 'free';
  $('camhelp-retry').addEventListener('click', function () { Camera.retry = helpFrom; App.go(helpFrom); });
  $('camhelp-fake').addEventListener('click', function () {
    Store.set({ fakeCamera: true });
    Camera.retry = helpFrom;
    App.go(helpFrom);
  });

  /* ---------- 화면이 바뀔 때 ---------- */
  App.onScreen(function (name, prev) {
    if (prev === 'free' && name !== 'free') leave();
    if (name === 'camera') { if (prev === 'free' || prev === 'group') helpFrom = prev; paintHelp(); }
    if (name === 'free') {
      if (Camera.retry === 'free') { Camera.retry = null; startShoot(); }
      else toSetup();
    }
  });

  // 확인(테스트)용으로 지금 상태를 볼 수 있게
  window.Booth = {
    state: function () {
      return {
        phase: phase, index: index, opts: opts,
        final: final && { w: final.canvas.width, h: final.canvas.height, hasBlob: !!final.blob, frameId: final.frameId,
          videoPending: !!final.videoPending, videoMs: final.clip ? final.clip.ms : null, videoUrl: final.clip ? final.clip.url : null, videoType: final.clip ? final.clip.type : null },
        shots: shots.map(function (s) {
          return s && { pose: s.pose, hasBlob: !!s.blob, clipMs: s.clip ? s.clip.ms : null,
                        clipType: s.clip ? s.clip.type : null, clipUrl: s.clip ? s.clip.url : null,
                        clipPending: s.clipPending };
        })
      };
    },
    POSES: POSES,
    sound: { shutter: playShutter, tick: playTick, ctx: ac, on: soundOn },
    finalCanvas: function () { return final && final.canvas; }
  };
})();
