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
  cinemaFactor: 0.4, // 상영 중에는 개수를 40%로
  cinemaAlpha: 0.55, // 상영 중에는 옅게
};

// 화면 6개 (id가 주소 끝 #이름이 돼요)
export const SCREENS = [
  { id: 'entrance',  num: 1, title: '극장 입구', desc: '우리반 사계절 극장에 오신 것을 환영해요.' },
  { id: 'scenes',    num: 2, title: '장면 담기', desc: '봄·여름·가을·겨울, 계절마다 사진과 짧은 영상을 담는 곳이에요.' },
  { id: 'stars',     num: 3, title: '별 이름표', desc: '친구마다 상 이름과 칭찬 한 줄을 적어 별 이름표를 만들어요.' },
  { id: 'ready',     num: 4, title: '상영 준비', desc: '상영 순서와 빠르기, 음악을 정하는 곳이에요.' },
  { id: 'screening', num: 5, title: '상영관',   desc: '전자칠판에서 우리반 영화를 함께 봐요.' },
  { id: 'archive',   num: 6, title: '보관함',   desc: '설정 파일을 내보내고 불러오고, 이 기기의 극장을 정리해요.' },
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
  exportAdvice: '설정 파일에는 사진이 없어요. 사진 폴더와 함께 USB나 내 드라이브에 보관하세요. 사진 폴더는 학교 공용 폴더나 단톡방에 올리지 마세요.',
  noTheater: '아직 만든 극장이 없어요. ‘새 극장 열기’를 눌러 주세요.',
  backHome: '입구로',
};

// 사진 폴더에서 쓰는 파일
export const MEDIA = {
  photo: ['jpg', 'jpeg', 'png'],
  video: ['mp4', 'mov'],
  music: ['mp3', 'm4a'],
  ignore: ['.ds_store', 'thumbs.db', 'desktop.ini'], // 컴퓨터가 몰래 만드는 파일은 조용히 넘어가요
  maxDepth: 5,          // 폴더 안의 폴더를 몇 겹까지 볼지
  videoAdviceSec: 60,   // 영상은 1분 이하 권장
  thumbWidth: 320,      // 미리보기 크기 (메모리에서만 만들어요)
  reasons: {
    heic: '아이폰 HEIC 사진이라 이 브라우저에서 못 열어요. JPG로 바꿔서 넣어 주세요.',
    heif: '아이폰 HEIF 사진이라 이 브라우저에서 못 열어요. JPG로 바꿔서 넣어 주세요.',
    gif: '움직이는 GIF 그림은 아직 쓸 수 없어요. 짧은 MP4 영상으로 바꿔 주세요.',
    webp: 'WEBP 그림은 아직 쓸 수 없어요. JPG나 PNG로 바꿔 주세요.',
    bmp: 'BMP 그림은 아직 쓸 수 없어요. JPG나 PNG로 바꿔 주세요.',
    avi: '이 영상 형식은 열 수 없어요. MP4로 바꿔 주세요.',
    wmv: '이 영상 형식은 열 수 없어요. MP4로 바꿔 주세요.',
    mkv: '이 영상 형식은 열 수 없어요. MP4로 바꿔 주세요.',
    wav: '이 음악 형식은 쓰지 않아요. MP3로 바꿔 주세요.',
    other: '사진·영상·음악 파일이 아니라서 쓰지 않아요.',
  },
};

// 폴더 이름이 '3월', '03'처럼 달이면 이 계절 칸으로 가요
export const MONTH_SEASON = { 1: '겨울', 2: '겨울', 3: '봄', 4: '봄', 5: '봄', 6: '여름', 7: '여름', 8: '여름', 9: '가을', 10: '가을', 11: '가을', 12: '겨울' };

// 글자 수·개수 한계
export const LIMITS = {
  caption: 30,  // 장면 자막
  className: 20,
  friends: 35,  // 친구 수
  nick: 12,     // 별명
  award: 20,    // 상 이름
  praise: 40,   // 칭찬 한 줄
  letter: 300,  // 선생님 편지
  place: 30,    // 초대장 장소
};

// 동글이 캐릭터: 몸 색은 네 계절 색과 크림·금색 안에서
export const DONGLE = {
  bodies: [
    { name: '벚꽃 분홍', color: '#F4A7B9' },
    { name: '바다 하늘', color: '#4FB3D9' },
    { name: '단풍 주황', color: '#E58A4E' },
    { name: '눈꽃 파랑', color: '#9CC3E6' },
    { name: '크림', color: '#FFF8EE' },
    { name: '금빛', color: '#F2C14E' },
  ],
  hats: ['꽃핀', '밀짚모자', '베레모', '털모자', '왕관', '없음'],
  props: ['리본', '목도리', '선글라스', '나뭇잎', '별', '없음'],
};

// 상 이름 예시 30개 (직접 써도 돼요)
export const AWARDS = [
  '웃음 발전소상', '친절 햇살상', '끝까지 해내상', '반짝 아이디어상', '든든 도우미상',
  '인사 왕상', '꼼꼼 박사상', '용기 백배상', '배려 천사상', '책벌레상',
  '노래 꾀꼬리상', '그림 마법사상', '운동장 번개상', '정리 정돈상', '질문 탐험가상',
  '긍정 에너지상', '나눔 부자상', '경청 귀요미상', '약속 지킴이상', '아침 일찍상',
  '유머 대장상', '성장 쑥쑥상', '팀워크 별상', '말씀 고운상', '도전 무한상',
  '침착 거북이상', '호기심 왕상', '깨끗 지킴이상', '응원 단장상', '우리반 햇님상',
];

// 상영 순서 (상영 준비에서 켜고 끄기)
export const PROGRAM = [
  { key: 'countdown', label: '개막 카운트다운' },
  { key: 'seasons', label: '계절별 장면' },
  { key: 'laughs', label: '웃음 장면 모음' },
  { key: 'awards', label: '별 이름표 시상식' },
  { key: 'letter', label: '선생님 편지' },
  { key: 'credits', label: '엔딩 크레딧' },
];

// 상영 시간 (초)
export const TIMING = {
  sceneChoices: [4, 6, 8], // 한 장면 시간 고르기
  countdown: 10,           // 개막 카운트다운
  opening: 6,              // 제목이 나오는 시간
  seasonTitle: 4,          // 계절 제목 카드
  laugh: 3,                // 웃음 장면 한 장
  laughVideoMax: 10,       // 웃음 장면 모음에서 영상은 앞부분만
  award: 8,                // 시상식 한 명당
  letterLine: 3.5,         // 편지 한 줄
  creditsBase: 20,         // 엔딩 크레딧 기본
  creditsPerFriend: 1.5,   // 친구 한 명당 늘어나는 크레딧 시간
  unknownVideo: 30,        // 길이를 아직 모르는 영상
};

export const MUSIC = {
  max: 3,
  fadeSec: 2,        // 곡이 바뀔 때 부드럽게
  volume: 0.7,
  duckVolume: 0.15,  // 영상이 나올 때 배경음악은 작게
  copyright: '공유마당처럼 저작권 걱정 없는 음악을 써 주세요.',
};
