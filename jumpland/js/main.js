/* =========================================================
   main.js : 게임을 시작하고, 1초에 60번 계산하고, 화면에 그려요.
   상태(state)
     'menu'   시작 화면·모드·섬 지도 (게임은 멈춰 있어요)
     'play'   노는 중
     'paused' 멈춤 화면
     'oops'   하트가 0이 되어 '다시 해 볼까?' 안내 중
     'goal'   무지개 문이 빛나는 중 (잠깐 뒤 결과 화면)
     'result' 결과 화면
   ========================================================= */
var Game = (function () {
  var W = CONFIG.WIDTH;
  var H = CONFIG.HEIGHT;
  var T = CONFIG.TILE;
  var STEP_MS = 1000 / CONFIG.STEPS_PER_SECOND;
  var OOPS_STEPS = secondsToSteps(CONFIG.OOPS_TIME);
  var oopsToken = 0;
  var GOAL_STEPS = secondsToSteps(CONFIG.GOAL_TIME);
  var TITLE_STEPS = secondsToSteps(CONFIG.TITLE_TIME);

  var canvas, ctx;
  var level = null, player = null, levelIndex = 0;
  var tileLayer = null;   // 땅 그림을 미리 그려 둔 캔버스 (매번 다시 그리지 않아서 빨라요)
  var camX = 0, camY = 0;
  var state = 'menu';
  var checkpoint = null;  // 중간 깃발에 닿으면 여기서 다시 시작
  var timer = 0;          // oops·goal 상태에서 남은 시간
  var titleTimer = 0;     // 스테이지 이름 띠를 보여 줄 남은 시간
  var frozen = false;     // 세로 화면일 때 잠깐 멈춤
  var tick = 0;
  var hintShown = null;

  var el = {};

  // ---------- 화면 크기: 정수 배율로 꽉 차게 ----------
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    // 실제 화면 점(기기 픽셀) 기준으로 몇 배까지 키울 수 있나요?
    var scale = Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H));
    if (scale < 1) scale = 1;
    canvas.style.width = (W * scale) / dpr + 'px';
    canvas.style.height = (H * scale) / dpr + 'px';

    // 태블릿·휴대폰을 세로로 들면 안내
    var isTouch = document.body.classList.contains('touch');
    var showRotate = isTouch && vh > vw;
    el.rotate.classList.toggle('hidden', !showRotate);
    frozen = showRotate;
    if (frozen) Input.clear();
  }

  function setState(s) {
    state = s;
    document.body.classList.toggle('playing', s === 'play');
  }

  // ---------- 스테이지 시작 ----------
  function start(index) {
    levelIndex = index;
    var mode = SaveData.data.mode || 'sprout';
    level = parseLevel(LEVELS[index], mode);
    player = new Player(level);
    Items.setup(level);
    Enemies.setup(level);
    Platforms.setup(level);
    tileLayer = buildTileLayer(level);
    checkpoint = null;
    camY = level.pixelHeight - H;   // 땅이 화면 아래에 오도록
    camX = targetCamX(true);
    el.oops.classList.add('hidden');
    hideHint();
    Input.clear();
    Screens.show(null);
    dropFocus();
    setState('play');
    // 스테이지 이름 띠
    Screens.pixelText(document.getElementById('stage-title-id'), 'STAGE ' + level.id);
    document.getElementById('stage-title-name').textContent = level.name;
    el.stageTitle.classList.remove('hidden');
    titleTimer = TITLE_STEPS;
  }

  function targetCamX(noLook) {
    var look = noLook ? 0 : player.facing * CONFIG.CAMERA_LOOK_AHEAD;
    var x = player.x + player.width / 2 - W / 2 + look;
    return Math.max(0, Math.min(level.pixelWidth - W, x));
  }

  // ---------- 멈춤 / 계속 / 다시 / 지도로 ----------
  // 게임 중에는 버튼에 키보드 초점이 남지 않게 (스페이스가 버튼을 누르지 않도록)
  function dropFocus() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function pause() {
    if (state !== 'play') return;
    setState('paused');
    Input.clear();
    hideHint();
    titleTimer = 0;
    el.stageTitle.classList.add('hidden');
    Screens.show('screen-pause');
  }

  function resume() {
    if (state !== 'paused') return;
    Screens.show(null);
    Input.clear();
    dropFocus();
    setState('play');
  }

  function retry() { start(levelIndex); }

  function toMap() {
    level = null;
    player = null;
    setState('menu');
    el.stageTitle.classList.add('hidden');
    el.oops.classList.add('hidden');
    hideHint();
    Screens.show('screen-map');
  }

  function next() {
    var n = levelIndex + 1;
    if (LEVELS[n] && SaveData.isOpen(n)) start(n);
    else toMap();
  }

  // ---------- 골인 → 결과 ----------
  function reachGoal() {
    setState('goal');
    timer = GOAL_STEPS;
    hideHint();
    Input.clear();
  }

  function showResult() {
    setState('result');
    var rating = Items.rating();
    SaveData.clearStage(level.id, rating, level.modeKey);
    var isLast = levelIndex === LEVELS.length - 1;
    Screens.showResult({
      id: level.id,
      collected: Items.collected,
      total: Items.total,
      rating: rating,
      big: Items.bigCount,
      hasNext: !!LEVELS[levelIndex + 1],
      allDone: isLast
    });
  }

  // ---------- 하트가 0이 되었을 때 ----------
  function startOops() {
    setState('oops');
    timer = OOPS_STEPS;
    hideHint();
    el.oopsSub.textContent = checkpoint ? '깃발에서 다시 시작해요' : '처음 자리에서 다시 시작해요';
    el.oops.classList.remove('hidden');
    // 빈 하트가 하나씩 다시 채워져요 (하트 가득 채워 다시 시작한다는 뜻)
    var cv = document.getElementById('oops-hearts');
    var full = Sprites.images.heart, empty = Sprites.images.heartEmpty;
    cv.width = full.width * 3 + 6;
    cv.height = full.height;
    var g = cv.getContext('2d');
    for (var i = 0; i < 3; i++) g.drawImage(empty, i * (full.width + 3), 0);
    var token = oopsToken = oopsToken + 1;
    for (var n = 0; n < CONFIG.HEARTS && n < 3; n++) {
      (function (n) {
        setTimeout(function () {
          if (token !== oopsToken) return;
          g.clearRect(n * (full.width + 3), 0, full.width, full.height);
          g.drawImage(full, n * (full.width + 3), 0);
        }, 450 + n * 300);
      })(n);
    }
  }

  // 마지막 깃발(없으면 시작 위치)에서 하트 가득 채워 다시 시작. 처음부터 다시 하지 않아요.
  function endOops() {
    el.oops.classList.add('hidden');
    player.hearts = CONFIG.HEARTS;
    player.placeOnTile(checkpoint || level.start);
    player.invincible = INVINCIBLE_STEPS;
    camX = targetCamX(true);
    setState('play');
  }

  // 구멍에 떨어졌을 때: 바로 앞 발판에서 다시 (도전 모드는 하트 1개 줄어요)
  function fellInHole() {
    if (level.mode.fallCostsHeart) {
      player.hearts = Math.max(0, player.hearts - 1);
      Sound.play('hurt');
      if (player.hearts === 0) {
        player.placeOnTile(checkpoint || level.start); // 안내 뒤에 깃발에서
        startOops();
        return;
      }
    }
    var safe = player.safe;
    player.placeAt(safe.x, safe.y);
    player.invincible = INVINCIBLE_STEPS;
  }

  // ---------- 새싹 모드 힌트 ----------
  function updateHint() {
    if (!level.hints.length) return;
    var pc = (player.x + player.width / 2) / T;
    var found = null;
    for (var i = 0; i < level.hints.length; i++) {
      if (Math.abs(level.hints[i].col + 0.5 - pc) <= 3.5) { found = level.hints[i]; break; }
    }
    if (found !== hintShown) {
      hintShown = found;
      if (found) {
        el.hint.textContent = found.text;
        el.hint.classList.remove('hidden');
      } else {
        el.hint.classList.add('hidden');
      }
    }
    if (found) placeHint();
  }

  // 말풍선이 콩이를 가리면 화면 아래쪽으로 옮겨요.
  function placeHint() {
    var r = canvas.getBoundingClientRect();
    var k = r.height / H;                               // 게임 1픽셀 = 화면 몇 픽셀
    var top = r.top + (player.y - camY) * k;            // 콩이 머리
    var bottom = r.top + (player.y + player.height - camY) * k;
    var low = el.hint.classList.contains('low');
    var hintBottom = 10 + el.hint.offsetHeight + 14 + 6; // 위에 있을 때 말풍선 아래 끝
    var hintTop = window.innerHeight - (10 + el.hint.offsetHeight + 14 + 6);
    // 지금 자리에서 콩이와 겹칠 때만 옮겨요 (왔다 갔다 깜빡이지 않게)
    if (!low && top < hintBottom) el.hint.classList.add('low');
    else if (low && bottom > hintTop) el.hint.classList.remove('low');
  }

  function hideHint() {
    hintShown = null;
    el.hint.classList.add('hidden');
  }

  // ---------- 1/60초마다 한 번 ----------
  function update() {
    tick++;
    if (!level) return;
    if (titleTimer > 0 && --titleTimer === 0) el.stageTitle.classList.add('hidden');

    if (state === 'play') {
      Platforms.update();
      var fell = player.update();
      Enemies.update(level, player);
      if (fell === 'fell') {
        fellInHole();
      } else {
        var hit = Enemies.touch(player);
        for (var i = 0; i < hit.stomped; i++) Items.addStar(player.x + player.width / 2, player.y + player.height);
        if (hit.hurt && player.hurt(hit.fromX)) startOops();
      }
      if (state === 'play') {
        var ev = Items.update(player, level);
        if (ev === 'flag') checkpoint = Items.flag.spawn;
        if (ev === 'goal') reachGoal();
      }
      if (state === 'play') updateHint();
    } else if (state === 'oops') {
      Platforms.update();
      Enemies.update(level, null);
      Items.update(null, level);
      if (--timer <= 0) endOops();
    } else if (state === 'goal') {
      Items.update(null, level);
      if (--timer <= 0) showResult();
    } else if (state === 'result') {
      Items.update(null, level); // 무지개 문 빛 고리가 끝까지 퍼지고 사라져요
    }
    // 카메라가 콩이를 부드럽게 따라가요.
    camX += (targetCamX(false) - camX) * CONFIG.CAMERA_FOLLOW;
  }

  // ---------- 땅 그림 미리 그리기 ----------
  function buildTileLayer(lv) {
    var c = document.createElement('canvas');
    c.width = lv.pixelWidth;
    c.height = lv.pixelHeight;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    var navy = CONFIG.COLORS[4];
    function solidAt(r, col) {
      if (r < 0 || r >= lv.rows || col < 0 || col >= lv.cols) return false;
      var t = lv.tiles[r][col];
      return t === '#' || t === 'i';
    }
    for (var r = 0; r < lv.rows; r++) {
      for (var col = 0; col < lv.cols; col++) {
        var t = lv.tiles[r][col];
        var x = col * T, y = r * T;
        if (t === 'b') {
          Sprites.draw(g, 'bridge', x, y, false);
          continue;
        }
        if (t !== '#' && t !== 'i') continue;
        if (t === 'i') Sprites.draw(g, 'ice', x, y, false);
        else Sprites.draw(g, solidAt(r - 1, col) || r === 0 ? 'groundInner' : 'groundTop', x, y, false);
        // 옆이나 아래가 비어 있으면 남색 테두리
        g.fillStyle = navy;
        if (col > 0 && !solidAt(r, col - 1)) g.fillRect(x, y, 1, T);
        if (col < lv.cols - 1 && !solidAt(r, col + 1)) g.fillRect(x + T - 1, y, 1, T);
        if (r < lv.rows - 1 && !solidAt(r + 1, col)) g.fillRect(x, y + T - 1, T, 1);
        if (t === 'i' && r > 0 && !solidAt(r - 1, col)) g.fillRect(x, y, T, 1);
      }
    }
    return c;
  }

  // ---------- 그리기 ----------
  // 섬마다 배경 무늬만 달라요: 구름 / 나무 / 얼음 결정 / 별
  function drawBackground(theme, cx) {
    ctx.fillStyle = CONFIG.COLORS[1];
    ctx.fillRect(0, 0, W, H);
    var i, x, span;
    if (theme === 'forest') {
      span = 400;
      var trees = [[10, 70], [70, 86], [130, 64], [200, 80], [260, 72], [330, 88]];
      for (i = 0; i < trees.length; i++) {
        x = ((trees[i][0] - cx * 0.35) % span + span) % span - 30;
        Sprites.draw(ctx, 'tree', x, trees[i][1], false);
        ctx.fillStyle = CONFIG.COLORS[2];
        ctx.fillRect(Math.round(x) + 7, trees[i][1] + 16, 2, H);
      }
    } else if (theme === 'ice') {
      span = 360;
      var crystals = [[20, 30], [90, 60], [150, 24], [210, 80], [280, 44], [330, 100], [60, 110], [250, 120]];
      for (i = 0; i < crystals.length; i++) {
        x = ((crystals[i][0] - cx * 0.25) % span + span) % span - 20;
        if ((tick + i * 37) % 160 < 140) Sprites.draw(ctx, 'crystal', x, crystals[i][1], false);
      }
    } else if (theme === 'castle') {
      span = 340;
      var stars = [[15, 20], [60, 50], [110, 14], [160, 40], [205, 70], [250, 22], [300, 56], [40, 90], [190, 100], [280, 96]];
      for (i = 0; i < stars.length; i++) {
        x = ((stars[i][0] - cx * 0.2) % span + span) % span - 20;
        if ((tick + i * 23) % 120 < 100) Sprites.draw(ctx, 'twinkle', x, stars[i][1], false);
      }
    }
    if (theme !== 'ice') {
      // 구름은 천천히 움직여서 멀리 있는 것처럼 보여요.
      var clouds = theme === 'field' ? [[20, 22], [120, 40], [210, 16], [300, 34], [390, 24]] : [[60, 18], [260, 30]];
      span = 420;
      for (i = 0; i < clouds.length; i++) {
        x = ((clouds[i][0] - cx * 0.3) % span + span) % span - 30;
        Sprites.draw(ctx, 'cloud', x, clouds[i][1], false);
      }
    }
  }

  function drawHints(cx, cy) {
    for (var i = 0; i < level.hints.length; i++) {
      var h = level.hints[i];
      var x = h.col * T + 3 - cx;
      if (x < -16 || x > W + 16) continue;
      var bob = Math.round(Math.sin(tick / 8) * 2);
      Sprites.draw(ctx, 'arrow', x - 1, h.row * T - 2 + bob - cy, false);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = CONFIG.COLORS[4];
    ctx.fillRect(x, y, w + 2, h + 2);
    ctx.fillStyle = CONFIG.COLORS[2];
    ctx.fillRect(x + 1, y + 1, w, h);
  }

  function drawHud() {
    // 왼쪽 위: 별사탕 몇 개 모았나요? (크게)
    var text = String(Items.collected);
    var small = '/' + Items.total;
    var big = 3;
    var w = 4 + 12 + 4 + Sprites.textWidth(text, big) + 3 + Sprites.textWidth(small, 1) + 5;
    panel(3, 3, w, 20);
    Sprites.draw(ctx, 'star', 8, 8, false);
    Sprites.drawText(ctx, text, 24, 7, big);
    Sprites.drawText(ctx, small, 24 + Sprites.textWidth(text, big) + 3, 16, 1);

    // 그 아래: 하트
    var hw = 6 + CONFIG.HEARTS * 11;
    panel(3, 27, hw, 12);
    for (var i = 0; i < CONFIG.HEARTS; i++) {
      Sprites.draw(ctx, i < player.hearts ? 'heart' : 'heartEmpty', 8 + i * 11, 30, false);
    }
    // 하트 옆: 숨은 큰 별 3칸
    var bx = 3 + hw + 5;
    panel(bx, 27, 30, 12);
    for (var k = 0; k < 3; k++) {
      Sprites.draw(ctx, k < Items.bigCount ? 'miniStar' : 'miniStarEmpty', bx + 4 + k * 9, 30, false);
    }
    // 아이템: 깃털 남은 시간, 방패
    var ix = bx + 37;
    if (player.feather > 0) {
      var sec = String(Math.ceil(player.feather / CONFIG.STEPS_PER_SECOND));
      var fw = 14 + Sprites.textWidth(sec, 1) + 3;
      panel(ix, 27, fw, 12);
      Sprites.draw(ctx, 'feather', ix + 2, 28, false);
      Sprites.drawText(ctx, sec, ix + 14, 31, 1);
      ix += fw + 5;
    }
    if (player.shield) {
      panel(ix, 27, 14, 12);
      Sprites.draw(ctx, 'bubble', ix + 3, 28, false);
    }
  }

  // 메뉴 화면 뒤에 보이는 들판 그림
  function drawMenuBackdrop() {
    drawBackground('field', tick * 0.6);
    var g = H - 2 * T;
    for (var x = -((tick * 0.6) % T); x < W; x += T) {
      Sprites.draw(ctx, 'groundTop', x, g, false);
      Sprites.draw(ctx, 'groundInner', x, g + T, false);
    }
    var hop = Math.abs(Math.sin(tick / 18)) * 10;
    Sprites.draw(ctx, hop > 2 ? 'kongiJump' : 'kongiWalk1', 60, g - 16 - hop, false);
    Sprites.draw(ctx, 'star', 110, g - 30 + Math.round(Math.sin(tick / 12) * 2), false);
    Sprites.draw(ctx, 'star', 140, g - 40 + Math.round(Math.sin(tick / 12 + 1) * 2), false);
  }

  function render() {
    if (!level) { drawMenuBackdrop(); return; }
    var cx = Math.round(camX);
    var cy = Math.round(camY);
    drawBackground(level.theme, cx);
    // 땅: 화면에 보이는 부분만 한 번에 그려요
    var sw = Math.min(W, tileLayer.width - cx);
    ctx.drawImage(tileLayer, cx, cy, sw, H, 0, 0, sw, H);
    Platforms.draw(ctx, cx, cy);
    Items.draw(ctx, cx, cy);
    Enemies.draw(ctx, cx, cy);
    if (state !== 'goal' || Math.floor(timer / 5) % 2 === 0 || timer < 20) player.draw(ctx, cx, cy, tick);
    drawHints(cx, cy);
    drawHud();
  }

  // ---------- 고정 간격 반복 ----------
  var last = 0;
  var acc = 0;
  function frame(now) {
    if (!last) last = now;
    var dt = now - last;
    last = now;
    if (dt > 250) dt = 250; // 탭을 오래 비웠다 돌아와도 갑자기 뛰지 않게
    if (!frozen) {
      acc += dt;
      var steps = 0;
      while (acc >= STEP_MS && steps < 5) {
        update();
        acc -= STEP_MS;
        steps++;
      }
      if (steps === 5) acc = 0; // 너무 밀리면 따라잡지 않고 버려요 (느린 기기에서 멈칫 방지)
    }
    render();
    requestAnimationFrame(frame);
  }

  // ---------- 준비 ----------
  function boot() {
    canvas = document.getElementById('game');
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false; // 픽셀이 흐려지지 않게

    ['rotate', 'oops', 'hint'].forEach(function (id) { el[id] = document.getElementById(id); });
    el.oopsSub = document.getElementById('oops-sub');
    el.stageTitle = document.getElementById('stage-title');

    SaveData.load();
    Sprites.init();
    Input.setup();
    Screens.init();

    // 멈춤: P 또는 Esc, 오른쪽 위 멈춤 버튼
    window.addEventListener('keydown', function (e) {
      if (e.defaultPrevented) return;
      if ((e.code === 'KeyP' || e.key === 'Escape' || e.key === 'Esc' || e.key === 'p' || e.key === 'P') && state === 'play') {
        e.preventDefault();
        pause();
      }
    });
    document.getElementById('btn-pause').addEventListener('click', function (e) {
      Sound.play('button');
      e.currentTarget.blur();
      pause();
    });

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    // 다른 탭으로 가거나 화면이 꺼지면 멈춤 화면으로
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        Input.clear();
        pause();
      }
    });
    window.addEventListener('blur', function () { pause(); });

    Screens.show('screen-title');
    resize();
    // 처음 터치하면 터치 버튼이 보이게 되니 크기도 다시 확인
    document.addEventListener('pointerdown', function () { setTimeout(resize, 0); }, { once: true });
    requestAnimationFrame(frame);
  }

  window.addEventListener('load', boot);

  // 다른 파일(screens.js)에서 쓰는 기능
  return {
    start: start,
    pause: pause,
    resume: resume,
    retry: retry,
    toMap: toMap,
    next: next,
    // 확인용: 브라우저 콘솔에서 Game.debug.player 등을 볼 수 있어요.
    debug: {
      get player() { return player; },
      get level() { return level; },
      get state() { return state; },
      get checkpoint() { return checkpoint; },
      get camX() { return camX; }
    }
  };
})();
