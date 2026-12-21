/* 선생님 화면 (1단계: 연습 모드)
   - 가짜 학생 6명이 접속·끊김·다른 탭·제출 상태를 스스로 바꿔요.
   - 같은 브라우저에서 연 학생 화면(index.html)도 진짜처럼 들어와요(BroadcastChannel). */
(function () {
  var C = CR.config, U = CR.util, esc = U.esc;
  var $ = function (id) { return document.getElementById(id); };
  var bus = CR.makeBus('teacher');

  var S = {
    code: '',
    size: Math.min(C.classSize, C.maxClassSize),
    mode: { broadcast: false, lock: false, collect: false, easy: false },
    files: [],
    students: {},   // 번호 → 학생
    log: []
  };

  function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }

  /* ---------- 알림 기록 ---------- */
  function addLog(kind, who, text) {
    S.log.unshift({ kind: kind, who: who, time: U.hhmm(), text: text });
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

  /* ---------- 학생 상태 바꾸기 ---------- */
  function setStatus(st, status) {
    if (st.status === status) return;
    var prev = st.status;
    if (prev === 'away' && st.awaySince) {
      var sec = (Date.now() - st.awaySince) / 1000;
      if (sec >= C.awayLogMinSec) addLog('away', whoOf(st), '다른 탭 ' + U.dur(sec));
      st.awaySince = 0;
    }
    if (status === 'away') st.awaySince = Date.now();
    if (status === 'off') { addLog('off', whoOf(st), '연결 끊김'); st.sharing = false; }
    if (status === 'on' && prev === 'off') addLog('on', whoOf(st), '다시 들어옴');
    st.status = status;
    render();
  }

  function submit(st) {
    if (st.submitted) return;
    st.submitted = true;
    addLog('done', whoOf(st), '과제 제출');
    render();
  }

  /* ---------- 화면 그리기 ---------- */
  function sorted() {
    return Object.keys(S.students).map(function (k) { return S.students[k]; })
      .sort(function (a, b) { return a.number - b.number; });
  }

  function cardHTML(st) {
    var thumb, tags = [];
    var stateName = { on: '접속 중', off: '끊김', away: '다른 탭' }[st.status];
    if (st.status === 'off') thumb = '<div class="thumb">연결 끊김</div>';
    else if (st.status === 'away') thumb = '<div class="thumb">다른 탭 ' + U.dur((Date.now() - st.awaySince) / 1000) + '</div>';
    else if (st.sharing) thumb = '<div class="thumb sharing">화면 공유 중</div>';
    else thumb = '<div class="thumb">썸네일 자리</div>';

    tags.push('<span class="tag state-' + st.status + '">' + stateName + '</span>');
    if (st.device === 'tablet') tags.push('<span class="tag tablet">태블릿</span>');
    if (st.submitted) tags.push('<span class="tag submitted">제출</span>');
    if (!st.fake) tags.push('<span class="tag real">연습 창</span>');

    return '<button class="card s-' + st.status + (st.submitted ? ' done' : '') + '" data-num="' + st.number + '"' +
      ' aria-label="' + esc(whoOf(st)) + ' ' + stateName + '">' +
      thumb +
      '<div class="card-who"><div class="card-char">' + CR.chars.svg(st.char) + '</div>' +
      '<div class="card-text"><div class="card-num">' + st.number + '번</div>' +
      '<div class="card-nick">' + esc(st.nick) + '</div></div></div>' +
      '<div class="card-tags">' + tags.join('') + '</div></button>';
  }

  function render() {
    var list = sorted();
    $('grid').innerHTML = list.length ? list.map(cardHTML).join('') :
      '<p class="hint">아직 들어온 학생이 없어요. 학생에게 수업 코드 <b>' + S.code + '</b>를 알려 주세요.</p>';
    var on = list.filter(function (s) { return s.status !== 'off'; }).length;
    $('countOn').textContent = on;
    $('countAll').textContent = S.size;

    var m = S.mode, parts = [];
    if (m.broadcast) parts.push('내 화면 보내는 중');
    if (m.lock) parts.push('집중 모드 켜짐');
    if (m.collect) {
      var done = list.filter(function (s) { return s.submitted; }).length;
      parts.push('과제 걷는 중 (제출 ' + done + '/' + list.length + ')');
    }
    if (m.easy) parts.push('쉬운 화면');
    $('statusLine').textContent = parts.length ? parts.join(' · ') : '자유 시간이에요. 학생 화면에는 "선생님 신호를 기다려요"가 보여요.';

    $('btnBroadcast').classList.toggle('on', m.broadcast);
    $('btnBroadcast').textContent = m.broadcast ? '화면 보내기 멈춤' : '내 화면 보내기';
    $('btnLock').classList.toggle('on', m.lock);
    $('btnLock').textContent = m.lock ? '집중 모드 끄기' : '집중 모드';
    $('btnCollect').classList.toggle('on', m.collect);
    $('btnCollect').textContent = m.collect ? '과제 걷기 끝' : '과제 걷기';
    $('easyToggle').checked = m.easy;

    if (bigNum && !$('bigModal').hidden) fillBig();
  }

  /* ---------- 학생 화면에 상태 알리기 ---------- */
  function takenNumbers() { return Object.keys(S.students).map(Number); }
  function sendState() {
    bus.send({ t: 'state', code: S.code, size: S.size, mode: S.mode, files: S.files });
  }

  /* ---------- 버튼 ---------- */
  function toggleMode(key, onText, offText) {
    S.mode[key] = !S.mode[key];
    addLog('teacher', '', S.mode[key] ? onText : offText);
    if (key === 'collect' && S.mode.collect) {
      sorted().forEach(function (s) { s.submitted = false; });
    }
    sendState();
    render();
  }

  $('btnBroadcast').onclick = function () { toggleMode('broadcast', '내 화면 보내기 시작', '내 화면 보내기 멈춤'); };
  $('btnLock').onclick = function () { toggleMode('lock', '집중 모드 켬', '집중 모드 끔'); };
  $('btnCollect').onclick = function () { toggleMode('collect', '과제 걷기 시작', '과제 걷기 끝'); };
  $('easyToggle').onchange = function () {
    S.mode.easy = this.checked;
    addLog('teacher', '', S.mode.easy ? '쉬운 화면 켬' : '쉬운 화면 끔');
    sendState(); render();
  };

  // 파일 보내기 (연습: 이름만)
  function sendFile(name, size) {
    S.files.push({ name: name, size: size || 0, time: U.hhmm() });
    addLog('teacher', '', '파일 보냄: ' + name);
    renderSentFiles();
    sendState();
  }
  function renderSentFiles() {
    $('sentFiles').innerHTML = S.files.map(function (f) {
      return '<li>' + esc(f.name) + ' <small>(' + f.time + ')</small></li>';
    }).join('');
  }
  $('btnFile').onclick = function () { renderSentFiles(); $('fileModal').hidden = false; };
  $('fileClose').onclick = function () { $('fileModal').hidden = true; };
  $('fileInput').onchange = function () {
    var f = this.files && this.files[0];
    if (f) sendFile(f.name, f.size);
    this.value = '';
  };
  $('fileSample').onclick = function () { sendFile('연습용 학습지 ' + (S.files.length + 1) + '.pdf', 0); };

  // 수업 끝내기
  $('btnEnd').onclick = function () { $('endModal').hidden = false; };
  $('endNo').onclick = function () { $('endModal').hidden = true; };
  $('endYes').onclick = function () {
    $('endModal').hidden = true;
    bus.send({ t: 'end' });
    startClass();
    addLog('teacher', '', '수업을 끝내고 새 수업 코드 ' + S.code + '를 만들었어요');
  };

  // 크게 보기
  var bigNum = 0;
  function fillBig() {
    var st = S.students[bigNum];
    if (!st) { $('bigModal').hidden = true; return; }
    $('bigTitle').textContent = whoOf(st) + ' 크게 보기';
    var stateName = { on: '접속 중', off: '끊김', away: '다른 탭' }[st.status];
    $('bigInfo').innerHTML =
      '<span class="tag state-' + st.status + '">' + stateName + '</span>' +
      (st.device === 'tablet' ? '<span class="tag tablet">태블릿 · 화면 보여 주기 없음</span>' : '') +
      (st.sharing ? '<span class="tag state-on">화면 공유 중</span>' : '<span class="tag">공유 안 함</span>') +
      (st.submitted ? '<span class="tag submitted">과제 제출 완료</span>' : '');
  }
  $('grid').onclick = function (e) {
    var card = e.target.closest('.card');
    if (!card) return;
    bigNum = Number(card.dataset.num);
    fillBig();
    $('bigModal').hidden = false;
  };
  $('bigClose').onclick = function () { $('bigModal').hidden = true; bigNum = 0; };

  // 창 바깥을 누르면 닫기
  ['bigModal', 'fileModal', 'endModal'].forEach(function (id) {
    $(id).addEventListener('click', function (e) { if (e.target === this) { this.hidden = true; } });
  });

  $('clearLog').onclick = function () { S.log = []; renderLog(); };

  // 연습 학생 화면
  var studentURL = 'index.html?practice=1';
  $('openStudent').onclick = function () { window.open(studentURL, '_blank'); };
  $('togglePreview').onclick = function () {
    var wrap = $('previewWrap'), show = wrap.hidden;
    wrap.hidden = !show;
    document.querySelector('.layout').classList.toggle('with-preview', show);
    if (show && $('previewFrame').src === 'about:blank') $('previewFrame').src = studentURL + '&code=' + S.code;
    this.textContent = show ? '학생 화면 닫기' : '학생 화면 옆에 보기';
  };

  /* ---------- 연습 창(진짜 학생 화면)에서 오는 말 ---------- */
  function byId(id) {
    var list = sorted();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  bus.on(function (m) {
    var st;
    switch (m.t) {
      case 'hello':
        bus.send({ t: 'welcome', to: m.id, ok: m.code === S.code, taken: takenNumbers(), size: S.size });
        break;
      case 'join':
        var n = Number(m.number), cur = S.students[n];
        if (!(n >= 1 && n <= S.size) || (cur && cur.id !== m.id)) {
          bus.send({ t: 'joined', to: m.id, ok: false, taken: takenNumbers() });
          break;
        }
        var old = byId(m.id);
        if (old && old.number !== n) delete S.students[old.number];
        var nick = String(m.nick || '').trim();
        nick = Array.from(nick).slice(0, C.nickMax).join('') || '학생';
        st = cur || { number: n, fake: false, id: m.id, submitted: false, sharing: false, status: 'off' };
        st.nick = nick; st.char = CR.chars.byId[m.char] ? m.char : 'cat';
        st.device = m.device === 'tablet' ? 'tablet' : 'pc';
        st.lastSeen = Date.now();
        S.students[n] = st;
        bus.send({ t: 'joined', to: m.id, ok: true, number: n });
        if (!cur) {
          st.status = m.away ? 'away' : 'on';
          st.awaySince = m.away ? Date.now() : 0;
          addLog('on', whoOf(st), '들어옴' + (st.device === 'tablet' ? ' (태블릿)' : ''));
        } else {
          setStatus(st, m.away ? 'away' : 'on');
        }
        sendState();
        render();
        break;
      case 'ping':
        st = byId(m.id);
        if (!st) { bus.send({ t: 'rejoin', to: m.id }); break; }
        st.lastSeen = Date.now();
        if (st.status === 'off') setStatus(st, m.away ? 'away' : 'on');
        break;
      case 'away':
        st = byId(m.id);
        if (st) { st.lastSeen = Date.now(); setStatus(st, m.on ? 'away' : 'on'); }
        break;
      case 'share':
        st = byId(m.id);
        if (st && st.device !== 'tablet') {
          st.sharing = !!m.on;
          addLog('on', whoOf(st), m.on ? '내 화면 보여 주기 시작' : '내 화면 보여 주기 멈춤');
          render();
        }
        break;
      case 'submit':
        st = byId(m.id);
        if (st && S.mode.collect) submit(st);
        break;
      case 'bye':
        st = byId(m.id);
        if (st) setStatus(st, 'off');
        break;
      case 'need-state':
        sendState();
        break;
    }
  });

  // 소식이 끊긴 연습 창은 '끊김'으로
  setInterval(function () {
    var now = Date.now();
    sorted().forEach(function (st) {
      if (!st.fake && st.status !== 'off' && now - st.lastSeen > C.lostAfterSec * 1000) setStatus(st, 'off');
    });
    // 다른 탭 시간이 카드에 계속 늘어나 보이게
    if (sorted().some(function (s) { return s.status === 'away'; })) render();
  }, 1000);

  /* ---------- 가짜 학생 6명 ---------- */
  var fakeTimer = 0;
  function rand(a, b) { return a + Math.random() * (b - a); }

  function fakeTick() {
    var fakes = sorted().filter(function (s) { return s.fake; });
    if (fakes.length) {
      var st = fakes[Math.floor(Math.random() * fakes.length)];
      var r = Math.random();
      if (st.status === 'off') {
        if (r < 0.7) setStatus(st, 'on');
      } else if (st.status === 'away') {
        if (r < 0.65) setStatus(st, 'on');
      } else if (S.mode.collect && !st.submitted && r < 0.45) {
        submit(st);
      } else if (r < (S.mode.lock ? 0.12 : 0.35)) {
        setStatus(st, 'away');
      } else if (r < 0.45) {
        setStatus(st, 'off');
      } else if (st.device === 'pc' && r < 0.6) {
        st.sharing = !st.sharing;
        render();
      }
    }
    fakeTimer = setTimeout(fakeTick, rand(C.fakeTickSec[0], C.fakeTickSec[1]) * 1000);
  }

  function addFakes() {
    C.fakeStudents.forEach(function (f, i) {
      setTimeout(function () {
        if (S.students[f.number]) return;
        var st = { number: f.number, nick: f.nick, char: f.char, device: f.device, fake: true,
                   status: 'off', submitted: false, sharing: false, awaySince: 0 };
        S.students[f.number] = st;
        st.status = 'on';
        addLog('on', whoOf(st), '들어옴' + (st.device === 'tablet' ? ' (태블릿)' : ''));
        render();
      }, 400 + i * 500);
    });
  }

  function startClass() {
    clearTimeout(fakeTimer);
    S.code = newCode();
    S.mode = { broadcast: false, lock: false, collect: false, easy: S.mode.easy };
    S.files = [];
    S.students = {};
    $('code').textContent = S.code;
    render();
    sendState();
    addFakes();
    fakeTimer = setTimeout(fakeTick, 4000);
    // 옆에 띄운 연습 학생 화면도 새 코드로
    if ($('previewFrame').src !== 'about:blank') $('previewFrame').src = studentURL + '&code=' + S.code;
  }

  if (!bus.ok) $('ribbon').textContent = '연습 모드 · 이 브라우저는 창끼리 주고받기(BroadcastChannel)를 지원하지 않아 가짜 학생만 움직여요.';
  renderLog();
  startClass();
  addLog('teacher', '', '수업 시작 · 수업 코드 ' + S.code);

  // 시험용
  window.CRteacher = S;
})();
