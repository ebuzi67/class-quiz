// 글자 공방 마을: 손님 말(녹음 파일 먼저, 없으면 태블릿 읽어 주기), 효과음, 배경음
(function () {
  "use strict";
  const files = window.AUDIO_FILES || {};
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
  function file(src, rate) {
    return new Promise((res) => {
      const a = new Audio("audio/" + src); a.playbackRate = rate; playing = a;
      a.onended = () => res(true); a.onerror = () => res(false); a.onpause = () => { if (!a.ended) res(true); };
      a.play().catch(() => res(false));
    });
  }
  function fail() { if (!broken) { broken = true; tell(); } }
  function tell() { listeners.forEach((f) => f(broken)); }
  function stop() { token++; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* 없음 */ } if (playing && playing.pause) playing.pause(); playing = null; }

  // list: [{key, text, slow}] 를 차례로 말해요. 새 말이 시작되면 앞의 말은 멈춰요. 끝까지 말했으면 true.
  async function say(list) {
    stop(); if (!unlocked) return false;
    const my = token; duck(true);
    const items = Array.isArray(list) ? list : [list];
    if (items.every((x) => !files[x.key])) { // 모두 읽어 주기면 한 번에 읽어야 자연스러워요
      const parts = []; items.forEach((x) => { const p = parts[parts.length - 1]; if (p && p.slow === !!x.slow && !x.apart) p.text += " " + x.text; else parts.push({ text: x.text, slow: !!x.slow }); });
      for (const p of parts) { await tts(p.text, p.slow ? 0.55 : 0.85, my); if (my !== token) return false; }
    } else {
      for (const x of items) {
        const good = files[x.key] ? await file(files[x.key], x.slow ? 0.75 : 1) : false;
        if (my !== token) return false;
        if (!good) await tts(x.text, x.slow ? 0.55 : 0.85, my);
        if (my !== token) return false;
      }
    }
    duck(false); return true;
  }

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
  const SFX = {
    pick: (t) => { tone(520, t, 0.07, 0.14, "triangle"); },
    drop: (t) => { tone(230, t, 0.09, 0.24, "triangle"); noise(t, 0.05, 0.1, 900, 500); },
    off: (t) => { tone(300, t, 0.08, 0.12, "triangle"); },
    right: (t) => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => bell(f, t + i * 0.1, 0.2)); },
    again: (t) => { bell(N.E4, t, 0.13); bell(N.D4, t + 0.18, 0.11); },
    paint: (t) => { noise(t, 0.28, 0.16, 700, 1500); noise(t + 0.3, 0.32, 0.16, 1500, 800); bell(N.G5, t + 0.62, 0.14); },
    grow: (t) => { [N.C4, N.E4, N.G4, N.C5, N.E5, N.G5].forEach((f, i) => bell(f, t + i * 0.09, 0.16)); },
    card: (t) => { noise(t, 0.2, 0.14, 1800, 900); bell(N.A5, t + 0.16, 0.13); bell(N.E5, t + 0.28, 0.13); },
    fold: (t) => { noise(t, 0.35, 0.13, 500, 1700); }
  };
  function sfx(name) { if (on() && SFX[name]) try { SFX[name](ctx.currentTime + 0.01); } catch (e) { /* 소리가 막혀도 놀이는 돼요 */ } }

  // ── 배경음: 마을 지도에서만 작게 ──
  const TUNE = ["E5", 0, "G5", 0, "A5", "G5", "E5", 0, "D5", 0, "E5", 0, "C5", 0, 0, 0, "D5", 0, "E5", 0, "G5", "E5", "D5", 0, "C5", 0, "A4", 0, "C5", 0, 0, 0,
    "G4", 0, "C5", 0, "D5", "E5", "D5", 0, "E5", 0, "G5", 0, "E5", 0, 0, 0, "A5", 0, "G5", 0, "E5", "D5", "C5", 0, "D5", 0, "C5", 0, "C5", 0, 0, 0];
  const BASS = ["C4", "A4", "G4", "C4", "C4", "E4", "G4", "C4"];
  const LEVEL = 0.5;
  function music(play) {
    if (bgm) { clearInterval(bgm.id); bgm = null; if (bgmGain) { bgmGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); bgmGain = null; } }
    if (!play || !on()) return;
    bgmGain = ctx.createGain(); bgmGain.gain.value = LEVEL; bgmGain.connect(master); const out = bgmGain, step = 0.27; let i = 0, t = ctx.currentTime + 0.3;
    const tick = () => { while (t < ctx.currentTime + 0.6) { const n = TUNE[i % TUNE.length]; if (n) bell(N[n], t, 0.075, out); if (i % 8 === 0) tone(N[BASS[(i / 8) % 8]] / 2, t, 1.6, 0.06, "triangle", out); i++; t += step; } };
    bgm = { id: setInterval(tick, 200) }; tick();
  }
  function duck(d) { if (bgmGain) bgmGain.gain.setTargetAtTime(d ? LEVEL * 0.25 : LEVEL, ctx.currentTime, 0.12); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { stop(); if (ctx) ctx.suspend(); } else if (ctx && unlocked) ctx.resume(); });

  window.Sound = { unlock, say, stop, sfx, music, get broken() { return broken; }, onBroken: (f) => { listeners.length = 0; listeners.push(f); }, has: (k) => !!files[k], count: () => Object.keys(files).length, hasTTS: () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance) };
})();
