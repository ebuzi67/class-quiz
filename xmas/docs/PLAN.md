# 우리 반 눈꽃마을 — 구현 계획 (마일스톤 1)

## 확정된 결정 (선생님 확인)
- 선생님 PIN: 학급을 만들 때 4~6자리로 정하고, 다른 기기(전자칠판)는 PIN을 넣어 선생님 화면을 열어요.
- 연습 모드: 넣어요(Firebase 없이 한 기기에서).
- 글꼴: 학교망에서 외부 CDN이 막힐 수 있어서 **글꼴 파일을 저장소에 직접** 넣어요(필요한 글자만 서브셋). 외부 CDN을 쓰지 않아요.
- 선생님(PIN 인증 기기)은 **선물 열기 전에도 모든 편지를 읽고 숨길 수 있어요.** 보안 규칙에 넣어요.
- 배포: 마지막 단계에서 main에 합쳐 `ebuzi67.github.io/class-quiz/xmas/`로 열려요.

레퍼런스: `xmas/docs/ref/ref1~ref6`. 원본 사이트의 이름·로고·문구는 쓰지 않아요.

## 1. 레퍼런스에서 가져올 것

| 장면 | 재현할 점 |
|---|---|
| ref1 입장 | 북쪽을 비스듬히 내려다보는 카메라(약 50°), 둥근 광장을 눈덩이가 두르고 있음, 서쪽에 통나무 가게 3채, 가운데 트리, 동쪽에 얼음 연못·벤치·가로등. 위쪽 가운데 작은 영문 라벨 + 명조 타이틀, 아래쪽 가운데 크림색 카드 |
| ref2 광장 | 남쪽 입구의 초록 아치와 빨간 간판, 종 틀, 빨간 우체통, 산타 모자 포토존 표지판. HUD: 왼쪽 위 아이콘·도장 알약·"우리 반 · n명" 칩, 오른쪽 위 ☰, 왼쪽 아래 🗺, 오른쪽 아래 😊, 아래 가운데 알약 버튼 |
| ref3 가게 | 가게 탭은 알약 3개(선택한 탭은 검정), 3×3 카드, "오늘의 추천" 배지, 고른 선물 설명 줄, 점선 바구니, 비활성 분홍 CTA, "닫기" 글자 버튼 |
| ref4 포장 | 위에서 본 방(줄무늬 벽지, 가랜드, 둥근 창, 편지 분류함, 카운터의 산타 우체부, 벽난로, 작은 트리, 나가는 문). 3칸 진행바, 상자 미리보기, 포장지 스와치 2줄, 리본 동그라미 6개 |
| ref5 편지 | 편지지 가로 스크롤, 글씨체 알약, 봉인 스티커 동그라미, 받는 사람, 줄 노트 입력칸(0/200), 이전/다음 버튼 두 개 |

## 2. 기술 선택

- **Three.js + Vite** (cozy-room과 같은 방식, React 없음). 모델 파일 없이 코드로 로우폴리 형태를 만들어요.
- **Firebase Realtime Database + 익명 로그인**. 캐릭터 위치처럼 자주 바뀌는 값은 Firestore보다 싸고 빨라요. 무료 요금제에서 동시 접속 100명까지 돼요.
- **연습 모드**: Firebase를 아직 연결하지 않았으면 한 기기(여러 탭)에서 돌아가는 모드로 열려요. 수업 전에 미리 해 보거나 개발·테스트할 때 써요.
- 원본은 `tools/xmas/`, 만들어진 결과는 `xmas/`에 둬요(`npm run publish-site`). 다시 만들 때 `xmas/docs/`는 지우지 않고 남겨요.

## 3. 파일 구조

