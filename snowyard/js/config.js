// 펑펑 눈마당 — 숫자와 색은 모두 여기 한 곳에서 바꿔요.

export const COLORS = {
  sky: '#CFE6F7',      // 하늘(위쪽)
  skyGlow: '#F6CFD3',  // 해 질 녘 분홍빛(지평선 쪽)
  fog: '#E4E1EC',      // 먼 곳이 하늘에 녹아드는 색
  xmasGreen: '#2F7D5B',// 크리스마스 초록(트리·장식 줄)
  xmasRed: '#D94B4B',  // 크리스마스 빨강(리본·구슬·버튼)
  gold: '#F2C14E',     // 금색(별·구슬·전구)
  cream: '#FBF6EC',    // 카드 바탕(눈꽃마을과 같은 크림색)
  snow: '#F7FAFC',     // 눈(나무·울타리 위 소복한 눈)
  ground: '#E4ECF4',   // 광장 바닥 눈(옅은 하늘빛 회색, 동글이와 구분되게)
  sparkle: '#FFFFFF',  // 바닥 반짝이 점
  body: '#FFFDF6',     // 동글이 몸·눈덩이(바닥보다 밝은 크림빛 흰색)
  outline: '#283655',  // 동글이·눈덩이 테두리
  shadowOpacity: 0.22, // 발밑 동그란 그림자 진하기
  accent: '#FF9A3C',   // 강조 귤색
  ink: '#283655',      // 글자·테두리 남색
  snowFar: '#D8E2EC',  // 광장 바깥 눈밭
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

// 글꼴: 제목·버튼·팻말·이름표는 둥근 주아체, 작은 안내는 읽기 쉬운 고운돋움(fonts/ 폴더).
// 못 불러오면 기기 기본 글꼴로 보여요.
export const FONTS = {
  round: '"Jua", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
  body: '"Gowun Dodum", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
};

// 가운데 크리스마스트리(시계탑 자리, 부딪히는 크기는 WORLD.tower 그대로)
export const XMAS_TREE = {
  height: 4.6,         // 트리 높이(m, 별 빼고)
  baseRadius: 2.3,     // 맨 아래 가지 반지름
  lights: 48,          // 반짝이 전구 수
  lightColors: ['#FF5A5A', '#F2C14E', '#7FD3FF', '#FFFFFF', '#7CE0A3'],
  twinkle: 2.2,        // 반짝이는 빠르기
  gifts: 5,            // 발밑 선물 상자 수
};

// 트리 남쪽 사탕 지팡이 이정표(네 구역 방향)
export const SIGNPOST = { x: 2.9, z: 3.2 };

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
  tower: { radius: 2, height: 6, blockRadius: 2.4 }, // 가운데 크리스마스트리가 서 있는 자리(못 지나가요)
  snowflakes: 300,       // 눈송이 수
  snowHeight: 22,        // 눈송이가 생기는 높이
};

// 놀이 구역 4곳. 북쪽(화면 위)은 z가 작은 쪽(-z)이에요.
// sign: 팻말 자리(구역 가운데에서 얼마나 떨어졌는지). 없으면 구역 북쪽 끝.
export const ZONES = [
  { id: 'snowman', name: '눈사람 언덕',   dir: '북쪽', x: 0,   z: -22, r: 9, tint: '#C9DEF7' },
  { id: 'igloo',   name: '이글루 마당',   dir: '동쪽', x: 22,  z: 0,   r: 9, tint: '#C4EAE6' },
  { id: 'target',  name: '눈뭉치 과녁장', dir: '남쪽', x: 0,   z: 22,  r: 9, tint: '#F9D6BC', sign: { x: -7, z: -3 } },
  { id: 'drawing', name: '그림 눈밭',     dir: '서쪽', x: -22, z: 0,   r: 9, tint: '#DCCFF5' },
];

export const PLAYER = {
  speed: 4,          // 걷는 속도(초당 m)
  radius: 0.6,       // 몸 반지름
  turnSpeed: 12,     // 바라보는 방향이 돌아가는 빠르기
  bounceHeight: 0.22,// 걸을 때 통통 튀는 높이
  bounceRate: 9,     // 통통 튀는 빠르기
};

export const CAMERA = {
  distance: 8,   // 동글이와 카메라 거리(m)
  angle: 37,     // 동글이를 내려다보는 각도(도). 낮을수록 옆에서 보는 느낌
  lookAhead: 2,  // 동글이보다 이만큼 앞(북쪽)을 바라봐요(m). 앞이 넓게 보이고 하늘이 살짝 보여요
  lookHeight: 1, // 바라보는 높이(m)
  follow: 6,     // 따라가는 부드러움(클수록 빨리 따라감)
  fov: 55,
};

