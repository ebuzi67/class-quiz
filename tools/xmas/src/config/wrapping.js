// 포장지·리본·편지지·글씨체·봉인 스티커. 선생님이 이름과 색을 고칠 수 있어요.
//   kind: 무늬 종류 (solid 단색, dots 물방울, stripes 세로줄, diag 사선, plaid 체크, gingham 깅엄,
//         snow 눈꽃, hearts 하트, trees 나무, stars 별, shine 금빛)
export const WRAPS = [
  { id: 'red', name: '빨강', base: '#D63B33', fg: '#E8564E', kind: 'solid' },
  { id: 'greendot', name: '초록 물방울', base: '#2E6B45', fg: '#F4F1EA', kind: 'dots' },
  { id: 'cream', name: '크림 줄무늬', base: '#F3E3BF', fg: '#E2C98F', kind: 'stripes' },
  { id: 'navydot', name: '밤하늘 물방울', base: '#1F2A55', fg: '#F2C14E', kind: 'dots' },
  { id: 'cane', name: '사탕 줄무늬', base: '#FFFFFF', fg: '#D63B33', kind: 'diag' },
  { id: 'plaid', name: '빨강 체크', base: '#A8322C', fg: '#1F3A2C', kind: 'plaid' },
  { id: 'kraft', name: '크라프트', base: '#C79A63', fg: '#F4E7CF', kind: 'dots' },
  { id: 'pink', name: '분홍 깅엄', base: '#FBE3EA', fg: '#F29BB2', kind: 'gingham' },
  { id: 'mint', name: '민트 눈꽃', base: '#5CC1B3', fg: '#FFFFFF', kind: 'snow' },
  { id: 'hearts', name: '하트', base: '#FFF6F2', fg: '#E0473F', kind: 'hearts' },
  { id: 'forest', name: '숲속 나무', base: '#245C40', fg: '#E9F2EA', kind: 'trees' },
  { id: 'lilac', name: '라일락 별', base: '#B9A8DE', fg: '#FFFFFF', kind: 'stars' },
  { id: 'gold', name: '반짝 금빛', base: '#E2B54A', fg: '#FFF1BF', kind: 'shine', special: true }, // 도장 4개를 모으면 열려요
];

export const RIBBONS = [
  { id: 'cream', name: '크림', color: '#F6E7C1' },
  { id: 'gold', name: '금색', color: '#E9B83B' },
  { id: 'red', name: '빨강', color: '#C9302C' },
  { id: 'white', name: '하양', color: '#FFFFFF' },
  { id: 'green', name: '초록', color: '#2E6B45' },
  { id: 'silver', name: '은빛', color: '#C8D0E6' },
  { id: 'violet', name: '보랏빛 반짝', color: '#9B6BD8', special: true }, // 숨은 오너먼트 7개를 다 찾으면 열려요
];

// 편지지: bg 바탕, line 줄 색, ink 글자 색, deco 꾸밈
export const PAPERS = [
  { id: 'plain', name: '기본', bg: '#FFFFFF', line: '#E7E2DA', ink: '#2A2420', deco: 'none' },
  { id: 'grid', name: '모눈', bg: '#FFFFFF', line: '#DCE6F2', ink: '#2A2420', deco: 'grid' },
  { id: 'cream', name: '크림', bg: '#FBF3DF', line: '#E9DABA', ink: '#4A3A2A', deco: 'none' },
  { id: 'airmail', name: '항공 우편', bg: '#FFFFFF', line: '#E6E6EE', ink: '#23305E', deco: 'airmail' },
  { id: 'night', name: '밤하늘', bg: '#1F2A55', line: '#34407A', ink: '#F4F1EA', deco: 'stars' },
  { id: 'snow', name: '눈 오는 날', bg: '#EAF3FC', line: '#CFE0F2', ink: '#24406B', deco: 'snow' },
  { id: 'kraft', name: '크라프트', bg: '#D9B98C', line: '#C6A374', ink: '#3E2A18', deco: 'none' },
  { id: 'berry', name: '딸기 우유', bg: '#FDECEF', line: '#F6CDD6', ink: '#6A2A3A', deco: 'hearts' },
];

export const FONTS = [
  { id: 'basic', name: '기본', css: "var(--font-body)" },
  { id: 'hand', name: '손글씨', css: "'Gaegu', var(--font-body)" },
  { id: 'round', name: '동글동글', css: "'Hi Melody', var(--font-body)" },
  { id: 'serif', name: '명조', css: "var(--font-title)" },
];

// 봉인 스티커: 밀랍 도장 모양 (none은 붙이지 않기)
export const SEALS = [
  { id: 'none', name: '없음', color: '#FFFFFF' },
  { id: 'heart', name: '하트', color: '#C9302C' },
  { id: 'tree', name: '트리', color: '#2E6B45' },
  { id: 'snow', name: '눈꽃', color: '#3E7CC2' },
  { id: 'star', name: '별', color: '#D9A33A' },
  { id: 'cookie', name: '쿠키', color: '#9A6236' },
  { id: 'bell', name: '종', color: '#B9332D' },
];

export const LETTER_MAX = 200;
