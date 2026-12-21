/* 선생님 화면 — 연습 모드 (주소에 ?practice=1)
   - 가짜 학생 6명이 접속·끊김·다른 탭·제출 상태를 스스로 바꿔요.
   - 같은 브라우저에서 연 연습 학생 화면(index.html?practice=1)도 진짜처럼 들어와요(BroadcastChannel).
   - 서버(Firebase)에는 아무것도 보내지 않아요. */
(function () {
  var T = CR.T;
  if (!T.PRACTICE) return;
  var C = CR.config, U = CR.util, S = T.S, whoOf = T.whoOf, addLog = T.addLog;
  var bus = CR.makeBus('teacher');

  function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
  function takenNumbers() { return Object.keys(S.students).map(Number); }
  function sendState() {
    bus.send({ t: 'state', code: S.code, size: S.size, mode: S.mode, files: S.files });
  }
  function byId(id) {
    var list = T.sorted();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------- 연습 창(학생 화면)에서 오는 말 ---------- */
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
        st = cur || { number: n, fake: false, id: m.id, submitted: false, sharing: false, locked: false, status: 'off' };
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
          T.setStatus(st, m.away ? 'away' : 'on');
        }
        sendState();
        bus.send({ t: 'seat', to: m.id, locked: !!st.locked });
        T.render();
        break;
      case 'ping':
        st = byId(m.id);
        if (!st) { bus.send({ t: 'rejoin', to: m.id }); break; }
        st.lastSeen = Date.now();
        if (st.status === 'off') T.setStatus(st, m.away ? 'away' : 'on');
        break;
      case 'away':
        st = byId(m.id);
        if (st) { st.lastSeen = Date.now(); T.setStatus(st, m.on ? 'away' : 'on'); }
        break;
      case 'share':
        st = byId(m.id);
        if (st && st.device !== 'tablet') {
          st.sharing = !!m.on;
          addLog('on', whoOf(st), m.on ? '내 화면 보여 주기 시작' : '내 화면 보여 주기 멈춤');
          T.render();
        }
        break;
      case 'submit':
        st = byId(m.id);
        if (st && S.mode.collect) T.submit(st);
        break;
      case 'bye':
        st = byId(m.id);
        if (st) T.setStatus(st, 'off');
        break;
      case 'need-state':
        sendState();
        st = byId(m.id);
        if (st) bus.send({ t: 'seat', to: m.id, locked: !!st.locked });
        break;
    }
  });

  // 소식이 끊긴 연습 창은 '끊김'으로
  setInterval(function () {
    var now = Date.now();
    T.sorted().forEach(function (st) {
      if (!st.fake && st.status !== 'off' && now - st.lastSeen > C.lostAfterSec * 1000) T.setStatus(st, 'off');
    });
  }, 1000);

  /* ---------- 가짜 학생 6명 ---------- */
  var fakeTimer = 0;
  function rand(a, b) { return a + Math.random() * (b - a); }

  function fakeTick() {
    var fakes = T.sorted().filter(function (s) { return s.fake; });
    if (fakes.length) {
      var st = fakes[Math.floor(Math.random() * fakes.length)];
      var r = Math.random();
      if (st.status === 'off') {
        if (r < 0.7) T.setStatus(st, 'on');
      } else if (st.status === 'away') {
        if (r < 0.65) T.setStatus(st, 'on');
      } else if (S.mode.collect && !st.submitted && r < 0.45) {
        T.submit(st);
      } else if (r < (S.mode.lock ? 0.12 : 0.35)) {
        T.setStatus(st, 'away');
      } else if (r < 0.45) {
        T.setStatus(st, 'off');
      } else if (st.device === 'pc' && r < 0.6) {
        st.sharing = !st.sharing;
        T.render();
      }
    }
    fakeTimer = setTimeout(fakeTick, rand(C.fakeTickSec[0], C.fakeTickSec[1]) * 1000);
  }

  // 가짜 학생 수: 기본 6명, 주소에 ?fake=30 처럼 쓰면 그만큼(최대 30명)
  function fakeList() {
    var want = Math.min(C.maxClassSize, Math.max(1, Number(new URLSearchParams(location.search).get('fake')) || C.fakeStudents.length));
    var list = C.fakeStudents.slice(0, want), used = {};
    list.forEach(function (f) { used[f.number] = true; });
    var chars = CR.chars.list.map(function (c) { return c.id; });
    for (var n = 1; list.length < want && n <= C.maxClassSize; n++) {
      if (used[n]) continue;
      var k = list.length;
      list.push({ number: n, nick: C.nickIdeas[k % C.nickIdeas.length] + (k >= C.nickIdeas.length ? Math.floor(k / C.nickIdeas.length) + 1 : ''),
                  char: chars[k % chars.length], device: k % 3 === 2 ? 'tablet' : 'pc' });
    }
    if (want > S.size) S.size = want;
    return list;
  }

  function addFakes() {
    var list = fakeList();
    var gap = list.length > 10 ? 120 : 500;
    list.forEach(function (f, i) {
      setTimeout(function () {
        if (S.students[f.number]) return;
        var st = { number: f.number, nick: f.nick, char: f.char, device: f.device, fake: true,
                   status: 'on', submitted: false, sharing: false, locked: false, awaySince: 0 };
        S.students[f.number] = st;
        addLog('on', whoOf(st), '들어옴' + (st.device === 'tablet' ? ' (태블릿)' : ''));
        T.render();
      }, 400 + i * gap);
    });
  }

  function startClass() {
    clearTimeout(fakeTimer);
    S.mode = { broadcast: false, lock: false, collect: false, easy: S.mode.easy };
    S.files = [];
    S.students = {};
    T.setCode(newCode());
    sendState();
    addFakes();
    fakeTimer = setTimeout(fakeTick, 4000);
    addLog('teacher', '', '연습 수업 시작 · 수업 코드 ' + S.code);
    var rb = document.getElementById('ribbon');
    if (bus.ok) rb.innerHTML = '연습 모드 · 가짜 학생 ' + fakeList().length + '명이 움직여요. 같은 브라우저에서 <b>학생 화면(index.html?practice=1)</b>을 열면 함께 연습할 수 있어요. (가짜 학생 수: 주소 끝 ?fake=30)';
  }

  T.use({
    setMode: sendState,
    sendFile: sendState,
    endClass: function () { bus.send({ t: 'end' }); startClass(); },
    lockOne: function (n, on) {
      var st = S.students[n];
      if (st && st.id) bus.send({ t: 'seat', to: st.id, locked: on });
    },
    kick: function (n) {
      var st = S.students[n];
      if (st && st.id) bus.send({ t: 'kick', to: st.id });
    }
  });

  if (!bus.ok) document.getElementById('ribbon').textContent = '연습 모드 · 이 브라우저는 창끼리 주고받기(BroadcastChannel)를 지원하지 않아 가짜 학생만 움직여요.';
  startClass();
})();
