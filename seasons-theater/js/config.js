// 우리반 사계절 극장 — 색·글자·숫자 모음
// 여기 한 곳만 고치면 앱 전체 모양이 바뀌어요.

// 늘 쓰는 색 3가지
export const COLORS = {
  navy: '#26344F',  // 극장 남색: 배경·글자
  cream: '#FFF8EE', // 크림 흰색: 카드·스크린 테두리
  gold: '#F2C14E',  // 조명 금색: 조명·상 이름
};

// 계절 4가지 (계절 색은 한 번에 하나만 보여요)
// effect: 날리는 효과 종류 (petal 꽃잎, firefly 반딧불, leaf 낙엽, snow 눈)
export const SEASONS = [
  { name: '봄',   id: 'spring', color: '#F4A7B9', effect: 'petal',   line: '새 교실, 새 친구를 만난 계절' },
  { name: '여름', id: 'summer', color: '#4FB3D9', effect: 'firefly', line: '물놀이와 소나기가 반짝이던 계절' },
  { name: '가을', id: 'autumn', color: '#E58A4E', effect: 'leaf',    line: '운동회와 단풍이 물든 계절' },
  { name: '겨울', id: 'winter', color: '#9CC3E6', effect: 'snow',    line: '눈 내리는 마지막 날들의 계절' },
];
export const START_SEASON = '봄';

// 글꼴
export const FONTS = {
  title: { family: 'Jua', url: 'https://fonts.googleapis.com/css2?family=Jua&display=swap' },
  body: {
    family: 'Pretendard Variable',
    url: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
  },
};

// 숫자
export const SIZES = {
  radius: 20,       // 카드 모서리 (px)
  touch: 56,        // 버튼 최소 크기 (px)
  seasonFadeMs: 1000, // 계절이 바뀌는 시간 (1초)
};

// 날리는 효과
export const EFFECTS = {
  count: 60,        // 한 화면에 날리는 개수
  maxPixelRatio: 2, // 선명도 한계 (가볍게 하려고)
  storageKey: 'seasons-theater.effects', // 효과 켜기/끄기만 기억해요
};

// 화면 6개 (id가 주소 끝 #이름이 돼요)
export const SCREENS = [
  { id: 'entrance',  num: 1, title: '극장 입구', desc: '우리반 사계절 극장에 오신 것을 환영해요.' },
  { id: 'scenes',    num: 2, title: '장면 담기', desc: '봄·여름·가을·겨울, 계절마다 사진과 짧은 영상을 담는 곳이에요.' },
  { id: 'stars',     num: 3, title: '별 이름표', desc: '친구마다 상 이름과 칭찬 한 줄을 적어 별 이름표를 만들어요.' },
  { id: 'ready',     num: 4, title: '상영 준비', desc: '상영 순서와 빠르기, 음악을 정하는 곳이에요.' },
  { id: 'screening', num: 5, title: '상영관',   desc: '전자칠판에서 우리반 영화를 함께 봐요.' },
  { id: 'archive',   num: 6, title: '보관함',   desc: '저장해 둔 극장 설정 파일을 모아 두는 곳이에요.' },
];

// 화면에 나오는 글자
export const TEXT = {
  appName: '우리반 사계절 극장',
  brand: '사계절 극장',
  tagline: '1년 동안 모은 우리반 이야기를 함께 보는 작은 동네 극장',
  menuLabel: '극장 안내',
  actions: {
    newTheater: '새 극장 열기',
    continue: '이어서 하기',
    openFolder: '사진 폴더 열기',
    loadSettings: '설정 파일 불러오기',
  },
  roomsLabel: '극장 안 둘러보기',
  seasonLabel: '계절 미리 보기',
  fxOff: '효과 끄기',
  fxOn: '효과 켜기',
  soon: {
    continue: '이어서 하기는 2단계에서 열려요.',
    openFolder: '사진 폴더 열기는 2단계에서 만들어요. 사진은 선생님 폴더에 그대로 있어요.',
    loadSettings: '설정 파일 불러오기는 2단계에서 만들어요.',
  },
  empty: '2단계에서 채워져요',
  backHome: '입구로',
};
