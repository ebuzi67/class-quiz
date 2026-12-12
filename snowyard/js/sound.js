// 효과음: 소리 파일 없이 Web Audio로 만들어요. 첫 터치·키 입력 뒤에 소리가 나요.
let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// 브라우저는 사용자가 한 번 누른 뒤에만 소리를 허락해요.
addEventListener('pointerdown', audio, { once: true });
addEventListener('keydown', audio, { once: true });

function tone(freq, start, length, volume = 0.25, type = 'sine') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

export const sound = {
  ding() { tone(1318, 0, 0.9, 0.22); tone(2636, 0, 0.4, 0.05); tone(1046, 0.28, 1.1, 0.22); }, // 딩동
  puff() { // 퍽
    const a = audio();
    if (!a) return;
    const len = 0.18;
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const src = a.createBufferSource();
    src.buffer = buf;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = a.createGain();
    gain.gain.value = 0.35;
    src.connect(filter).connect(gain).connect(a.destination);
    src.start();
  },
  pop() { tone(660, 0, 0.12, 0.15, 'triangle'); tone(990, 0.06, 0.12, 0.12, 'triangle'); }, // 착
  point() { tone(880, 0, 0.15, 0.15, 'triangle'); tone(1175, 0.08, 0.2, 0.15, 'triangle'); },
};
