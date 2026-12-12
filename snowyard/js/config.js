// 펑펑 눈마당 — 숫자와 색은 모두 여기 한 곳에서 바꿔요.

export const COLORS = {
  sky: '#CFE6F7',      // 하늘
  snow: '#F7FAFC',     // 눈 바닥
  accent: '#FF9A3C',   // 강조 귤색
  ink: '#283655',      // 글자·테두리 남색
  snowFar: '#E6EEF5',  // 광장 바깥 눈밭
  ice: '#A8DDF5',      // 얼음 시계탑
  iceRoof: '#5FA8D8',  // 시계탑 지붕
  treeLeaf: '#3E7D63', // 나뭇잎
  treeTrunk: '#7A5638',// 나무 기둥
  fence: '#B98A5E',    // 울타리
  wood: '#E2B77E',     // 팻말 판
  eye: '#1E2433',      // 동글이 눈
};

// 모둠 4개. id는 나중에 친구들과 데이터를 주고받을 때 쓰는 이름이에요.
export const TEAMS = {
  strawberry: { name: '딸기', color: '#F2545B' },
  sea:        { name: '바다', color: '#3D8BFD' },
  lemon:      { name: '레몬', color: '#FFC93C' },
  sprout:     { name: '새싹', color: '#5CC98A' },
};

export const DEFAULTS = {
  team: 'strawberry',     // 처음 모둠(목도리 색)
  hatColor: COLORS.accent,// 털모자 색
  hatTop: 'pompom',       // 모자 꼭지 장식: 처음엔 방울
};

export const WORLD = {
  radius: 40,            // 광장 반지름(지름 80m)
  fenceRadius: 36.5,     // 울타리 둘레
  walkRadius: 35.6,      // 동글이가 갈 수 있는 끝
  treeCount: 40,         // 가장자리 나무 수
  treeRingMin: 37.6,
  treeRingMax: 39.6,
  tower: { radius: 2, height: 6, blockRadius: 2.4 }, // 얼음 시계탑
  snowflakes: 300,       // 눈송이 수
  snowHeight: 22,        // 눈송이가 생기는 높이
};

// 놀이 구역 4곳. 북쪽(화면 위)은 z가 작은 쪽(-z)이에요.
export const ZONES = [
  { id: 'snowman', name: '눈사람 언덕',   dir: '북쪽', x: 0,   z: -22, r: 9, tint: '#DCEBFA' },
  { id: 'igloo',   name: '이글루 마당',   dir: '동쪽', x: 22,  z: 0,   r: 9, tint: '#D5EFF1' },
  { id: 'target',  name: '눈뭉치 과녁장', dir: '남쪽', x: 0,   z: 22,  r: 9, tint: '#FBE3D2' },
  { id: 'drawing', name: '그림 눈밭',     dir: '서쪽', x: -22, z: 0,   r: 9, tint: '#E9DFF8' },
];

export const PLAYER = {
  speed: 4,          // 걷는 속도(초당 m)
  radius: 0.6,       // 몸 반지름
  turnSpeed: 12,     // 바라보는 방향이 돌아가는 빠르기
  bounceHeight: 0.22,// 걸을 때 통통 튀는 높이
  bounceRate: 9,     // 통통 튀는 빠르기
};

export const CAMERA = {
  distance: 10,  // 동글이와 카메라 거리(m)
  angle: 45,     // 내려다보는 각도(도)
  follow: 6,     // 따라가는 부드러움(클수록 빨리 따라감)
  fov: 50,
};

export const INPUT = {
  joystickRadius: 60, // 가상 조이스틱 반지름(px)
  deadZone: 0.15,     // 살짝 대도 안 움직이는 범위
};

export const GAME = {
  tickRate: 60,          // 움직임 계산 횟수(초당)
  maxPixelRatio: 1.5,
};

export const MODE_LABEL = {
  solo: '혼자 놀기',
  online: '친구들과 놀기',
};

// 행동 버튼 글자. 다음 단계부터 있는 곳(구역)에 따라 바뀌어요.
export const ACTIONS = {
  explore: { name: '둘러보기', help: '눈 놀이 구역으로 가 봐요' },
};
