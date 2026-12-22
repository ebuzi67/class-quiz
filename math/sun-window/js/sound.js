// 햇살 유리창 공방: 읽어 주기(태블릿 목소리), 효과음, 배경음. 소리 파일 없이 앱이 직접 만들어요.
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

  // ── 효과음: 유리잔을 살짝 건드린 듯한 맑고 작은 소리 ── 틀렸을 때 꾸짖는 소리는 없어요.
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98 };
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
  const glass = (f, t, vol, out) => { tone(f, t, .9, vol, "sine", out); tone(f * 2.76, t, .34, vol * .3, "sine", out); tone(f * 5.4, t, .1, vol * .16, "sine", out); };
  const SFX = {
    pick: (t) => { glass(N.E6, t, 0.07); },
    tap: (t) => { tone(420, t, 0.06, 0.1, "triangle"); },
    flip: (t) => { noise(t, 0.26, 0.13, 500, 1500); glass(N.A5, t + 0.42, 0.06); },
    turn: (t) => { noise(t, 0.34, 0.09, 380, 900); glass(N.G5, t + 0.48, 0.06); },
    slide: (t) => { noise(t, 0.55, 0.1, 620, 420); },
    snap: (t) => { tone(210, t, 0.08, 0.2, "triangle"); glass(N.C6, t + 0.02, 0.12); glass(N.E6, t + 0.09, 0.07); },
    back: (t) => { noise(t, 0.16, 0.07, 700, 400); tone(260, t + 0.05, 0.1, 0.09, "sine"); },
    right: (t) => { [N.C6, N.E6, N.G6].forEach((f, i) => glass(f, t + i * 0.09, 0.09)); },
    think: (t) => { glass(N.D5, t, 0.08); glass(N.A5, t + 0.16, 0.07); },
    lamp: (t) => { tone(900, t, 0.04, 0.09, "triangle"); glass(N.G5, t + 0.05, 0.08); },
    page: (t) => { noise(t, 0.18, 0.1, 1400, 700); },
    done: (t) => { [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6].forEach((f, i) => glass(f, t + i * 0.12, 0.11)); [N.C5, N.G5, N.E6].forEach((f) => glass(f, t + 0.95, 0.09)); },
  };
  function sfx(name) { if (on() && SFX[name]) try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* 소리가 막혀도 놀이는 돼요 */ } }

  // ── 배경음: 처음에는 꺼져 있어요. 마을에서 켜면 작은 오르골처럼 나와요 ──
  const TUNE = ["E5", 0, "G5", 0, "C6", 0, "A5", 0, 0, "G5", 0, 0, "E5", 0, "D5", 0, "E5", 0, "G5", 0, 0, 0, 0, 0, "D5", 0, "E5", 0, "A5", 0, "G5", 0, 0, "E5", 0, 0, "D5", 0, "C5", 0, "D5", 0, "C5", 0, 0, 0, 0, 0];
  const BASS = ["C4", "A4", "E4", "G4", "D4", "A4", "G4", "C4"];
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