export const INPUT = {
  joystickRadius: 60, // 가상 조이스틱 반지름(px)
  deadZone: 0.15,     // 살짝 대도 안 움직이는 범위
};

export const GAME = {
  tickRate: 60,          // 움직임 계산 횟수(초당)
  maxPixelRatio: 1.5,
  slowFps: 40,          // 놀이 화면이 3초 동안 1초에 이만큼보다 적게 그려지면 '가볍게 보기'를 켜요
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
  brickMake:  { icon: 'brick',   name: '벽돌 만들기',  help: '1초 꾹 눌러요' },
  brickPlace: { icon: 'igloo',   name: '벽돌 쌓기',    help: '흐린 자리에 붙어요' },
  brickGo:    { icon: 'igloo',   name: '벽돌 쌓기',    help: '내 모둠 터로 가요' },
  iglooDone:  { icon: 'igloo',   name: '이글루 완성!', help: '불이 켜졌어요' },
  throw:      { icon: 'throw',   name: '던지기',       help: '남은 눈뭉치 {n}' },
  drawOn:     { icon: 'pencil',  name: '그리기 켜기',  help: '걸으면 선이 생겨요' },
  drawOff:    { icon: 'pencil',  name: '그리기 끄기',  help: '누르면 멈춰요' },
  drawRest:   { icon: 'pencil',  name: '그리기 쉬는 중', help: '선생님이 잠깐 껐어요' },
  eraseOn:    { icon: 'eraser',  name: '지우개 켜기',  help: '걸으면 내 선이 지워져요' },
  eraseOff:   { icon: 'eraser',  name: '지우개 끄기',  help: '누르면 멈춰요' },
  // 광장 눈사람 만들기·꾸미기({item}은 소품 이름으로 바뀌어요)
  merge:      { icon: 'snowman', name: '눈사람 합체!',   help: '손을 떼면 위로 퐁' },
  figureStack:{ icon: 'snowman', name: '눈사람에 올리기', help: '손을 떼면 올라가요' },
  pick:       { icon: 'star',    name: '소품 줍기',      help: '{item}' },
  bagFull:    { icon: 'bag',     name: '가방이 가득',    help: '눈사람을 꾸며 봐요' },
  decorate:   { icon: 'star',    name: '눈사람 꾸미기',  help: '{item}' },
};

