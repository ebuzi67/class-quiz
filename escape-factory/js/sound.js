// 소리: 말해 주기(음성)와 효과음
"use strict";

const Sound = (() => {
  let muted = false;
  let last = "";
  let voice = null;

  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /ko[-_]KR/i.test(v.lang) && /google|yuna|sora|heami/i.test(v.name)) || vs.find((v) => /^ko/i.test(v.lang)) || null;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  // 화면 안내를 읽어 줘요. 🔊 버튼을 누르면 마지막 안내를 다시 읽어요.
  function say(text, opt = {}) {
    if (!text) return;
    if (!opt.once) last = text;
    if (muted || !("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[⬆⬇⬅➡🔁⭐🔑🎉🐞🎨➡️❓]/g, " "));
      u.lang = "ko-KR"; u.rate = 0.95; u.pitch = 1.15;
      if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function again() { say(last); }

  // ── 효과음 (WebAudio로 만들어요) ──
  let ac = null;
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(freq, start, dur, type = "sine", vol = 0.18) {
    const a = ctx(); if (!a || muted) return;
    const t = a.currentTime + start;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const tap = () => tone(660, 0, 0.08, "triangle", 0.12);
  const pick = () => { tone(520, 0, 0.07, "triangle", 0.12); tone(780, 0.06, 0.08, "triangle", 0.12); };
  const step = () => tone(440 + Math.random() * 60, 0, 0.1, "square", 0.05);
  // 틀렸을 때: 낮고 부드러운 "음~"
  const soft = () => { tone(330, 0, 0.22, "sine", 0.12); tone(262, 0.18, 0.3, "sine", 0.1); };
  const ok = () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.2, "triangle", 0.16));
  // 크게 칭찬: 빰빠밤!
  const win = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, "triangle", 0.2)); tone(1047, 0.5, 0.6, "sine", 0.18); tone(1319, 0.5, 0.6, "sine", 0.12); };
  const fanfare = () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.35, "triangle", 0.2)); };
  const bell = () => { tone(1320, 0, 0.5, "sine", 0.15); tone(1760, 0.1, 0.6, "sine", 0.1); };
  const freeze = () => { tone(1200, 0, 0.15, "sine", 0.12); tone(900, 0.12, 0.25, "sine", 0.12); };

  return {
    say, again, tap, pick, step, soft, ok, win, fanfare, bell, freeze, unlock: ctx,
    get muted() { return muted; }, set muted(v) { muted = v; if (v && "speechSynthesis" in window) speechSynthesis.cancel(); }
  };
})();
