/* 학생 화면 — 연습 모드 (주소에 ?practice=1)
   같은 브라우저의 연습 선생님 화면(teacher.html?practice=1)과 BroadcastChannel로 주고받아요.
   선생님 화면이 없으면 "혼자 연습" 조종판으로 상태를 바꿔 봐요. 서버에는 아무것도 보내지 않아요. */
(function () {
  var S = CR.S;
  if (!S.PRACTICE) return;
  var C = CR.config, U = CR.util, me = S.me;
  var bus = CR.makeBus('student');
  var id = sessionStorage.getItem('class-remote.id') || U.uid();
  sessionStorage.setItem('class-remote.id', id);

  var waiting = {};   // 답을 기다리는 말: welcome, joined
  function wait(kind, ms) {
    return new Promise(function (ok) {
      var timer = setTimeout(function () { delete waiting[kind]; ok(null); }, ms);
      waiting[kind] = function (m) { clearTimeout(timer); delete waiting[kind]; ok(m); };
    });
  }

  var pingTimer = 0;
  function sendJoin() {
    bus.send({ t: 'join', id: id, number: me.number, nick: me.nick, char: me.char, device: me.device, away: document.hidden });
  }
  function startPing() {
    clearInterval(pingTimer);
    pingTimer = setInterval(function () { bus.send({ t: 'ping', id: id, away: document.hidden }); }, C.pingEverySec * 1000);
  }
  function end(text) { clearInterval(pingTimer); S.ended(text); }

  bus.on(function (m) {
    if (m.to && m.to !== id) return;
    if (waiting[m.t]) { waiting[m.t](m); return; }
    if (me.solo) return;
    switch (m.t) {
      case 'rejoin': if (me.joined) sendJoin(); break;
      case 'state':
        if (me.joined && m.code !== me.code) { end(); return; }
        var md = m.mode || {};
        S.setRemote({ broadcast: md.broadcast, lock: md.lock, collect: md.collect, easy: md.easy,
                      taskId: md.collect ? 'practice' : '' }, m.files || []);
        break;
      case 'seat': if (me.joined) S.setLocked(m.locked); break;
      case 'kick': if (me.joined) end('선생님이 자리를 비웠어요. 다시 들어올 수 있어요.'); break;
      case 'end': if (me.joined) end(); break;
    }
  });

  CR.S.use({
    check: function (code) {
      bus.send({ t: 'hello', id: id, code: code });
      return wait('welcome', 900).then(function (m) {
        if (!m) return { ok: true, solo: true, size: C.classSize, taken: C.fakeStudents.map(function (f) { return f.number; }) };
        return { ok: m.ok, taken: m.taken, size: m.size };
      });
    },
    join: function () {
      if (me.solo) return Promise.resolve({ ok: true });
      sendJoin();
      return wait('joined', 3000).then(function (m) {
        if (!m) return { ok: false, msg: '선생님 화면이 답하지 않아요. 다시 해 봐요.' };
        if (m.ok) { startPing(); setTimeout(function () { bus.send({ t: 'need-state', id: id }); }, 50); }
        return { ok: m.ok, taken: m.taken };
      });
    },
    setShare: function (on) { if (!me.solo) bus.send({ t: 'share', id: id, on: on }); },
    setAway: function (on) { if (!me.solo) bus.send({ t: 'away', id: id, on: on }); },
    submit: function () { if (!me.solo) bus.send({ t: 'submit', id: id }); },
    leave: function () { if (!me.solo) bus.send({ t: 'bye', id: id }); }
  });
})();