```
tools/xmas/
├─ package.json  vite.config.js  make_icons.py  README.md
├─ index.html            학생: 입장 → 마을
├─ teacher.html          선생님: 학급 만들기·대시보드
├─ board.html            전자칠판: 트리 크게 보기·선물 열기 연출·기록 카드
├─ src/
│  ├─ config/            선생님이 고칠 수 있는 설정
│  │   gifts.js (가게 3곳 × 9개, 한 줄 문구) · wraps.js (포장지 12+1, 리본 6) ·
│  │   papers.js (편지지 8, 글씨체, 봉인 스티커) · phrases.js (문장 칩) ·
│  │   badwords.js · firebase-config.js
│  ├─ world/             3D 장면
│  │   scene.js (렌더러·안개·조명·품질) · plaza.js · tree.js · cabins.js · pond.js ·
│  │   props.js (가로등·벤치·종·우체통·아치·포토존) · forest.js (InstancedMesh) ·
│  │   snow.js (눈송이) · snowman.js (캐릭터) · camera.js · walk.js (탭 이동) ·
│  │   postoffice.js (실내) · giftbox.js (트리 아래 상자, 여는 애니메이션)
│  ├─ net/               store.js (공통 창구) · firebase.js · local.js (연습 모드) · presence.js
│  ├─ logic/             derangement.js · choose.js (정렬·상한·채워주기) · filter.js · stamps.js
│  ├─ ui/                tokens.css · base.css · sheet.js · hud.js · onboarding.js ·
│  │   shop.js · wrap.js · letter.js · recipient.js · opening.js · dashboard.js ·
│  │   svg/ (선물 27종 일러스트)
│  └─ sound/             music.js (Web Audio 오르골) · sfx.js · speech.js (읽어 주기)
├─ database.rules.json   보안 규칙 (콘솔에 붙여 넣을 내용)
├─ test/                 배정·보호 장치·필터 단위 테스트 (vitest)
└─ e2e/                  bots.mjs (가짜 학생 25명) · screens.cjs (태블릿 화면 점검)

xmas/                    만들어진 결과 (GitHub Pages: ebuzi67.github.io/class-quiz/xmas/)
└─ docs/ref/             레퍼런스 이미지 (그대로 둬요)
```

## 4. 데이터 구조 (Realtime Database)

```
classes/{코드 4자리}/
  meta:        { name, grade, easy, mode: random|manito|choose,
                 sendMax: 1~3, cap: 3, phase: lobby|play|opened, locked, createdAt }
  secret:      { pinHash }                 ← 아무도 못 읽음 (규칙에서만 비교)
  teachers/{uid}: true                     ← 선생님 PIN을 맞힌 기기
  roster/{sid}: { name, absent }           ← 이름(별명)만 저장
  claims/{sid}: uid                        ← 이름을 누른 기기 (먼저 누른 기기만, 선생님이 풀 수 있음)
  members/{uid}: sid
  looks/{sid}: { hat, scarf }
  presence/{sid}: { x, z, r, emote, t }    ← 초당 5~8회, 움직일 때만, 연결이 끊기면 지워짐
  assign/{sid}: 받는 친구 sid              ← 무작위·마니또 (본인과 선생님만 읽음)
  gifts/{gid}:  { to, wrap, ribbon, size, at, hidden }      ← 트리 아래 상자 (모두 읽음)
  letters/{gid}: { from, items[3], paper, font, seal, text, drawing }
                ← 보낸 사람·선생님(PIN 기기)은 언제나 읽음. 받는 사람은 phase가 opened일 때만 읽음.
                  선생님은 gifts/{gid}/hidden을 바꿔 편지를 숨길 수 있음.
                  보낸 사람(from)도 여기 있어서 마니또가 숨겨져요.
  nudges/{sid}: { friend, at }             ← 선생님의 "채워주기" 추천
  stamps/{sid}: { shop, post, bell, photo }
```

보안 규칙에서 지키는 것:
- `members/{내 uid}`가 있는 기기만 그 학급을 읽어요. 선생님 기기는 학급을 만들 때 정한 PIN이 맞아야 해요.
- 학생은 `from`이 자기인 선물만 만들고, 이미 보낸 선물은 고칠 수 없어요. 받는 친구는 받을 수 있는 수(상한)를 넘을 수 없어요.
- 편지 내용은 "선물 열기" 전에는 받는 사람도 못 읽어요.
- 선생님은 `classes/{코드}`를 통째로 지울 수 있어요("학급 데이터 지우기").

