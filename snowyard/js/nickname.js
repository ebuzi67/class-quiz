// 별명: '꾸미는 말 + 동물 + 두 자리 숫자' (예: 포근한 수달 12)
// 직접 쓰는 칸은 없고, 주사위로 다시 뽑기만 해요.
export const KIND_WORDS = [
  '포근한', '반짝이는', '씩씩한', '다정한', '느긋한', '용감한', '상냥한', '명랑한', '똑똑한', '말랑한',
  '보송한', '날쌘', '방긋', '든든한', '신나는', '따뜻한', '귀여운', '부지런한', '차분한', '깜찍한',
];
export const ANIMALS = [
  '수달', '펭귄', '토끼', '다람쥐', '여우', '부엉이', '고양이', '강아지', '판다', '코알라',
  '사슴', '햄스터', '물개', '오리', '곰', '고슴도치', '알파카', '너구리', '참새', '돌고래',
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function randomNickname() {
  const num = String(Math.floor(Math.random() * 90) + 10); // 10~99
  return `${pick(KIND_WORDS)} ${pick(ANIMALS)} ${num}`;
}

// 저장된 별명이 규칙에 맞는지(나중에 친구들과 놀 때도 같은 검사)
export function isValidNickname(name) {
  if (typeof name !== 'string' || name.length > 16) return false;
  const [a, b, n] = name.split(' ');
  return KIND_WORDS.includes(a) && ANIMALS.includes(b) && /^\d{2}$/.test(n || '');
}
