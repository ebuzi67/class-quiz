/* 선생님 화면 — 실제 수업 (Firebase class-remote 프로젝트)
   데이터: rooms/{수업코드}/ meta · state · members · seats · events · files · submissions · signal
   - 수업 열기: 빈(또는 하루 지난) 4자리 코드로 방을 만들어요.
   - 같은 브라우저로 다시 열면 하던 수업(방)으로 돌아가요.
   - 수업 끝내기: 방을 통째로 지우고 새 방을 열어요.
   - 교사 화면을 열 때, 이 기기에서 만든 방 중 하루 지난 방을 지워요. */
(function () {
  var T = CR.T;
  if (T.PRACTICE) return;
  var C = CR.config, U = CR.util, S = T.S, whoOf = T.whoOf, addLog = T.addLog;
  var KEY_NOW = 'class-remote.teacher.room';   // 지금 수업 코드
  var KEY_MINE = 'class-remote.teacher.rooms'; // 이 기기에서 만든 방 [{code, expiresAt}]

  var F = null;          // { db, uid, now, TS, DAY }
  var roomRef = null;
  var offs = [];         // 듣기 끄기
  var subOff = null;

  function readMine() { try { return JSON.parse(localStorage.getItem(KEY_MINE)) || []; } catch (e) { return []; } }
  function writeMine(list) { localStorage.setItem(KEY_MINE, JSON.stringify(list)); }

  function listen(ref, ev, fn) {
    ref.on(ev, fn, function (err) { T.showError('연결 문제: ' + CR.fb.friendly(err)); });
    offs.push(function () { ref.off(ev, fn); });
  }
  function stopAll() {
    offs.forEach(function (f) { f(); }); offs = [];
    if (subOff) { subOff(); subOff = null; }
  }

  /* ---------- 하루 지난 방 지우기 ---------- */
  function cleanOld(keep) {
    var now = F.now(), mine = readMine(), left = [];
    return Promise.all(mine.map(function (r) {
      if (r.code === keep) { left.push(r); return null; }
      if (r.expiresAt > now) { left.push(r); return null; }
      return F.db.ref('rooms/' + r.code).remove().catch(function () {});
    })).then(function () { writeMine(left); });
  }

  /* ---------- 방 열기 ---------- */
  function resume() {
    var code = localStorage.getItem(KEY_NOW);
    if (!code) return Promise.resolve(null);
    return F.db.ref('rooms/' + code).once('value').then(function (s) {
      var v = s.val();
      if (v && v.meta && v.meta.teacherUid === F.uid && v.meta.expiresAt > F.now()) return { code: code, room: v };
      return null;
    }).catch(function () { return null; });
  }

  function create(tries) {
    tries = tries || 0;
    if (tries > 25) return Promise.reject(new Error('빈 수업 코드를 찾지 못했어요. 잠시 뒤 다시 열어 주세요.'));
    var code = String(Math.floor(1000 + Math.random() * 9000));
    var now = F.now();
    var room = {
      meta: { teacherUid: F.uid, size: S.size, createdAt: now, expiresAt: now + F.DAY },
      state: { mode: 'free', broadcasting: false, easy: !!S.mode.easy }
    };
    // 규칙: 비어 있거나 하루 지난 코드에만 만들어져요. 다른 선생님이 쓰는 코드면 거절돼서 다른 숫자로 다시 해요.
    return F.db.ref('rooms/' + code).set(room).then(function () {
      var mine = readMine();
      mine.push({ code: code, expiresAt: room.meta.expiresAt });
      writeMine(mine);
      localStorage.setItem(KEY_NOW, code);
      return { code: code, room: room };
    }, function () { return create(tries + 1); });
  }

  function open() {
    T.showError('');
    return resume().then(function (r) {
      return r || create();
    }).then(function (r) {
      enter(r.code, r.room);
      return cleanOld(r.code);
    }).catch(function (err) {
      T.showError('수업을 열지 못했어요: ' + CR.fb.friendly(err));
    });
  }

  /* ---------- 방 듣기 ---------- */
  function enter(code, room) {
    stopAll();
    roomRef = F.db.ref('rooms/' + code);
    S.students = {};
    S.files = [];
    S.size = room.meta.size || S.size;
    var st = room.state || {};
    S.mode = {
      broadcast: !!st.broadcasting || st.mode === 'watch',
      lock: st.mode === 'lock',
      collect: !!st.task,
      easy: !!st.easy
    };
    S.taskId = st.task ? st.task.id : '';
    T.setCode(code);
    addLog('teacher', '', '수업 열림 · 수업 코드 ' + code);

    // 학생 자리
    listen(roomRef.child('seats'), 'value', function (snap) {
      var seats = snap.val() || {}, seen = {};
      Object.keys(seats).forEach(function (k) {
        var v = seats[k], n = Number(k);
        if (!v) return;
        seen[n] = true;
        var s = S.students[n];
        if (!s) {
          s = S.students[n] = { number: n, status: 'off', submitted: false, awaySince: 0 };
        }
        s.uid = v.uid; s.nick = v.nick; s.char = v.char; s.device = v.device;
        s.sharing = !!v.sharing && v.online !== false;
        s.locked = !!v.locked;
        var status = v.online === false ? 'off' : (v.away ? 'away' : 'on');
        // 끊김은 학생이 알릴 수 없으니 선생님 쪽에서 기록해요
        if (status === 'off' && s.status !== 'off' && s.seenOnce) addLog('off', whoOf(s), '연결 끊김');
        T.setStatus(s, status, true);
        s.seenOnce = true;
      });
      Object.keys(S.students).forEach(function (k) { if (!seen[k]) delete S.students[k]; });
      T.render();
    });

    // 학생이 남긴 알림(최근 100개)
    listen(roomRef.child('events').limitToLast(100), 'child_added', function (snap) {
      var e = snap.val() || {}, s = S.students[Number(e.n)];
      var who = s ? whoOf(s) : e.n + '번';
      var text = {
        join: '들어옴', rejoin: '다시 들어옴', away: '다른 탭 ' + U.dur(e.sec || 0),
        'share-on': '내 화면 보여 주기 시작', 'share-off': '내 화면 보여 주기 멈춤', submit: '과제 제출'
      }[e.kind] || e.kind;
      if (e.kind === 'away' && (e.sec || 0) < C.awayLogMinSec) return;
      var kind = { away: 'away', submit: 'done' }[e.kind] || 'on';
      addLog(kind, who, text + (e.kind === 'join' && s && s.device === 'tablet' ? ' (태블릿)' : ''), e.at);
    });

    // 보낸 파일
    listen(roomRef.child('files'), 'value', function (snap) {
      var v = snap.val() || {};
      S.files = Object.keys(v).map(function (k) { var f = v[k]; f.time = U.hhmm(new Date(f.at)); return f; });
      T.renderSentFiles();
    });

    // 방이 사라지면(다른 창에서 수업 끝내기 등) 새 방을 열어요
    listen(roomRef.child('meta'), 'value', function (snap) {
      if (!snap.exists() && roomRef && roomRef.key === code) {
        addLog('teacher', '', '수업 ' + code + '이 끝나서 새 수업을 열어요');
        localStorage.removeItem(KEY_NOW);
        open();
      }
    });

    watchSubmissions();
  }

  function watchSubmissions() {
    if (subOff) { subOff(); subOff = null; }
    if (!S.taskId) return;
    var ref = roomRef.child('submissions/' + S.taskId);
    var fn = function (snap) {
      var v = snap.val() || {};
      T.sorted().forEach(function (s) { s.submitted = !!v[s.number]; });
      T.render();
    };
    ref.on('value', fn);
    subOff = function () { ref.off('value', fn); };
  }

  /* ---------- 버튼에서 부르는 것 ---------- */
  function stateObj() {
    var m = S.mode;
    return {
      mode: m.lock ? 'lock' : (m.broadcast ? 'watch' : 'free'),
      broadcasting: !!m.broadcast,
      easy: !!m.easy,
      task: m.collect ? { id: S.taskId, title: '과제', openedAt: F.now() } : null
    };
  }
  function fail(err) { T.showError('저장하지 못했어요: ' + CR.fb.friendly(err)); }

  T.use({
    setMode: function () {
      if (!roomRef) return;
      var st = stateObj();
      // 과제가 이미 열려 있으면 여는 시각은 그대로 둬요
      var upd = { mode: st.mode, broadcasting: st.broadcasting, easy: st.easy };
      var p = roomRef.child('state').update(upd);
      roomRef.child('state/task').once('value').then(function (s) {
        var cur = s.val();
        if (!st.task) return cur ? roomRef.child('state/task').remove() : null;
        if (!cur || cur.id !== st.task.id) return roomRef.child('state/task').set(st.task);
      }).then(watchSubmissions).catch(fail);
      p.catch(fail);
    },
    sendFile: function (f) {
      if (!roomRef) return;
      var rec = { name: f.name, at: F.now() };
      if (f.size) rec.size = f.size;
      if (f.url) rec.url = f.url;
      roomRef.child('files').push(rec).catch(fail);
    },
    endClass: function () {
      if (!roomRef) return;
      var code = roomRef.key;
      stopAll();
      roomRef = null;
      localStorage.removeItem(KEY_NOW);
      writeMine(readMine().filter(function (r) { return r.code !== code; }));
      S.mode = { broadcast: false, lock: false, collect: false, easy: S.mode.easy };
      S.taskId = '';
      return F.db.ref('rooms/' + code).remove().catch(fail).then(open);
    },
    lockOne: function (n, on) {
      if (roomRef) roomRef.child('seats/' + n + '/locked').set(!!on).catch(fail);
    },
    kick: function (n) {
      var s = S.students[n];
      if (!roomRef || !s) return;
      var upd = {};
      upd['seats/' + n] = null;
      if (s.uid) upd['members/' + s.uid] = null;
      roomRef.update(upd).catch(fail);
    }
  });

  T.showError('Firebase에 연결하고 있어요…');
  CR.fb.connect('teacher').then(function (f) {
    F = f;
    return open();
  }).catch(function (err) {
    T.showError('Firebase에 연결하지 못했어요: ' + CR.fb.friendly(err) + ' — 인터넷이 없으면 "연습 모드로"를 눌러 연습할 수 있어요.');
  });
})();
