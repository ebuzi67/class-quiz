// 소리로 읽어 주기 (Web Speech API, 한국어). 지원하지 않는 기기에서는 버튼이 숨어요.
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

let voice = null;
function koVoice() {
  if (voice) return voice;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => /ko(-|_)KR/i.test(v.lang)) || vs.find((v) => /^ko/i.test(v.lang)) || null;
  return voice;
}
if (canSpeak()) speechSynthesis.onvoiceschanged = () => { voice = null; koVoice(); };

/** 읽어 주기. 이미 읽는 중이면 멈춰요. 돌려주는 값: 읽기 시작했으면 true */
export function speak(text) {
  if (!canSpeak()) return false;
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return false; }
  const clean = String(text || '').replace(/[🎁🎄✨⭐🧦🎅📮🧺✉️🙋🤫👆]/gu, ' ').trim();
  if (!clean) return false;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'ko-KR';
  u.rate = 0.9;
  const v = koVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking() { if (canSpeak()) speechSynthesis.cancel(); }
