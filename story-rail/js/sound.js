// 이야기 기찻길: 읽어 주기(기기 목소리)와 효과음. 소리 파일 없이 앱이 만들어요. 첫 누르기 뒤에만 소리가 나요.
(function () {
  "use strict";
  let ctx = null, master = null, open = false;
  function unlock() { if (open) { if (ctx && ctx.state === "suspended") ctx.resume(); return; } open = true; try { const C = window.AudioContext || window.webkitAudioContext; ctx = new C(); master = ctx.createGain(); master.gain.value = .8; const c = ctx.createDynamicsCompressor(); master.connect(c).connect(ctx.destination); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; } try { if (window.speechSynthesis) speechSynthesis.getVoices(); } catch (e) { /* 없음 */ } }
  function hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* 없음 */ } }
  function say(text) { hush(); if (!open || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return; const u = new SpeechSynthesisUtterance(text.replace(/(\d)~(\d)/g, "$1에서 $2")), v = speechSynthesis.getVoices().filter((x) => /^ko/i.test(x.lang)); u.lang = "ko-KR"; u.rate = .95; u.pitch = 1.05; if (v.length) u.voice = v.find((x) => x.localService) || v[0]; speechSynthesis.speak(u); }
  const on = () => ctx && open && !Store.state.mute;
  function tone(f, t, d, v, type, f2) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); }
  function noise(t, d, v, f1, f2, q) { const n = Math.max(1, Math.floor(ctx.sampleRate * d)), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = b; f.type = "bandpass"; f.Q.value = q || .8; f.frequency.setValueAtTime(f1, t); f.frequency.linearRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(master); s.start(t); }
  const bell = (f, t, v) => { tone(f, t, .8, v); tone(f * 2.7, t, .3, v * .25); };
  const FX = {
    tap: (t) => { tone(440, t, .07, .1, "triangle"); }, pick: (t) => { tone(620, t, .06, .1, "triangle"); tone(930, t + .05, .09, .07, "triangle"); },
    pencil: (t) => { for (let i = 0; i < 5; i++) noise(t + i * .09, .08, .09, 2400 + (i % 2) * 900, 3200, 1.4); },
    tie: (t) => { tone(330, t, .07, .2, "triangle", 210); noise(t, .04, .12, 1500, 900); }, drop: (t) => { tone(520, t, .16, .14, "sine", 260); tone(180, t + .15, .12, .2, "triangle"); },
    chuff: (t) => { noise(t, .15, .13, 520, 300, .6); }, whistle: (t) => { [659, 784, 988].forEach((f) => { tone(f, t, .22, .05, "triangle"); tone(f, t + .3, .55, .055, "triangle"); }); noise(t, .8, .02, 2400, 2600, 2); },
    stamp: (t) => { tone(140, t, .14, .4, "triangle", 90); noise(t, .08, .16, 700, 300); bell(1046, t + .16, .07); bell(1318, t + .26, .07); }, color: (t) => { [523, 587, 659, 784, 880, 1046].forEach((f, i) => bell(f, t + i * .11, .06)); noise(t, .8, .04, 1800, 3400, 1.2); },
    station: (t) => { [784, 659, 523, 1046].forEach((f, i) => bell(f, t + i * .2, .09)); }, back: (t) => { tone(360, t, .09, .09, "triangle", 280); }, page: (t) => { noise(t, .2, .09, 1500, 700); },
  };
  function fx(n) { if (on() && FX[n]) try { FX[n](ctx.currentTime + .01); } catch (e) { /* 소리가 막혀도 앱은 돼요 */ } }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { hush(); if (ctx) ctx.suspend(); } else if (ctx && open) ctx.resume(); });
  window.Sound = { unlock, say, hush, fx, can: () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance) };
})();
