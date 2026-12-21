# 우리반 수업 리모컨 (class-remote)

초등 1~6학년 컴퓨터실·교실 수업 도우미예요(한 반 최대 30명).
선생님은 `teacher.html`, 학생은 `index.html`(주소 `…/class-remote/`)을 열어요.
학생 코드 화면 맨 아래 "선생님 화면 열기"로도 선생님 화면에 갈 수 있어요(설치한 앱에서도요).

## 수업에서 쓰는 법

1. **수업 열기**: 선생님 화면을 열면 4자리 수업 코드와 QR이 나와요. QR을 누르면 전자칠판에 크게 보여요.
   둘째 줄 "우리 반 ○명"에서 인원(1~30명)을 골라요.
2. **학생 들어오기**: 학생은 코드 → 번호 → 별명(8자까지)·캐릭터를 골라요. 회색 번호는 이미 누가 쓰는 번호예요.
   같은 브라우저로 다시 열면 자기 자리로 바로 돌아가요.
3. **화면 잠그기** 🔒: 반 전체를 잠가요(1초 안에). 한 명만 잠그려면 학생 카드를 눌러 크게 보기 → "이 학생만 잠그기".
4. **딴 화면 알림**: 학생이 다른 탭·창으로 5초 넘게 가 있으면 카드가 주황색이 되고 알림 기록에 남아요.
   돌아오면 학생에게 "선생님 화면으로 돌아왔어요"가 떠요. 벌점·순위는 없고, 수업을 끝내면 기록이 지워져요.
5. **선생님 화면 보내기**: 내 화면(또는 창)을 골라 학생에게 보내요(1280×720, 초당 10장, 글씨 선명하게).
   학생 쪽이 끊기면 "화질 한 단계 내리기"를 눌러요. 학생은 "크게 보기"로 전체 화면을 볼 수 있어요.
6. **학생 화면 보기**: 학생이 "내 화면 보여 주기"를 누른 경우만 카드에 3초마다 작은 그림이 나와요(선생님에게만, 저장 안 함).
   카드를 누르면 그 학생 화면을 실시간으로 보고, "반 전체에 보여 주기"로 모두에게 보여 줄 수 있어요.
   공유 중인 학생 화면 위에는 늘 "선생님이 내 화면을 보고 있어요" 띠와 "그만 보여 주기" 버튼이 있어요. 태블릿은 이 버튼이 없어요.
7. **파일·링크 보내기**: 파일 한 개 20MB까지, 링크는 https만. 늦게 들어온 학생도 저절로 받아요.
   학생은 "받은 파일"에서 저장하거나 열어요. 선생님 쪽에 "받은 학생 몇/몇"이 보여요.
8. **과제 걷기**: 과제 이름, 파일 종류(그림·PDF·한글 등), 크기 제한을 정해요.
   - 크롬·엣지: 처음 한 번 폴더를 고르면 `날짜_과제명` 폴더에 `05번_별빛_원래이름`으로 바로 저장돼요. 다시 내면 `_2`가 붙어요.
   - 다른 브라우저: 걷기를 끝낼 때 모두 묶은 압축 파일(zip)을 한 번에 내려받아요.
   - 낸 학생 카드는 파란 테두리가 돼요. 선생님 화면이 꺼져 있으면 학생에게 "선생님 화면이 꺼져 있어서 지금은 낼 수 없어요"가 떠요.
9. **쉬운 화면(1~2학년)**: "쉬운 화면"을 켜면 학생 화면 글자가 짧고 크고, 버튼이 커져요.
10. **수업 끝내기**: 방(학생 자리·알림·제출 기록)을 통째로 지우고 새 방을 열어요. 하루 지난 방은 선생님 화면을 열 때 지워져요.