알아 둘 점: 숫자 4자리 코드는 맞혀 볼 수 있어요. 그래서 학생이 다 들어오면 선생님이 **입장 잠금**을 켤 수 있게 하고, 이름 하나에는 기기 하나만 들어오게 해요.

## 5. 화면 목록

학생: ① 입장 코드 / QR → ② 이름 고르기 → ③ 모자·목도리 색 → ④ 안내 카드 3단계 → ⑤ 광장(HUD) →
⑥ 가게 시트 → ⑦ 우체국 실내: 포장 → 편지 → 받는 친구 확인 → 우체통 → ⑧ 선물 열기(양말 반짝 → 상자 탭 → 리본·뚜껑 → 선물·편지, 마니또 공개) · ☰ 메뉴(소리, 가벼운 모드, 쉬운 모드, 읽어 주기)

선생님: ① 학급 만들기(반 이름, 학년, 명단, 받는 방식, PIN) → ② 코드·QR 큰 화면 → ③ 대시보드(접속 / 보냄 ✅ / 못 받음 🔴, 결석, 짝 정하기, 채워주기, 산타 선생님 선물, 편지 확인·숨기기, 입장 잠금, 선물 열기) → ④ 전자칠판(트리, 상자가 쌓이는 장면, 카운트다운) → ⑤ 학급 기록 카드 → ⑥ 데이터 지우기

## 6. "못 받는 아이 0명" 장치

- 무작위·마니또: 결석생을 뺀 출석 학생으로 원순열을 만들어요(자기 자신 없음, 모두 1개 주고 1개 받음). 단위 테스트로 2~40명을 수천 번 돌려서 확인해요. 출석이 1명이면 산타 선생님이 보내요.
- 직접 선택: 못 받은 친구가 맨 위(⭐ 아직 선물이 없어요), 상한에 닿은 친구는 선택할 수 없음(🎁 이미 선물이 많아요), 대시보드 🔴와 채워주기, "선물 열기" 전 경고와 🎅 산타 선생님 선물.
- 마지막 확인: "선물 열기" 버튼은 0개인 학생이 있으면 경고 창을 먼저 띄워요.

## 7. 성능

픽셀 비율 최대 1.5, 나무·가로등·눈덩이·눈송이는 InstancedMesh, 그림자는 트리·캐릭터만, 친구 캐릭터는 받은 위치 사이를 보간해요. 처음 몇 초 동안 프레임을 재서 느리면 가벼운 모드로 바꿔요. 30명 봇 테스트에서 30fps를 확인해요.

## 8. 마일스톤

1. 계획 (이 문서) ✅
2. 3D 마을 + ref2와 나란히 비교한 스크린샷 ✅ (비교 사진: `docs/compare/`)
3. UI 시스템 + 가게 패널(ref3) ✅ (글꼴은 public/fonts, 만드는 법 make_fonts.py)
4. 우체국: 포장 → 편지 → 보내기(ref4, ref5) ✅ (받는 친구는 지금 이름 칸, 마일스톤 6에서 명단·배정으로 바꿈)
5. Firebase·연습 모드 연동: 학급 만들기, 입장, 실시간 캐릭터, 선물 저장, 트리 아래 상자 ✅ (보안 규칙 시험 35개 통과, Firebase 설정값 대기 중)
6. 받는 친구 3모드 + 보호 장치 + 선생님 대시보드 ✅ (배정 시험 1만 1천 번, 보안 규칙 시험 54개)
7. 선물 열기 연출 + 전자칠판 ✅ (board.html, 학급 기록 카드 포함)
8. 쉬운 모드, 비속어 필터, 데이터 지우기 ✅ (문장 칩·그림 편지·읽어 주기 포함)
9. 봇 25명 테스트, 모드별 0명 확인, 태블릿 화면 점검 ✅ (실제 Firebase, 7가지 화면 크기)
10. 배포 + README(Firebase 설정 단계별, 수업 진행 가이드 10분/25분/5분), 전체 메뉴 카드 추가 ✅ (PWA: manifest·아이콘·서비스 워커)
