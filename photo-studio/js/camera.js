/* 우리반 찰칵 사진관 — 카메라
   Camera.start()  → Promise<MediaStream>  (영상만, 마이크는 묻지 않아요)
   Camera.stop()
   Camera.list()   → Promise<[{ id, label }]>  웹캠 목록
   실패하면 Error의 reason 이 'denied' | 'none' | 'busy' | 'insecure' | 'unknown' 중 하나예요.
   설정에서 체험 모드를 켜면 진짜 카메라 대신 FakeCamera 를 써요. */
(function () {
  'use strict';

  var stream = null;
  var usingFake = false;

  function fail(reason, cause) {
    var e = new Error(reason);
    e.reason = reason;
    e.cause = cause;
    return e;
  }

  function reasonOf(err) {
    var n = err && err.name;
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return 'denied';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'none';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'busy';
    return 'unknown';
  }

  function alive(s) {
    return s && s.getVideoTracks().some(function (t) { return t.readyState === 'live'; });
  }

  function hasMedia() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  function ask(deviceId) {
    var video = { width: { ideal: 1280 }, height: { ideal: 720 } };
    if (deviceId) video.deviceId = { exact: deviceId };
    else video.facingMode = 'user';
    return navigator.mediaDevices.getUserMedia({ video: video, audio: false });
  }

  function stop() {
    if (usingFake) {
      FakeCamera.stop();
    } else if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
    }
    stream = null;
    usingFake = false;
  }

  function start() {
    var s = Store.get();
    var wantFake = s.fakeCamera;
    if (alive(stream) && usingFake === wantFake) return Promise.resolve(stream);
    stop();

    if (wantFake) {
      try {
        stream = FakeCamera.start();
        usingFake = true;
        return Promise.resolve(stream);
      } catch (e) {
        return Promise.reject(fail('unknown', e));
      }
    }

    if (!hasMedia()) {
      return Promise.reject(fail(window.isSecureContext === false ? 'insecure' : 'none'));
    }

    return ask(s.cameraId).catch(function (err) {
      // 기억해 둔 웹캠이 빠졌으면 기본 카메라로 한 번 더
      var r = reasonOf(err);
      if (s.cameraId && r === 'none') return ask('');
      throw err;
    }).then(function (got) {
      stream = got;
      return got;
    }, function (err) {
      throw fail(reasonOf(err), err);
    });
  }

  function list() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve([]);
    return navigator.mediaDevices.enumerateDevices().then(function (all) {
      var n = 0;
      return all.filter(function (d) { return d.kind === 'videoinput'; }).map(function (d) {
        n += 1;
        return { id: d.deviceId, label: d.label || ('카메라 ' + n) };
      });
    }).catch(function () { return []; });
  }

  /** 'chrome' | 'edge' | 'safari' — 허용 방법 안내에서 지금 브라우저를 먼저 보여 주려고 */
  function browser() {
    var ua = navigator.userAgent;
    if (/Edg\//.test(ua)) return 'edge';
    var apple = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (apple || (/Safari\//.test(ua) && !/Chrome|Chromium|CriOS/.test(ua))) return 'safari';
    return 'chrome';
  }

  window.Camera = {
    start: start,
    stop: stop,
    list: list,
    browser: browser,
    isFake: function () { return usingFake; },
    current: function () { return alive(stream) ? stream : null; }
  };
})();
