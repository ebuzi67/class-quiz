// 효과음: 소리 파일 없이 브라우저(Web Audio)가 그때그때 만들어요. 첫 터치·키 입력 뒤에 소리가 나요.
// - 내 소리는 또렷하게, 친구 소리는 작게(가까운 친구만, 1초에 3번까지) → 30명이 놀아도 시끄럽지 않게
// - 소리 켜고 끄기는 기기에 저장해요(localStorage 'snowyard-sound').
const SAVE_KEY = 'snowyard-sound';
const FRIEND = { volume: 0.3, range: 14, perSecond: 3 }; // 친구 소리: 크기, 들리는 거리(m), 1초에 최대 개수

let ctx = null;
let master = null;
let enabled = true;
try { enabled = localStorage.getItem(SAVE_KEY) !== 'off'; } catch (_) { /* 저장 못 하면 켜 둬요 */ }

function audio() {
  if (!enabled) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// 브라우저는 사용자가 한 번 누른 뒤에만 소리를 허락해요.
addEventListener('pointerdown', audio, { once: true });
addEventListener('keydown', audio, { once: true });

let scale = 1; // 지금 내는 소리의 크기 배율(친구 소리는 작게)

function tone(freq, start, length, volume = 0.25, type = 'sine', slideTo = null) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * scale), t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

// 쉬익·퍽 같은 바람 소리(잡음). filter: 'lowpass'/'bandpass'/'highpass', from→to: 거르는 높이가 바뀜
function noise(length, volume, filter, from, to = from, start = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * length), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + length);
  const gain = a.createGain();
  gain.gain.value = volume * scale;
  src.connect(f).connect(gain).connect(master);
  src.start(t);
}

const SOUNDS = {
  roll() { noise(0.09, 0.05, 'highpass', 2600, 1800); },                      // 굴리기 사각사각(작게)
  stack() { tone(1568, 0, 0.18, 0.16, 'triangle'); tone(2093, 0.09, 0.35, 0.14, 'triangle'); }, // 눈사람 띠링
  brick() { tone(520, 0, 0.08, 0.2, 'square'); tone(780, 0.03, 0.07, 0.08, 'triangle'); },     // 벽돌 톡
  pop() { tone(660, 0, 0.12, 0.15, 'triangle'); tone(990, 0.06, 0.12, 0.12, 'triangle'); },    // 착(버튼·그리기)
  iglooDone() { // 짜잔
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.3, 0.16, 'triangle'));
    [1046, 1318].forEach((f) => tone(f, 0.3, 0.8, 0.14, 'triangle'));
  },
  whoosh() { noise(0.22, 0.22, 'bandpass', 600, 2400); },                     // 던지기 휙
  puff() { noise(0.18, 0.35, 'lowpass', 900); },                              // 눈뭉치 퍽(땅·벽)
  hit() { noise(0.22, 0.45, 'lowpass', 1400, 500); tone(880, 0.02, 0.15, 0.15, 'triangle'); tone(1175, 0.1, 0.2, 0.15, 'triangle'); }, // 과녁 펑
  ding() { tone(1318, 0, 0.9, 0.22); tone(2636, 0, 0.4, 0.05); tone(1046, 0.28, 1.1, 0.22); }, // 종 딩동
  cheer() { // 결과 화면 축하음
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((f, i) => tone(f, i * 0.11, i === notes.length - 1 ? 0.9 : 0.18, 0.16, 'triangle'));
    tone(262, 0, 0.9, 0.1, 'sine');
  },
};

let friendTimes = [];
export const sound = {
  get enabled() { return enabled; },
  setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(SAVE_KEY, enabled ? 'on' : 'off'); } catch (_) { /* 괜찮아요 */ }
    if (!enabled && ctx) ctx.suspend();
    if (enabled) audio();
  },
  // 내 소리
  play(name) {
    if (!enabled || !SOUNDS[name]) return;
    scale = 1;
    SOUNDS[name]();
  },
  // 친구 소리: 가까울수록 조금 크게, 멀면 안 들려요. 1초에 3번까지만.
  friend(name, dist) {
    if (!enabled || !SOUNDS[name] || dist > FRIEND.range) return;
    const now = performance.now();
    friendTimes = friendTimes.filter((t) => now - t < 1000);
    if (friendTimes.length >= FRIEND.perSecond) return;
    friendTimes.push(now);
    scale = FRIEND.volume * (1 - dist / FRIEND.range * 0.7);
    SOUNDS[name]();
    scale = 1;
  },
};
// 예전 이름도 그대로 쓸 수 있게(sound.pop() 등)
for (const name in SOUNDS) if (!sound[name]) sound[name] = () => sound.play(name);
