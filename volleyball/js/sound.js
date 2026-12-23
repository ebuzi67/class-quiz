/* 소리 파일 없이 만드는 소리. 공 소리는 기술마다 달라요. 끄면 아무 소리도 만들지 않아요. */
(function (VB) {
  'use strict';
  var ac = null, out = null, nz = null, S = { on: true };
  VB.wake = function () { if (!S.on) return; try { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = 0.55; var c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var d = nz.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } };
  function env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(f0, f1, dur, vol, type, at) { if (!ac || !S.on) return; var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, 0.004, vol, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1); }
  function noise(freq, q, dur, vol, type, at, atk, sweep) { if (!ac || !S.on) return; var t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; s.loop = true; f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur); f.Q.value = q; env(g, t, atk || 0.003, vol, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + (atk || 0) + 0.15); }
  S.play = function (n, k) {
    k = k == null ? 1 : k;
    switch (n) {
      case 'spike': noise(1500, 0.8, 0.09, 0.9 * k, 'bandpass', 0, 0.002, 500); tone(230, 70, 0.16, 0.9 * k, 'sine'); tone(540, 180, 0.05, 0.4 * k, 'triangle'); break;
      case 'perfect': noise(2300, 0.7, 0.12, 1, 'bandpass', 0, 0.002, 600); tone(260, 60, 0.22, 1, 'sine'); tone(700, 200, 0.06, 0.5, 'triangle'); tone(1568, 1560, 0.22, 0.09, 'sine', 0.03); tone(2093, 2085, 0.3, 0.07, 'sine', 0.09); break;
      case 'rec': tone(190, 95, 0.12, 0.7 * k, 'sine'); noise(700, 1, 0.05, 0.35 * k); break;
      case 'dig': tone(170, 70, 0.16, 0.85 * k, 'sine'); noise(500, 0.8, 0.09, 0.45 * k); break;
      case 'set': tone(420, 330, 0.06, 0.34 * k, 'sine'); noise(2600, 1.2, 0.035, 0.16 * k); break;
      case 'tip': tone(360, 260, 0.07, 0.36, 'sine'); break;
      case 'serve': noise(1100, 0.8, 0.08, 0.55, 'bandpass', 0, 0.002, 500); tone(240, 90, 0.14, 0.7, 'sine'); break;
      case 'block': noise(900, 0.7, 0.11, 0.9, 'bandpass', 0, 0.002, 350); tone(150, 60, 0.2, 0.9, 'sine'); break;
      case 'floor': tone(140, 55, 0.18, 0.75 * k, 'sine'); noise(300, 0.7, 0.08, 0.35 * k, 'lowpass'); break;
      case 'net': noise(3200, 0.6, 0.2, 0.22, 'highpass'); break;
      case 'whistle': [0, 0.17].forEach(function (d, i) { if (k < 1 && i) return; tone(2350, 2380, i ? 0.32 : 0.11, 0.06, 'square', d); tone(2410, 2440, i ? 0.32 : 0.11, 0.06, 'triangle', d); }); break;
      case 'jump': noise(1900, 3, 0.07, 0.10, 'bandpass', 0, 0.01, 2700); break;
      case 'foot': noise(260, 0.8, 0.05, 0.10, 'lowpass'); break;
      case 'cheer': noise(900, 0.5, 1.3 * k, 0.20 * k, 'bandpass', 0, 0.22, 1300); noise(1700, 0.8, 1.0 * k, 0.09 * k, 'bandpass', 0.05, 0.2); break;
      case 'aww': noise(620, 1.4, 0.7, 0.10, 'bandpass', 0, 0.12, 380); break;
      case 'click': tone(520, 390, 0.05, 0.22, 'triangle'); break;
      case 'star': [784, 988, 1319].forEach(function (f, i) { tone(f, f, 0.24, 0.16, 'triangle', i * 0.09); }); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, f, 0.24, 0.17, 'triangle', i * 0.13); }); S.play('cheer', 1.4); break;
      case 'charge': tone(300, 340, 0.05, 0.12, 'sine'); break;
    }
  };
  S.set = function (on) { S.on = on; if (!on && ac) { try { ac.suspend(); } catch (e) { } } else VB.wake(); };
  VB.Sound = S;
})(this.VB = this.VB || {});
