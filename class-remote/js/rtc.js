/* WebRTC 공통 도구 — 화면·사진·파일을 서버를 거치지 않고 선생님 ↔ 학생 기기끼리 바로 주고받아요.
   - 연결 신호(SDP)만 Firebase signal/{번호}에 잠깐 적고, 읽으면 지워요.
   - STUN은 무료 공개 서버만 써요(TURN은 아직 없음 → 학교 망이 직접 연결을 막으면 "연결 실패"로 알려 줘요).
   - 통로 두 개: ctl(글자 신호 + 파일 조각, 순서대로), media(학생 화면 사진)
   - 파일은 16KB 조각으로 나눠 보내고, 한 번에 하나씩 차례로 보내요. */
window.CR = window.CR || {};
(function () {
  var ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];
  var CHUNK = 16 * 1024;
  var HIGH = 4 * 1024 * 1024, LOW = 1024 * 1024;

  function newPC() { return new RTCPeerConnection({ iceServers: ICE }); }

  // 후보(ICE)를 다 모을 때까지(또는 ms까지) 기다려요 → 신호를 한 번만 주고받으면 돼요
  // 기본 ms(2.5초)가 지났어도 공유기 밖 주소(srflx, STUN으로 알아낸 주소)가 아직 없으면 max(4.5초)까지 더 기다려요.
  // 안드로이드 크롬은 기기 안 주소를 이름(.local)으로 숨겨서, 처음 한 번은 STUN 답이 늦으면 연결이 잘 안 돼요.
  function waitIce(pc, ms, max) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    ms = ms || 2500; max = Math.max(ms, max || 4500);
    var start = Date.now();
    return new Promise(function (ok) {
      var t = setTimeout(tick, ms);
      function hasOutside() { return /typ (srflx|relay)/.test((pc.localDescription && pc.localDescription.sdp) || ''); }
      function tick() {
        if (hasOutside() || Date.now() - start >= max) return done();
        t = setTimeout(tick, 250);
      }
      function done() { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', check); ok(); }
      function check() { if (pc.iceGatheringState === 'complete') done(); }
      pc.addEventListener('icegatheringstatechange', check);
    });
  }

  function waitLow(ch) {
    if (ch.bufferedAmount < HIGH) return Promise.resolve();
    return new Promise(function (ok) {
      ch.bufferedAmountLowThreshold = LOW;
      var f = function () { ch.removeEventListener('bufferedamountlow', f); ok(); };
      ch.addEventListener('bufferedamountlow', f);
    });
  }

  /* 두 통로를 묶은 연결 하나 */
  function Link(ctl, media) {
    var self = this;
    this.ctl = ctl; this.media = media;
    this.handlers = { json: [], file: [], frame: [], progress: [], open: [], close: [] };
    this.queue = Promise.resolve();
    this.incoming = null;
    ctl.binaryType = 'arraybuffer';
    media.binaryType = 'arraybuffer';
    var opened = 0;
    function onOpen() { if (++opened === 2) self.emit('open'); }
    if (ctl.readyState === 'open') onOpen(); else ctl.addEventListener('open', onOpen);
    if (media.readyState === 'open') onOpen(); else media.addEventListener('open', onOpen);
    ctl.addEventListener('close', function () { self.emit('close'); });
    ctl.onmessage = function (ev) {
      if (typeof ev.data === 'string') {
        var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (m.t === 'f-start') { self.incoming = { meta: m, parts: [], got: 0 }; return; }
        if (m.t === 'f-end') {
          var inc = self.incoming; self.incoming = null;
          if (inc && inc.meta.id === m.id) self.emit('file', inc.meta, new Blob(inc.parts, { type: inc.meta.mime || '' }));
          return;
        }
        if (m.t === 'f-cancel') { self.incoming = null; return; }
        self.emit('json', m);
      } else if (self.incoming) {
        self.incoming.parts.push(ev.data);
        self.incoming.got += ev.data.byteLength;
        self.emit('progress', self.incoming.meta, self.incoming.got);
      }
    };
    media.onmessage = function (ev) { if (typeof ev.data !== 'string') self.emit('frame', ev.data); };
  }
  Link.prototype.on = function (k, f) { this.handlers[k].push(f); return this; };
  Link.prototype.emit = function (k) {
    var a = Array.prototype.slice.call(arguments, 1);
    this.handlers[k].forEach(function (f) { try { f.apply(null, a); } catch (e) { console.warn(e); } });
  };
  Link.prototype.isOpen = function () { return this.ctl.readyState === 'open' && this.media.readyState === 'open'; };
  Link.prototype.send = function (obj) {
    if (this.ctl.readyState === 'open') this.ctl.send(JSON.stringify(obj));
  };
  // 파일 보내기(차례대로). meta: { id, name, size, mime, kind, ... }
  Link.prototype.sendFile = function (meta, blob, onProgress) {
    var self = this;
    var job = this.queue.then(function () {
      if (self.ctl.readyState !== 'open') throw new Error('연결이 끊겼어요');
      var m = Object.assign({}, meta, { t: 'f-start', size: blob.size, mime: blob.type || meta.mime || '' });
      self.ctl.send(JSON.stringify(m));
      var off = 0;
      function next() {
        if (off >= blob.size) { self.ctl.send(JSON.stringify({ t: 'f-end', id: meta.id })); return Promise.resolve(); }
        if (self.ctl.readyState !== 'open') return Promise.reject(new Error('연결이 끊겼어요'));
        return blob.slice(off, off + CHUNK).arrayBuffer().then(function (buf) {
          self.ctl.send(buf);
          off += buf.byteLength;
          if (onProgress) onProgress(off, blob.size);
          return waitLow(self.ctl).then(next);
        });
      }
      return next();
    });
    this.queue = job.catch(function () {});
    return job;
  };
  // 화면 사진(밀리면 이번 장은 건너뛰어요)
  Link.prototype.sendFrame = function (buf) {
    if (this.media.readyState !== 'open' || this.media.bufferedAmount > 1.5 * 1024 * 1024) return false;
    this.media.send(buf);
    return true;
  };
  Link.prototype.close = function () {
    try { this.ctl.close(); } catch (e) {}
    try { this.media.close(); } catch (e) {}
  };

  /* 화면 고르기: 시험할 때(?fakescreen=1)는 움직이는 가짜 화면을 써요 */
  function fakeStream(label, w, h, fps) {
    var c = document.createElement('canvas');
    c.width = w || 1280; c.height = h || 720;
    var g = c.getContext('2d'), t = 0;
    setInterval(function () {
      t++;
      g.fillStyle = '#23395b'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#ffc94d'; g.fillRect((t * 12) % c.width, c.height / 2 - 40, 80, 80);
      g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(c.height / 10) + 'px sans-serif';
      g.fillText((label || '가짜 화면') + ' ' + t, 40, c.height / 4);
    }, 100);
    return c.captureStream(fps || 10);
  }
  function captureScreen(opts) {
    opts = opts || {};
    if (new URLSearchParams(location.search).get('fakescreen') === '1') {
      return Promise.resolve(fakeStream(opts.label, opts.width, opts.height, opts.frameRate));
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      return Promise.reject(new Error('이 기기는 화면 공유를 할 수 없어요.'));
    }
    return navigator.mediaDevices.getDisplayMedia({
      video: { width: { ideal: opts.width || 1280 }, height: { ideal: opts.height || 720 }, frameRate: { ideal: opts.frameRate || 10, max: 15 } },
      audio: false
    });
  }

  // 비디오에서 사진 한 장(JPEG) 뽑기
  var grabCanvas = null;
  function grab(video, w, h, q) {
    if (!video || video.readyState < 2 || !video.videoWidth) return Promise.resolve(null);
    grabCanvas = grabCanvas || document.createElement('canvas');
    var vw = video.videoWidth, vh = video.videoHeight, s = Math.min(w / vw, h / vh);
    grabCanvas.width = Math.max(1, Math.round(vw * s)); grabCanvas.height = Math.max(1, Math.round(vh * s));
    grabCanvas.getContext('2d').drawImage(video, 0, 0, grabCanvas.width, grabCanvas.height);
    return new Promise(function (ok) { grabCanvas.toBlob(ok, 'image/jpeg', q || 0.6); })
      .then(function (b) { return b ? b.arrayBuffer() : null; });
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  CR.rtc = { ICE: ICE, newPC: newPC, waitIce: waitIce, Link: Link, captureScreen: captureScreen, grab: grab, uid: uid, fakeStream: fakeStream };
})();
