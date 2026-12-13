// 숨은 오너먼트 7개. 마을 곳곳에 숨어 있고, 가까이 걸어가면 주워요.
// 다 모으면 큰 트리가 꾸며지고 특별 리본(보랏빛 반짝)이 열려요.
// x, z: 마을 좌표(layout.js와 같아요). hint: 찾기 어려워하는 아이를 위한 힌트.
export const ORNAMENTS = [
  { id: 'red', name: '빨간 오너먼트', color: '#E0473F', x: 0, z: -15.5, hint: '큰 트리 뒤쪽 숲 앞에 숨었어요' },
  { id: 'gold', name: '금빛 오너먼트', color: '#F2C14E', x: 15.6, z: 0.6, hint: '포토존 뒤, 얼음 연못 앞에서 반짝여요' },
  { id: 'blue', name: '파란 오너먼트', color: '#4C8DE0', x: -23.6, z: -4, hint: '털실 가게 왼쪽 옆을 살펴봐요' },
  { id: 'green', name: '초록 오너먼트', color: '#3FA765', x: -20, z: 1, hint: '산타우체국과 가게 사이 눈밭에 있어요' },
  { id: 'pink', name: '분홍 오너먼트', color: '#F28DB5', x: -5.5, z: 12.5, hint: '남쪽 입구 아치 옆이에요' },
  { id: 'silver', name: '은빛 오너먼트', color: '#C8D0E6', x: 15, z: -12, hint: '연못 위쪽 벤치 옆을 봐요' },
  { id: 'purple', name: '보라 오너먼트', color: '#9B6BD8', x: 15.5, z: 4.5, hint: '동쪽 큰 나무 아래에 있어요' },
];

export const PICK_RADIUS = 1.5; // 이만큼 가까이 가면 주워요
