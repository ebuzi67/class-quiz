/* 학생 화면 (1단계: 연습 모드)
   입장: 코드 4자리 → 번호 고르기 → 별명·캐릭터 → 수업 화면
   수업 화면 상태: 자유 시간 · 선생님 화면 보기 · 잠금 · 공유 중 띠 */
(function () {
  var C = CR.config, U = CR.util, esc = U.esc;
  var $ = function (id) { return document.getElementById(id); };
  var bus = CR.makeBus('student');
  var params = new URLSearchParams(location.search);

  var me = {
    id: sessionStorage.getItem('class-remote.id') || U.uid(),
    code: '', number: 0, nick: '', char: '', device: U.deviceType(),
    joined: false, sharing: false, submitted: false, solo: false
  };
  sessionStorage.setItem('class-remote.id', me.id);

  var mode = { broadcast: false, lock: false, collect: false, easy: false };
  var files = [];
  var taken = [], size = C.classSize;

  $('ribbon').hidden = !params.has('practice');

  /* ---------- 화면 바꾸기 ---------- */
  var SCREENS = ['scrCode', 'scrNumber', 'scrProfile', 'scrMain', 'scrEnd'];
  function show(id) {
    SCREENS.forEach(function (s) { $(s).hidden = s !== id; });
    applyMode();
  }

  function toast(text) {
    var t = $('toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ---------- 1. 수업 코드 ---------- */
  var code = '';
  function drawCode() {
    var slots = $('codeSlots').children;
    for (var i = 0; i < 4; i++) {
      slots[i].textContent = code[i] || '';
      slots[i].classList.toggle('fill', !!code[i]);
    }
  }
  $('keypad').onclick = function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var k = b.dataset.k;
    $('codeMsg').textContent = ''; $('codeMsg').classList.remove('err');
    if (k === 'clear') code = '';
    else if (k === 'back') code = code.slice(0, -1);
    else if (code.length < 4) code += k;
    drawCode();
    if (code.length === 4) checkCode(code);
  };

  var waitWelcome = 0;
  function checkCode(c) {
    $('codeMsg').textContent = '확인하고 있어요…';
    bus.send({ t: 'hello', id: me.id, code: c });
    clearTimeout(waitWelcome);
    waitWelcome = setTimeout(function () {
      // 선생님 화면이 없으면 혼자 연습
      me.solo = true;
      me.code = c;
      taken = C.fakeStudents.map(function (f) { return f.number; });
      size = C.classSize;
      toast('선생님 화면이 없어서 혼자 연습해요');
      goNumbers();
    }, 900);
  }

  /* ---------- 2. 번호 ---------- */
  function goNumbers() {
    var html = '';
    for (var n = 1; n <= size; n++) {
      var used = taken.indexOf(n) >= 0 && n !== me.number;
      html += '<button data-n="' + n + '"' + (used ? ' disabled aria-label="' + n + '번 이미 있음"' : '') + '>' + n + '</button>';
    }
    $('numbers').innerHTML = html;
    show('scrNumber');
  }
  $('numbers').onclick = function (e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    me.number = Number(b.dataset.n);
    goProfile();
  };
  $('numBack').onclick = function () { code = ''; drawCode(); $('codeMsg').textContent = ''; show('scrCode'); };

  /* ---------- 3. 별명·캐릭터 ---------- */
  function nickLen(s) { return Array.from(s).length; }
  function goProfile() {
    $('profNum').textContent = me.number + '번';
    $('nickIdeas').innerHTML = C.nickIdeas.map(function (n) {
      return '<button data-nick="' + esc(n) + '">' + esc(n) + '</button>';
    }).join('');
    $('chars').innerHTML = CR.chars.list.map(function (c) {
      return '<button data-char="' + c.id + '"' + (me.char === c.id ? ' class="sel"' : '') + '>' +
        '<div class="c">' + CR.chars.svg(c.id) + '</div>' + c.name + '</button>';
    }).join('');
    $('nick').value = me.nick;
    updateNick();
    $('profMsg').textContent = '';
    show('scrProfile');
  }
  function updateNick() {
    var v = $('nick').value;
    if (nickLen(v) > C.nickMax) { v = Array.from(v).slice(0, C.nickMax).join(''); $('nick').value = v; }
    $('nickCount').textContent = nickLen(v) + '/' + C.nickMax;
  }
  $('nick').oninput = updateNick;
  $('nickIdeas').onclick = function (e) {
    var b = e.target.closest('button');
    if (b) { $('nick').value = b.dataset.nick; updateNick(); }
  };
  $('chars').onclick = function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    me.char = b.dataset.char;
    Array.prototype.forEach.call($('chars').children, function (x) { x.classList.toggle('sel', x === b); });
  };
  $('profBack').onclick = goNumbers;
  $('profGo').onclick = function () {
    var nick = $('nick').value.trim();
    var msg = $('profMsg');
    msg.classList.add('err');
    if (!nick) { msg.textContent = '별명을 적거나 아래에서 골라 주세요.'; return; }
    if (!me.char) { msg.textContent = '캐릭터를 하나 골라 주세요.'; return; }
    msg.classList.remove('err');
    me.nick = Array.from(nick).slice(0, C.nickMax).join('');
    join();
  };

  function join() {
    if (me.solo) { enterMain(); return; }
    $('profMsg').textContent = '들어가고 있어요…';
    sendJoin();
  }
  function sendJoin() {
    bus.send({ t: 'join', id: me.id, number: me.number, nick: me.nick, char: me.char,
               device: me.device, away: document.hidden });
  }

  /* ---------- 4. 수업 화면 ---------- */
  var pingTimer = 0;
  function enterMain() {
    me.joined = true;
    $('meChar').innerHTML = CR.chars.svg(me.char);
    $('waitChar').innerHTML = CR.chars.svg(me.char);
    $('lockChar').innerHTML = CR.chars.svg(me.char);
    $('meNum').textContent = me.number + '번';
    $('meNick').textContent = me.nick;
    $('meTablet').hidden = me.device !== 'tablet';
    // 태블릿은 화면 공유가 안 되므로 버튼을 숨겨요
    $('btnShare').hidden = me.device === 'tablet';
    $('solo').hidden = !me.solo;
    show('scrMain');
    clearInterval(pingTimer);
    if (!me.solo) {
      pingTimer = setInterval(function () { bus.send({ t: 'ping', id: me.id, away: document.hidden }); }, C.pingEverySec * 1000);
    }
  }

  function applyMode() {
    document.body.classList.toggle('easy', !!mode.easy);
    var inMain = !$('scrMain').hidden;

    // 잠금: 앱 전체를 덮고, 앱 안 버튼은 눌리지 않게(inert)
    var locked = inMain && mode.lock;
    $('lock').hidden = !locked;
    if (locked) { $('app').setAttribute('inert', ''); $('filesModal').hidden = true; }
    else $('app').removeAttribute('inert');

    // 선생님 화면 보기 ↔ 자유 시간
    $('stView').hidden = !mode.broadcast;
    $('stFree').hidden = !!mode.broadcast;
    if (!mode.broadcast && document.fullscreenElement) document.exitFullscreen().catch(function () {});

    // 공유 중 띠
    $('shareBand').hidden = !(inMain && me.sharing);
    $('btnShare').classList.toggle('on', me.sharing);
    $('shareLabel').textContent = me.sharing ? '그만 보여 주기' : '내 화면 보여 주기';
    $('shareShort').textContent = me.sharing ? '그만' : '보여 주기';

    // 과제
    var sb = $('btnSubmit');
    sb.disabled = !mode.collect && !me.submitted;
    sb.classList.toggle('ready', mode.collect && !me.submitted);
    sb.classList.toggle('done', me.submitted);
    $('submitLabel').textContent = me.submitted ? '냈어요!' : '과제 내기';
    $('submitShort').textContent = me.submitted ? '냈어요' : '내기';
    $('mainMsg').textContent = mode.collect && !me.submitted ? '선생님이 과제를 걷고 있어요. "과제 내기"를 눌러요.' : '';

    // 받은 파일 수
    $('fileBadge').hidden = !files.length;
    $('fileBadge').textContent = files.length;

    // 혼자 연습 조종판 표시
    Array.prototype.forEach.call(document.querySelectorAll('[data-solo]'), function (b) {
      var k = b.dataset.solo;
      var on = k === 'free' ? (!mode.broadcast && !mode.lock) : k === 'view' ? mode.broadcast : !!mode[k];
      b.classList.toggle('on', on);
    });
  }

  $('btnShare').onclick = function () {
    me.sharing = !me.sharing;
    if (!me.solo) bus.send({ t: 'share', id: me.id, on: me.sharing });
    toast(me.sharing ? '선생님에게 내 화면을 보여 줘요' : '보여 주기를 멈췄어요');
    applyMode();
  };

  $('btnSubmit').onclick = function () {
    if (!mode.collect || me.submitted) return;
    me.submitted = true;
    if (!me.solo) bus.send({ t: 'submit', id: me.id });
    toast('과제를 냈어요!');
    applyMode();
  };

  function renderFiles() {
    $('fileList').innerHTML = files.length ? files.map(function (f) {
      return '<li><span>' + esc(f.name) + ' <small>' + esc(f.time || '') + '</small></span>' +
        '<button class="btn small" disabled>받기(다음 단계)</button></li>';
    }).join('') : '<li class="empty">아직 받은 파일이 없어요.</li>';
  }
  $('btnFiles').onclick = function () { renderFiles(); $('filesModal').hidden = false; };
  $('filesClose').onclick = function () { $('filesModal').hidden = true; };

  $('btnFull').onclick = function () {
    var st = $('viewStage');
    if (st.requestFullscreen) st.requestFullscreen().catch(function () { toast('이 기기는 전체화면이 안 돼요'); });
    else if (st.webkitRequestFullscreen) st.webkitRequestFullscreen();
    else toast('이 기기는 전체화면이 안 돼요');
  };

  // 다른 탭으로 나가면 선생님에게 알려요
  document.addEventListener('visibilitychange', function () {
    if (me.joined && !me.solo) bus.send({ t: 'away', id: me.id, on: document.hidden });
  });
  window.addEventListener('pagehide', function () {
    if (me.joined && !me.solo) bus.send({ t: 'bye', id: me.id });
  });

  /* ---------- 수업 끝 ---------- */
  function ended() {
    clearInterval(pingTimer);
    me.joined = false; me.sharing = false; me.submitted = false; me.number = 0;
    mode = { broadcast: false, lock: false, collect: false, easy: mode.easy };
    files = [];
    $('endChar').innerHTML = CR.chars.svg(me.char || 'cat');
    $('solo').hidden = true;
    show('scrEnd');
  }
  $('endAgain').onclick = function () { code = ''; drawCode(); me.solo = false; show('scrCode'); };

  /* ---------- 혼자 연습 조종판 ---------- */
  $('solo').onclick = function (e) {
    var b = e.target.closest('[data-solo]');
    if (!b) return;
    var k = b.dataset.solo;
    if (k === 'free') { mode.broadcast = false; mode.lock = false; }
    else if (k === 'view') mode.broadcast = !mode.broadcast;
    else if (k === 'collect') { mode.collect = !mode.collect; if (mode.collect) me.submitted = false; }
    else mode[k] = !mode[k];
    applyMode();
  };

  /* ---------- 선생님에게서 오는 말 ---------- */
  bus.on(function (m) {
    if (m.to && m.to !== me.id) return;
    switch (m.t) {
      case 'welcome':
        if ($('scrCode').hidden) return;
        clearTimeout(waitWelcome);
        if (!m.ok) {
          $('codeMsg').textContent = '코드가 달라요. 선생님 화면의 숫자를 다시 봐요.';
          $('codeMsg').classList.add('err');
          code = ''; drawCode();
          return;
        }
        me.solo = false; me.code = code;
        taken = m.taken || []; size = m.size || C.classSize;
        goNumbers();
        break;
      case 'joined':
        if (m.ok) { enterMain(); bus.send({ t: 'need-state', id: me.id }); }
        else {
          taken = m.taken || taken;
          me.number = 0;
          toast('그 번호는 친구가 먼저 골랐어요. 다른 번호를 골라요.');
          goNumbers();
        }
        break;
      case 'rejoin':
        if (me.joined) sendJoin();
        break;
      case 'state':
        if (me.solo) return;
        if (me.joined && m.code !== me.code) { ended(); return; }
        var wasCollect = mode.collect;
        mode = m.mode || mode;
        if (mode.collect && !wasCollect) me.submitted = false;
        files = m.files || [];
        if (!$('filesModal').hidden) renderFiles();
        applyMode();
        break;
      case 'end':
        if (me.joined && !me.solo) ended();
        break;
    }
  });

  // 시작: 주소에 ?code=1234가 있으면 바로 확인
  drawCode();
  show('scrCode');
  var qc = params.get('code');
  if (qc && /^\d{4}$/.test(qc)) { code = qc; drawCode(); checkCode(qc); }

  window.CRstudent = { me: me, get mode() { return mode; } };
})();
