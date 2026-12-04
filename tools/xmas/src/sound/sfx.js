// 효과음과 은은한 오르골 배경음. 파일 없이 Web Audio로 직접 만들어요.
// 교실이 시끄러워지지 않게 기본은 꺼져 있어요(메뉴에서 켜요).
let ctx = null, master = null, enabled = false, musicTimer = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** 오르골·종 소리 같은 맑은 음 하나 */
function tone(freq, { at = 0, dur = 1.2, vol = 0.18, type = 'sine', bell = false } = {}) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + at;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  g.connect(master);
  const partials = bell ? [[1, 1], [2.76, 0.4], [5.4, 0.2], [8.9, 0.08]] : [[1, 1], [3, 0.12]];
  for (const [m, a] of partials) {
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = type;
    o.frequency.value = freq * m;
    og.gain.value = a;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

// 직접 만든 짧은 오르골 선율 (C장조, 반복)
const MELODY = [
  [72, 1], [76, 1], [79, 1], [76, 1], [77, 2], [74, 2],
  [72, 1], [74, 1], [76, 1], [72, 1], [71, 2], [67, 2],
  [69, 1], [72, 1], [77, 1], [76, 1], [74, 2], [79, 2],
  [76, 1], [74, 1], [72, 1], [71, 1], [72, 4],
];
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function playMusicLoop() {
  const beat = 0.42;
  let at = 0;
  for (const [n, len] of MELODY) {
    tone(midi(n), { at, dur: 1.6, vol: 0.05 });
    if (len >= 2) tone(midi(n - 12), { at, dur: 2, vol: 0.03 });
    at += len * beat;
  }
  musicTimer = setTimeout(playMusicLoop, at * 1000 + 1200);
}

export const sfx = {
  setEnabled(on) {
    enabled = on;
    if (on) {
      ac();
      if (!musicTimer) playMusicLoop();
    } else {
      clearTimeout(musicTimer);
      musicTimer = null;
      if (ctx) ctx.suspend();
    }
  },
  click() { if (enabled) tone(1320, { dur: 0.12, vol: 0.08 }); },
  open() { if (enabled) { tone(988, { dur: 0.3, vol: 0.07 }); tone(1319, { at: 0.06, dur: 0.35, vol: 0.06 }); } },
  pick() { if (enabled) { tone(784, { dur: 0.4, vol: 0.09 }); tone(1175, { at: 0.07, dur: 0.5, vol: 0.08 }); } },
  bell() { if (enabled) { tone(523, { dur: 3, vol: 0.2, bell: true }); tone(784, { at: 0.02, dur: 2.5, vol: 0.08, bell: true }); } },
  sparkle() { if (enabled) [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, { at: i * 0.05, dur: 0.5, vol: 0.06, bell: true })); },
  fanfare() { if (enabled) [[72, 0], [76, 0.14], [79, 0.28], [84, 0.42], [79, 0.62], [84, 0.76]].forEach(([n, at]) => tone(440 * Math.pow(2, (n - 69) / 12), { at, dur: 0.9, vol: 0.09, bell: true })); },
  shutter() { if (enabled) { tone(2400, { dur: 0.05, vol: 0.1, type: 'square' }); tone(1800, { at: 0.07, dur: 0.06, vol: 0.08, type: 'square' }); } },
  stamp() { if (enabled) [880, 1109, 1319, 1760].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.6, vol: 0.07 })); },
};
