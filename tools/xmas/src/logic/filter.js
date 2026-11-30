// 비속어 찾기. 띄어쓰기·숫자·기호·반복을 지운 글에서 찾아요.
import { BAD_WORDS } from '../config/badwords.js';

/** 비교용으로 다듬기: 한글·영문 소문자만 남겨요 */
export function squash(text) {
  return String(text || '').toLowerCase().replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-z]/g, '');
}

/** 학급에서 더한 단어(쉼표·줄바꿈으로 구분된 글) → 목록 */
export function parseExtra(extra) {
  return String(extra || '').split(/[,\n]/).map((w) => squash(w)).filter((w) => w.length >= 1);
}

/** 들어 있는 나쁜 말 목록 (없으면 빈 배열) */
export function findBad(text, extra = []) {
  const s = squash(text);
  if (!s) return [];
  const words = [...new Set([...BAD_WORDS.map(squash), ...extra])].filter(Boolean);
  return words.filter((w) => s.includes(w));
}
