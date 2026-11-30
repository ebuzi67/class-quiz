// 쉬운 모드: 눌러서 편지를 만드는 문장 칩. 선생님이 자유롭게 고쳐도 돼요.
// {name}은 받는 친구 이름으로 바뀌어요.
export const PHRASE_GROUPS = [
  { title: '인사', items: ['{name}아, 안녕!', '메리 크리스마스!', '{name}에게'] },
  { title: '고마워', items: ['고마워.', '한 학기 동안 고마웠어.', '도와줘서 고마워.', '같이 놀아서 즐거웠어.', '네 덕분에 웃었어.'] },
  { title: '너는 잘해', items: ['너는 그림을 잘 그려.', '너는 달리기를 잘해.', '너는 노래를 잘해.', '너는 정리를 잘해.', '너는 친구를 잘 도와줘.', '너는 웃는 얼굴이 멋져.', '너는 발표를 잘해.'] },
  { title: '앞으로도', items: ['2학기에도 친하게 지내자.', '방학 잘 보내.', '감기 조심해.', '또 같이 놀자!', '사랑해!'] },
];

// 받침이 있으면 "하늘아", 없으면 "바다야"
function hasBatchim(word) {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
}

export function fillName(text, name) {
  const n = name || '친구';
  return text.replaceAll('{name}아', n === '○○' ? '○○아' : n + (hasBatchim(n) ? '아' : '야')).replaceAll('{name}', n);
}
