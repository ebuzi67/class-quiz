/* 우리반 수업 리모컨 — 설정 한 곳
   숫자·글자·연습용 가짜 학생은 여기서만 고쳐요. 학생 실명은 넣지 않아요(별명만). */
window.CR = window.CR || {};
CR.config = {
  classSize: 24,            // 우리 반 인원(최대 30)
  maxClassSize: 30,
  nickMax: 8,               // 별명 글자 수 제한
  fileMaxMB: 20,            // 선생님이 보내는 파일 하나 크기 제한(MB)
  awayLogMinSec: 5,         // 다른 탭에 이만큼(초) 넘게 있으면 알림 기록에 남겨요
  pingEverySec: 2,          // 학생 화면이 "나 여기 있어요"를 보내는 간격
  lostAfterSec: 7,          // 이 시간 동안 소식이 없으면 '끊김'
  channelName: 'class-remote-practice', // 연습 모드: 같은 브라우저 창끼리 주고받는 통로

  // 별명 추천(누르기만 해도 채워져요)
  nickIdeas: ['별빛', '다람지', '솜사탕', '구름빵', '반짝이', '콩나물', '무지개', '도토리', '꿀벌', '초코칩'],

  // 연습 모드 가짜 학생 6명 (번호·별명·캐릭터·기기)
  fakeStudents: [
    { number: 3,  nick: '별빛',   char: 'cat',     device: 'pc' },
    { number: 7,  nick: '다람지', char: 'bear',    device: 'pc' },
    { number: 11, nick: '솜사탕', char: 'rabbit',  device: 'tablet' },
    { number: 15, nick: '구름빵', char: 'penguin', device: 'pc' },
    { number: 19, nick: '반짝이', char: 'chick',   device: 'tablet' },
    { number: 22, nick: '콩나물', char: 'frog',    device: 'pc' }
  ],
  fakeTickSec: [3, 6]       // 가짜 학생이 상태를 바꾸는 간격(초, 이 사이에서 무작위)
};
