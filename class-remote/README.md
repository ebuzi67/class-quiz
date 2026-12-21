# 우리반 수업 리모컨 (class-remote)

초등 1~6학년 컴퓨터실·교실 수업 도우미예요(한 반 최대 30명).
선생님은 `teacher.html`, 학생은 `index.html`을 열어요.

## 지금 단계: 2단계 (Firebase 연결)

- **실제 수업(기본)**: `teacher.html`을 열면 Firebase(전용 프로젝트 class-remote)에 수업 방이 열리고 4자리 코드와 QR이 나와요.
  QR을 누르면 크게 보여요(전자칠판용). 학생은 `index.html`에서 코드 → 번호 → 별명·캐릭터로 들어와요. 모두 익명 로그인이에요.
- 같은 브라우저로 다시 열면 선생님은 하던 수업으로, 학생은 자기 자리로 바로 돌아가요.
- "수업 끝내기"는 방을 통째로 지우고 새 방을 열어요. 교사 화면을 열 때 이 기기에서 만든 방 중 하루 지난 방을 지워요.
  (다른 기기에서 열고 버려진 방은 하루가 지나면 그 코드로 새 수업을 열 수 있고, 그 기기의 교사 화면을 다시 열 때 지워져요)
- 크게 보기 창에서 "이 학생만 잠그기", "자리 비우기"를 할 수 있어요.
- **연습 모드**: 주소 끝에 `?practice=1` — 1단계 그대로(가짜 학생 6명, 같은 브라우저 창끼리 BroadcastChannel, 서버 안 씀).
  교사 화면 오른쪽 위 "연습 모드로" 버튼으로도 바꿀 수 있어요.
- 시험용 주소: `?emu=1`(내 컴퓨터 에뮬레이터), `?device=tablet`(태블릿처럼), `?code=1234`(코드 미리 넣기)

## 데이터 (`rooms/{수업코드}/`)

| 칸 | 내용 | 쓰기 | 읽기 |
| --- | --- | --- | --- |
| `meta` | teacherUid, size(인원), createdAt, expiresAt(만든 뒤 하루) | 선생님 | 로그인한 기기 |
| `state` | mode(free/lock/watch), broadcasting, easy, task(열린 과제) | 선생님 | 들어온 사람 |
| `members` | {학생 uid: "번호"} — 쓰는 번호를 회색으로 보이려고 | 학생 자기 한 줄 | 로그인한 기기 |
| `seats/{번호}` | uid, nick, char, device, online, sharing, away, locked(한 명 잠금) | 학생 자기 자리(locked 빼고), 선생님 | 들어온 사람 |
| `events` | 알림(들어옴·다른 탭 N초·공유·제출) | 학생 자기 번호로 | 선생님 |
| `files` | 보낸 파일 이름(80자), 링크(https만) | 선생님 | 들어온 사람 |
| `submissions/{과제id}/{번호}` | 제출 기록 | 학생 자기 번호, 열린 과제에만 | 선생님, 자기 것 |
| `signal/{번호}/toTeacher·toStudent` | WebRTC 연결 신호(다음 단계) | 자기 칸 | 선생님, 자기 칸 |

보안 규칙은 `tools/class-remote/make-rules.mjs`에서 만들어요(`npm run rules` → `class-remote/database.rules.json`).
규칙 시험: `tools/class-remote`에서 `npm install`, `npm run test-rules`(Java 필요, 에뮬레이터로 44가지 확인).
Firebase 프로그램은 `vendor/`에 들어 있어요(`npm run vendor`로 다시 복사).

## 규칙 게시 순서 (Firebase 콘솔, class-remote 프로젝트)

1. Authentication → 로그인 방법 → **익명** 사용 설정
2. Realtime Database → (아시아 싱가포르 asia-southeast1 데이터베이스) → 규칙 탭
3. `class-remote/database.rules.json` 내용을 통째로 붙여 넣고 **게시**

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `js/config.js` | 반 인원·별명 글자 수·연습용 가짜 학생 등 숫자와 글자 한 곳 |
| `js/characters.js` | 캐릭터 8마리(SVG 그림) |
| `firebase-config.js` | Firebase 설정(class-remote 프로젝트) — 이 파일 한 곳에만 |
| `js/fb.js` | Firebase 불러오기·익명 로그인(`?emu=1`이면 에뮬레이터) |
| `js/bus.js` | 연습 모드 통로(BroadcastChannel)와 공통 도구 |
| `js/teacher.js`, `css/teacher.css` | 선생님 화면(그리기·버튼) |
| `js/teacher-practice.js` / `js/teacher-firebase.js` | 선생님: 연습 모드 / 실제 수업 |
| `js/student.js`, `css/student.css` | 학생 화면(그리기·버튼) |
| `js/student-practice.js` / `js/student-firebase.js` | 학생: 연습 모드 / 실제 수업 |
| `database.rules.json` | 보안 규칙(만드는 곳은 `tools/class-remote/make-rules.mjs`) |
| `vendor/` | Firebase(compat 10.14.1)·QR 프로그램 |
| `css/common.css` | 공통 색 4가지(남색·하늘·노랑·연한 바탕)와 상태 색 |

## 지킬 것

- 학생 실명은 쓰지 않아요. 번호와 별명(예: 별빛, 다람지)만 써요.
- 화면과 파일은 서버에 저장하지 않고 WebRTC로 직접 주고받아요(Firebase Storage 안 씀).
- Firebase는 이 앱 전용 프로젝트(class-remote)만 써요. 다른 앱의 Firebase 설정은 건드리지 않아요.
- 전체 메뉴 카드·PWA 설치 파일은 공개 단계(9단계)에서 넣어요.
