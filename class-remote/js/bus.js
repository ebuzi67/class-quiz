/* 주고받는 통로 + 공통 도구
   1단계(연습 모드): 같은 브라우저의 창끼리 BroadcastChannel로 주고받아요. 서버에는 아무것도 저장하지 않아요.
   다음 단계에서 이 파일의 통로만 Firebase(신호) + WebRTC(화면·파일 직접 전송)로 바꿀 거예요.

   주고받는 말 (t = 종류)
   선생님 → 학생: state(수업 상태 전체) · welcome(입장 확인) · joined(번호 확인) · files(받은 파일 목록) · end
   학생 → 선생님: hello(코드 확인) · join · ping · away · share · submit · bye */
window.CR = window.CR || {};
(function () {
  function makeBus(role) {
    var handlers = [];
    var ch = null;
    try { ch = new BroadcastChannel(CR.config.channelName); } catch (e) { ch = null; }
    if (ch) {
      ch.onmessage = function (ev) {
        var m = ev.data;
        if (!m || m.from === role) return;
        handlers.forEach(function (h) { h(m); });
      };
    }
    return {
      ok: !!ch,
      send: function (msg) { msg.from = role; if (ch) ch.postMessage(msg); },
      on: function (h) { handlers.push(h); }
    };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function hhmm(d) {
    d = d || new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function dur(sec) {
    sec = Math.round(sec);
    if (sec < 60) return sec + '초';
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + '분' + (s ? ' ' + s + '초' : '');
  }

  /* 태블릿인지 알아보기: 화면 공유(getDisplayMedia)가 안 되거나 태블릿 기기면 태블릿으로 봐요.
     시험할 때는 주소 끝에 ?device=tablet 또는 ?device=pc */
  function deviceType() {
    var q = new URLSearchParams(location.search).get('device');
    if (q === 'tablet' || q === 'pc') return q;
    var ua = navigator.userAgent || '';
    var iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    var tabletUA = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) || iPadOS;
    var canShare = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
    return (tabletUA || !canShare) ? 'tablet' : 'pc';
  }

  function uid() { return Math.random().toString(36).slice(2, 10); }

  CR.makeBus = makeBus;
  CR.util = { esc: esc, hhmm: hhmm, dur: dur, deviceType: deviceType, uid: uid };
})();
