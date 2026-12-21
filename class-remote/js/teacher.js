/* 선생님 화면 — 화면 그리기와 버튼 (주고받기는 따로)
   - 연습 모드(?practice=1): js/teacher-practice.js — 가짜 학생 6명 + 같은 브라우저 창(BroadcastChannel)
   - 실제 수업(기본): js/teacher-firebase.js — Firebase(class-remote 프로젝트) */
(function () {
  var C = CR.config, U = CR.util, esc = U.esc;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var PRACTICE = params.get('practice') === '1';

  var S = {
    code: '',
    size: Math.min(C.classSize, C.maxClassSize),
    mode: { broadcast: false, lock: false, collect: false, easy: false },
    taskId: '',
    showing: '',    // 반 전체에 보여 주는 학생("5번 별빛"), 없으면 ''
    files: [],
    students: {},   // 번호 → { number, nick, char, device, status(on|off|away), submitted, sharing, locked, fake, ... }
    log: []
  };

  /* ---------- 알림 기록 ---------- */
  function addLog(kind, who, text, at) {
    S.log.unshift({ kind: kind, who: who, time: U.hhmm(at ? new Date(at) : new Date()), text: text });
    if (S.log.length > 200) S.log.length = 200;
    renderLog();
  }
  function whoOf(st) { return st.number + '번 ' + st.nick; }

  function renderLog() {
    var el = $('log');
    if (!S.log.length) { el.innerHTML = '<li class="empty">아직 알림이 없어요.</li>'; return; }
    el.innerHTML = S.log.map(function (l) {
      return '<li class="k-' + l.kind + '">' + (l.who ? '<b>' + esc(l.who) + '</b> ' : '') +
        '<time>' + l.time + '</time> ' + esc(l.text) + '</li>';
    }).join('');
  }

  /* ---------- 학생 상태 바꾸기 ----------
     quiet: 알림 기록을 남기지 않아요(실제 수업은 학생이 남긴 알림(events)으로 기록해요) */
  function setStatus(st, status, quiet) {
    if (st.status === status) return;
    var prev = st.status;
    if (prev === 'away' && st.awaySince) {
      var sec = (Date.now() - st.awaySince) / 1000;
      if (!quiet && sec >= C.awayLogMinSec) addLog('away', whoOf(st), '다른 탭 ' + U.dur(sec));
      st.awaySince = 0;
    }
    if (status === 'away') st.awaySince = Date.now();
    if (status === 'off') { if (!quiet) addLog('off', whoOf(st), '연결 끊김'); st.sharing = false; }
    if (status === 'on' && prev === 'off' && !quiet) addLog('on', whoOf(st), '다시 들어옴');
    st.status = status;
    render();
  }

  function submit(st, quiet) {
    if (st.submitted) return;
    st.submitted = true;
    if (!quiet) addLog('done', whoOf(st), '과제 제출');
    render();
  }

  /* ---------- 화면 그리기 ---------- */
  var STATE_NAME = { on: '접속 중', off: '끊김', away: '다른 탭' };
  function sorted() {
    return Object.keys(S.students).map(function (k) { return S.students[k]; })
      .sort(function (a, b) { return a.number - b.number; });
  }

  function cardHTML(st) {
    var thumb, tags = [];
    var awayText = '다른 탭 ' + U.dur((Date.now() - (st.awaySince || Date.now())) / 1000);
    // 공유 중이면 다른 탭에 가 있어도 화면을 가리지 않고, 위에 작은 띠로만 알려요
    var awayBadge = st.status === 'away' ? '<span class="away-badge">' + awayText + '</span>' : '';
    if (st.status === 'off') thumb = '<div class="thumb">연결 끊김</div>';
    else if (st.sharing && st.thumb) thumb = '<div class="thumb"><img src="' + st.thumb + '" alt="">' + awayBadge + '</div>';
    else if (st.sharing) thumb = '<div class="thumb sharing">화면 공유 중' + awayBadge + '</div>';
    else if (st.status === 'away') thumb = '<div class="thumb">' + awayText + '</div>';
    else if (st.wasSharing) thumb = '<div class="thumb share-off">공유 꺼짐</div>';
    else thumb = '<div class="thumb">' + (st.device === 'tablet' ? '화면 공유 없음' : '공유 안 함') + '</div>';

    tags.push('<span class="tag state-' + st.status + '">' + STATE_NAME[st.status] + '</span>');
    if (st.device === 'tablet') tags.push('<span class="tag tablet">태블릿</span>');
    if (st.sharing && st.status !== 'off') tags.push('<span class="tag sharing">공유 중</span>');
    if (st.submitted) tags.push('<span class="tag submitted">제출</span>');
    if (st.locked) tags.push('<span class="tag locked">잠금</span>');
    if (PRACTICE && !st.fake) tags.push('<span class="tag real">연습 창</span>');
    if (!PRACTICE && st.status !== 'off') {
      if (st.rtc === 'failed') tags.push('<span class="tag rtc-fail">연결 실패</span>');
      else if (st.rtc !== 'ok') tags.push('<span class="tag rtc-wait">연결 중</span>');
    }

    return '<button class="card s-' + st.status + (st.submitted ? ' done' : '') + '" data-num="' + st.number + '"' +
      ' aria-label="' + esc(whoOf(st)) + ' ' + STATE_NAME[st.status] + '">' +
      thumb +
      '<div class="card-who"><div class="card-char">' + CR.chars.svg(st.char) + '</div>' +
      '<div class="card-text"><div class="card-num">' + st.number + '번</div>' +
      '<div class="card-nick">' + esc(st.nick) + '</div></div></div>' +
      '<div class="card-tags">' + tags.join('') + '</div></button>';
  }

  function render() {
    var list = sorted();
    $('grid').innerHTML = list.length ? list.map(cardHTML).join('') :
      '<p class="hint">아직 들어온 학생이 없어요.<br>수업 코드 <b>' + esc(S.code || '…') + '</b><br><small>학생에게 이 숫자를 알려 주거나, 위쪽 QR을 눌러 크게 보여 주세요.</small></p>';
    var on = list.filter(function (s) { return s.status !== 'off'; }).length;
    $('countOn').textContent = on;
    $('countAll').textContent = S.size;
    if (Number($('sizePick').value) !== S.size) $('sizePick').value = String(S.size);

    var m = S.mode, parts = [];
    if (m.broadcast) parts.push('내 화면 보내는 중');
    if (m.lock) parts.push('집중 모드 켜짐');
    if (m.collect) {
      var done = list.filter(function (s) { return s.submitted; }).length;
      parts.push('과제 "' + (S.task && S.task.title || '과제') + '" 걷는 중 (제출 ' + done + '/' + list.length + ')');
    }
    if (m.easy) parts.push('쉬운 화면');
    if (!PRACTICE) {
      var bad = list.filter(function (s) { return s.status !== 'off' && s.rtc === 'failed'; }).length;
      if (bad) parts.push('직접 연결 실패 ' + bad + '명 — 학교 인터넷(방화벽)이 기기끼리 직접 연결을 막았을 수 있어요. 화면·파일·과제가 그 학생에게 안 가요(README "연결이 안 될 때")');
    }
    $('statusLine').textContent = parts.length ? parts.join(' · ') : '자유 시간이에요. 학생 화면에는 "선생님 신호를 기다려요"가 보여요.';

    $('btnBroadcast').classList.toggle('on', m.broadcast);
    $('btnBroadcast').querySelector('.lbl').textContent = m.broadcast ? (S.showing ? '보여 주기 멈춤' : '화면 보내기 멈춤') : '내 화면 보내기';
    $('btnQuality').hidden = !(m.broadcast && net && net.lowerQuality);
    if (net && net.qualityLabel) $('btnQuality').textContent = '화질 한 단계 내리기 (지금: ' + net.qualityLabel() + ')';
    $('btnLock').classList.toggle('on', m.lock);
    $('btnLock').querySelector('.lbl').textContent = m.lock ? '집중 모드 끄기' : '집중 모드';
    $('btnCollect').classList.toggle('on', m.collect);
    $('btnCollect').querySelector('.lbl').textContent = m.collect ? '과제 걷기 끝' : '과제 걷기';
    $('easyToggle').checked = m.easy;
    $('downloadAll').hidden = PRACTICE || !CR.saver.memoryCount();
    $('downloadAll').textContent = '걷은 과제 모두 내려받기 (' + CR.saver.memoryCount() + '개)';

    if (bigNum && !$('bigModal').hidden) fillBig();
  }

  /* ---------- 수업 코드와 QR ---------- */
  function studentURL(code) {
    var u = new URL('index.html', location.href);
    if (code) u.searchParams.set('code', code);
    if (PRACTICE) u.searchParams.set('practice', '1');
    if (params.get('emu') === '1') u.searchParams.set('emu', '1');
    return u.href;
  }
  function qrSVG(text) {
    if (!window.qrcode) return '';
    var q = qrcode(0, 'M');
    q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }
  function setCode(code) {
    S.code = code;
    $('code').textContent = code || '----';
    var svg = code ? qrSVG(studentURL(code)) : '';
    $('qr').innerHTML = svg || '<span>QR<br><small>자리</small></span>';
    $('qr').classList.toggle('has-qr', !!svg);
    $('qrBig').innerHTML = svg;
    $('qrCode').textContent = code;
    $('qrLink').textContent = studentURL(code);
    if ($('previewFrame').src !== 'about:blank') $('previewFrame').src = studentURL(code);
    render();
  }
  $('qr').onclick = function () { if (S.code) $('qrModal').hidden = false; };
  $('qrClose').onclick = function () { $('qrModal').hidden = true; };

  /* ---------- 버튼 ---------- */
  var net = null; // 연습 또는 Firebase

  function toggleMode(key, onText, offText) {
    S.mode[key] = !S.mode[key];
    addLog('teacher', '', S.mode[key] ? onText : offText);
    if (key === 'collect') {
      sorted().forEach(function (s) { s.submitted = false; });
      S.taskId = S.mode.collect ? 'task-' + Date.now().toString(36) : '';
    }
    net.setMode();
    render();
  }

  // 내 화면 보내기: 실제 수업은 화면(창)을 고르면 WebRTC로 학생 기기에 바로 보내요
  function stopBroadcast(why) {
    if (!S.mode.broadcast) return;
    if (net.stopBroadcast) net.stopBroadcast();
    S.mode.broadcast = false;
    S.showing = '';
    addLog('teacher', '', why || '내 화면 보내기 멈춤');
    net.setMode();
    render();
  }
  $('btnBroadcast').onclick = function () {
    if (S.mode.broadcast) { stopBroadcast(); return; }
    Promise.resolve(net.startBroadcast ? net.startBroadcast() : true).then(function (ok) {
      if (!ok) return;
      S.mode.broadcast = true;
      addLog('teacher', '', S.showing ? S.showing + ' 화면을 반 전체에 보여 주기' : '내 화면 보내기 시작');
      net.setMode();
      render();
    }, function (err) {
      showError('화면을 보내지 못했어요: ' + (err && err.message || err) + ' (창을 고르지 않았으면 다시 눌러 주세요)');
      setTimeout(function () { showError(''); }, 6000);
    });
  };
  $('btnQuality').onclick = function () {
    if (!net.lowerQuality) return;
    var q = net.lowerQuality();
    addLog('teacher', '', '화질: ' + q.label);
    render();
  };
  $('btnLock').onclick = function () { toggleMode('lock', '집중 모드 켬', '집중 모드 끔'); };
  /* 과제 걷기: 과제 이름·파일 종류·크기 제한을 고르고 시작해요 */
  S.task = { title: '', accept: 'any', maxMB: 10 };
  function drawTaskModal() {
    $('taskTypes').innerHTML = Object.keys(C.taskTypes).map(function (k) {
      return '<button data-type="' + k + '"' + (S.task.accept === k ? ' class="sel"' : '') + '>' + C.taskTypes[k].label + '</button>';
    }).join('');
    $('taskSizes').innerHTML = C.taskSizes.map(function (mb) {
      return '<button data-mb="' + mb + '"' + (S.task.maxMB === mb ? ' class="sel"' : '') + '>' + mb + 'MB</button>';
    }).join('');
    var w = $('saveWhere');
    if (PRACTICE) w.innerHTML = '연습 모드에서는 파일을 받지 않고 "냈어요" 표시만 해요.';
    else if (CR.saver.canFolder()) {
      w.innerHTML = CR.saver.hasFolder()
        ? '저장 폴더: <b>' + esc(CR.saver.folderLabel()) + '</b> 안에 "날짜_과제명" 폴더를 만들어 "05번_별빛_원래이름"으로 저장해요. <button class="btn small" id="pickFolder">폴더 바꾸기</button>'
        : '걷은 파일을 저장할 폴더를 한 번 골라 주세요. <button class="btn small primary" id="pickFolder">저장 폴더 고르기</button>';
    } else {
      w.innerHTML = '이 브라우저는 폴더에 바로 저장할 수 없어요. 걷은 파일을 모아 두었다가 <b>"걷은 과제 모두 내려받기"</b>로 한 번에(ZIP) 받아요. (크롬·엣지는 폴더에 바로 저장돼요)';
    }
    var pf = $('pickFolder');
    if (pf) pf.onclick = function () {
      CR.saver.pickFolder().then(drawTaskModal, function () {});
    };
  }
  $('taskTypes').onclick = function (e) { var b = e.target.closest('button'); if (b) { S.task.accept = b.dataset.type; drawTaskModal(); } };
  $('taskSizes').onclick = function (e) { var b = e.target.closest('button'); if (b) { S.task.maxMB = Number(b.dataset.mb); drawTaskModal(); } };
  $('taskNo').onclick = function () { $('taskModal').hidden = true; };
  $('taskGo').onclick = function () {
    var title = $('taskTitle').value.trim();
    if (!title) { $('taskMsg').textContent = '과제 이름을 적어 주세요.'; return; }
    S.task.title = Array.from(title).slice(0, 40).join('');
    $('taskMsg').textContent = '';
    // 크롬·엣지: 버튼을 누른 이 순간에 폴더 권한을 확인해요(없으면 고르기)
    var ready = PRACTICE || !CR.saver.canFolder() ? Promise.resolve(true)
      : CR.saver.ensurePermission().then(function (ok) { return ok || CR.saver.pickFolder().then(function () { return true; }, function () { return false; }); });
    ready.then(function () {
      $('taskModal').hidden = true;
      toggleMode('collect', '과제 걷기 시작: ' + S.task.title + ' (' + C.taskTypes[S.task.accept].label + ', ' + S.task.maxMB + 'MB까지' +
        (!PRACTICE && !CR.saver.hasFolder() ? ', 마지막에 모두 내려받기' : '') + ')', '');
    });
  };
  $('btnCollect').onclick = function () {
    if (S.mode.collect) {
      toggleMode('collect', '', '과제 걷기 끝: ' + S.task.title);
      // 폴더에 바로 저장하지 못한 브라우저는 마지막에 한 번에 내려받아요
      if (!PRACTICE && CR.saver.memoryCount()) CR.saver.downloadAll();
      return;
    }
    CR.saver.loadDir().then(function () {
      $('taskTitle').value = S.task.title;
      drawTaskModal();
      $('taskModal').hidden = false;
    });
  };
  $('downloadAll').onclick = function () { CR.saver.downloadAll(); };
  $('easyToggle').onchange = function () {
    S.mode.easy = this.checked;
    addLog('teacher', '', S.mode.easy ? '쉬운 화면 켬' : '쉬운 화면 끔');
    net.setMode(); render();
  };

  // 파일 보내기: 지금은 파일 이름(과 https 링크)만 보내요. 실제 파일은 다음 단계에서 WebRTC로 바로 보내요.
  function sendFile(f) {
    f.time = U.hhmm();
    if (PRACTICE) S.files.push(f);
    addLog('teacher', '', (f.url ? '링크 보냄: ' : '파일 보냄: ') + f.name);
    renderSentFiles();
    net.sendFile(f);
  }
  function renderSentFiles() {
    $('sentFiles').innerHTML = S.files.map(function (f) {
      return '<li>' + esc(f.name) + (f.url ? ' <small>(링크)</small>' : '') + ' <small>' + esc(f.time || '') + '</small>' +
        (f.gotText ? ' <b class="got">' + esc(f.gotText) + '</b>' : '') + '</li>';
    }).join('');
  }
  $('btnFile').onclick = function () { renderSentFiles(); $('fileMsg').textContent = ''; $('fileModal').hidden = false; };
  $('fileClose').onclick = function () { $('fileModal').hidden = true; };
  $('fileInput').onchange = function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    if (f.size > C.fileMaxMB * 1024 * 1024) { $('fileMsg').textContent = '파일 하나는 ' + C.fileMaxMB + 'MB까지 보낼 수 있어요. (지금 ' + (f.size / 1048576).toFixed(1) + 'MB)'; return; }
    $('fileMsg').textContent = '';
    sendFile({ name: Array.from(f.name).slice(0, 80).join(''), size: f.size, blob: f });
  };
  $('fileSample').onclick = function () { sendFile({ name: '연습용 학습지 ' + (S.files.length + 1) + '.pdf', size: 0 }); };
  $('linkSend').onclick = function () {
    var url = $('linkUrl').value.trim(), name = $('linkName').value.trim() || url;
    if (!/^https:\/\/\S+$/.test(url)) { $('fileMsg').textContent = '링크는 https:// 로 시작해야 해요.'; return; }
    sendFile({ name: Array.from(name).slice(0, 80).join(''), url: url.slice(0, 500) });
    $('linkUrl').value = ''; $('linkName').value = ''; $('fileMsg').textContent = '';
  };

  // 수업 끝내기
  $('btnEnd').onclick = function () { $('endModal').hidden = false; };
  $('endNo').onclick = function () { $('endModal').hidden = true; };
  $('endYes').onclick = function () {
    $('endModal').hidden = true;
    var old = S.code;
    // 알림 기록은 수업이 끝나면 지워요
    S.log = []; renderLog();
    Promise.resolve(net.endClass()).then(function () {
      addLog('teacher', '', '수업 ' + old + '을 끝내고 알림 기록을 지웠어요');
    });
  };

  // 크게 보기
  var bigNum = 0;
  function fillBig() {
    var st = S.students[bigNum];
    if (!st) { $('bigModal').hidden = true; return; }
    $('bigTitle').textContent = whoOf(st) + ' 크게 보기';
    $('bigInfo').innerHTML =
      '<span class="tag state-' + st.status + '">' + STATE_NAME[st.status] + '</span>' +
      (st.device === 'tablet' ? '<span class="tag tablet">태블릿 · 화면 보여 주기 없음</span>' : '') +
      (st.sharing ? '<span class="tag state-on">화면 공유 중</span>' : '<span class="tag">공유 안 함</span>') +
      (st.submitted ? '<span class="tag submitted">과제 제출 완료</span>' : '') +
      (st.locked ? '<span class="tag locked">이 학생만 잠금</span>' : '');
    $('bigLock').textContent = st.locked ? '이 학생 잠금 풀기' : '이 학생만 잠그기';
    var live = st.sharing && st.thumb;
    $('bigImg').hidden = !live;
    if (live && $('bigImg').src !== st.thumb) $('bigImg').src = st.thumb;
    $('bigPh').textContent = st.device === 'tablet' ? '태블릿은 화면 보여 주기를 할 수 없어요.'
      : st.sharing ? '화면을 받고 있어요…' : (st.wasSharing ? '공유 꺼짐 — 학생이 화면 보여 주기를 껐어요.' : '학생이 "내 화면 보여 주기"를 누르면 여기에 실시간(초당 5장)으로 나와요.');
    $('bigShowAll').hidden = !(live && net && net.showToAll);
    $('bigShowAll').textContent = S.showing === whoOf(st) ? '반 전체에 보여 주기 멈춤' : '반 전체에 보여 주기';
  }
  $('grid').onclick = function (e) {
    var card = e.target.closest('.card');
    if (!card) return;
    bigNum = Number(card.dataset.num);
    fillBig();
    $('bigModal').hidden = false;
    if (net.watch) net.watch(bigNum, true);   // 이 학생만 실시간(초당 5장)
  };
  function closeBig() {
    if (bigNum && net.watch) net.watch(bigNum, false);
    $('bigModal').hidden = true; bigNum = 0;
  }
  $('bigClose').onclick = closeBig;
  $('bigShowAll').onclick = function () {
    var st = S.students[bigNum];
    if (!st || !net.showToAll) return;
    if (S.showing === whoOf(st)) { stopBroadcast(whoOf(st) + ' 화면 보여 주기 멈춤'); fillBig(); return; }
    net.showToAll(st.number).then(function () {
      S.showing = whoOf(st);
      S.mode.broadcast = true;
      addLog('teacher', '', S.showing + ' 화면을 반 전체에 보여 주기');
      net.setMode();
      render();
    });
  };

  // 학생 화면 사진이 왔을 때: 카드와 크게 보기만 살짝 바꿔요(전체를 다시 그리지 않게)
  function setThumb(n, url) {
    var st = S.students[n];
    if (!st) { URL.revokeObjectURL(url); return; }
    var old = st.thumb;
    st.thumb = url;
    var img = document.querySelector('.card[data-num="' + n + '"] .thumb img');
    if (img) img.src = url; else render();
    if (bigNum === n && !$('bigModal').hidden) { $('bigImg').src = url; $('bigImg').hidden = false; $('bigShowAll').hidden = !net.showToAll; }
    if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 1000);
  }
  $('bigLock').onclick = function () {
    var st = S.students[bigNum];
    if (!st) return;
    st.locked = !st.locked;
    addLog('teacher', whoOf(st), st.locked ? '한 명 잠금' : '한 명 잠금 풀기');
    net.lockOne(st.number, st.locked);
    render();
  };
  $('bigKick').onclick = function () {
    var st = S.students[bigNum];
    if (!st) return;
    addLog('teacher', whoOf(st), '자리 비우기');
    net.kick(st.number);
    delete S.students[st.number];
    $('bigModal').hidden = true; bigNum = 0;
    render();
  };

  // 창 바깥을 누르면 닫기
  ['bigModal', 'fileModal', 'endModal', 'qrModal', 'taskModal'].forEach(function (id) {
    $(id).addEventListener('click', function (e) {
      if (e.target !== this) return;
      if (id === 'bigModal') closeBig(); else this.hidden = true;
    });
  });

  // 우리 반 인원(1~30명): 학생 번호판에 나오는 번호 수예요
  (function () {
    var html = '';
    for (var i = 1; i <= C.maxClassSize; i++) html += '<option value="' + i + '">' + i + '</option>';
    $('sizePick').innerHTML = html;
    var saved = Number(localStorage.getItem('class-remote.size'));
    if (saved >= 1 && saved <= C.maxClassSize) S.size = saved;
    var q = Number(params.get('size'));
    if (q >= 1 && q <= C.maxClassSize) S.size = q;
    $('sizePick').value = String(S.size);
  })();
  $('sizePick').onchange = function () {
    S.size = Number(this.value);
    localStorage.setItem('class-remote.size', String(S.size));
    if (net.setSize) net.setSize(S.size);
    render();
  };

  $('clearLog').onclick = function () { S.log = []; renderLog(); };

  // 학생 화면 미리보기(같은 브라우저)
  $('openStudent').onclick = function () { window.open(studentURL(S.code), '_blank'); };
  $('togglePreview').onclick = function () {
    var wrap = $('previewWrap'), show = wrap.hidden;
    wrap.hidden = !show;
    document.querySelector('.layout').classList.toggle('with-preview', show);
    if (show) $('previewFrame').src = studentURL(S.code);
    else $('previewFrame').src = 'about:blank';
    this.textContent = show ? '학생 화면 닫기' : '학생 화면 옆에 보기';
  };

  // 연습 ↔ 실제 수업 바꾸기
  var other = new URL(location.href);
  if (PRACTICE) other.searchParams.delete('practice'); else other.searchParams.set('practice', '1');
  $('switchMode').href = other.href;
  $('switchMode').textContent = PRACTICE ? '실제 수업으로' : '연습 모드로';

  // 다른 탭 시간이 카드에 계속 늘어나 보이게
  setInterval(function () {
    if (sorted().some(function (s) { return s.status === 'away'; })) render();
  }, 1000);

  function showError(text) {
    $('netError').hidden = !text;
    $('netError').textContent = text || '';
  }

  CR.T = {
    S: S, PRACTICE: PRACTICE, render: render, renderLog: renderLog, addLog: addLog, whoOf: whoOf,
    setStatus: setStatus, submit: submit, stopBroadcast: stopBroadcast, setThumb: setThumb,
    bigNum: function () { return $('bigModal').hidden ? 0 : bigNum; }, setCode: setCode, sorted: sorted, showError: showError,
    renderSentFiles: renderSentFiles,
    use: function (backend) { net = backend; }
  };

  $('ribbon').hidden = !PRACTICE;
  renderLog();
  render();
  window.CRteacher = S; // 시험용
})();
