/* 우리반 찰칵 사진관 — 설정 저장소
   설정은 이 기기의 localStorage 'photo-studio.settings' 한 곳에만 저장해요.
   다른 파일은 Store.get(), Store.set({ ... }) 으로만 설정을 읽고 바꿔요. */
(function () {
  'use strict';

  var KEY = 'photo-studio.settings';

  // 처음 켰을 때 쓰는 값
  var DEFAULTS = {
    className: '우리반',   // 반 이름
    message: '',           // 한마디 (처음 화면에 보여요)
    shutterSound: true,    // 셔터 소리
    saveClip: true         // 짧은 영상 저장
  };

  var LIMITS = { className: 20, message: 40 };

  function clean(raw) {
    var out = {};
    var src = raw && typeof raw === 'object' ? raw : {};
    Object.keys(DEFAULTS).forEach(function (k) {
      var def = DEFAULTS[k];
      var v = src[k];
      if (typeof def === 'boolean') {
        out[k] = typeof v === 'boolean' ? v : def;
      } else {
        out[k] = typeof v === 'string' ? v.slice(0, LIMITS[k] || 100) : def;
      }
    });
    return out;
  }

  function read() {
    try {
      return clean(JSON.parse(localStorage.getItem(KEY) || 'null'));
    } catch (e) {
      return clean(null);
    }
  }

  var data = read();
  var listeners = [];

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      // 개인정보 보호 모드 등에서 저장이 막혀도 앱은 계속 돌아가게
      return false;
    }
  }

  window.Store = {
    KEY: KEY,
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    get: function () {
      return Object.assign({}, data);
    },
    /** 바꿀 값만 넘기면 합쳐서 저장해요. 저장에 성공하면 true */
    set: function (patch) {
      data = clean(Object.assign({}, data, patch));
      var ok = write();
      listeners.forEach(function (fn) { fn(Object.assign({}, data)); });
      return ok;
    },
    reset: function () {
      data = clean(null);
      var ok = write();
      listeners.forEach(function (fn) { fn(Object.assign({}, data)); });
      return ok;
    },
    onChange: function (fn) { listeners.push(fn); }
  };

  // 다른 창(탭)에서 설정을 바꾸면 이 창도 따라가요
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    data = read();
    listeners.forEach(function (fn) { fn(Object.assign({}, data)); });
  });
})();
