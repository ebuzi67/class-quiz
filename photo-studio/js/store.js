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
    saveClip: true,        // 짧은 영상 저장
    cameraId: '',          // 고른 웹캠 (비어 있으면 기본 카메라)
    fakeCamera: false,     // 체험 모드 (가짜 카메라)
    mirror: true,          // 거울처럼 좌우 반전
    people: 2,             // 자유 네컷: 인원 1~6
    cuts: 4,               // 자유 네컷: 컷 수 2·4·6
    timer: 5,              // 자유 네컷: 타이머 3·5·10초
    poseHint: true,        // 자유 네컷: 포즈 힌트
    accent: 'paper',       // 프레임 바탕(강조색): coral | mint | ink | paper
    classArt: [],          // 우리 반 그림 (최대 6장) [{ id, data, w, h }]
    showArt: true,         // 프레임 모서리에 우리 반 그림 넣기
    showName: true,        // 프레임 아래 반 이름
    showMessage: true,     // 프레임 아래 한마디
    showDate: true,        // 프레임 아래 날짜
    folderMode: 'date',    // 저장 방식: date(날짜별 폴더) | flat(한 폴더에 모두)
    groupMode: 'house',    // 모둠 단체사진: house(창문 집) | pieces(조각 그림) | film(필름 띠) | whole(반 전체 한 장)
    groupCount: 5,         // 모둠 수 3~8
    groupSize: 4,          // 모둠 인원 2~6
    groupShape: 'heart'    // 조각 그림 모양: tree | heart | star | number(반 숫자)
  };
  var ENUMS = {
    accent: ['coral', 'mint', 'ink', 'paper'],
    folderMode: ['date', 'flat'],
    groupMode: ['house', 'pieces', 'film', 'whole'],
    groupShape: ['tree', 'heart', 'star', 'number']
  };
  var ART_MAX = 6;

  function cleanArt(v) {
    if (!Array.isArray(v)) return [];
    return v.filter(function (a) {
      return a && typeof a.data === 'string' && /^data:image\/(png|webp|jpeg);base64,/.test(a.data) &&
        typeof a.w === 'number' && typeof a.h === 'number';
    }).slice(0, ART_MAX).map(function (a) {
      return { id: String(a.id || Math.random().toString(36).slice(2)), data: a.data, w: a.w, h: a.h };
    });
  }

  var LIMITS = { className: 20, message: 40, cameraId: 300 };
  // 숫자는 이 중에서만 골라요
  var CHOICES = { people: [1, 2, 3, 4, 5, 6], cuts: [2, 4, 6], timer: [3, 5, 10], groupCount: [3, 4, 5, 6, 7, 8], groupSize: [2, 3, 4, 5, 6] };

  function clean(raw) {
    var out = {};
    var src = raw && typeof raw === 'object' ? raw : {};
    Object.keys(DEFAULTS).forEach(function (k) {
      var def = DEFAULTS[k];
      var v = src[k];
      if (k === 'classArt') {
        out[k] = cleanArt(v);
      } else if (ENUMS[k]) {
        out[k] = ENUMS[k].indexOf(v) >= 0 ? v : def;
      } else if (typeof def === 'boolean') {
        out[k] = typeof v === 'boolean' ? v : def;
      } else if (typeof def === 'number') {
        out[k] = CHOICES[k].indexOf(v) >= 0 ? v : def;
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
    CHOICES: CHOICES,
    ENUMS: ENUMS,
    ART_MAX: ART_MAX,
    get: function () {
      var c = Object.assign({}, data);
      c.classArt = data.classArt.slice();
      return c;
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
    /** 이 기기에 저장한 설정을 지워요 (학년말 정리). 지운 뒤에는 처음 값으로 돌아가요 */
    clear: function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* 막혀 있어도 계속 */ }
      data = clean(null);
      listeners.forEach(function (fn) { fn(Object.assign({}, data)); });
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
