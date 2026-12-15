/* 우리반 찰칵 사진관 — 체험 모드 (가짜 카메라)
   웹캠이 없어도 연습할 수 있게, 캔버스에 동글동글한 친구들이 천천히 움직이는 화면을 그려
   진짜 카메라처럼 영상(MediaStream)으로 내보내요.
   FakeCamera.start() → MediaStream, FakeCamera.stop() */
(function () {
  'use strict';

  var W = 1280, H = 720, FPS = 30;
  var C = { ink: '#26344F', paper: '#FFF8EE', coral: '#FF6B5B', mint: '#5DBFA8' };

  // 동글이 친구들: 몸 색, 크기, 움직임 빠르기
  var FRIENDS = [
    { body: C.coral, r: 104, x: 0.20, speed: 0.55, phase: 0.0, face: 'smile' },
    { body: C.mint,  r: 128, x: 0.42, speed: 0.42, phase: 1.7, face: 'wow' },
    { body: C.ink,   r: 96,  x: 0.63, speed: 0.61, phase: 3.1, face: 'smile' },
    { body: C.coral, r: 84,  x: 0.83, speed: 0.48, phase: 4.4, face: 'wink' }
  ];

  var canvas = null, ctx = null, stream = null, raf = 0, timer = 0, t0 = 0;

  function drawFriend(f, t) {
    var s = t * f.speed + f.phase;
    var cx = W * f.x + Math.sin(s) * 46;
    var bounce = Math.abs(Math.sin(s * 1.6)) * 26;
    var cy = H * 0.66 - bounce;
    var squash = 1 + Math.sin(s * 3.2) * 0.04;
    var r = f.r;
    var faceInk = f.body === C.ink ? C.paper : C.ink;

    // 그림자
    ctx.fillStyle = C.ink;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.ellipse(cx, H * 0.66 + r * 0.92, r * (0.8 - bounce / 300), r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 몸
    ctx.fillStyle = f.body;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * squash, r / squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 눈 (가끔 깜빡)
    var blink = (Math.sin(s * 2.3) > 0.97);
    var look = Math.sin(s * 0.8) * r * 0.08;
    ctx.fillStyle = faceInk;
    [-1, 1].forEach(function (side) {
      var ex = cx + side * r * 0.32 + look, ey = cy - r * 0.12;
      if (blink || (f.face === 'wink' && side === 1)) {
        ctx.fillRect(ex - r * 0.1, ey - 3, r * 0.2, 7);
      } else {
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 볼
    ctx.fillStyle = f.body === C.coral ? C.paper : C.coral;
    ctx.globalAlpha = 0.85;
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.arc(cx + side * r * 0.56 + look, cy + r * 0.14, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 입
    ctx.strokeStyle = faceInk;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (f.face === 'wow') {
      ctx.fillStyle = faceInk;
      ctx.ellipse(cx + look, cy + r * 0.3, r * 0.1, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(cx + look, cy + r * 0.14, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }

  function draw() {
    var t = (performance.now() - t0) / 1000;
    // 바탕: 크림 벽, 민트 바닥, 천천히 흐르는 점무늬
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.mint;
    ctx.globalAlpha = 0.35;
    for (var y = 40; y < H * 0.62; y += 80) {
      for (var x = -80; x < W + 80; x += 80) {
        var ox = ((t * 12) % 80) + ((y / 80) % 2) * 40;
        ctx.beginPath();
        ctx.arc(x + ox, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.mint;
    ctx.fillRect(0, H * 0.84, W, H * 0.16);
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, H * 0.84, W, 6);

    FRIENDS.forEach(function (f) { drawFriend(f, t); });

    // 왼쪽 위 글씨: 좌우 반전이 잘 되는지 보이게 글자를 넣어요
    // (사진은 가운데 4:3만 쓰니까 x 160~1120 안쪽에 둬요)
    ctx.fillStyle = C.ink;
    ctx.fillRect(196, 30, 214, 64);
    ctx.fillStyle = C.paper;
    ctx.font = '40px Jua, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('체험 모드', 216, 64);
  }

  function loop() {
    draw();
    raf = requestAnimationFrame(loop);
  }

  window.FakeCamera = {
    isOn: function () { return !!stream; },
    start: function () {
      if (stream) return stream;
      canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      ctx = canvas.getContext('2d');
      if (!canvas.captureStream) throw new Error('captureStream 없음');
      t0 = performance.now();
      draw();
      stream = canvas.captureStream(FPS);
      raf = requestAnimationFrame(loop);
      // 탭이 가려져 requestAnimationFrame이 멈출 때를 대비해 천천히라도 계속 그려요
      timer = setInterval(function () { if (document.hidden) draw(); }, 1000 / 5);
      return stream;
    },
    stop: function () {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
      stream = null; canvas = null; ctx = null;
    }
  };
})();
