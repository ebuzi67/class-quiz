/* =========================================================
   sound.js : 효과음을 코드로 만들어요 (소리 파일 없음, Web Audio)
   브라우저 규칙 때문에 첫 터치나 첫 키 입력 뒤에 소리가 켜져요.
   소리는 짧고 부드럽게, 작은 크기로.
   ========================================================= */
var Sound = {
  ctx: null,
  master: null,

  // 첫 터치/키 입력 때 불러요.
  unlock: function () {
    try {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = CONFIG.SOUND_VOLUME;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      this.ctx = null;
    }
  },

  enabled: function () {
    return !!(this.ctx && SaveData.data && SaveData.data.sound);
  },

  // 음 하나: 주파수(from → to), 길이(초), 파형, 크기, 시작 지연(초)
  tone: function (from, to, dur, type, vol, delay) {
    var c = this.ctx;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(from, t);
    if (to && to !== from) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.01); // 부드럽게 시작
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);      // 부드럽게 끝
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  },

  play: function (name) {
    if (!this.enabled()) return;
    try {
      switch (name) {
        case 'jump':   this.tone(330, 620, 0.12, 'square', 0.25); break;
        case 'star':   this.tone(880, 880, 0.06, 'square', 0.22);
                       this.tone(1320, 1320, 0.1, 'square', 0.2, 0.05); break;
        case 'stomp':  this.tone(500, 160, 0.14, 'triangle', 0.6); break;
        case 'hurt':   this.tone(300, 150, 0.22, 'triangle', 0.5); break;
        case 'item':   this.tone(523, 523, 0.07, 'square', 0.22);
                       this.tone(659, 659, 0.07, 'square', 0.22, 0.07);
                       this.tone(784, 784, 0.12, 'square', 0.22, 0.14); break;
        case 'bigstar':this.tone(784, 784, 0.08, 'square', 0.22);
                       this.tone(1046, 1046, 0.08, 'square', 0.22, 0.08);
                       this.tone(1568, 1568, 0.16, 'square', 0.2, 0.16); break;
        case 'flag':   this.tone(392, 392, 0.08, 'triangle', 0.5);
                       this.tone(587, 587, 0.14, 'triangle', 0.5, 0.08); break;
        case 'goal':   this.tone(523, 523, 0.1, 'square', 0.22);
                       this.tone(659, 659, 0.1, 'square', 0.22, 0.1);
                       this.tone(784, 784, 0.1, 'square', 0.22, 0.2);
                       this.tone(1046, 1046, 0.3, 'square', 0.22, 0.3); break;
        case 'button': this.tone(660, 660, 0.05, 'triangle', 0.5); break;
        case 'open':   this.tone(440, 880, 0.15, 'triangle', 0.5); break;
      }
    } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
  }
};

// 첫 터치나 첫 키 입력에서 소리를 켤 준비를 해요.
(function () {
  function first() { Sound.unlock(); }
  window.addEventListener('pointerdown', first, true);
  window.addEventListener('keydown', first, true);
  window.addEventListener('touchend', first, true);
})();
