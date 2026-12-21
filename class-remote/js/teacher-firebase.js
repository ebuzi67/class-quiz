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
  var rtc = null;        // 학생들과 직접 연결(WebRTC)
  var screen = null;     // 보내는 화면(MediaStream)

  function readMine() { try { return JSON.parse(localStorage.getItem(KEY_MINE)) || []; } catch (e) { return []; } }
  function writeMine(list) { localStorage.setItem(KEY_MINE, JSON.stringify(list)); }

  function listen(ref, ev, fn) {
    ref.on(ev, fn, function (err) { T.showError('연결 문제: ' + CR.fb.friendly(err)); });
    offs.push(function () { ref.off(ev, fn); });
  }
  function stopAll() {
    offs.forEach(function (f) { f(); }); offs = [];
    if (subOff) { subOff(); subOff = null; }
    if (rtc) { rtc.destroy(); rtc = null; }
    if (onlineRef) { onlineRef.onDisconnect().cancel().catch(function () {}); onlineRef = null; }
    stopScreen();
  }
  var onlineRef = null;
  function stopScreen() {
    if (screen) { screen.getTracks().forEach(function (t) { t.stop(); }); screen = null; }
    stopRelay();
    if (rtc) rtc.setTrack(null);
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
    // 화면 보내기는 새로 열면 멈춰요(고른 화면은 다시 열면 사라져요)
    S.mode = {
      broadcast: false,
      lock: st.mode === 'lock',
      collect: !!st.task,
      easy: !!st.easy
    };
    S.taskId = st.task ? st.task.id : '';
    if (st.task) S.task = { title: st.task.title || '과제', accept: st.task.accept || 'any', maxMB: st.task.maxMB || 10 };
    S.showing = '';
    T.setCode(code);
    addLog('teacher', '', '수업 열림 · 수업 코드 ' + code);

    // 직접 연결 준비: 예전 신호를 지우고, 새 tsid를 알리면 학생들이 다시 연결을 신청해요
    var stateRef = roomRef.child('state');
    roomRef.child('signal').remove().catch(function () {}).then(function () {
      if (!roomRef || roomRef.key !== code) return;
      rtc = new CR.TeacherRTC(roomRef, rtcHooks());
      return stateRef.update({ tsid: CR.rtc.uid().replace(/[^a-z0-9]/g, ''), teacherOnline: true, broadcasting: false,
                               mode: S.mode.lock ? 'lock' : 'free' });
    }).catch(fail);
    // 선생님 화면이 꺼지면 teacherOnline=false (학생 화면에 "선생님 화면이 꺼져 있어요")
    listen(F.db.ref('.info/connected'), 'value', function (s) {
      if (s.val() !== true || !roomRef || roomRef.key !== code) return;
      onlineRef = stateRef.child('teacherOnline');
      stateRef.child('teacherOnline').onDisconnect().set(false).catch(function () {});
      stateRef.child('teacherOnline').set(true).catch(function () {});
    });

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
        s.uid = v.uid; s.nick = v.nick; s.char = v.char; s.device = v.device; s.rtc = v.rtc || 'connecting';
        var sharing = !!v.sharing && v.online !== false;
        if (s.sharing && !sharing) { s.wasSharing = true; if (s.thumb) { URL.revokeObjectURL(s.thumb); s.thumb = ''; } if (relayN === n) T.stopBroadcast(whoOf(s) + ' 화면 공유가 꺼져서 보여 주기를 멈췄어요'); }
        if (sharing) s.wasSharing = false;
        s.sharing = sharing;
        applyShare(n);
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
    // 선생님 화면을 새로 열면 메모리에 있던 파일 내용이 없어졌으니 파일(링크 말고) 목록은 지워요
    roomRef.child('files').once('value').then(function (snap) {
      var v = snap.val() || {}, upd = {};
      Object.keys(v).forEach(function (k) { if (!v[k].url && !blobs[k]) upd[k] = null; });
      if (Object.keys(upd).length) return roomRef.child('files').update(upd);
    }).catch(function () {});
    listen(roomRef.child('files'), 'value', function (snap) {
      var v = snap.val() || {};
      S.files = Object.keys(v).map(function (k) { var f = v[k]; f.id = k; f.time = U.hhmm(new Date(f.at)); return f; });
      refreshFiles();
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

  /* ---------- 직접 연결(WebRTC)에서 오는 것 ---------- */
  /* ---------- 파일 보내기(WebRTC) ----------
     파일 내용은 서버에 올리지 않고 선생님 기기 메모리에만 두었다가 연결된 학생에게 바로 보내요.
     늦게 들어온 학생에게도 연결되면 자동으로 보내요. 받은 학생 수를 세요. */
  var blobs = {};   // id → { blob, name, got: {번호: true} }
  function pushFile(n, id) {
    var f = blobs[id], link = rtc && rtc.link(n);
    if (!f || !link || f.got[n] || f.sending[n]) return;
    f.sending[n] = true;
    link.sendFile({ id: id, name: f.name, kind: 'tfile' }, f.blob).catch(function () {}).then(function () { delete f.sending[n]; });
  }
  function gotText(id) {
    var f = blobs[id];
    if (!f) return '';
    var total = T.sorted().filter(function (s) { return s.status !== 'off' || f.got[s.number]; }).length;
    return '받은 학생 ' + Object.keys(f.got).length + '/' + total;
  }
  function refreshFiles() {
    S.files.forEach(function (f) { if (!f.url) f.gotText = blobs[f.id] ? gotText(f.id) : '선생님 화면을 다시 열어서 보낼 수 없어요'; });
    T.renderSentFiles();
  }

  /* ---------- 과제 받기 ----------
     학생 파일은 서버를 거치지 않고 이 기기로 바로 와요. 확인한 뒤 폴더(크롬·엣지) 또는 메모리에 저장하고 학생에게 알려 줘요. */
  function extOf(name) { var i = name.lastIndexOf('.'); return i > 0 ? name.slice(i + 1).toLowerCase() : ''; }
  function receiveSubmit(n, meta, blob) {
    var s = S.students[n];
    function reply(ok, msg, name) { if (rtc) rtc.send(n, { t: 'saved', id: meta.id, ok: ok, msg: msg || '', name: name || '' }); }
    if (!s) return reply(false, '자리가 없어요');
    if (!S.mode.collect || meta.taskId !== S.taskId) return reply(false, '지금은 과제를 걷지 않아요');
    if (blob.size > S.task.maxMB * 1048576) return reply(false, '파일이 너무 커요(' + S.task.maxMB + 'MB까지)');
    var type = C.taskTypes[S.task.accept] || C.taskTypes.any;
    if (type.ext.length && type.ext.indexOf(extOf(meta.name || '')) < 0 && !(S.task.accept === 'image' && /^image\//.test(blob.type))) {
      return reply(false, type.label + ' 파일만 낼 수 있어요');
    }
    CR.saver.save(S.task, n, s.nick, meta.name || '파일', blob).then(function (r) {
      addLog('done', whoOf(s), '과제 받음: ' + r.name + (r.where === 'folder' ? '' : ' (모아 두기)'));
      s.submitted = true;
      T.render();
      reply(true, '', r.name);
    }, function (err) {
      addLog('off', whoOf(s), '과제 저장 실패: ' + (err && err.message || err));
      reply(false, '선생님 컴퓨터에 저장하지 못했어요');
    });
  }

  var watching = {};      // 실시간으로 보고 있는 학생 번호
  var relayN = 0, relay = null;   // "반 전체에 보여 주기" 중인 학생과 그 그림판
  function wantLive(n) { return !!watching[n] || relayN === n; }
  function sendLive(n) { if (rtc) rtc.send(n, { t: 'live', on: wantLive(n) }); applyShare(n); }
  // 공유 중인 학생만 사진을 떠요(크게 보거나 반 전체에 보여 줄 때는 자주, 크게)
  function applyShare(n) {
    var s = S.students[n];
    if (rtc) rtc.setShareMode(n, s && s.sharing ? (wantLive(n) ? 'live' : 'thumb') : 'off');
  }

  function rtcHooks() {
    return {
      status: function (n, status) {
        var s = S.students[n];
        if (s) { s.rtc = status; T.render(); }
      },
      open: function (n) { if (wantLive(n)) sendLive(n); },
      json: function (n, m) {
        if (m.t === 'hello') {
          // 학생이 이미 가진 파일은 빼고, 아직 못 받은 파일을 보내요
          var have = m.have || [];
          Object.keys(blobs).forEach(function (id) {
            if (have.indexOf(id) >= 0) blobs[id].got[n] = true; else delete blobs[id].got[n];
          });
          Object.keys(blobs).forEach(function (id) { pushFile(n, id); });
          if (wantLive(n)) sendLive(n);
          refreshFiles();
        } else if (m.t === 'got' && blobs[m.id]) {
          blobs[m.id].got[n] = true;
          refreshFiles();
        }
      },
      file: function (n, meta, blob) {
        if (meta.kind === 'submit') receiveSubmit(n, meta, blob);
      },
      frame: function (n, buf) {
        var blob = new Blob([buf], { type: 'image/jpeg' });
        T.setThumb(n, URL.createObjectURL(blob));
        if (relay && relayN === n) relay.draw(blob);
      }
    };
  }

  // 학생 사진을 그림판에 그려서 영상으로 만들어 반 전체에 보내요
  function makeRelay() {
    var c = document.createElement('canvas');
    c.width = 1280; c.height = 720;
    var g = c.getContext('2d');
    g.fillStyle = '#1e252c'; g.fillRect(0, 0, c.width, c.height);
    var stream = c.captureStream(5);
    return {
      stream: stream,
      draw: function (blob) {
        createImageBitmap(blob).then(function (bmp) {
          var s = Math.min(c.width / bmp.width, c.height / bmp.height), w = bmp.width * s, h = bmp.height * s;
          g.fillStyle = '#1e252c'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(bmp, (c.width - w) / 2, (c.height - h) / 2, w, h);
          bmp.close && bmp.close();
        }).catch(function () {});
      },
      stop: function () { stream.getTracks().forEach(function (t) { t.stop(); }); }
    };
  }
  function stopRelay() {
    if (!relay) return;
    var n = relayN;
    relay.stop(); relay = null; relayN = 0;
    if (n) sendLive(n);
  }

  /* ---------- 버튼에서 부르는 것 ---------- */
  function stateObj() {
    var m = S.mode;
    return {
      mode: m.lock ? 'lock' : (m.broadcast ? 'watch' : 'free'),
      broadcasting: !!m.broadcast,
      easy: !!m.easy,
      showing: m.broadcast ? (S.showing || '') : '',
      task: m.collect ? { id: S.taskId, title: S.task.title || '과제', accept: S.task.accept || 'any', maxMB: S.task.maxMB || 10, openedAt: F.now() } : null
    };
  }
  function fail(err) { T.showError('저장하지 못했어요: ' + CR.fb.friendly(err)); }

  T.use({
    startBroadcast: function () {
      return CR.rtc.captureScreen({ width: 1280, height: 720, frameRate: 10, label: '선생님 화면' }).then(function (stream) {
        stopScreen();
        screen = stream;
        var track = stream.getVideoTracks()[0];
        // 브라우저의 "공유 중지"를 누르면 보내기도 멈춰요
        track.addEventListener('ended', function () { if (screen === stream) T.stopBroadcast('화면 공유가 끝나서 보내기를 멈췄어요'); });
        if (rtc) rtc.setTrack(track);
        return true;
      });
    },
    stopBroadcast: function () { stopScreen(); },
    watch: function (n, on) {
      if (on) watching[n] = true; else delete watching[n];
      sendLive(n);
    },
    showToAll: function (n) {
      stopScreen();
      relay = makeRelay();
      relayN = n;
      sendLive(n);
      var s = S.students[n];
      if (s && s.thumb) fetch(s.thumb).then(function (r) { return r.blob(); }).then(function (b) { if (relay) relay.draw(b); }).catch(function () {});
      if (rtc) rtc.setTrack(relay.stream.getVideoTracks()[0]);
      return Promise.resolve(true);
    },
    setSize: function (n) { if (roomRef) roomRef.child('meta/size').set(n).catch(fail); },
    lowerQuality: function () { return rtc ? rtc.lowerQuality() : CR.TeacherRTC.QUALITY[0]; },
    qualityLabel: function () { return rtc ? rtc.qualityLabel() : CR.TeacherRTC.QUALITY[0].label; },
    setMode: function () {
      if (!roomRef) return;
      var st = stateObj();
      // 과제가 이미 열려 있으면 여는 시각은 그대로 둬요
      var upd = { mode: st.mode, broadcasting: st.broadcasting, easy: st.easy, showing: st.showing };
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
      var ref = roomRef.child('files').push();
      if (f.blob) {
        blobs[ref.key] = { blob: f.blob, name: f.name, got: {}, sending: {} };
        if (rtc) rtc.connected().forEach(function (n) { pushFile(n, ref.key); });
      }
      ref.set(rec).catch(fail);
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
      blobs = {};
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
