/* 학생 쪽 WebRTC — 선생님과 직접 연결 하나
   - 연결 신청(offer)을 signal/{내 번호}/toTeacher에 적고, 선생님 답(answer)을 toStudent에서 읽은 뒤 지워요.
   - 선생님 화면 영상을 받고, 통로(ctl·media)로 사진·파일을 주고받아요.
   - 내 화면 보여 주기는 두 번째 영상 칸(shareTx)으로 보내요. 타이머로 사진을 찍지 않아서
     리모컨 탭이 뒤로 숨어도(다른 탭을 봐도) 브라우저가 계속 보내 줘요.
     평소에는 작게(180줄, 초당 2장), 선생님이 크게 볼 때만 크게(540줄, 초당 5장).
   - 끊기거나 실패하면 조금 기다렸다가(3·5·10·20초) 다시 연결해요.
     한 번 실패는 흔해서 "연결하고 있어요"로 두고, 두 번 연달아(약 35초) 실패해야 "직접 연결이 막혔을 수 있어요"(failed)를 알려요. */
window.CR = window.CR || {};
(function () {
  function StudentRTC(roomRef, n, hooks) {
    this.roomRef = roomRef;
    this.n = n;
    this.hooks = hooks || {};
    this.pc = null; this.link = null; this.offerId = '';
    this.shareTx = null; this.shareTrack = null; this.shareLive = false;
    this.status = 'connecting';
    this.retry = 0; this.retryTimer = 0; this.failTimer = 0;
    this.stopped = false;
    var self = this;
    this.inbox = roomRef.child('signal/' + n + '/toStudent');
    this._onMsg = function (snap) {
      var m = snap.val();
      snap.ref.remove().catch(function () {});
      if (!m || m.type !== 'answer' || !self.pc) return;
      var d; try { d = JSON.parse(m.data); } catch (e) { return; }
      if (d.id !== self.offerId || self.pc.signalingState !== 'have-local-offer') return;
      self.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(function (err) { console.warn(err); self.fail(); });
    };
    this.inbox.on('child_added', this._onMsg);
  }

  StudentRTC.prototype.setStatus = function (s) {
    if (this.status === s) return;
    this.status = s;
    if (this.hooks.status) this.hooks.status(s);
  };

  StudentRTC.prototype.connect = function () {
    var self = this;
    if (this.stopped) return;
    clearTimeout(this.retryTimer);
    this.closePC();
    var pc = CR.rtc.newPC();
    this.pc = pc;
    pc.addTransceiver('video', { direction: 'recvonly' });       // 선생님 화면 받기
    this.shareTx = pc.addTransceiver('video', { direction: 'sendonly' }); // 내 화면 보내기
    if (this.shareTrack) this.shareTx.sender.replaceTrack(this.shareTrack).catch(function () {});
    var ctl = pc.createDataChannel('ctl', { ordered: true });
    var media = pc.createDataChannel('media', { ordered: true });
    var link = new CR.rtc.Link(ctl, media);
    this.link = link;
    link.on('open', function () { if (self.hooks.open) self.hooks.open(link); });
    link.on('json', function (m) { if (self.hooks.json) self.hooks.json(m); });
    link.on('file', function (meta, blob) { if (self.hooks.file) self.hooks.file(meta, blob); });
    link.on('progress', function (meta, got) { if (self.hooks.progress) self.hooks.progress(meta, got); });
    pc.ontrack = function (ev) {
      var stream = ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]);
      if (self.hooks.track) self.hooks.track(stream);
    };
    pc.onconnectionstatechange = function () {
      if (self.pc !== pc) return;
      var s = pc.connectionState;
      if (s === 'connected') {
        self.retry = 0;
        clearTimeout(self.failTimer);
        self.setStatus('ok');
        self.applyShare();
      } else if (s === 'failed') {
        self.fail();
      } else if (s === 'disconnected') {
        // 잠깐 끊긴 것일 수 있어요. 6초 뒤에도 그대로면 다시 연결
        setTimeout(function () { if (self.pc === pc && pc.connectionState !== 'connected') self.fail(); }, 6000);
      }
    };
    this.setStatus('connecting');
    clearTimeout(this.failTimer);
    this.failTimer = setTimeout(function () { if (self.pc === pc && pc.connectionState !== 'connected') self.fail(); }, 15000);

    this.offerId = CR.rtc.uid();
    var id = this.offerId;
    return pc.createOffer().then(function (o) {
      return pc.setLocalDescription(o);
    }).then(function () {
      return CR.rtc.waitIce(pc, 2500);
    }).then(function () {
      if (self.pc !== pc) return;
      return self.roomRef.child('signal/' + self.n + '/toTeacher').push({
        type: 'offer', data: JSON.stringify({ sdp: pc.localDescription.sdp, id: id }), at: Date.now()
      });
    }).catch(function (err) { console.warn('offer 실패', err); self.fail(); });
  };

  // 내 화면 영상 넣기(null이면 멈춤)
  StudentRTC.prototype.setShareTrack = function (track) {
    var self = this;
    this.shareTrack = track || null;
    if (track && 'contentHint' in track) track.contentHint = 'detail';
    if (this.shareTx) this.shareTx.sender.replaceTrack(this.shareTrack).then(function () { self.applyShare(); }).catch(function () {});
  };
  StudentRTC.prototype.setShareLive = function (on) {
    this.shareLive = !!on;
    this.applyShare();
  };
  StudentRTC.prototype.applyShare = function () {
    var tx = this.shareTx, t = this.shareTrack;
    if (!tx || !t || !tx.sender.getParameters) return;
    var h = (t.getSettings && t.getSettings().height) || 720;
    var live = this.shareLive;
    var p = tx.sender.getParameters();
    if (!p.encodings || !p.encodings.length) p.encodings = [{}];
    p.encodings[0].scaleResolutionDownBy = Math.max(1, h / (live ? 540 : 180));
    p.encodings[0].maxFramerate = live ? 5 : 2;
    p.encodings[0].maxBitrate = live ? 1200000 : 150000;
    p.degradationPreference = 'maintain-resolution';
    tx.sender.setParameters(p).catch(function (e) { console.warn('화면 보내기 설정', e); });
  };

  StudentRTC.prototype.fail = function () {
    var self = this;
    if (this.stopped) return;
    clearTimeout(this.failTimer);
    this.closePC();
    this.retry++;
    this.setStatus(this.retry >= 2 ? 'failed' : 'connecting');
    var wait = [3, 5, 10, 20][Math.min(this.retry - 1, 3)] * 1000;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(function () { self.connect(); }, wait);
  };

  StudentRTC.prototype.closePC = function () {
    if (this.link) { try { this.link.close(); } catch (e) {} }
    if (this.pc) { try { this.pc.close(); } catch (e) {} }
    this.pc = null; this.link = null; this.shareTx = null;
  };

  StudentRTC.prototype.ready = function () { return this.link && this.link.isOpen() ? this.link : null; };

  StudentRTC.prototype.stop = function () {
    this.stopped = true;
    clearTimeout(this.retryTimer); clearTimeout(this.failTimer);
    this.inbox.off('child_added', this._onMsg);
    this.closePC();
  };

  CR.StudentRTC = StudentRTC;
})();
