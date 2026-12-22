// 우리 동네 장터 지도: 읽어 주기(태블릿 목소리), 효과음, 배경음. 소리 파일 없이 앱이 직접 만들어요.
(function () {
  "use strict";
  let ctx = null, master = null, unlocked = false, broken = false, token = 0, playing = null, bgm = null, bgmGain = null;
  const listeners = [];

  function unlock() { // 첫 누르기에서만 불러요
    if (unlocked) { if (ctx && ctx.state === "suspended") ctx.resume(); return; }
    unlocked = true;
    try { const C = window.AudioContext || window.webkitAudioContext; ctx = new C(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; }
    try { if (window.speechSynthesis) speechSynthesis.getVoices(); } catch (e) { /* 없음 */ }
  }

  // ── 말 ──
  function koVoice() { const v = speechSynthesis.getVoices().filter((x) => /^ko/i.test(x.lang)); return v.find((x) => x.localService) || v[0] || null; }
  function tts(text, rate, my) {
    return new Promise((res) => {
      const S = window.speechSynthesis;
      if (!S || !window.SpeechSynthesisUtterance) { fail(); return res(false); }
      const u = new SpeechSynthesisUtterance(text); let started = false, over = false;
      u.lang = "ko-KR"; u.rate = rate; const v = koVoice(); if (v) u.voice = v;
      const end = (good) => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); if (playing === u) playing = null; if (!good && my === token) fail(); res(good); };
      const t1 = setTimeout(() => { if (!started && !S.speaking) end(false); }, 4000);
      const t2 = setTimeout(() => end(started), 5000 + text.length * 450 / rate);
      u.onstart = () => { started = true; if (broken) { broken = false; tell(); } };
      u.onend = () => end(true);
      u.onerror = (e) => end(["interrupted", "canceled"].includes(e.error));
      playing = u; S.speak(u);
    });
  }
  function fail() { if (!broken) { broken = true; tell(); } }
  function tell() { listeners.forEach((f) => f(broken)); }
  function stop() { token++; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* 없음 */ } if (playing && playing.pause) playing.pause(); playing = null; }

  // 글을 읽어 줘요. 새 말이 시작되면 앞의 말은 멈춰요. 끝까지 읽었으면 true.
  async function say(text) { stop(); if (!unlocked) return false; const my = token; duck(true); const good = await tts(text, 0.95, my); if (my === token) duck(false); return good; }

  // ── 효과음: 나무 조각과 실로폰 느낌의 부드러운 소리 ──
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };
  const on = () => ctx && !Save.data.mute;
  function tone(f, t, dur, vol, type, out) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out || master); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, t, vol, out) => { tone(f, t, 0.7, vol, "sine", out); tone(f * 3.98, t, 0.16, vol * 0.22, "sine", out); };
  function noise(t, dur, vol, f1, f2) {
    const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = b; f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(f1, t); f.frequency.linearRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t);
  }
  const drum = (t, f, v) => { tone(f, t, 0.16, v, "sine"); noise(t, 0.04, v * 0.5, 700, 300); };
  const SFX = {
    pick: (t) => { tone(520, t, 0.07, 0.14, "triangle"); },
    drop: (t) => { tone(230, t, 0.09, 0.24, "triangle"); noise(t, 0.05, 0.1, 900, 500); },
    step: (t) => { noise(t, 0.06, 0.09, 420, 260); tone(150, t, 0.06, 0.08, "sine"); },
    flag: (t) => { drum(t, 170, 0.3); bell(N.A4, t + 0.08, 0.1); },
    found: (t) => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(f, t + i * 0.1, 0.18)); },
    again: (t) => { bell(N.E4, t, 0.12); bell(N.D4, t + 0.18, 0.1); },
    coin: (t) => { bell(N.A5, t, 0.12); bell(N.C6 * 1.12, t + 0.07, 0.1); },
    short: (t) => { tone(200, t, 0.12, 0.18, "triangle"); tone(170, t + 0.13, 0.16, 0.16, "triangle"); },
    cart: (t) => { for (let i = 0; i < 6; i++) { noise(t + i * 0.16, 0.08, 0.1, 500, 300); tone(i % 2 ? 180 : 150, t + i * 0.16, 0.07, 0.1, "triangle"); } },
    plate: (t) => { bell(N.G5 * 1.5, t, 0.09); tone(300, t, 0.05, 0.12, "triangle"); },
    yum: (t) => { bell(N.E5, t, 0.15); bell(N.A5, t + 0.12, 0.16); },
    open: (t) => { drum(t, 130, 0.36); drum(t + 0.22, 130, 0.3); drum(t + 0.33, 170, 0.26); drum(t + 0.5, 130, 0.36); [N.G4, N.C5, N.E5, N.G5].forEach((f, i) => bell(f, t + 0.6 + i * 0.08, 0.13)); }
  };
  function sfx(name) { if (on() && SFX[name]) try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* 소리가 막혀도 놀이는 돼요 */ } }

  // ── 배경음: 장터 고르기와 가게에서만 작게. 다섯 음으로 만든 덩실덩실한 가락 ──
  const TUNE = ["C5", 0, "D5", "E5", 0, "G5", "A5", 0, "G5", "E5", 0, "D5", "E5", 0, "D5", "C5", 0, "A4", "G4", 0, "A4", "C5", 0, 0,
    "E5", 0, "E5", "G5", 0, "A5", "C6", 0, "A5", "G5", 0, "E5", "D5", 0, "E5", "D5", 0, "C5", "A4", 0, "C5", "C5", 0, 0];
  const BASS = ["C4", "G4", "A4", "G4", "C4", "A4", "G4", "C4"];
  const LEVEL = 0.42;
  function music(play) {
    if (bgm) { clearInterval(bgm.id); bgm = null; if (bgmGain) { bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); bgmGain = null; } }
    if (!play || !on()) return;
    bgmGain = ctx.createGain(); bgmGain.gain.value = LEVEL; bgmGain.connect(master); const out = bgmGain, step = 0.2; let i = 0, t = ctx.currentTime + 0.3;
    const tick = () => { while (t < ctx.currentTime + 0.6) { const n = TUNE[i % TUNE.length]; if (n) bell(N[n], t, 0.075, out); if (i % 6 === 0) tone(N[BASS[(i / 6) % 8]] / 2, t, 1, 0.07, "triangle", out); if (i % 6 === 3) tone(N[BASS[Math.floor(i / 6) % 8]] / 2, t, 0.3, 0.035, "triangle", out); i++; t += step; } };
    bgm = { id: setInterval(tick, 200) }; tick();
  }
  function duck(d) { if (bgmGain) bgmGain.gain.setTargetAtTime(d ? LEVEL * 0.25 : LEVEL, ctx.currentTime, 0.12); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { stop(); if (ctx) ctx.suspend(); } else if (ctx && unlocked) ctx.resume(); });

  window.Sound = { unlock, say, stop, sfx, music, get broken() { return broken; }, onBroken: (f) => { listeners.length = 0; listeners.push(f); }, hasTTS: () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance) };
})();
