/* =========================================================
   storage.js : 기록 저장 (브라우저의 localStorage)
   'jumpland-save' 이름 하나에 모두 저장해요.
     mode      : 'sprout'(새싹) 또는 'challenge'(도전), 아직 안 골랐으면 null
     cleared   : 깬 스테이지 { '1-1': true, ... }
     best      : 스테이지별 최고 별 { '1-1': 2, ... }
     sound     : 소리 켜기(true) / 끄기(false)
     unlockAll : 선생님 잠금 해제(모든 스테이지 열기)
   저장이 안 되는 환경(시크릿 창 등)에서도 게임은 그대로 돼요.
   ========================================================= */
var SaveData = {
  KEY: 'jumpland-save',
  data: null,

  blank: function () {
    return { mode: null, cleared: {}, best: {}, sound: true, unlockAll: false };
  },

  load: function () {
    var d = this.blank();
    try {
      var raw = window.localStorage.getItem(this.KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          if (saved.mode === 'sprout' || saved.mode === 'challenge') d.mode = saved.mode;
          if (saved.cleared && typeof saved.cleared === 'object') d.cleared = saved.cleared;
          if (saved.best && typeof saved.best === 'object') d.best = saved.best;
          if (typeof saved.sound === 'boolean') d.sound = saved.sound;
          if (typeof saved.unlockAll === 'boolean') d.unlockAll = saved.unlockAll;
        }
      }
    } catch (e) {
      // 저장소를 못 쓰면 이번 판만 기억해요.
    }
    this.data = d;
    return d;
  },

  save: function () {
    try {
      window.localStorage.setItem(this.KEY, JSON.stringify(this.data));
    } catch (e) {
      // 저장이 안 돼도 게임은 계속돼요.
    }
  },

  setMode: function (mode) {
    this.data.mode = mode;
    this.save();
  },

  setSound: function (on) {
    this.data.sound = !!on;
    this.save();
  },

  setUnlockAll: function (on) {
    this.data.unlockAll = !!on;
    this.save();
  },

  // 스테이지를 깼어요. 별이 더 많으면 최고 기록을 바꿔요.
  clearStage: function (id, stars) {
    this.data.cleared[id] = true;
    if (!this.data.best[id] || stars > this.data.best[id]) this.data.best[id] = stars;
    this.save();
  },

  // 몇 번째 스테이지가 열려 있나요? (첫 스테이지, 앞 스테이지를 깼거나, 선생님 잠금 해제)
  isOpen: function (index) {
    if (index === 0 || this.data.unlockAll) return true;
    var prev = LEVELS[index - 1];
    return !!(prev && this.data.cleared[prev.id]);
  }
};
