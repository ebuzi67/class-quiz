/* 앱으로 설치하기. 브라우저가 설치 창을 띄워 주면 바로 띄우고, 아니면 누를 곳을 차례로 알려 줘요. */
(function (VB) {
  'use strict';
  var n = window.navigator, isApp = false, prompt = null, done = false, I = {};
  try { isApp = window.matchMedia('(display-mode: standalone)').matches || n.standalone === true; } catch (e) { }
  function web() { return location.protocol.indexOf('http') === 0 && !!document.querySelector('link[rel=manifest]'); }
  function ua() { return n.userAgent || ''; }
  I.ios = function () { return /iPad|iPhone|iPod/.test(ua()) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); };
  I.show = function () { return web() && !isApp && !done; };   // 이미 앱으로 열었거나 방금 설치했으면 숨겨요
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; done = false; });
  window.addEventListener('appinstalled', function () { prompt = null; done = true; if (VB.App) VB.App.toast('설치됐어요! 홈 화면에서 열어 봐요'); });
  I.help = function () {
    if (I.ios()) return [/iPhone/.test(ua()) ? '아이폰에 앱으로 넣기' : '아이패드에 앱으로 넣기', '1. 사파리의 공유 단추를 눌러요. 네모에서 화살표가 나온 그림이에요.', '2. "홈 화면에 추가"를 눌러요.', '3. 오른쪽 위 "추가"를 누르면 끝!'];
    if (/Android/.test(ua())) return ['태블릿에 앱으로 넣기', '1. 크롬 오른쪽 위 점 세 개를 눌러요.', '2. "앱 설치"나 "홈 화면에 추가"를 눌러요.', '없으면 이미 설치돼 있을 수 있어요. 홈 화면을 찾아봐요.'];
    return ['컴퓨터에 앱으로 넣기', '1. 크롬이나 엣지로 이 화면을 열어요.', '2. 주소창 오른쪽 끝의 설치 그림을 눌러요.', '없으면 이미 설치돼 있을 수 있어요. 바탕 화면을 찾아봐요.'];
  };
  I.press = function () {
    if (!prompt) { VB.App.tell(I.help(), true); return; }
    var p = prompt; prompt = null; try { p.prompt(); if (p.userChoice) p.userChoice.catch(function () { }); } catch (e) { VB.App.tell(I.help(), true); }
  };
  VB.Install = I;
})(this.VB = this.VB || {});