- **연습 모드**: 주소 끝에 `?practice=1` — 가짜 학생 6명(`&fake=30`이면 30명), 같은 브라우저 창끼리만, 서버 안 씀.
- 시험용 주소: `?emu=1`(에뮬레이터), `?device=tablet`(태블릿처럼), `?code=1234`(코드 미리 넣기), `?size=30`(인원),
  `?fakescreen=1`(화면 고르기 대신 시험 그림), `?nortc=1`(직접 연결이 막힌 학교처럼)

## 화면과 파일은 어떻게 가나요 (WebRTC)

화면·파일·과제는 서버에 저장하지 않고 **선생님 기기와 학생 기기가 직접**(WebRTC) 주고받아요. Firebase Storage는 안 써요.
Firebase에는 "누가 몇 번 자리에 있는지"와 연결 신호(잠깐 쓰고 바로 지움)만 들어가요.
그래서 **선생님 화면이 켜져 있어야** 파일 받기·과제 내기가 돼요.

### 연결이 안 될 때

- 선생님 화면 위쪽에 "직접 연결 실패 N명"이 뜨고, 학생 화면에 "직접 연결이 안 돼요. 학교 인터넷에서 막혔을 수 있어요" 띠가 뜨면
  학교 인터넷(방화벽)이 기기끼리 직접 연결을 막은 경우가 많아요.
- 먼저 해 볼 것: 학생 화면 새로고침 → 선생님 화면 새로고침 → 같은 와이파이(같은 네트워크)인지 확인.
- 그래도 안 되면 학교 정보 담당 선생님께 "WebRTC(UDP) 직접 연결이 막혀 있는지" 물어봐 주세요.
  지금은 무료 STUN만 써요. 중계 서버(TURN)는 나중에 붙일 수 있게 `js/rtc.js`의 `ICE` 한 곳에 모아 두었어요.
- 잠금·딴 화면 알림·자리 보기는 Firebase로 가기 때문에 직접 연결이 막혀도 돼요.

## 데이터 (`rooms/{수업코드}/`)

| 칸 | 내용 | 쓰기 | 읽기 |
| --- | --- | --- | --- |
| `meta` | teacherUid, size(인원), createdAt, expiresAt(만든 뒤 하루) | 선생님 | 로그인한 기기 |
| `state` | mode(free/lock/watch), broadcasting, easy, task(열린 과제), teacherOnline, tsid | 선생님 | 들어온 사람 |
| `members` | {학생 uid: "번호"} — 쓰는 번호를 회색으로 보이려고 | 학생 자기 한 줄 | 로그인한 기기 |
| `seats/{번호}` | uid, nick, char, device, online, sharing, away, locked(한 명 잠금), rtc(연결 상태) | 학생 자기 자리(locked 빼고), 선생님 | 들어온 사람 |
| `events` | 알림(들어옴·다른 탭 N초·공유·제출) | 학생 자기 번호로 | 선생님 |
| `files` | 보낸 파일 이름(80자), 링크(https만) — 파일 내용은 WebRTC로 | 선생님 | 들어온 사람 |
| `submissions/{과제id}/{번호}` | 제출 기록(이름·횟수) — 파일 내용은 WebRTC로 | 학생 자기 번호, 열린 과제에만 | 선생님, 자기 것 |
| `signal/{번호}/toTeacher·toStudent` | WebRTC 연결 신호(읽으면 바로 지움) | 자기 칸 | 선생님, 자기 칸 |

## 새 Firebase 프로젝트 만들기 (처음 한 번)

지금은 `class-remote` 프로젝트가 이미 만들어져 `firebase-config.js`에 들어 있어요. 새로 만들어야 할 때만 보세요.
다른 앱(눈꽃마을 class-xmas 등)의 프로젝트는 쓰지 않아요.

1. https://console.firebase.google.com → **프로젝트 추가** → 이름 `class-remote` (애널리틱스는 꺼도 돼요)
2. 왼쪽 **빌드 → Authentication → 시작하기 → 로그인 방법 → 익명** 사용 설정 → 저장
3. **빌드 → Realtime Database → 데이터베이스 만들기** → 위치 **싱가포르(asia-southeast1)** → "잠금 모드로 시작"
4. 프로젝트 설정(톱니바퀴) → **내 앱 → 웹(</>)** 추가 → 나온 `firebaseConfig` 값을
   `class-remote/firebase-config.js`에 그대로 옮겨 적어요(`databaseURL`도 꼭 들어 있어야 해요).
   이 값은 비밀번호가 아니라 공개해도 되는 주소예요. 지키는 일은 보안 규칙이 해요.