// 작은 버튼(행동 버튼 오른쪽, 키보드 B): 그림 눈밭에서는 선 굵기, 눈사람 옆에서는 맨 위 꺼내기
export const POP = {
  reach: 1.4,          // 눈사람(받침) 가장자리에서 이만큼 안이면 꺼낼 수 있어요(m)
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
  togetherBoost: 1.6,   // 친구들과: 큰 눈덩이를 함께 밀면 속도 × 1.6
  togetherRange: 1.5,   // 눈덩이 가장자리에서 이만큼(m) 안에 있는 친구가 같은 쪽으로 걸으면 '함께 밀기'
  grabReach: 0.7,       // 눈덩이 겉에서 이만큼 안이면 이어서 굴리기(m)
  gap: 0.05,            // 동글이와 눈덩이 사이 틈(m)
  rollOffTime: 0.7,     // 눈사람에서 굴러 내려오는 시간(초)
  maxBalls: 30,         // 광장에 남는 눈덩이 수(넘으면 오래된 것부터 녹아요)
  noSnowZones: ['igloo', 'target', 'drawing'], // 여기서는 행동 버튼이 다른 일을 해서 눈덩이를 안 굴려요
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
  stackRange: 2,          // 받침 중심에서 이만큼 안에서 손을 떼면 올라가요(m)
  maxBalls: 12,           // 눈사람 한 개에 올릴 수 있는 공 수
  hintRange: 4,           // 들고 있는 눈덩이가 이만큼 가까우면 받침 테두리가 초록/빨강으로 빛나요(m)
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

// 이글루 마당(동쪽): 모둠 터 4개
export const IGLOO = {
  plotRadius: 2,          // 터 반지름(지름 4m)
  nearRange: 1.5,         // 터 가장자리에서 이만큼 안이면 벽돌을 붙여요(m)
  makeTime: 1,            // 벽돌 하나 만드는 시간(초, 꾹 누르기)
  carryMax: 3,            // 한 번에 들 수 있는 벽돌
  soloPerPlace: 2,        // 혼자 놀 때는 벽돌 하나를 붙이면 이만큼 붙어요(친구들과는 1)
  layers: [12, 10, 8, 6, 4], // 층마다 벽돌 수(모두 40개)
  domeRadius: 1.8,        // 다 지은 이글루 반지름(m)
  windowLayer: 2,         // 창문이 있는 층(0부터 셈: 2 = 3층)
  plots: {
    strawberry: { x: 17.5, z: -2.5 },
    sea:        { x: 26.5, z: -2.5 },
    lemon:      { x: 17.5, z: 5 },
    sprout:     { x: 26.5, z: 5 },
  },
};

// 광장 눈사람: 놀이 구역 밖 빈 광장 어디서나, 놓인 눈덩이 옆에 더 작은 눈덩이를 밀고 가서 손을 떼면 합체!
export const FIGURE = {
  mergeGap: 0.6,       // 두 눈덩이 가장자리 사이가 이만큼 안이면 합체(m)
  maxBalls: 3,         // 한 눈사람에 공 3개까지
  max: 20,             // 광장 눈사람 수(넘으면 더 못 만들어요)
  decoReach: 1.3,      // 눈사람 가장자리에서 이만큼 안이면 꾸밀 수 있어요(m)
};

// 눈사람 꾸미기 소품. slot: 눈사람의 어느 자리에 붙는지(같은 자리는 하나만, 바꾸면 전 것은 내 가방으로)
export const DECO = {
  carrot:  { name: '당근 코',     slot: 'nose' },
  arms:    { name: '나뭇가지 팔', slot: 'arms' },
  scarf:   { name: '목도리',      slot: 'neck' },
  knit:    { name: '털모자',      slot: 'hat' },
  can:     { name: '깡통 모자',   slot: 'hat' },
  buttons: { name: '단추',        slot: 'buttons' },
};
export const DECO_SLOTS = ['nose', 'arms', 'neck', 'hat', 'buttons'];

// 광장 곳곳의 소품 자리 16곳(놀이 구역 사이, 트리 가까이 8곳 + 울타리 가까이 8곳)
export const ITEMS = {
  reach: 1.3,          // 이만큼 안이면 주워요(m)
  respawn: 20,         // 주운 뒤 다시 생길 때까지(초)
  spots: [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].flatMap((deg, i) => [12, 30].map((dist, k) => ({
    x: Math.round(Math.cos(deg * Math.PI / 180) * dist * 10) / 10,
    z: Math.round(Math.sin(deg * Math.PI / 180) * dist * 10) / 10,
    kind: Object.keys(DECO)[(i * 2 + k) % Object.keys(DECO).length],
  }))),
};

// 가방: 소품과 꺼낸 눈덩이를 넣어 둬요(나만 보여요, 다음 판이 되면 비워요)
export const BAG = {
  maxItems: 6,
  maxBalls: 2,
};

// 눈뭉치 과녁장(남쪽)
export const THROW = {
  speed: 14,           // 던지는 빠르기(초당 m)
  upAngle: 30,         // 위로 던지는 각도(도)
  gravity: 9.8,        // 중력(초당 m/s)
  handHeight: 1.2,     // 손 높이(m)
  maxAmmo: 5,          // 최대 눈뭉치
  reload: 2,           // 하나 다시 생기는 시간(초)
  ballRadius: 0.14,
  friendHit: false,    // 친구 맞히기: false면 친구 몸을 그냥 통과
  snowHatTime: 3,      // 맞은 친구 머리 위 눈 모자(초)
  wall: { z: 14.5, x: 0, width: 8, height: 3 },   // 나무 벽(구역 북쪽, 남쪽을 바라봄)
  targets: [           // 둥근 과녁 6개(벽 위 x, 높이 y)
    { x: -2.6, y: 1.1 }, { x: 0, y: 1.1 }, { x: 2.6, y: 1.1 },
    { x: -2.6, y: 2.3 }, { x: 0, y: 2.3 }, { x: 2.6, y: 2.3 },
  ],
  targetRadius: 0.55,  // 과녁 반지름(바깥 = 1점)
  bullRadius: 0.22,    // 가운데 반지름(3점)
  targetPoints: { bull: 3, outer: 1 },
  bells: [{ x: -5.2, y: 3.5 }, { x: 5.2, y: 3.5 }], // 흔들리는 종 2개(5점)
  bellRadius: 0.4,
  bellPoints: 5,
};

// 그림 눈밭(서쪽)
export const DRAW = {
  widths: { thin: 0.25, thick: 0.6 }, // 가는 선·굵은 선 너비(m)
  step: 0.1,            // 이만큼 걸을 때마다 점 하나(m)
  maxPoints: 200,       // 선 하나 최대 점 수(넘으면 새 선으로 이어져요)
  maxLinesPerPlayer: 30,// 한 사람 최대 선 수(넘으면 오래된 것부터 지워요)
  keepTime: 180,        // 이만큼 지나면(초)
  fadeTime: 60,         // 이 시간 동안 서서히 사라져요(초)
  color: '#283655',
  opacity: 0.55,
  eraserRadius: 0.7,    // 지우개: 동글이 가운데에서 이만큼(m) 안의 내 선이 지워져요
};

// 동글이 꾸미기
export const LOOK = {
  hatColors: ['#FF9A3C', '#F2545B', '#3D8BFD', '#FFC93C', '#5CC98A', '#9B6BDF', '#FF7EB6', '#283655'],
  hatTops: [
    { id: 'pompom', name: '방울' },
    { id: 'star', name: '별' },
    { id: 'leaf', name: '나뭇잎' },
    { id: 'flake', name: '눈꽃' },
  ],
};

// 기기에 저장(다음에 켜면 동글이 고르기를 건너뛰어요)
export const STORAGE_KEY = 'snowyard-v1';

// 혼자 놀기
export const SOLO = {
  challengeTime: 300, // 5분 도전(초)
};

// 칭찬 배지(결과 화면)
export const BADGES = [
  { id: 'snowman', name: '가장 큰 눈사람', icon: 'snowman', check: (r) => r.snowman >= 200 }, // 눈사람 200cm 이상
  { id: 'igloo',   name: '이글루 완성',     icon: 'igloo',   check: (r) => r.igloo >= 100 },   // 이글루 100%
  { id: 'target',  name: '명사수',          icon: 'throw',   check: (r) => r.target >= 15 },   // 과녁 15점 이상
];
export const DEFAULT_BADGE = { id: 'explorer', name: '눈마당 탐험가', icon: 'snowflake' };
// 친구들과 놀기: 판이 끝나면 모둠끼리 견줘서 주는 배지(같으면 같이 받아요). 못 받은 모둠은 DEFAULT_BADGE.
export const TEAM_BADGES = [
  { id: 'snowman', name: '가장 큰 눈사람',       icon: 'snowman' }, // 눈사람 키 1등
  { id: 'igloo',   name: '가장 먼저 이글루 완성', icon: 'igloo' },   // 이글루 100%를 가장 먼저
  { id: 'target',  name: '명사수',              icon: 'throw' },   // 과녁 점수 1등
  { id: 'coop',    name: '협동왕',              icon: 'friends' }, // 큰 눈덩이를 함께 민 시간 1등
];

// 감정 버튼(키보드 1~4). 머리 위 그림 말풍선 2초
export const EMOTES = [
  { id: 'wave', name: '손 흔들기' },
  { id: 'smile', name: '웃음' },
  { id: 'thumb', name: '엄지' },
  { id: 'flake', name: '눈송이' },
];
export const EMOTE_TIME = 2;

// ================= 친구들과 놀기(Firebase) =================
// 눈꽃마을(xmas)의 class-xmas 프로젝트를 같이 써요. 값은 xmas/firebase-config.js에서 옮겨 왔어요.
// (비밀번호가 아니라 주소 같은 값이라 공개돼도 괜찮아요. 데이터는 보안 규칙이 지켜요.)
export const FIREBASE = {
  apiKey: 'AIzaSyAFtFA25FFmrcNniJX5P_BO6oUjYSz4mTQ',
  authDomain: 'class-xmas.firebaseapp.com',
  databaseURL: 'https://class-xmas-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'class-xmas',
  appId: '1:634512778654:web:45b310b66b0968a97ee28f',
};

export const ONLINE = {
  sdk: 'https://www.gstatic.com/firebasejs/10.14.1', // Firebase 도구(버전 고정)
  root: 'snowyard/rooms',  // 눈마당 데이터는 여기 아래만 써요(눈꽃마을 classes는 건드리지 않아요)
  maxPlayers: 30,          // 한 방 최대 인원
  sendPerSec: 5,           // 내 위치는 움직일 때만, 초당 최대 5번
  connectTimeout: 8000,    // 8초 안에 연결이 안 되면 혼자 놀기를 권해요
  roomMaxAge: 3 * 60 * 60 * 1000, // 3시간 지난 방은 정리해요
  smooth: 10,              // 친구 위치를 부드럽게 따라가는 빠르기
  defaultSettings: { friendHit: false, draw: true, duration: 600 },
};
