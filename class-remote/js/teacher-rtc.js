/* 선생님 쪽 WebRTC 관리 — 학생마다 연결 하나(1:N)
   - 학생이 먼저 연결 신청(offer)을 signal/{번호}/toTeacher에 적으면, 선생님이 답(answer)을 toStudent에 적어요.
   - 선생님 화면(영상)은 모든 연결에 같은 트랙을 넣어요. 1280×720, 초당 10장 안팎, 선명도 우선.
   - "화질 한 단계 내리기": 해상도·전송량을 한 단계씩 줄여요. */
window.CR = window.CR || {};
(function () {
  var QUALITY = [
    { label: '선명하게', scale: 1, maxBitrate: 2500000 },
    { label: '조금 낮게', scale: 1.5, maxBitrate: 1200000 },
    { label: '낮게', scale: 2, maxBitrate: 600000 }
  ];

  function TeacherRTC(roomRef, hooks) {
    this.roomRef = roomRef;
    this.hooks = hooks || {};
    this.peers = {};     // 번호 → { pc, link, sender, status, offerId }
    this.track = null;
    this.quality = 0;
    this.done = {};      // 처리한 신호
    var self = this;
    var sig = roomRef.child('signal');
    this._onSig = function (snap) { self.readSignals(snap.key, snap.val() || {}); };
    sig.on('child_added', this._onSig);
    sig.on('child_changed', this._onSig);
    this._sig = sig;
  }

  TeacherRTC.prototype.readSignals = function (n, v) {
    var self = this, inbox = v.toTeacher || {};
    Object.keys(inbox).forEach(function (key) {
      if (self.done[key]) return;
      self.done[key] = true;
      var m = inbox[key];
      self.roomRef.child('signal/' + n + '/toTeacher/' + key).remove().catch(function () {});
      if (m && m.type === 'offer' && !TeacherRTC.blocked) {
        var d; try { d = JSON.parse(m.data); } catch (e) { return; }
        self.answer(Number(n), d).catch(function (err) { console.warn('answer 실패', err); self.setStatus(Number(n), 'failed'); });
      }
    });
  };

  TeacherRTC.prototype.setStatus = function (n, status) {
    var p = this.peers[n];
    if (p) p.status = status;
    if (this.hooks.status) this.hooks.status(n, status);
  };

  TeacherRTC.prototype.answer = function (n, d) {
    var self = this;
    this.close(n);
    var pc = CR.rtc.newPC();
    var peer = { pc: pc, link: null, sender: null, status: 'connecting', offerId: d.id };
    this.peers[n] = peer;
    var chans = {};
    pc.ondatachannel = function (ev) {
      chans[ev.channel.label] = ev.channel;
      if (chans.ctl && chans.media && !peer.link) {
        peer.link = new CR.rtc.Link(chans.ctl, chans.media);
        peer.link.on('open', function () { if (self.hooks.open) self.hooks.open(n, peer.link); });
        peer.link.on('json', function (m) { if (self.hooks.json) self.hooks.json(n, m); });
        peer.link.on('frame', function (buf) { if (self.hooks.frame) self.hooks.frame(n, buf); });
        peer.link.on('file', function (meta, blob) { if (self.hooks.file) self.hooks.file(n, meta, blob); });
        peer.link.on('progress', function (meta, got) { if (self.hooks.progress) self.hooks.progress(n, meta, got); });
      }
    };
    pc.onconnectionstatechange = function () {
      if (self.peers[n] !== peer) return;
      var s = pc.connectionState;
      if (s === 'connected') { self.setStatus(n, 'ok'); self.applyQuality(peer); }
      else if (s === 'failed' || s === 'closed') self.setStatus(n, 'failed');
      else if (s === 'disconnected') self.setStatus(n, 'connecting');
    };
    this.setStatus(n, 'connecting');
    return pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }).then(function () {
      var tr = pc.getTransceivers().filter(function (t) { return t.receiver.track && t.receiver.track.kind === 'video'; })[0];
      if (tr) {
        tr.direction = 'sendonly';
        peer.sender = tr.sender;
        return tr.sender.replaceTrack(self.track);
      }
    }).then(function () {
      return pc.createAnswer();
    }).then(function (ans) {
      return pc.setLocalDescription(ans);
    }).then(function () {
      return CR.rtc.waitIce(pc, 2500);
    }).then(function () {
      if (self.peers[n] !== peer) return;
      return self.roomRef.child('signal/' + n + '/toStudent').push({
        type: 'answer', data: JSON.stringify({ sdp: pc.localDescription.sdp, id: d.id }), at: Date.now()
      });
    });
  };

  TeacherRTC.prototype.applyQuality = function (peer) {
    var q = QUALITY[this.quality];
    if (!peer.sender || !peer.sender.getParameters) return;
    var p = peer.sender.getParameters();
    if (!p.encodings || !p.encodings.length) p.encodings = [{}];
    p.encodings[0].maxFramerate = 10;
    p.encodings[0].maxBitrate = q.maxBitrate;
    p.encodings[0].scaleResolutionDownBy = q.scale;
    p.degradationPreference = 'maintain-resolution';
    peer.sender.setParameters(p).catch(function () {});
  };

  // 모든 학생에게 보내는 영상 바꾸기(null이면 멈춤)
  TeacherRTC.prototype.setTrack = function (track) {
    var self = this;
    this.track = track || null;
    if (track && 'contentHint' in track) track.contentHint = 'detail'; // 글자가 선명하게
    Object.keys(this.peers).forEach(function (n) {
      var p = self.peers[n];
      if (p.sender) p.sender.replaceTrack(self.track).then(function () { self.applyQuality(p); }).catch(function () {});
    });
  };

  TeacherRTC.prototype.lowerQuality = function () {
    var self = this;
    this.quality = (this.quality + 1) % QUALITY.length;
    Object.keys(this.peers).forEach(function (n) { self.applyQuality(self.peers[n]); });
    return QUALITY[this.quality];
  };
  TeacherRTC.prototype.qualityLabel = function () { return QUALITY[this.quality].label; };
  TeacherRTC.QUALITY = QUALITY;

  TeacherRTC.prototype.link = function (n) { var p = this.peers[n]; return p && p.link && p.link.isOpen() ? p.link : null; };
  TeacherRTC.prototype.send = function (n, obj) { var l = this.link(n); if (l) l.send(obj); return !!l; };
  TeacherRTC.prototype.sendAll = function (obj) {
    var self = this;
    Object.keys(this.peers).forEach(function (n) { self.send(n, obj); });
  };
  TeacherRTC.prototype.connected = function () {
    var self = this;
    return Object.keys(this.peers).filter(function (n) { return !!self.link(n); }).map(Number);
  };

  TeacherRTC.prototype.close = function (n) {
    var p = this.peers[n];
    if (!p) return;
    delete this.peers[n];
    try { if (p.link) p.link.close(); } catch (e) {}
    try { p.pc.close(); } catch (e) {}
  };
  TeacherRTC.prototype.destroy = function () {
    var self = this;
    this._sig.off('child_added', this._onSig);
    this._sig.off('child_changed', this._onSig);
    Object.keys(this.peers).forEach(function (n) { self.close(n); });
  };

  // 시험용: 주소에 ?nortc=1 이면 연결 신청에 답하지 않아요(학교 망이 막힌 상황 흉내)
  TeacherRTC.blocked = new URLSearchParams(location.search).get('nortc') === '1';
  CR.TeacherRTC = TeacherRTC;
})();
