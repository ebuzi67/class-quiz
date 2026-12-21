/* Firebase 불러오기 + 익명 로그인
   - Firebase 프로그램은 vendor/ 폴더에 들어 있어요(tools/class-remote에서 npm run vendor로 복사).
   - 설정은 firebase-config.js 한 곳에서만 읽어요.
   - 시험용: 주소에 ?emu=1 을 붙이면 내 컴퓨터의 에뮬레이터(로그인 9099, 데이터베이스 9000)에 연결해요.
   - 같은 브라우저에서 선생님·학생 화면을 함께 열어도 로그인이 섞이지 않게 앱 이름을 나눠요. */
window.CR = window.CR || {};
(function () {
  var DAY = 24 * 60 * 60 * 1000;

  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = function () { bad(new Error('불러오기 실패: ' + src)); };
      document.head.appendChild(s);
    });
  }

  var loading = null;
  function loadSDK() {
    if (window.firebase && firebase.database) return Promise.resolve();
    if (!loading) {
      loading = loadScript('vendor/firebase-app-compat.js')
        .then(function () { return loadScript('vendor/firebase-auth-compat.js'); })
        .then(function () { return loadScript('vendor/firebase-database-compat.js'); });
    }
    return loading;
  }

  function connect(role) {
    var cfg = window.CR_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey) return Promise.reject(new Error('firebase-config.js 설정이 비어 있어요.'));
    var emu = new URLSearchParams(location.search).get('emu') === '1';
    return loadSDK().then(function () {
      var conf = Object.assign({}, cfg);
      if (emu) {
        conf.projectId = 'demo-class-remote';
        conf.databaseURL = 'https://demo-class-remote-default-rtdb.firebaseio.com';
      }
      var name = 'class-remote-' + role;
      var app = firebase.apps.filter(function (a) { return a.name === name; })[0] || firebase.initializeApp(conf, name);
      var auth = app.auth(), db = app.database();
      if (emu && !connect.emuDone) {
        auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
        db.useEmulator('127.0.0.1', 9000);
        connect.emuDone = true;
      }
      return new Promise(function (ok) {
        var stop = auth.onAuthStateChanged(function (u) { stop(); ok(u); });
      }).then(function (u) {
        return u || auth.signInAnonymously().then(function (r) { return r.user; });
      }).then(function (user) {
        var offset = 0;
        db.ref('.info/serverTimeOffset').on('value', function (s) { offset = s.val() || 0; });
        return {
          db: db, uid: user.uid, emu: emu,
          now: function () { return Date.now() + offset; },
          TS: firebase.database.ServerValue.TIMESTAMP,
          DAY: DAY
        };
      });
    });
  }

  function friendly(err) {
    var m = String((err && (err.code || err.message)) || err);
    if (/PERMISSION_DENIED|permission/i.test(m)) return '권한이 없어요(보안 규칙). ' + m;
    if (/admin-restricted-operation|operation-not-allowed/i.test(m)) return 'Firebase 콘솔에서 익명 로그인을 켜 주세요.';
    if (/network/i.test(m)) return '인터넷 연결을 확인해 주세요.';
    return m;
  }

  CR.fb = { connect: connect, friendly: friendly };
})();
