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

// 행동 버튼: 지금 할 일 하나마다 그림(icon)·이름·도움말.
// 새 경우를 더하려면 여기에 한 줄, js/ui.js의 actionHint에 조건 한 줄을 넣어요.
export const ACTIONS = {
  explore: { icon: 'snowflake', name: '둘러보기',        help: '눈 놀이 구역으로 가 봐요' },
  roll:    { icon: 'snowball',  name: '눈 굴리기',        help: '누른 채 걸으면 커져요' },
  pushing: { icon: 'pushing',   name: '눈 굴리는 중',     help: '클수록 무거워요' },
  stack:   { icon: 'snowman',   name: '눈사람에 올리기',  help: '손을 떼면 올라가요' },
};

// 눈덩이
export const SNOWBALL = {
  startRadius: 0.3,     // 처음 생길 때 반지름(m)
  growPerMeter: 0.02,   // 1m 굴릴 때마다 커지는 반지름(m)
  maxRadius: 1.5,       // 가장 큰 반지름(m)
  speedBase: 1.2,       // 속도 계수 = speedBase - 반지름 × speedPerRadius
  speedPerRadius: 0.5,
  speedMin: 0.4,
  speedMax: 1,
  heavyRadius: 0.9,     // 이보다 크면 혼자서는 아주 느려요
  heavyAloneSpeed: 0.4,
  togetherBoost: 1.6,   // (나중에) 친구와 함께 밀면 속도 × 1.6
  grabReach: 0.7,       // 눈덩이 겉에서 이만큼 안이면 이어서 굴리기(m)
  gap: 0.05,            // 동글이와 눈덩이 사이 틈(m)
  rollOffTime: 0.7,     // 눈사람에서 굴러 내려오는 시간(초)
  maxBalls: 30,         // 광장에 남는 눈덩이 수(넘으면 오래된 것부터 녹아요)
  noSnowZones: ['igloo'], // 여기서는 새 눈덩이가 안 생겨요
};

// 반짝이는 '새 눈 자리' 8곳: 위에서 굴리면 두 배로 커져요.
export const FRESH_SNOW = {
  radius: 1.6,      // 자리 반지름(m)
  growBoost: 2,     // 커지는 빠르기 배수
  respawn: 30,      // 지나간 뒤 다시 반짝일 때까지(초)
  spots: [45, 135, 225, 315].flatMap((deg) => [14, 28].map((dist) => ({
    x: Math.round(Math.cos(deg * Math.PI / 180) * dist * 10) / 10,
    z: Math.round(Math.sin(deg * Math.PI / 180) * dist * 10) / 10,
  }))),
};

// 모둠 눈사람: 눈사람 언덕(북쪽)의 나무 받침 4개
export const SNOWMAN = {
  stackRange: 2,     // 받침 중심에서 이만큼 안에서 손을 떼면 올라가요(m)
  baseRadius: 1.2,   // 받침 반지름(m)
  baseHeight: 0.3,   // 받침 높이(m)
  sink: 0.25,        // 위 공이 아래 공에 살짝 박히는 정도(위 공 반지름 비율)
  bases: {
    strawberry: { x: -6.75, z: -20 },
    sea:        { x: -2.25, z: -20 },
    lemon:      { x: 2.25,  z: -20 },
    sprout:     { x: 6.75,  z: -20 },
  },
};
