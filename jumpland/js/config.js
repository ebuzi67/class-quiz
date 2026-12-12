/* =========================================================
   config.js : 게임 전체 설정을 한곳에 모아 둔 파일
   숫자를 바꾸면 게임 느낌이 바뀌어요. (예: 점프 높이, 달리기 속도)
   ========================================================= */
var CONFIG = {
  // 게임 화면 안쪽 크기(픽셀). 실제 화면에는 정수 배로 크게 보여요.
  WIDTH: 320,
  HEIGHT: 180,
  TILE: 16, // 타일 한 칸 = 16 x 16 픽셀

  // 쓰는 색. sprites.js 글자 지도의 숫자 1~5가 이 색이에요.
  COLORS: {
    1: '#A8E6E2', // 하늘 민트
    2: '#FFE8A3', // 크림 노랑
    3: '#FF7F6B', // 코랄
    4: '#2B2D5C', // 남색
    5: '#8BD17C'  // 연두 (콩이 몸 색)
  },

  // 1초에 60번 계산해요. 기기가 빠르든 느리든 움직임이 같아요.
  STEPS_PER_SECOND: 60,

  // 콩이 움직임 (도전 모드 기준. 새싹 모드는 아래 MODES에서 줄이거나 늘려요)
  PLAYER: {
    width: 10,         // 부딪힘 상자 너비
    height: 13,        // 부딪힘 상자 높이
    runAccel: 0.30,    // 땅에서 빨라지는 정도
    airAccel: 0.20,    // 공중에서 방향 바꾸는 정도
    maxSpeed: 1.7,     // 가장 빠른 걷기 속도
    groundFriction: 0.25, // 손을 떼면 멈추는 정도(땅)
    airFriction: 0.05,    // 손을 떼면 멈추는 정도(공중)
    gravity: 0.26,     // 중력
    maxFall: 5,        // 가장 빠른 떨어지기 속도
    jumpSpeed: 4.9,    // 점프 힘 (약 3칸 높이)
    jumpCut: 0.45      // 점프 버튼을 일찍 떼면 이만큼만 남겨서 낮게 뛰어요
  },

  COYOTE_TIME: 0.1,  // 발판 끝에서 떨어진 뒤에도 점프되는 시간(초)
  JUMP_BUFFER: 0.1,  // 착지 직전에 누른 점프를 기억하는 시간(초)

  CAMERA_FOLLOW: 0.12,    // 카메라가 따라가는 부드러움 (0~1, 클수록 빠름)
  CAMERA_LOOK_AHEAD: 24,  // 콩이가 보는 방향으로 조금 더 보여 주기(픽셀)

  // ---------- 두 모드의 차이 ----------
  MODES: {
    sprout: {
      name: '새싹 모드',
      grade: '1~3학년',
      speedScale: 0.8,        // 이동 속도: 기본의 80%
      jumpScale: 1.12,        // 점프 힘: 조금 더 높게
      fallCostsHeart: false,  // 구멍에 떨어져도 하트가 줄지 않아요
      enemyHalf: true,        // 적이 절반만 나와요
      bridges: true,          // 글자 지도의 b 칸이 다리가 돼요
      hints: true,            // 화살표와 말풍선 힌트
      birds: false            // 바람 새는 나오지 않아요
    },
    challenge: {
      name: '도전 모드',
      grade: '4~6학년',
      speedScale: 1,
      jumpScale: 1,
      fallCostsHeart: true,
      enemyHalf: false,
      bridges: false,
      hints: false,
      birds: true
    }
  },

  // ---------- 하트와 다쳤을 때 ----------
  HEARTS: 3,             // 시작 하트 수
  HURT_INVINCIBLE: 2,    // 다친 뒤 깜빡이며 무적인 시간(초)
  HURT_KNOCKBACK: 1.6,   // 다쳤을 때 뒤로 살짝 밀리는 힘
  OOPS_TIME: 1.8,        // '다시 해 볼까?' 안내를 보여 주는 시간(초)
  GOAL_TIME: 0.9,        // 무지개 문이 빛난 뒤 결과 화면이 나오기까지(초)
  TITLE_TIME: 2.2,       // 스테이지 이름을 보여 주는 시간(초)

  // ---------- 적과 함정 ----------
  ENEMY: {               // 먼지뭉치
    width: 12,
    height: 10,
    speed: 0.4,          // 왔다 갔다 하는 속도
    stompBounce: 3.4,    // 밟았을 때 콩이가 튀어 오르는 힘
    stompBounceHeld: 4.6 // 점프를 누르고 밟으면 더 높이
  },
  SNAIL: {               // 통통 달팽이
    width: 12,
    height: 10,
    speed: 0.15          // 아주 느리게
  },
  BIRD: {                // 바람 새 (도전 모드만)
    width: 10,
    height: 8,
    range: 22,           // 위아래로 움직이는 폭(픽셀)
    period: 2.6          // 한 번 오르내리는 시간(초)
  },
  ICICLE: {              // 고드름
    near: 36,            // 콩이가 이만큼(픽셀) 가까이 오면 흔들려요
    shake: 0.6,          // 흔들리는 시간(초)
    gravity: 0.22,
    maxFall: 4.5
  },
  PLATFORM: {            // 움직이는 발판
    speed: 0.5,          // 움직이는 속도
    range: 3             // 움직이는 거리(칸). - 는 오른쪽으로, | 는 위로
  },
  ICE: {                 // 얼음 바닥
    friction: 0.035,     // 손을 떼면 멈추는 정도 (작을수록 더 미끄러워요)
    accel: 0.14          // 얼음 위에서 빨라지는 정도
  },

  // ---------- 아이템 ----------
  FEATHER_TIME: 10,      // 깃털: 공중에서 한 번 더 점프할 수 있는 시간(초)
  SHIELD_INVINCIBLE: 1,  // 방패가 막아 준 뒤 잠깐 무적인 시간(초)

  // ---------- 소리 ----------
  SOUND_VOLUME: 0.16     // 전체 소리 크기 (0~1). 놀라지 않게 작게
};
