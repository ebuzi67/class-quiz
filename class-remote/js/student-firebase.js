/* 학생 화면 — 실제 수업 (Firebase class-remote 프로젝트)
   - 익명 로그인 → 코드 확인(rooms/{코드}/meta) → 빈 번호 하나 차지(seats/{번호} + members/{내 uid})
   - 접속 상태: 연결이 끊기면 onDisconnect로 online=false
   - 같은 브라우저로 다시 열면 내 자리로 바로 돌아가요(로그인과 자리 정보가 이 기기에 남아 있어요). */
(function () {
  var S = CR.S;
  if (S.PRACTICE) return;
  var me = S.me;
  var KEY = 'class-remote.student';
  var F = null;
  var roomRef = null, seatRef = null;
  var offs = [];
  var closing = false;
  var rtc = null, lastTsid = '';

  function save() { localStorage.setItem(KEY, JSON.stringify({ code: me.code, n: me.number, nick: me.nick, char: me.char })); }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

  function listen(ref, ev, fn, onErr) {
    ref.on(ev, fn, function (err) { if (onErr) onErr(err); });
    offs.push(function () { ref.off(ev, fn); });
  }
  function stop() {
    offs.forEach(function (f) { f(); }); offs = [];
    if (rtc) { rtc.stop(); rtc = null; }
    lastTsid = '';
    if (seatRef) seatRef.onDisconnect().cancel().catch(function () {});
    roomRef = null; seatRef = null;
  }
  function finish(text) {
    if (closing) return;
    closing = true;
    stop();
    localStorage.removeItem(KEY);
    S.ended(text);
  }
  function event(kind, extra) {
    if (!roomRef) return Promise.resolve();
    var e = Object.assign({ n: String(me.number), kind: kind, at: F.TS }, extra || {});
    return roomRef.child('events').push(e).catch(function () {});
  }

  /* ---------- 수업 안에서 듣기 ---------- */
  function startSession(rejoin) {
    closing = false;
    roomRef = F.db.ref('rooms/' + me.code);
    seatRef = roomRef.child('seats/' + me.number);
    me.sharing = false;

    // 연결될 때마다: 끊기면 online=false가 되도록 예약하고, 지금은 online=true
    listen(F.db.ref('.info/connected'), 'value', function (s) {
      S.setOnline(s.val() === true);
      if (s.val() !== true || !seatRef) return;
      seatRef.onDisconnect().update({ online: false, sharing: false }).catch(function () {});
      seatRef.update({ online: true, sharing: false, away: !!document.hidden, lastSeen: F.TS }).catch(function () {});
    });

    // 선생님과 직접 연결(WebRTC): 화면 영상·사진·파일이 이 길로 다녀요
    rtc = new CR.StudentRTC(roomRef, me.number, rtcHooks());

    var task = '';
    listen(roomRef.child('state'), 'value', function (s) {
      var v = s.val() || {};
      task = v.task ? v.task.id : '';
      S.setTeacherOnline(v.teacherOnline !== false);
      // 선생님 화면을 새로 열었으면(tsid가 바뀜) 다시 연결해요
      if (rtc && v.teacherOnline !== false && v.tsid && v.tsid !== lastTsid) {
        lastTsid = v.tsid;
        rtc.stopped = false;
        rtc.connect();
      }
      S.setRemote({
        broadcast: !!v.broadcasting || v.mode === 'watch',
        lock: v.mode === 'lock',
        collect: !!v.task,
        easy: !!v.easy,
        taskId: task,
        showing: v.showing || ''
      });
      if (task) {
        roomRef.child('submissions/' + task + '/' + me.number).once('value').then(function (x) {
          if (x.exists()) S.setSubmitted(true);
        }).catch(function () {});
      }
    });

    function gone() {
      // 자리가 없어졌어요: 방이 있으면 선생님이 자리를 비운 것, 없으면 수업 끝
      F.db.ref('rooms/' + me.code + '/meta').once('value').then(function (m) {
        finish(m.exists() ? '선생님이 자리를 비웠어요. 다시 들어올 수 있어요.' : '');
      }, function () { finish(''); });
    }
    listen(seatRef, 'value', function (s) {
      if (!s.exists()) { gone(); return; }
      S.setLocked(!!s.val().locked);
    }, gone);

    listen(roomRef.child('files'), 'value', function (s) {
      var v = s.val() || {};
      S.setFiles(Object.keys(v).map(function (k) {
        var f = v[k];
        return { name: f.name, url: f.url, size: f.size, time: CR.util.hhmm(new Date(f.at)) };
      }));
    });

    listen(roomRef.child('meta'), 'value', function (s) { if (!s.exists()) finish(''); });

    save();
    event(rejoin ? 'rejoin' : 'join');
  }

  function rtcHooks() {
    return {
      status: function (st) {
        if (seatRef) seatRef.update({ rtc: st }).catch(function () {});
        S.setRtc(st);
      },
      track: function (stream) { S.setStream(stream); }
    };
  }

  /* ---------- 같은 브라우저 다시 들어오기 ---------- */
  function resume() {
    var sv = saved();
    if (!sv || !sv.code || !sv.n) return Promise.resolve(false);
    var room = F.db.ref('rooms/' + sv.code);
    return Promise.all([room.child('meta').once('value'), room.child('members/' + F.uid).once('value')]).then(function (r) {
      var meta = r[0].val();
      if (!meta || meta.expiresAt < F.now() || r[1].val() !== String(sv.n)) { localStorage.removeItem(KEY); return false; }
      me.code = sv.code; me.number = sv.n; me.nick = sv.nick || ''; me.char = sv.char || 'cat';
      return room.child('seats/' + sv.n).once('value').then(function (seat) {
        var v = seat.val();
        if (!v) { localStorage.removeItem(KEY); return false; }
        me.nick = v.nick; me.char = v.char;
        startSession(true);
        S.enterMain();
        S.toast('다시 들어왔어요');
        return true;
      });
    }).catch(function () { return false; });
  }

  function takenOf(code) {
    return F.db.ref('rooms/' + code + '/members').once('value').then(function (s) {
      var v = s.val() || {};
      return Object.keys(v).map(function (k) { return Number(v[k]); });
    });
  }

  var api = {
    check: function (code) {
      return F.db.ref('rooms/' + code + '/meta').once('value').then(function (s) {
        var meta = s.val();
        if (!meta || meta.expiresAt < F.now()) return { ok: false };
        return takenOf(code).then(function (taken) { return { ok: true, taken: taken, size: meta.size }; });
      }).catch(function (err) { return { ok: false, msg: '확인하지 못했어요: ' + CR.fb.friendly(err) }; });
    },
    join: function () {
      var upd = {};
      upd['seats/' + me.number] = {
        uid: F.uid, nick: me.nick, char: me.char, device: me.device,
        online: true, sharing: false, away: !!document.hidden, locked: false,
        joinedAt: F.TS, lastSeen: F.TS
      };
      upd['members/' + F.uid] = String(me.number);
      return F.db.ref('rooms/' + me.code).update(upd).then(function () {
        startSession(false);
        return { ok: true };
      }, function () {
        // 이미 누가 앉았거나, 이 기기가 벌써 다른 번호로 들어와 있어요
        return takenOf(me.code).then(function (taken) {
          return { ok: false, taken: taken };
        });
      });
    },
    setShare: function (on) {
      if (!seatRef) return;
      seatRef.update({ sharing: !!on }).catch(function () {});
      event(on ? 'share-on' : 'share-off');
    },
    setAway: function (on, sec) {
      if (!seatRef) return;
      seatRef.update({ away: !!on, lastSeen: F.TS }).catch(function () {});
      if (!on && sec > 0) event('away', { sec: Math.min(86400, sec) });
    },
    submit: function (taskId) {
      if (!roomRef || !taskId) return Promise.reject(new Error('과제가 없어요'));
      return roomRef.child('submissions/' + taskId + '/' + me.number).set({ uid: F.uid, at: F.TS }).then(function () {
        return event('submit');
      });
    },
    leave: function () {}
  };

  CR.fb.connect('student').then(function (f) {
    F = f;
    return resume();
  }).then(function () {
    CR.S.use(api);
  }).catch(function (err) {
    var el = document.getElementById('codeMsg');
    el.textContent = '연결이 안 돼요: ' + CR.fb.friendly(err);
    el.classList.add('err');
  });
})();
