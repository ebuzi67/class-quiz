# 우리반 수업 리모컨 (class-remote)

초등 1~6학년 컴퓨터실·교실 수업 도우미예요(한 반 최대 30명).
선생님은 `teacher.html`, 학생은 `index.html`을 열어요.

## 지금 단계: 1단계 (연습 모드)

- 아직 서버(Firebase)에 연결하지 않았어요. 가짜 학생 6명이 접속·끊김·다른 탭·과제 제출 상태를 스스로 바꿔요.
- 같은 브라우저에서 `teacher.html`과 `index.html`을 함께 열면 서로 주고받아요(BroadcastChannel).
  선생님 화면의 "학생 화면 옆에 보기"를 누르면 한 화면에서 함께 볼 수 있어요.
- 선생님 화면 없이 `index.html`만 열면 "혼자 연습" 조종판으로 상태를 바꿔 볼 수 있어요.
- 시험용 주소: `index.html?device=tablet`(태블릿처럼), `index.html?code=1234`(코드 미리 넣기)

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `js/config.js` | 반 인원·별명 글자 수·연습용 가짜 학생 등 숫자와 글자 한 곳 |
| `js/characters.js` | 캐릭터 8마리(SVG 그림) |
| `js/bus.js` | 주고받는 통로(지금은 연습용). 다음 단계에서 Firebase 신호 + WebRTC로 바꿔요 |
| `js/teacher.js`, `css/teacher.css` | 선생님 화면 |
| `js/student.js`, `css/student.css` | 학생 화면 |
| `css/common.css` | 공통 색 4가지(남색·하늘·노랑·연한 바탕)와 상태 색 |

## 지킬 것

- 학생 실명은 쓰지 않아요. 번호와 별명(예: 별빛, 다람지)만 써요.
- 화면과 파일은 서버에 저장하지 않고 WebRTC로 직접 주고받아요(Firebase Storage 안 씀).
- Firebase는 이 앱 전용 프로젝트(class-remote)만 써요. 다른 앱의 Firebase 설정은 건드리지 않아요.
- 전체 메뉴 카드·PWA 설치 파일은 공개 단계(9단계)에서 넣어요.
