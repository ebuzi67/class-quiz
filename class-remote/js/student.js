/* 학생 화면 — 화면 그리기와 버튼 (주고받기는 따로)
   입장: 코드 4자리 → 번호 고르기 → 별명·캐릭터 → 수업 화면
   수업 화면 상태: 자유 시간 · 선생님 화면 보기 · 잠금 · 공유 중 띠
   - 연습 모드(?practice=1): js/student-practice.js
   - 실제 수업(기본): js/student-firebase.js */
(function () {
  var C = CR.config, U = CR.util, esc = U.esc;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var PRACTICE = params.get('practice') === '1';
  (function () { // 선생님 화면 링크에 연습·에뮬레이터 표시를 그대로 붙여요
    var q = [];
    if (PRACTICE) q.push('practice=1');
    if (params.get('emu') === '1') q.push('emu=1');
    var a = $('teacherLink'); if (a && q.length) a.href = 'teacher.html?' + q.join('&');
  })();

  var me = {
    code: '', number: 0, nick: '', char: '', device: U.deviceType(),
    joined: false, sharing: false, submitted: false, solo: false, locked: false
  };
  var mode = { broadcast: false, lock: false, collect: false, easy: false, taskId: '' };
  var files = [];
  var taken = [], size = C.classSize;
  var net = null;

  $('ribbon').hidden = !PRACTICE;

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
    toast.timer = setTimeout(function () { t.hidden = true; }, 2400);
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
  function codeMsg(text, err) {
    $('codeMsg').textContent = text || '';
    $('codeMsg').classList.toggle('err', !!err);
  }
  $('keypad').onclick = function (e) {
    var b = e.target.closest('button');
    if (!b || checking) return;
    var k = b.dataset.k;
    codeMsg('');
    if (k === 'clear') code = '';
    else if (k === 'back') code = code.slice(0, -1);
    else if (code.length < 4) code += k;
    drawCode();
    if (code.length === 4) checkCode(code);
  };

  var checking = false;
  function checkCode(c) {
    if (!net) { codeMsg('연결을 준비하고 있어요. 잠깐만요…'); setTimeout(function () { checkCode(c); }, 500); return; }
    checking = true;
    codeMsg('확인하고 있어요…');
    net.check(c).then(function (r) {
      checking = false;
      if (!r.ok) {
        codeMsg(r.msg || '코드가 달라요. 선생님 화면의 숫자를 다시 봐요.', true);
        code = ''; drawCode();
        return;
      }
      me.code = c; me.solo = !!r.solo;
      taken = r.taken || []; size = r.size || C.classSize;
      if (r.solo) toast('선생님 화면이 없어서 혼자 연습해요');
      codeMsg('');
      goNumbers();
    }, function (err) {
      checking = false;
      codeMsg('연결이 안 돼요: ' + (err && err.message || err), true);
    });
  }

  /* ---------- 2. 번호 ---------- */
  function goNumbers() {
    var html = '';
    for (var n = 1; n <= size; n++) {
      var used = taken.indexOf(n) >= 0;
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
  $('numBack').onclick = function () { code = ''; drawCode(); codeMsg(''); show('scrCode'); };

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
    $('profGo').disabled = false;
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
    if (!nick) { msg.textContent = '별명을 적거나 위에서 골라 주세요.'; return; }
    if (!me.char) { msg.textContent = '캐릭터를 하나 골라 주세요.'; return; }
    msg.classList.remove('err');
    me.nick = Array.from(nick).slice(0, C.nickMax).join('');
    msg.textContent = '들어가고 있어요…';
    $('profGo').disabled = true;
    net.join(me).then(function (r) {
      $('profGo').disabled = false;
      if (r.ok) { enterMain(); return; }
      taken = r.taken || taken;
      me.number = 0;
      toast(r.msg || '그 번호는 친구가 먼저 골랐어요. 다른 번호를 골라요.');
      goNumbers();
    }, function (err) {
      $('profGo').disabled = false;
      msg.classList.add('err');
      msg.textContent = '들어가지 못했어요: ' + (err && err.message || err);
    });
  };

  /* ---------- 4. 수업 화면 ---------- */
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
  }

  // 연결 알림 띠: 인터넷 끊김 > 선생님 화면 꺼짐 > 직접 연결 실패 순서로 하나만 보여 줘요
  var net_ = { online: true, teacher: true, rtc: 'ok' };
  function drawBand() {
    var b = $('netBand'), text = '', info = false;
    if (!net_.online) text = '인터넷 연결이 끊겼어요. 다시 연결하고 있어요…';
    else if (!net_.teacher) { text = '선생님 화면이 꺼져 있어요. 선생님이 켜면 다시 이어져요.'; info = true; }
    else if (net_.rtc === 'failed') text = '선생님 컴퓨터와 직접 연결이 안 돼요. 학교 인터넷에서 막혔을 수 있어요. 다시 연결하고 있어요…';
    if (mode.easy && text) text = !net_.online ? '인터넷이 끊겼어요' : !net_.teacher ? '선생님을 기다려요' : '연결하고 있어요…';
    b.hidden = !text || !me.joined || PRACTICE;
    b.textContent = text;
    b.classList.toggle('info', info);
    var sub = $('viewPhSub');
    if (sub) sub.textContent = PRACTICE ? '(연습 모드에서는 영상이 오지 않아요)' : net_.rtc === 'failed' ? '직접 연결이 안 돼서 화면이 안 보여요' : (net_.rtc === 'ok' ? '' : '연결하고 있어요…');
  }

  function applyMode() {
    document.body.classList.toggle('easy', !!mode.easy);
    drawBand();
    var inMain = !$('scrMain').hidden;

    // 잠금(모두 잠금 또는 나만 잠금): 앱 전체를 덮고, 앱 안 버튼은 눌리지 않게(inert)
    var locked = inMain && (mode.lock || me.locked);
    $('lock').hidden = !locked;
    if (locked) { $('app').setAttribute('inert', ''); $('filesModal').hidden = true; }
    else $('app').removeAttribute('inert');

    // 선생님 화면 보기 ↔ 자유 시간
    $('stView').hidden = !mode.broadcast;
    $('viewWho').hidden = !mode.showing;
    $('viewWho').textContent = mode.showing ? mode.showing + ' 화면을 함께 보고 있어요' : '';
    $('stFree').hidden = !!mode.broadcast;
    if (!mode.broadcast && document.fullscreenElement === $('viewStage')) document.exitFullscreen().catch(function () {});
    $('btnMeFull').textContent = document.fullscreenElement ? '전체화면 끝' : '전체화면';

    // 공유 중 띠
    $('shareBand').hidden = !(inMain && me.sharing);
    $('btnShare').classList.toggle('on', me.sharing);
    $('shareLabel').textContent = me.sharing ? '그만 보여 주기' : '내 화면 보여 주기';
    $('shareShort').textContent = me.sharing ? '그만' : '보여 주기';

    // 과제
    var sb = $('btnSubmit');
    var again = !PRACTICE && mode.collect && me.submitted;
    sb.disabled = (!mode.collect && !me.submitted) || sending;
    sb.classList.toggle('ready', mode.collect && !me.submitted);
    sb.classList.toggle('done', me.submitted);
    $('submitLabel').textContent = sending ? '보내는 중…' : again ? '냈어요! (다시 내기)' : me.submitted ? '냈어요!' : '과제 내기';
    $('submitShort').textContent = sending ? '보내요' : me.submitted ? '냈어요' : '내기';
    if (!sending) {
      var tk = mode.task, info = '';
      if (mode.collect && tk && !PRACTICE) info = '과제: "' + (tk.title || '과제') + '" · ' + taskType().label + ' · ' + (tk.maxMB || 10) + 'MB까지';
      if (mode.easy && mode.collect) $('mainMsg').textContent = me.submitted ? '잘했어요!' : '과제를 내요';
      else $('mainMsg').textContent = mode.collect
        ? (me.submitted ? info + (info ? ' — ' : '') + '냈어요. 고칠 게 있으면 다시 내도 돼요.' : (info ? info + ' — ' : '') + '선생님이 과제를 걷고 있어요. "과제 내기"를 눌러요.')
        : '';
    }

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

  $('bandStop').onclick = function () { if (me.sharing) $('btnShare').onclick(); };
  $('btnShare').onclick = function () {
    var want = !me.sharing;
    Promise.resolve(net.setShare(want)).then(function () {
      me.sharing = want;
      toast(want ? '선생님에게 내 화면을 보여 줘요' : '보여 주기를 멈췄어요');
      applyMode();
    }, function () {
      toast('화면을 고르지 않아서 보여 주지 않았어요');
    });
  };

  /* 과제 내기: 실제 수업은 파일을 골라 선생님 컴퓨터로 바로 보내요(서버에 올리지 않아요). 다시 내도 돼요. */
  var sending = false;
  $('btnSubmit').onclick = function () {
    if (!mode.collect || sending) return;
    if (PRACTICE) {
      if (me.submitted) return;
      me.submitted = true; applyMode();
      Promise.resolve(net.submit(mode.taskId)).then(function () { toast('과제를 냈어요!'); });
      return;
    }
    var chk = net.canSubmit();
    if (!chk.ok) { toast(chk.msg); $('mainMsg').textContent = chk.msg; return; }
    var t = taskType();
    $('submitInput').accept = t.accept;
    $('submitInput').click();
  };
  function taskType() { return C.taskTypes[(mode.task && mode.task.accept) || 'any'] || C.taskTypes.any; }
  function extOk(name) {
    var t = taskType();
    if (!t.ext.length) return true;
    var i = name.lastIndexOf('.'), ext = i > 0 ? name.slice(i + 1).toLowerCase() : '';
    return t.ext.indexOf(ext) >= 0;
  }
  $('submitInput').onchange = function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f || !mode.collect) return;
    var maxMB = (mode.task && mode.task.maxMB) || 10;
    if (f.size > maxMB * 1048576) { toast('파일이 너무 커요. ' + maxMB + 'MB까지 낼 수 있어요.'); return; }
    if (!extOk(f.name) && !(mode.task && mode.task.accept === 'image' && /^image\//.test(f.type))) { toast(taskType().label + ' 파일만 낼 수 있어요.'); return; }
    sending = true; applyMode();
    net.submit(mode.taskId, f, function (got, total) {
      $('mainMsg').textContent = '보내는 중… ' + Math.floor(got / total * 100) + '%';
    }).then(function () {
      sending = false; me.submitted = true; applyMode();
      toast('과제를 냈어요!');
    }, function (err) {
      sending = false; applyMode();
      toast('내지 못했어요: ' + (err && err.message || err));
    });
  };

  function renderFiles() {
    $('fileList').innerHTML = files.length ? files.map(function (f) {
      var act;
      if (f.url && /^https:\/\//.test(f.url)) act = '<a class="btn small primary" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">열기</a>';
      else if (f.blobUrl) act = '<a class="btn small primary" href="' + f.blobUrl + '" download="' + esc(f.name) + '">저장</a>';
      else if (PRACTICE) act = '<button class="btn small" disabled>연습 파일</button>';
      else if (f.pct != null) act = '<button class="btn small" disabled>받는 중 ' + f.pct + '%</button>';
      else act = '<button class="btn small" disabled>기다리는 중</button>';
      return '<li><span>' + esc(f.name) + ' <small>' + esc(f.time || '') + '</small></span>' + act + '</li>';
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

  /* 다른 탭·다른 프로그램으로 나가면(visibilitychange·blur·fullscreenchange) 5초가 지났을 때만 선생님에게 알려요.
     돌아오면 몇 초 나가 있었는지 알리고 "선생님 화면으로 돌아왔어요"를 보여 줘요. 벌점·순위는 없어요. */
  var awaySince = 0, awayMarked = false, awayTimer = 0;
  function isAway() { return document.hidden || !document.hasFocus(); }
  function checkAway() {
    if (!me.joined) return;
    if (isAway()) {
      if (awaySince) return;
      awaySince = Date.now();
      clearTimeout(awayTimer);
      awayTimer = setTimeout(function () {
        if (awaySince && isAway()) { awayMarked = true; net.setAway(true, 0); }
      }, C.awayLogMinSec * 1000);
    } else if (awaySince) {
      var sec = Math.round((Date.now() - awaySince) / 1000);
      clearTimeout(awayTimer);
      awaySince = 0;
      if (awayMarked) {
        awayMarked = false;
        net.setAway(false, sec);
        toast('선생님 화면으로 돌아왔어요');
      }
    }
  }
  document.addEventListener('visibilitychange', checkAway);
  window.addEventListener('blur', function () { setTimeout(checkAway, 50); });
  window.addEventListener('focus', checkAway);
  document.addEventListener('fullscreenchange', function () { setTimeout(checkAway, 50); applyMode(); });

  // 학생 전체화면 버튼(앱 전체를 꽉 채워요)
  $('btnMeFull').onclick = function () {
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
    var el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(function () { toast('이 기기는 전체화면이 안 돼요'); });
    else toast('이 기기는 전체화면이 안 돼요');
  };
  window.addEventListener('pagehide', function () { if (me.joined && net.leave) net.leave(); });

  /* ---------- 수업 끝·자리 비움 ---------- */
  function ended(text) {
    clearTimeout(awayTimer); awaySince = 0; awayMarked = false;
    me.joined = false; me.sharing = false; me.submitted = false; me.locked = false; me.number = 0;
    mode = { broadcast: false, lock: false, collect: false, easy: mode.easy, taskId: '' };
    files = [];
    $('endChar').innerHTML = CR.chars.svg(me.char || 'cat');
    $('endText').textContent = text || '수업이 끝났어요. 수고했어요!';
    $('solo').hidden = true;
    show('scrEnd');
  }
  $('endAgain').onclick = function () { code = ''; drawCode(); me.solo = false; codeMsg(''); show('scrCode'); };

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

  /* ---------- 주고받기 쪽에서 부르는 것 ---------- */
  CR.S = {
    me: me, PRACTICE: PRACTICE, toast: toast, enterMain: enterMain, ended: ended,
    get mode() { return mode; },
    // 선생님 상태가 바뀌었을 때
    setRemote: function (m, fileList) {
      var prevTask = mode.taskId, wasCollect = mode.collect;
      mode = {
        broadcast: !!m.broadcast, lock: !!m.lock, collect: !!m.collect, easy: !!m.easy,
        taskId: m.taskId || '', showing: m.showing || '', task: m.task || null
      };
      if (mode.collect && (!wasCollect || mode.taskId !== prevTask)) me.submitted = !!m.submitted;
      if (!mode.collect) me.submitted = false;
      if (fileList) files = fileList;
      if (!$('filesModal').hidden) renderFiles();
      applyMode();
    },
    setFiles: function (fileList) {
      files = fileList;
      if (!$('filesModal').hidden) renderFiles();
      applyMode();
    },
    setLocked: function (on) { me.locked = !!on; applyMode(); },
    shareStopped: function () { me.sharing = false; toast('화면 보여 주기가 꺼졌어요'); applyMode(); },
    setStream: function (stream) {
      var v = $('viewVideo');
      v.srcObject = stream;
      v.play().catch(function () {});
      v.onplaying = function () { $('viewStage').classList.add('playing'); };
      stream.getVideoTracks().forEach(function (t) {
        t.onmute = function () { $('viewStage').classList.remove('playing'); };
        t.onunmute = function () { $('viewStage').classList.add('playing'); };
      });
    },
    setRtc: function (st) { net_.rtc = st; drawBand(); },
    setTeacherOnline: function (on) { net_.teacher = on; drawBand(); },
    setOnline: function (on) { net_.online = on; drawBand(); },
    setSubmitted: function (on) { me.submitted = !!on; applyMode(); },
    use: function (backend) {
      net = backend;
      // 시작: 주소에 ?code=1234가 있으면 바로 확인
      var qc = params.get('code');
      if (!me.joined && $('scrCode').hidden === false && qc && /^\d{4}$/.test(qc) && !code) {
        code = qc; drawCode(); checkCode(qc);
      }
    }
  };

  drawCode();
  show('scrCode');
  drawBand();
  window.CRstudent = { me: me, get mode() { return mode; } }; // 시험용
})();
