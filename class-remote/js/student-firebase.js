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
  var share = null;   // { stream, video, live, timer }
  var got = {};       // 받은 파일: id → { blob, url }
  var pct = {};       // 받는 중: id → 0~100
  var fileRecs = [];  // Firebase files 목록(이름·링크)
  var waitingSaved = {};  // 과제 보낸 뒤 선생님 답 기다리기: id → 함수
  var teacherOn = true, submitCount = 0;
  function drawFiles() {
    S.setFiles(fileRecs.map(function (f) {
      var g = got[f.id];
      return { id: f.id, name: f.name, url: f.url, size: f.size, time: f.time,
               blobUrl: g ? g.url : '', pct: pct[f.id] };
    }));
  }

  function save() { localStorage.setItem(KEY, JSON.stringify({ code: me.code, n: me.number, nick: me.nick, char: me.char })); }
  function saved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

  function listen(ref, ev, fn, onErr) {
    ref.on(ev, fn, function (err) { if (onErr) onErr(err); });
    offs.push(function () { ref.off(ev, fn); });
  }
  function stop() {
    offs.forEach(function (f) { f(); }); offs = [];
    if (rtc) { rtc.stop(); rtc = null; }
    stopShare();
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
      if ((v.task ? v.task.id : '') !== task) submitCount = 0;
      task = v.task ? v.task.id : '';
      S.setTeacherOnline(v.teacherOnline !== false);
      teacherOn = v.teacherOnline !== false;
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
        task: v.task || null,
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
      fileRecs = Object.keys(v).map(function (k) {
        var f = v[k];
        return { id: k, name: f.name, url: f.url, size: f.size, time: CR.util.hhmm(new Date(f.at)) };
      });
      drawFiles();
    });

    listen(roomRef.child('meta'), 'value', function (s) { if (!s.exists()) finish(''); });

    save();
    event(rejoin ? 'rejoin' : 'join');
  }

  // 기기가 잠들었다 깨거나 인터넷이 돌아오면 바로 다시 연결해요(끊김 복구)
  function kick() { if (rtc && !rtc.stopped && rtc.status !== 'ok' && teacherOn) rtc.connect(); }
  window.addEventListener('online', kick);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(kick, 500); });

  function rtcHooks() {
    return {
      status: function (st) {
        if (seatRef) seatRef.update({ rtc: st }).catch(function () {});
        S.setRtc(st);
      },
      track: function (stream) { S.setStream(stream); },
      open: function (link) {
        link.send({ t: 'hello', have: Object.keys(got) });
        if (share) sendFrame();
      },
      progress: function (meta, n) {
        if (meta.kind !== 'tfile' || !meta.size) return;
        var p = Math.floor(n / meta.size * 100);
        if (p !== pct[meta.id]) { pct[meta.id] = p; drawFiles(); }
      },
      file: function (meta, blob) {
        if (meta.kind !== 'tfile') return;
        if (!got[meta.id]) got[meta.id] = { blob: blob, url: URL.createObjectURL(blob), name: meta.name };
        delete pct[meta.id];
        var link = rtc && rtc.ready();
        if (link) link.send({ t: 'got', id: meta.id });
        drawFiles();
        S.toast('파일을 받았어요: ' + meta.name);
      },
      json: function (m) {
        if (m.t === 'saved' && waitingSaved[m.id]) { waitingSaved[m.id](m); return; }
        if (m.t === 'live' && share) { share.live = !!m.on; schedule(0); }
      }
    };
  }

  /* ---------- 내 화면 보여 주기 ----------
     평소에는 3초마다 320×180 사진 한 장, 선생님이 크게 볼 때만 초당 5장(960×540).
     사진은 선생님에게만 바로 가고 어디에도 저장하지 않아요. */
  function sendFrame() {
    if (!share) return Promise.resolve();
    var big = share.live;
    return CR.rtc.grab(share.video, big ? 960 : 320, big ? 540 : 180, big ? 0.6 : 0.7).then(function (buf) {
      var link = rtc && rtc.ready();
      if (buf && link) link.sendFrame(buf);
    });
  }
  function schedule(ms) {
    if (!share) return;
    clearTimeout(share.timer);
    share.timer = setTimeout(function () {
      sendFrame().then(function () { schedule(share && share.live ? 200 : 3000); });
    }, ms);
  }
  function stopShare() {
    if (!share) return;
    clearTimeout(share.timer);
    share.stream.getTracks().forEach(function (t) { t.stop(); });
    share.video.srcObject = null;
    share = null;
  }
  function startShare() {
    return CR.rtc.captureScreen({ width: 1280, height: 720, frameRate: 5, label: me.number + '번 화면' }).then(function (stream) {
      stopShare();
      var video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      video.play().catch(function () {});
      share = { stream: stream, video: video, live: false, timer: 0 };
      // 브라우저의 "공유 중지"를 누르면 보여 주기도 꺼져요
      stream.getVideoTracks()[0].addEventListener('ended', function () {
        if (share && share.stream === stream) { api.setShare(false); S.shareStopped(); }
      });
      schedule(500);
    });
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
      if (!seatRef) return Promise.reject(new Error('아직 들어오지 않았어요'));
      var start = on ? startShare() : Promise.resolve(stopShare());
      return start.then(function () {
        seatRef.update({ sharing: !!on }).catch(function () {});
        event(on ? 'share-on' : 'share-off');
      });
    },
    setAway: function (on, sec) {
      if (!seatRef) return;
      seatRef.update({ away: !!on, lastSeen: F.TS }).catch(function () {});
      if (!on && sec > 0) event('away', { sec: Math.min(86400, sec) });
    },
    canSubmit: function () {
      if (!teacherOn) return { ok: false, msg: '선생님 화면이 꺼져 있어서 지금은 낼 수 없어요.' };
      if (!rtc || !rtc.ready()) return { ok: false, msg: '선생님 컴퓨터와 아직 연결되지 않아서 낼 수 없어요. 잠시 뒤 다시 눌러 봐요.' };
      return { ok: true };
    },
    submit: function (taskId, file, onProgress) {
      var link = rtc && rtc.ready();
      if (!roomRef || !taskId || !file) return Promise.reject(new Error('과제가 없어요'));
      if (!link) return Promise.reject(new Error('선생님 컴퓨터와 연결되지 않았어요'));
      var id = CR.rtc.uid();
      var answer = new Promise(function (ok, bad) {
        var t = setTimeout(function () { delete waitingSaved[id]; bad(new Error('선생님 컴퓨터가 답하지 않아요')); }, 120000);
        waitingSaved[id] = function (m) {
          clearTimeout(t); delete waitingSaved[id];
          if (m.ok) ok(m); else bad(new Error(m.msg || '선생님이 받지 못했어요'));
        };
      });
      return link.sendFile({ id: id, name: file.name, kind: 'submit', taskId: taskId }, file, onProgress).then(function () {
        return answer;
      }).then(function (m) {
        submitCount = Math.min(99, submitCount + 1);
        return roomRef.child('submissions/' + taskId + '/' + me.number).set({
          uid: F.uid, at: F.TS, name: String(m.name || file.name).slice(0, 120), count: submitCount
        }).then(function () { return event('submit'); });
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
