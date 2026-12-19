// ─────────────────────────────────────────────
// 다이얼에 놓을 앱 목록: 여기만 고치면 돼요.
// short: 다이얼 아이콘 아래 짧은 이름, subject: 교과, desc: 한 줄 설명
// 앱을 넣거나 빼면 sw.js의 FILES(아이콘)와 CACHE 숫자도 고쳐요.
// ─────────────────────────────────────────────
const APPS = [
  { name: "유럽 탐방",           short: "유럽 탐방", path: "../europe/",         subject: "사회",      desc: "런던·파리·로마 등 유럽 10개 나라를 걸으며 탐방해요" },
  { name: "체육시간",            short: "체육시간",  path: "../pe/",             subject: "체육",      desc: "카메라가 몸 움직임을 알아보는 교실 몸놀이 5가지" },
  { name: "레이싱퀴즈",          short: "레이싱퀴즈", path: "../quiz-race/",     subject: "전 과목 복습", desc: "카트를 몰고 정답 길로 달리는 우리 반 퀴즈 경주" },
  { name: "꼬마 발명가 마을",     short: "발명가 마을", path: "../village/",      subject: "과학·코딩",  desc: "친구들과 함께 걸어 다니며 코딩과 과학 실험을 하는 마을" },
  { name: "로봇 코비의 탈출 공장", short: "코비 탈출",  path: "../escape-factory/", subject: "코딩·협동",  desc: "짝꿍과 말로 협동해 코딩 퍼즐을 푸는 방탈출 (1~2학년)" },
  { name: "우리 반 눈꽃마을",     short: "눈꽃마을",   path: "../xmas/",          subject: "창체·국어",  desc: "반 친구에게 선물을 포장하고 편지를 써서 보내는 3D 마을" },
  { name: "펑펑 눈마당",          short: "눈마당",    path: "../snowyard/",      subject: "창체·모둠",  desc: "모둠 친구들과 눈사람·이글루를 만드는 3D 겨울 놀이터" },
  { name: "몽글몽글 섬",          short: "몽글몽글 섬", path: "../island/",       subject: "미술·생활",  desc: "낚시하고 그림 그리며 섬을 꾸미는 나만의 섬 생활" },
  { name: "별사탕 점프랜드",      short: "점프랜드",   path: "../jumpland/",      subject: "쉬는 시간",  desc: "섬 4곳 12스테이지를 뛰어넘는 레트로 픽셀 점프 게임" },
];
APPS.forEach((a) => { a.icon = a.path + "icons/icon-192.png"; });
