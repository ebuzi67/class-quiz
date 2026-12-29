// 소리: 파일 없이 그때그때 만들어요. 가야금처럼 뜯는 소리, 장작, 칼, 까치, 종이
(function () {
  const NY = window.NY; let a = null, out = null, fire = null;
  const S = NY.snd = {};
  S.wake = () => { if (!NY.save.sound) return null; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; if (!a) { a = new AC(); out = a.createGain(); out.gain.value = .8; out.connect(a.destination); } if (a.state === 'suspended' && a.resume) a.resume(); return a; };
  const on = () => NY.save.sound && a && a.state === 'running' && !document.hidden;
  function tone(f, at, len, v, type = 'sine', to) { const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); }
  function noise(at, len, v, type, f, to) { const t = a.currentTime + at, n = Math.max(1, Math.floor(a.sampleRate * len)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.value = v; s.connect(q); q.connect(g); g.connect(out); s.start(t); }
  // 줄 뜯는 소리(카플러스-스트롱)
  const plucks = {};
  function pluck(f, at, v = .3, len = 1.8) { const key = Math.round(f); let b = plucks[key]; if (!b) { const sr = a.sampleRate, n = Math.floor(sr * len), p = Math.max(2, Math.round(sr / f)); b = plucks[key] = a.createBuffer(1, n, sr); const d = b.getChannelData(0); for (let i = 0; i < p; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / 12); for (let i = p; i < n; i++) d[i] = (d[i - p] + (d[i - p - 1] || 0)) * .4985; } const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime + at; s.buffer = b; s.playbackRate.setValueAtTime(1, t); g.gain.value = v; s.connect(g); g.connect(out); s.start(t); }
  const N = { d3: 146.8, e3: 164.8, g3: 196, a3: 220, b3: 246.9, d4: 293.7, e4: 329.6, g4: 392, a4: 440, b4: 493.9, d5: 587.3, e5: 659.3, g5: 784 };
  const play = (list, beat, v) => list.forEach(([n, b]) => { if (n) for (const q of [].concat(n)) pluck(N[q], b * beat, v); });
  const wrap = (f) => (...x) => { if (on()) try { f(...x); } catch (_) { /* 소리는 없어도 놀 수 있어요 */ } };
  S.tap = wrap(() => { noise(0, .05, .22, 'bandpass', 1900); });
  S.step = wrap(() => noise(0, .06, .05, 'lowpass', 700));
  S.cut = wrap(() => { noise(0, .05, .5, 'highpass', 2500); tone(190, .015, .09, .32, 'triangle', 110); });
  S.plop = wrap(() => tone(420, 0, .16, .22, 'sine', 170));
  S.eat = wrap(() => { tone(520, 0, .07, .12, 'sine', 380); noise(.03, .09, .1, 'bandpass', 900); });
  S.pop = wrap(() => { noise(0, .09, .22, 'bandpass', 900, 2400); tone(330, .02, .1, .08, 'triangle', 520); });
  S.paper = wrap(() => { noise(0, .22, .2, 'bandpass', 1500, 3600); });
  S.good = wrap(() => play([['d4', 0], ['g4', 1], ['a4', 2], ['d5', 3]], .11, .3));
  S.count = wrap((n) => { pluck(n ? N.g4 : N.d5, 0, .5); if (!n) pluck(N.g4, .02, .4); });
  S.pull = wrap((i) => { noise(0, .3, .16, 'bandpass', 700, 1600); pluck([N.d4, N.g4, N.d5][i] || N.d5, .05, .32); });
  S.bow = wrap(() => { noise(0, .5, .1, 'lowpass', 500, 1200); });
  S.kick = wrap(() => { tone(300, 0, .09, .2, 'triangle', 170); noise(0, .06, .16, 'bandpass', 1600); });
  S.lash = wrap(() => { noise(0, .16, .26, 'bandpass', 700, 3800); noise(.13, .04, .5, 'highpass', 2600); });
  S.board = wrap(() => { tone(130, 0, .16, .42, 'triangle', 70); noise(0, .07, .26, 'lowpass', 900); });
  S.whoosh = wrap(() => noise(0, .3, .16, 'bandpass', 600, 2200));
  S.clay = wrap(() => { tone(620, 0, .3, .2, 'sine', 560); noise(0, .05, .2, 'bandpass', 2400); });
  S.sticks = wrap(() => { for (const [t, f] of [[0, 760], [.07, 620], [.12, 860], [.2, 700], [.27, 640]]) { tone(f, t, .07, .24, 'triangle', f * .7); noise(t, .03, .2, 'bandpass', 2000); } });
  S.shake = wrap(() => { tone(560 + Math.random() * 300, 0, .05, .12, 'triangle', 420); noise(0, .03, .1, 'bandpass', 2200); });
  S.miss = wrap(() => play([['a3', 0], ['e3', 1]], .16, .26));
  S.magpie = wrap(() => { for (let i = 0; i < 4; i++) noise(i * .13, .08, .1, 'bandpass', 2300 + (i % 2) * 300, 1700); });
  S.sunrise = wrap(() => { // 도라지처럼 세 박자로 흐르는 새 가락(직접 지었어요)
    play([[['d3', 'd4'], 0], ['g4', 1], ['a4', 2], [['g3', 'b4'], 3], ['a4', 5], [['d3', 'g4'], 6], ['a4', 7], ['b4', 8], [['g3', 'd5'], 9], [['e3', 'e5'], 12], ['d5', 13], ['b4', 14], [['a3', 'a4'], 15], ['b4', 17], [['d3', 'g4'], 18], ['e4', 19], ['g4', 20], [['g3', 'd4', 'g4'], 21], [['d3', 'a4'], 24], ['b4', 25], ['d5', 26], [['g3', 'e5'], 27], ['d5', 29], [['e3', 'b4'], 30], ['a4', 31], ['g4', 32], [['d3', 'g3', 'g4', 'd5'], 33]], .42, .27);
  });
  S.fire = wrap((v) => { if (Math.random() < .16) noise(0, .02 + Math.random() * .05, v * (.2 + Math.random() * .5), 'bandpass', 900 + Math.random() * 2600); });
  // 글 읽어 주기
  S.say = (s) => { try { const q = window.speechSynthesis; if (!q || !NY.save.sound) return; q.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'ko-KR'; u.rate = .95; const v = q.getVoices().find((x) => /^ko/i.test(x.lang)); if (v) u.voice = v; q.speak(u); } catch (_) { /* 읽어 주기가 없는 기기 */ } };
  S.toggle = () => { NY.save.sound = !NY.save.sound; NY.keep(); if (!NY.save.sound) { try { speechSynthesis.cancel(); } catch (_) { /* 괜찮아요 */ } if (a && a.suspend) a.suspend(); } else { S.wake(); S.good(); } };
})();
