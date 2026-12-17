/* =========================================================
   screens.js : 게임 밖 화면들
   시작 화면 → 모드 고르기 → 섬 지도 → (게임) → 결과
   게임 중에는 멈춤 화면. 섬 지도에는 톱니바퀴 설정.
   - 메뉴는 손가락으로 누르거나, 방향키로 고르고 엔터로 눌러요.
   - 시작 화면 제목을 5번 연속 누르면 모든 스테이지가 열려요(선생님용).
   ========================================================= */
var ICONS = {
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1.5c.8 0 1.5.7 1.5 1.5v9c0 .8-.7 1.5-1.5 1.5h-13C4.7 22 4 21.3 4 20.5v-9c0-.8.7-1.5 1.5-1.5zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/></svg>'
};

var Screens = {
  current: null,      // 지금 방향키로 고를 수 있는 화면의 id
  back: null,         // 설정을 닫으면 돌아갈 화면
  titleTaps: 0,
  titleTapTime: 0,

  el: function (id) { return document.getElementById(id); },

  init: function () {
    var self = this;
    // data-act 가 붙은 버튼을 누르면 act 이름으로 처리해요.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      Sound.play('button');
      self.action(btn.getAttribute('data-act'), btn);
    });

    // 선생님용: 제목을 5번 연속 누르기
    this.el('title-text').addEventListener('click', function () {
      var now = Date.now();
      self.titleTaps = (now - self.titleTapTime < 1500) ? self.titleTaps + 1 : 1;
      self.titleTapTime = now;
      if (self.titleTaps >= 5) {
        self.titleTaps = 0;
        SaveData.setUnlockAll(true);
        Sound.play('bigstar');
        self.toast('선생님 모드: 모든 스테이지가 열렸어요!');
      }
    });

    // 방향키로 고르기, 엔터로 누르기, Esc로 닫기
    window.addEventListener('keydown', function (e) { self.onKey(e); });
    window.addEventListener('resize', function () { if (self.current === 'qr-view') self.sizeQr(); });

    // 레트로 창의 픽셀 글자 띠(PAUSE, SETTINGS)와 작은 그림
    var heads = document.querySelectorAll('canvas[data-pixel-text]');
    for (var h = 0; h < heads.length; h++) this.pixelText(heads[h], heads[h].getAttribute('data-pixel-text'));
    var pics = document.querySelectorAll('.retro-kongi[data-sprite], .retro-phone[data-sprite]');
    for (var q = 0; q < pics.length; q++) pics[q].getContext('2d').drawImage(Sprites.images[pics[q].getAttribute('data-sprite')], 0, 0);

    // 시작 화면의 콩이 그림
    var c = this.el('title-kongi');
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(Sprites.images.kongiIdle, 0, 0);
  },

  // 큰 화면 하나만 보여 주기 (null이면 모두 숨김 = 게임 중)
  show: function (id) {
    var all = ['screen-title', 'screen-mode', 'screen-map', 'settings', 'screen-result', 'screen-pause', 'qr-view'];
    for (var i = 0; i < all.length; i++) this.el(all[i]).classList.toggle('hidden', all[i] !== id);
    this.current = id;
    document.body.classList.toggle('in-menu', !!id);
    if (id === 'screen-map') this.buildMap();
    if (id === 'screen-mode') this.refreshModes();
    if (id === 'settings' || id === 'screen-pause') this.refreshSound();
    if (id) this.focusFirst();
  },

  focusFirst: function () {
    var box = this.el(this.current);
    if (!box) return;
    var first = box.querySelector('[data-first]:not([disabled])') || this.buttons()[0];
    if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 30);
  },

  buttons: function () {
    var box = this.el(this.current);
    if (!box) return [];
    var list = box.querySelectorAll('button:not([disabled])');
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].offsetParent !== null) out.push(list[i]);
    }
    return out;
  },

  // 방향키: 그 방향에 있는 가장 가까운 버튼으로
  onKey: function (e) {
    if (!this.current) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Esc') {
      if (this.current === 'settings') { e.preventDefault(); this.closeSettings(); }
      else if (this.current === 'screen-pause') { e.preventDefault(); Game.resume(); }
      else if (this.current === 'qr-view') { e.preventDefault(); this.show('screen-title'); }
      return;
    }
    var dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    var d = dirs[k];
    if (!d) return;
    e.preventDefault();
    var list = this.buttons();
    if (!list.length) return;
    var cur = document.activeElement;
    if (list.indexOf(cur) < 0) { list[0].focus(); return; }
    var r = cur.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var best = null, bestScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      if (list[i] === cur) continue;
      var b = list[i].getBoundingClientRect();
      var dx = b.left + b.width / 2 - cx, dy = b.top + b.height / 2 - cy;
      var along = dx * d[0] + dy * d[1];          // 가고 싶은 방향으로 얼마나
      if (along <= 4) continue;
      var side = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); // 옆으로 벗어난 정도
      var score = along + side * 2;
      if (score < bestScore) { bestScore = score; best = list[i]; }
    }
    if (!best) {
      // 그 방향에 없으면 순서대로 다음/이전
      var idx = list.indexOf(cur) + (d[0] + d[1] > 0 ? 1 : -1);
      best = list[(idx + list.length) % list.length];
    }
    best.focus();
    Sound.play('button');
  },

  toast: function (text) {
    var t = this.el('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  },

  // ---------- 버튼마다 할 일 ----------
  action: function (act, btn) {
    if (act === 'start') {
      this.show(SaveData.data.mode ? 'screen-map' : 'screen-mode');
    } else if (act === 'mode-sprout' || act === 'mode-challenge') {
      SaveData.setMode(act === 'mode-sprout' ? 'sprout' : 'challenge');
      this.show('screen-map');
    } else if (act === 'stage') {
      Game.start(parseInt(btn.getAttribute('data-index'), 10));
    } else if (act === 'settings') {
      this.back = 'screen-map';
      this.show('settings');
    } else if (act === 'reset-sprout' || act === 'reset-challenge') {
      this.askReset(act === 'reset-sprout' ? 'sprout' : 'challenge', btn);
    } else if (act === 'show-qr') {
      this.show('qr-view');
      this.sizeQr();
    } else if (act === 'close-qr') {
      this.show('screen-title');
    } else if (act === 'close-settings') {
      this.closeSettings();
    } else if (act === 'change-mode') {
      this.show('screen-mode');
    } else if (act === 'sound') {
      SaveData.setSound(!SaveData.data.sound);
      Sound.unlock();
      Sound.play('button');
      this.refreshSound();
    } else if (act === 'relock') {
      SaveData.setUnlockAll(false);
      this.refreshSound();
      this.toast('다시 잠갔어요. 깬 스테이지까지만 열려요.');
    } else if (act === 'title') {
      this.show('screen-title');
    } else if (act === 'resume') {
      Game.resume();
    } else if (act === 'retry') {
      Game.retry();
    } else if (act === 'to-map') {
      Game.toMap();
    } else if (act === 'next') {
      Game.next();
    }
  },

  closeSettings: function () {
    this.show(this.back || 'screen-map');
  },

  // 소리 버튼 글자, 다시 잠그기 버튼
  refreshSound: function () {
    var on = SaveData.data.sound;
    var btns = document.querySelectorAll('[data-act="sound"]');
    for (var i = 0; i < btns.length; i++) btns[i].textContent = on ? '소리: 켜짐' : '소리: 꺼짐';
    var relock = this.el('btn-relock');
    if (relock) relock.classList.toggle('hidden', !SaveData.data.unlockAll);
    var modeName = this.el('settings-mode');
    if (modeName) modeName.textContent = SaveData.data.mode ? CONFIG.MODES[SaveData.data.mode].name : '';
  },

  // ---------- 모드 고르기: 모드마다 기록과 '처음부터' 버튼 ----------
  refreshModes: function () {
    var self = this;
    ['sprout', 'challenge'].forEach(function (m) {
      var sum = SaveData.summary(m);
      self.el('prog-' + m).textContent = '깬 스테이지 ' + sum.done + '/' + sum.total + ' · 별 ' + sum.stars + '/' + (sum.total * 3);
      var btn = self.el('reset-' + m);
      btn.disabled = sum.done === 0 && sum.stars === 0;
      self.disarmReset(btn);
    });
  },

  // 실수로 지우지 않게: 한 번 누르면 '한 번 더 누르면 지워져요', 3초 안에 또 누르면 지워요.
  askReset: function (mode, btn) {
    var self = this;
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed');
      btn.textContent = '한 번 더 누르면 지워져요';
      clearTimeout(btn._timer);
      btn._timer = setTimeout(function () { self.disarmReset(btn); }, 3000);
      return;
    }
    SaveData.resetMode(mode);
    this.refreshModes();
    this.toast(CONFIG.MODES[mode].name + '를 처음부터 시작해요!');
  },

  disarmReset: function (btn) {
    clearTimeout(btn._timer);
    btn.classList.remove('armed');
    btn.textContent = '처음부터 다시';
  },

  // ---------- 섬 지도 ----------
  buildMap: function () {
    var mode = SaveData.data.mode || 'sprout';
    this.el('map-mode').textContent = CONFIG.MODES[mode].name;
    var wrap = this.el('map-islands');
    var html = '';
    for (var isl = 0; isl < ISLANDS.length; isl++) {
      html += '<div class="island island-' + ISLANDS[isl].theme + '">';
      html += '<div class="island-name">' + (isl + 1) + '. ' + ISLANDS[isl].name + '</div><div class="island-stages">';
      for (var s = 0; s < 3; s++) {
        var index = isl * 3 + s;
        var lv = LEVELS[index];
        var id = (isl + 1) + '-' + (s + 1);
        if (!lv) {
          // 아직 없는 스테이지
          var prevDone = index > 0 && LEVELS[index - 1] && SaveData.prog().cleared[LEVELS[index - 1].id];
          html += '<button class="stage locked" disabled><span class="stage-id">' + id + '</span>' +
                  '<span class="stage-sub">' + (prevDone ? '곧 만나요' : ICONS.lock) + '</span></button>';
          continue;
        }
        var open = SaveData.isOpen(index);
        var best = SaveData.prog().best[lv.id] || 0;
        if (open) {
          var stars = '';
          for (var k = 0; k < 3; k++) stars += '<i class="' + (k < best ? 'on' : 'off') + '">★</i>';
          html += '<button class="stage' + (SaveData.prog().cleared[lv.id] ? ' done' : '') + '" data-act="stage" data-index="' + index + '"' +
                  ' aria-label="' + id + ' ' + lv.name + ', 별 ' + best + '개">' +
                  '<span class="stage-id">' + id + '</span><span class="stage-name">' + lv.name + '</span>' +
                  '<span class="stage-stars">' + stars + '</span></button>';
        } else {
          html += '<button class="stage locked" disabled aria-label="' + id + ' 잠김">' +
                  '<span class="stage-id">' + id + '</span><span class="stage-sub">' + ICONS.lock + '</span></button>';
        }
      }
      html += '</div></div>';
    }
    wrap.innerHTML = html;
    // 처음 고를 칸: 아직 안 깬 열린 스테이지 중 첫 번째
    var firstBtn = null;
    var all = wrap.querySelectorAll('button[data-act="stage"]');
    for (var i = 0; i < all.length; i++) {
      var lvl = LEVELS[parseInt(all[i].getAttribute('data-index'), 10)];
      if (!SaveData.prog().cleared[lvl.id]) { firstBtn = all[i]; break; }
    }
    if (!firstBtn && all.length) firstBtn = all[0];
    if (firstBtn) firstBtn.setAttribute('data-first', '');
  },

  // ---------- 결과 화면 ----------
  // 글자 지도 글꼴로 캔버스에 글을 써요 (캔버스 크기를 글에 맞춰요).
  pixelText: function (canvas, text) {
    canvas.width = Math.max(1, Sprites.textWidth(text, 1));
    canvas.height = 5;
    var g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    Sprites.drawText(g, text, 0, 0, 1);
  },

  // QR을 화면에 맞게 크게: 칸 하나를 정수 배로 키워서 또렷하게 (멀리서도 잘 찍혀요)
  sizeQr: function () {
    var img = this.el('qr-big');
    var room = Math.min(window.innerHeight * 0.58, window.innerWidth * 0.7);
    var k = Math.max(3, Math.floor(room / 37));
    img.style.width = img.style.height = (37 * k) + 'px';
  },

  // 결과 창: 옛날 게임기 대화창 모양
  showResult: function (info) {
    var self = this;
    this.pixelText(this.el('result-head'), 'STAGE ' + info.id + ' CLEAR!');
    this.pixelText(this.el('result-count'), info.collected + '/' + info.total);
    this.pixelText(this.el('result-big'), info.big + '/3');
    // 작은 아이콘
    var icons = document.querySelectorAll('#screen-result .stat-ico');
    for (var i = 0; i < icons.length; i++) {
      var g = icons[i].getContext('2d');
      g.clearRect(0, 0, icons[i].width, icons[i].height);
      g.drawImage(Sprites.images[icons[i].getAttribute('data-sprite')], 0, 0);
    }
    this.el('result-celebrate').classList.toggle('hidden', !info.allDone);
    var next = this.el('btn-next');
    next.classList.toggle('hidden', !info.hasNext);
    next.toggleAttribute('data-first', info.hasNext);
    this.el('btn-retry').toggleAttribute('data-first', !info.hasNext);
    this.show('screen-result');

    // 별점: 빈 별 3개를 그린 뒤, 받은 별을 하나씩 '띵' 하고 채워요.
    var cv = this.el('result-stars');
    var sg = cv.getContext('2d');
    if (!Sprites.images.bigStarEmpty) {
      Sprites.images.bigStarEmpty = Sprites.build(SPRITE_MAPS.bigStar.map(function (r) { return r.replace(/3/g, '2'); }), false);
    }
    sg.clearRect(0, 0, cv.width, cv.height);
    for (var k = 0; k < 3; k++) sg.drawImage(Sprites.images.bigStarEmpty, k * 20, 0);
    var token = this.resultToken = (this.resultToken || 0) + 1;
    for (var n = 0; n < info.rating; n++) {
      (function (n) {
        setTimeout(function () {
          if (self.resultToken !== token) return;
          sg.clearRect(n * 20, 0, 16, 16);
          sg.drawImage(Sprites.images.bigStar, n * 20, 0);
          Sound.play('star');
        }, 380 + n * 320);
      })(n);
    }
  }
};
