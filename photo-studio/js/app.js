/* 우리반 찰칵 사진관 — 화면 바꾸기와 설정 화면
   화면은 주소 뒤 #이름 으로 바뀌어요. (#home, #free, #group, #gallery, #settings)
   Esc 키를 누르면 언제든 처음 화면으로 가요. */
(function () {
  'use strict';

  var SCREENS = ['home', 'free', 'group', 'gallery', 'settings', 'camera'];
  var current = null;
  var screenListeners = [];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 화면 바꾸기 ---------- */
  function screenFromHash() {
    var name = (location.hash || '').replace(/^#/, '');
    return SCREENS.indexOf(name) >= 0 ? name : 'home';
  }

  function show(name) {
    if (name === current) return;
    var prev = current;
    current = name;
    $all('.screen').forEach(function (el) {
      el.hidden = el.getAttribute('data-screen') !== name;
    });
    document.body.setAttribute('data-screen', name);
    if (name === 'settings') fillSettings();
    screenListeners.forEach(function (fn) { fn(name, prev); });
    // 화면 제목으로 초점을 옮겨 화면 읽기 프로그램도 바뀐 걸 알게
    var title = $('#screen-' + name + ' [tabindex="-1"]');
    if (title) title.focus({ preventScroll: true });
  }

  function go(name) {
    if (('#' + name) === location.hash || (name === 'home' && !location.hash)) {
      show(name);
    } else {
      location.hash = name;
    }
  }

  window.addEventListener('hashchange', function () { show(screenFromHash()); });

  window.App = {
    go: go,
    current: function () { return current; },
    /** 화면이 바뀔 때마다 fn(새 화면, 앞 화면) */
    onScreen: function (fn) { screenListeners.push(fn); }
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      go('home');
    }
  });

  /* ---------- 반 이름·한마디를 화면 곳곳에 ---------- */
  function paintSettings(s) {
    var name = s.className.trim() || Store.DEFAULTS.className;
    $all('[data-bind="className"]').forEach(function (el) { el.textContent = name; });
    $all('[data-bind="message"]').forEach(function (el) {
      el.textContent = s.message.trim();
      el.hidden = !s.message.trim();
    });
    document.title = name + ' 찰칵 사진관';
    if (name === Store.DEFAULTS.className) document.title = '우리반 찰칵 사진관';
  }

  /* ---------- 설정 화면 ---------- */
  var noteTimer = null;
  function note(text) {
    var el = $('#save-note');
    el.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { el.textContent = ''; }, 1800);
  }

  function paintSwitch(btn, on) {
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
    $('.switch-text', btn).textContent = on ? '켜짐' : '꺼짐';
  }

  /* 카메라 고르기 */
  var camSelect = $('#set-camera');
  var camHint = $('#set-camera-hint');

  function camNote(text) {
    camHint.textContent = text || '';
    camHint.hidden = !text;
  }

  function fillCameras() {
    return Camera.list().then(function (cams) {
      var want = Store.get().cameraId;
      camSelect.textContent = '';
      var def = document.createElement('option');
      def.value = ''; def.textContent = '기본 카메라';
      camSelect.appendChild(def);
      cams.forEach(function (c) {
        if (!c.id) return; // 허락 전에는 id가 비어 있어요
        var o = document.createElement('option');
        o.value = c.id; o.textContent = c.label;
        camSelect.appendChild(o);
      });
      camSelect.value = want;
      if (camSelect.value !== want) camSelect.value = '';
      if (!cams.length) camNote('카메라를 찾지 못했어요. 체험 모드를 켜면 그림 친구들로 연습할 수 있어요.');
      else if (cams.length > 1 && camSelect.options.length < 2) camNote('카메라가 여러 개 있어요. [카메라 찾기]를 누르면 이름이 보여요.');
      else camNote('');
      return cams;
    });
  }

  camSelect.addEventListener('change', function () {
    saved(Store.set({ cameraId: camSelect.value }));
  });

  // 카메라 이름은 허락을 받아야 보여서, 잠깐 켰다가 끄고 목록을 다시 읽어요
  $('#set-camera-find').addEventListener('click', function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camNote('이 브라우저에서는 카메라를 쓸 수 없어요. 체험 모드를 켜 보세요.');
      return;
    }
    camNote('카메라를 찾고 있어요…');
    navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then(function (s) {
      s.getTracks().forEach(function (t) { t.stop(); });
      return fillCameras();
    }, function (err) {
      return fillCameras().then(function (cams) {
        if (cams.length) camNote(err && err.name === 'NotAllowedError'
          ? '카메라 사용이 막혀 있어요. 브라우저에서 카메라를 허용해 주세요.'
          : '카메라를 켜지 못했어요. 다른 프로그램이 쓰고 있는지 봐 주세요.');
      });
    });
  });

  function fillSettings() {
    var s = Store.get();
    fillCameras();
    $('#set-className').value = s.className;
    $('#set-message').value = s.message;
    $all('.switch[data-key]').forEach(function (btn) {
      paintSwitch(btn, s[btn.getAttribute('data-key')]);
    });
  }

  function saved(ok) { note(ok ? '저장했어요' : '이 기기에서는 저장이 안 돼요'); }

  ['className', 'message'].forEach(function (key) {
    var input = $('#set-' + key);
    input.addEventListener('input', function () {
      var patch = {}; patch[key] = input.value;
      saved(Store.set(patch));
    });
    // 반 이름을 비우고 나가면 기본 이름으로 되돌려요
    input.addEventListener('blur', function () {
      if (key === 'className' && !input.value.trim()) {
        input.value = Store.DEFAULTS.className;
        Store.set({ className: input.value });
      }
    });
  });

  $all('.switch[data-key]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-key');
      var patch = {}; patch[key] = !Store.get()[key];
      saved(Store.set(patch));
      paintSwitch(btn, patch[key]);
    });
  });

  // 입력 칸에서 엔터를 눌러도 화면이 새로 고쳐지지 않게
  $('#settings-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });

  Store.onChange(function (s) {
    paintSettings(s);
    if (current === 'settings' && !$('#settings-form').contains(document.activeElement)) fillSettings();
  });

  /* ---------- 시작 ---------- */
  paintSettings(Store.get());
  // 다른 파일(booth.js 등)이 App.onScreen 을 다 걸고 난 뒤에 첫 화면을 보여요
  document.addEventListener('DOMContentLoaded', function () { show(screenFromHash()); });
})();
