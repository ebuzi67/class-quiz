// 소리: 종이 넘기는 소리, 북소리, 도장 소리를 그 자리에서 만들어요. 화면을 누른 뒤에만 나요.
const Snd = {
  ac: null, on: true, noise: null, out: null,
  wake() { if (!this.on) return; try { if (!this.ac) { this.ac = new (window.AudioContext || window.webkitAudioContext)(); const a = this.ac, n = this.noise = a.createBuffer(1, a.sampleRate * .5, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.out = a.createGain(); this.out.gain.value = .9; this.out.connect(a.destination); } if (this.ac.state === 'suspended') this.ac.resume(); } catch (e) { this.ac = null; } },
  ready() { return this.on && this.ac && this.ac.state === 'running'; }, now() { return this.ac ? this.ac.currentTime : 0; },
  set(on) { this.on = on; if (!on && this.ac) { try { this.ac.suspend(); } catch (e) { /* 소리 없이 */ } this.hush(); } else this.wake(); },
  hush() { try { window.speechSynthesis?.cancel(); } catch (e) { /* 읽어 주기 없음 */ } },
  puff(t, f0, f1, len, vol, q = .9) { const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len * .8); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * .1, len + .05); },
  tone(t, hz, len, vol, type = 'triangle', hz2) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); if (hz2) o.frequency.exponentialRampToValueAtTime(hz2, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .03); },
  play(k, v = 1, at = 0) {
    if (!this.ready()) return; const t = this.now() + at;
    if (k === 'flap') this.puff(t, 1500 - v * 500, 420, .2, .05 + .08 * v);
    if (k === 'tap') this.puff(t, 1300, 700, .07, .07);
    if (k === 'turn') { this.puff(t, 700, 1700, .34, .07); this.puff(t + .5, 1200, 360, .26, .12); }
    if (k === 'good') [523, 659, 784].forEach((h, i) => this.tone(t + i * .08, h, .32, .09));
    if (k === 'great') [523, 659, 784, 1047].forEach((h, i) => this.tone(t + i * .1, h, .5, .1));
    if (k === 'oops') this.tone(t, 300, .22, .07, 'sine', 230);
    if (k === 'bell') for (const [m, vv] of [[1, .2], [2.01, .09], [2.76, .06], [5.4, .025]]) this.tone(t, 165 * m, 2.6 / Math.sqrt(m), vv, 'sine');
    if (k === 'drumL' || k === 'drumR') { const l = k === 'drumL'; this.tone(t, l ? 150 : 196, .2, .26 * v, 'sine', l ? 62 : 88); this.puff(t, 1500, 900, .08, .07 * v, .6); }
    if (k === 'tick') this.puff(t, 2600, 2000, .04, .05 * v, 2);
    if (k === 'stamp') { this.tone(t, 120, .2, .34, 'sine', 50); this.puff(t, 500, 200, .14, .16); }
    if (k === 'pop') this.tone(t, 420, .1, .1, 'sine', 760);
    if (k === 'ship') { this.tone(t, 146, 1.1, .08, 'sawtooth'); this.tone(t, 110, 1.1, .08, 'triangle'); }
    if (k === 'water') this.puff(t, 480, 260, .7, .06, .7);
    if (k === 'choo') { this.puff(t, 900, 380, .13, .1, .8); }
    if (k === 'whistle') { this.tone(t, 740, .5, .07, 'triangle'); this.tone(t, 932, .5, .06, 'triangle'); }
    if (k === 'sizzle') this.puff(t, 3200, 2400, .5, .035, .6);
    if (k === 'brush') this.puff(t, 1800, 1100, .16, .03, .8);
    if (k === 'note') this.tone(t, v, .34, .075);
  },
  // 읽어 주기: 목소리가 없는 기기에서는 글만 보여 줘요
  say(text, lang = 'ko-KR') { if (!this.on) return false; try { const S = window.speechSynthesis, U = window.SpeechSynthesisUtterance; if (!S || !U) return false; S.cancel(); const u = new U(text); u.lang = lang; u.rate = lang === 'ko-KR' ? .95 : .85; const v = S.getVoices().find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2).toLowerCase())); if (v) u.voice = v; else if (lang !== 'ko-KR' && S.getVoices().length) return false; S.speak(u); return true; } catch (e) { return false; } },
};
