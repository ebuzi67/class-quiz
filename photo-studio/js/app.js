/* 우리반 찰칵 사진관 — 화면 바꾸기와 설정 화면
   화면은 주소 뒤 #이름 으로 바뀌어요. (#home, #free, #group, #gallery, #settings)
   Esc 키를 누르면 언제든 처음 화면으로 가요. */
(function () {
  'use strict';

  var SCREENS = ['home', 'free', 'group', 'gallery', 'settings'];
  var current = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 화면 바꾸기 ---------- */
  function screenFromHash() {
    var name = (location.hash || '').replace(/^#/, '');
    return SCREENS.indexOf(name) >= 0 ? name : 'home';
  }

  function show(name) {
    if (name === current) return;
    current = name;
    $all('.screen').forEach(function (el) {
      el.hidden = el.getAttribute('data-screen') !== name;
    });
    document.body.setAttribute('data-screen', name);
    if (name === 'settings') fillSettings();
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

  function fillSettings() {
    var s = Store.get();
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
  show(screenFromHash());
})();