5. 아래 "규칙 게시 순서"대로 규칙을 붙여 넣어요.

## 규칙 게시 순서 (Firebase 콘솔, class-remote 프로젝트)

1. Authentication → 로그인 방법 → **익명**이 켜져 있는지 확인
2. Realtime Database → **규칙** 탭 → 있던 내용을 모두 지우고 `class-remote/database.rules.json` 내용을 통째로 붙여 넣기
3. **게시** 누르기 (규칙을 바꿀 때마다 2~3을 다시 해요)

규칙은 `tools/class-remote/make-rules.mjs`에서 만들어요(`npm run rules` → `class-remote/database.rules.json`).
규칙 시험: `tools/class-remote`에서 `npm install`, `npm run test-rules`(Java 필요, 에뮬레이터로 48가지 확인).
Firebase 프로그램은 `vendor/`에 들어 있어요(`npm run vendor`로 다시 복사).

## 앱 설치(PWA)

- `manifest.json`(id `/class-quiz/class-remote/`), `sw.js`(저장소 이름 `class-remote-v숫자`).
  파일을 고치거나 넣고 빼면 `sw.js`의 `FILES`와 `CACHE` 숫자를 고쳐요.
- 아이콘 `icons/`는 `python3 tools/class-remote/make_icons.py class-remote/icons`로 만들어요.
- 인터넷이 끊겨도 화면은 열리지만, 수업은 인터넷(Firebase)이 있어야 돼요.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `js/config.js` | 반 인원·별명 글자 수·파일 크기·과제 종류·연습용 가짜 학생 등 숫자와 글자 한 곳 |
| `js/characters.js` | 캐릭터 8마리(SVG 그림) |
| `firebase-config.js` | Firebase 설정(class-remote 프로젝트) — 이 파일 한 곳에만 |
| `js/fb.js` | Firebase 불러오기·익명 로그인(`?emu=1`이면 에뮬레이터) |
| `js/bus.js` | 연습 모드 통로(BroadcastChannel)와 공통 도구 |
| `js/rtc.js` | WebRTC 공통(STUN 주소, 연결 통로, 파일 조각 보내기, 화면 고르기) |
| `js/teacher-rtc.js` / `js/student-rtc.js` | 선생님·학생 쪽 직접 연결 |
| `js/saver.js`, `js/zip.js` | 과제 저장(폴더에 바로 / 압축 파일로) |
| `js/teacher.js`, `css/teacher.css` | 선생님 화면(그리기·버튼) |
| `js/teacher-practice.js` / `js/teacher-firebase.js` | 선생님: 연습 모드 / 실제 수업 |
| `js/student.js`, `css/student.css` | 학생 화면(그리기·버튼, 딴 화면 알림, 쉬운 화면) |
| `js/student-practice.js` / `js/student-firebase.js` | 학생: 연습 모드 / 실제 수업 |
| `database.rules.json` | 보안 규칙(만드는 곳은 `tools/class-remote/make-rules.mjs`) |
| `vendor/` | Firebase(compat 10.14.1)·QR 프로그램 |
| `css/common.css` | 공통 색 4가지(남색·하늘·노랑·연한 바탕)와 상태 색 |

## 지킬 것

- 학생 실명은 쓰지 않아요. 번호와 별명(예: 별빛, 다람지)만 써요.
- 화면과 파일은 서버에 저장하지 않고 WebRTC로 직접 주고받아요(Firebase Storage 안 씀).
- Firebase는 이 앱 전용 프로젝트(class-remote)만 써요. 다른 앱의 Firebase 설정은 건드리지 않아요.
