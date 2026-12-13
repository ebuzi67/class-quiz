# class-quiz 작업 규칙

GitHub Pages로 `https://ebuzi67.github.io/class-quiz/`에 올라가는 학습 앱 모음이에요. 앱마다 휴대폰·태블릿에 따로 설치(PWA)돼요. 사용자는 코딩 초보인 선생님이라 설명은 쉬운 한국어로 해요.

## 주소 구조: 상위(모음) › 하위(앱)

```
/class-quiz/            학습 앱 모음 (전체 메뉴, index.html)
├─ math/                수학 퀴즈 모음 → math/math5/, math/math1/, math/area5/, math/fraction4/
├─ europe/              유럽 탐방 모음 → europe/london/ 등 나라 10개
├─ pe/                  체육시간 모음 → pe/mugunghwa/ 등 게임 5개
├─ numberblocks/        넘버블럭스 모음 → numberblocks/one-chat/(원), numberblocks/two-chat/(투), numberblocks/ninety-chat/(90)
├─ roblox/  village/  history/  motion/  island/  pixel-lab/  cozy-room/  gacha/  quiz-race/  forest99/  help/  endermite-chat/  mind-laundry/  ai-office/  xmas/  sculk100/  disaster-alert/  escape-factory/  hanja/  jumpland/   (모음 없이 따로 있는 앱. jumpland/는 레트로 픽셀 점프 게임 "별사탕 점프랜드"(6단계까지: 시작·모드(새싹/도전)·섬 지도 4곳 12스테이지·결과·멈춤, 적·함정·아이템·효과음, 전체 메뉴 카드 있음, PWA 설치 가능(manifest.json·sw.js, 저장소 이름 jumpland-v숫자, js 파일을 넣거나 빼면 sw.js FILES와 CACHE 숫자도 고침, 아이콘 jumpland/icons/는 tools/jumpland/make_icons.py), 전체 계획 jumpland/설계서.md, 설명 jumpland/README.md, index.html을 더블클릭해도 열리게 모듈 없이 js/ 파일을 script 태그로 순서대로 불러옴, 숫자·색·모드 차이는 js/config.js, 그림은 js/sprites.js 글자 지도, 스테이지는 js/levels.js 글자 지도(글자 뜻은 파일 맨 위), 고친 뒤 node tools/jumpland/check_levels.js로 두 모드 모두 끝까지 갈 수 있는지 검사, 저장은 localStorage jumpland-save, 선생님 잠금 해제는 시작 화면 제목 5번), hanja/는 나율이(초4) 집 학습용 "나율이 한자 카드"(8급 50자 그림 카드·아직이에요 복습·섞어 보기·시간 제한 없는 퀴즈, 일부러 전체 메뉴에 카드를 넣지 않음, index.html·style.css·app.js·quiz.js, 파일을 더블클릭해도 열리게 데이터 원본 data/hanja-8.json을 고치면 node tools/hanja/make_data_js.js로 data/hanja-8.js를 다시 만듦, 표시는 localStorage hanja.marks.v1, 글꼴은 fonts/에 있고 새 한자를 넣으면 tools/hanja/make_fonts.py를 다시 돌림, 아이콘은 tools/hanja/make_icons.py), escape-factory/는 1~2학년 짝꿍 협동 코딩 방탈출 "로봇 코비의 탈출 공장"(순수 HTML/JS, 학생 index.html(혼자 모드·함께 모드)·선생님 전자칠판 teacher.html, 함께 모드는 village처럼 PeerJS 방장 구조(js/net.js, 시험은 ?net=local), 퍼즐 데이터는 js/levels.js 한 곳(기본 LEVELS와 도전 CHALLENGE, 진행 lock 0~3은 1층 기본 방·4~7은 2층 비밀 금고 도전 방, 혼자 모드는 늘 도전까지 8개 열쇠, 함께 모드는 선생님이 기본만/도전까지 고름, 반복 자물쇠는 컨베이어에 맞춰 7칸), 검사는 node tools/escape-factory/check_levels.js, 그림은 assets/의 factory·room-order·room-pixel·room-loop·room-bug·kobi·key·vault(2층 금고)·key2(도전 열쇠).webp(없으면 js/art.js의 코드 그림), 화면 아이콘·동물 얼굴은 js/icons.js의 SVG 한 벌(이모지 안 씀), 색은 css/app.css 맨 위 변수 한 곳, 글꼴(Jua·Gowun Dodum)은 fonts/에 들어 있고 글자를 바꾸면 tools/escape-factory/make_fonts.py를 다시 돌림, 읽어 주는 숫자(1단계→일단계)는 js/sound.js의 speakText, 앱 아이콘은 tools/escape-factory/make_icons.py), disaster-alert/는 재난문자를 읽고 대피 행동을 고르는 안전교육 앱 "재난문자 대피 훈련소"(index.html 한 파일, 상황 문제는 S 배열, 문자 등급은 LV 배열, 아이콘은 tools/disaster-alert/make_icons.py), sculk100/은 감염률에 따라 화면이 스컬크 톤으로 물드는 100일 생존 스토리 "스컬크 100일 생존 로그"(index.html 한 파일, 사건·선택지는 EVENTS, 역전 조합은 REVERSAL 배열, 기록자 이름 입력·캐릭터 5명 선택(CHARS 배열, 시작 혜택 포함, 글 속 {R}이 이름으로 바뀜), 캐릭터 그림 sculk100/img/char-1~5.webp와 바탕 bg.webp는 tools/sculk100/make_characters.py가 tools/sculk100/source/의 원본 그림에서 잘라 만듦, 진행은 기기 localStorage, 아이콘은 tools/sculk100/make_icons.py), xmas/는 종강 수업용 3D 크리스마스 선물 마을 "우리 반 눈꽃마을"(tools/xmas/(Three.js + Vite)에서 만들어짐, 학생 index.html·선생님 teacher.html·전자칠판 board.html, Firebase Realtime Database(class-xmas 프로젝트, 설정은 tools/xmas/public/firebase-config.js), 보안 규칙은 tools/xmas/scripts/make-rules.mjs → database.rules.json(바꾸면 선생님이 Firebase 콘솔에 다시 붙여 넣어야 함), 레퍼런스·계획은 xmas/docs/, 자세한 내용은 tools/xmas/README.md), ai-office/는 AI 직원들이 돌아다니는 픽셀 사무실 "나의 AI Office"(tools/ai-office/(React + Vite)에서 만들어짐, 내용은 tools/ai-office/company.config.ts만 고치면 됨, 원작(갓생맘 AI OFFICE) 표시는 tools/ai-office/README.md에 남김), history/는 5학년 2학기 한국사 앱 "역사 탐험대"(문항은 history/data/eras/, 검사는 node tools/history/check_data.js), mind-laundry/는 집에서 가족끼리 쓰는 감정 정리 앱 "마음 빨래방"(기록은 기기 localStorage에만, 같은 기기 안에서 가족 우편함·음료 건네기·오늘의 이름표·마음 달력·마음 수첩·JSON 내보내기, 확인증은 나오는 순간 보관함에 저장, 다른 창과 저장이 겹치면 합쳐서 저장(mergeOther), 아이 보관함은 그림 비밀번호로 암호화, 아이콘은 tools/mind-laundry/make_icons.py), endermite-chat/은 원이랑 대화하기와 같은 방식의 마인크래프트 엔더마이트 채팅 "엔더마이트와 대화하기", island/는 집에서 쓰는 섬 생활 게임 "몽글몽글 섬", pixel-lab/은 코딩 수업용 "픽셀 마법사 연구소", cozy-room/은 방과후 코딩 수업용 3D 앱 "모모의 코딩 하루"(캐릭터가 방에서 스킨케어·생활을 하고 학생이 블록 코딩으로 하루를 짬, pet.html에 3D 반려동물 키우기·동물 도감이 있고 반려동물이 모모의 방에도 놀러 옴, tools/cozy-room/에서 만들어짐), gacha/는 휴대폰 리모컨으로 돌리는 수업용 뽑기 "두근두근 가챠샵", quiz-race/는 선생님이 방을 만들고 학생들이 카트로 정답 길을 달리는 "레이싱퀴즈"(학생 화면 index.html, 선생님 화면 teacher.html), forest99/는 엔트리 수업 작품을 옮긴 집에서 하는 생존 게임 "숲에서 99일 살기"(도전 미션, 배지, 숲 코인, 무기·갑옷 상점 있음)(그림은 tools/forest99/make_assets.py가 .ent 파일에서 꺼내요), help/는 학생이 선생님께 도움을 요청하는 "저요! 저요! 도와주세요"(학생 화면 index.html, 선생님 화면 admin.html, 기본은 선생님 화면이 방 번호를 여는 방 번호 모드(net.js, PeerJS), firebase-config.js를 채우면 Firebase 모드, 보안 규칙은 help/firestore.rules, 자세한 내용은 help/README.md))
```

- **새 앱은 주제에 맞는 모음 폴더 안에** 만들어요. 수학 앱은 `math/새앱/`, 유럽 나라는 `europe/나라/`, 몸놀이는 `pe/게임/`.
- 맞는 모음이 없으면 맨 위에 새 모음 폴더를 만들어요. 새 앱이나 새 모음을 만들면 **모음 페이지와 전체 메뉴(`index.html`)에 카드를 추가**해요. 루트 `sw.js`의 `FILES`에 카드 아이콘도 넣어요.
- 폴더 이름은 영어 소문자, 숫자, `-`만 써요. 주소에 한글이 들어가면 링크가 깨질 수 있어요.
- 이미 있는 앱의 주소는 옮기지 않아요. 옮기면 설치된 앱을 모두 다시 설치해야 해요. 꼭 옮겨야 하면 예전 폴더에 새 주소로 넘어가는 `index.html`과 정리용 `sw.js`를 남겨요. `math5/`나 `london/` 같은 예전 폴더를 참고하면 돼요.

## 앱 설정 규칙 (설치가 서로 꼬이지 않게)

- `manifest.json`의 `"id"`는 **전체 주소**로 앱마다 다르게 적어요. 예: `"/class-quiz/math/fraction4/"`
- **모음 페이지**(전체 메뉴, `math/`, `europe/`, `pe/`, `numberblocks/`)는 `"start_url"`과 `"scope"`를 `"./index.html"`로 적어요. `"./"`로 적으면 모음이 그 안의 모든 앱을 자기 구역으로 잡아요. 그러면 안드로이드 크롬이 하위 앱을 "이미 설치됨"으로 보고 설치를 막아요.
- 하위 앱은 `"start_url"`과 `"scope"`를 `"./"`로 적어요.
- **모음 페이지의 `sw.js`**는 자기 파일만 처리해요. `FILES`로 만든 `MINE` 목록에 있는 주소만 맡고, 하위 앱의 요청은 그대로 보내요. 예: 루트 `sw.js`, `math/sw.js`
- 서비스 워커 저장소 이름(`CACHE`)은 앱마다 다른 접두어를 써요. 옛 버전을 지울 때는 자기 접두어만 지워요. 같은 사이트의 모든 앱이 저장소를 함께 쓰기 때문이에요.
- 아이콘은 `icons/icon-192.png`, `icon-512.png`, `icon-180.png`를 둬요. 만드는 스크립트는 `tools/<앱>/`에 둬요.

## 고칠 때

- `cozy-room/`은 `tools/cozy-room/`(Three.js + Vite)에서 만들어져요. 원본을 고친 뒤 `tools/cozy-room`에서 `npm install`, `npm run publish-site`(테스트 포함)를 돌려요. 학생이 고치는 설정은 `src/config/`, 자세한 내용은 `tools/cozy-room/README.md`에 있어요.
- `xmas/`는 `tools/xmas/`(Three.js + Vite)에서 만들어져요. 원본을 고친 뒤 `tools/xmas`에서 `npm install`, `npm run publish-site`(테스트·규칙 만들기 포함)를 돌려요. `xmas/docs/`와 채워 둔 `firebase-config.js`는 그대로 남아요. 점검은 `tools/xmas/e2e/`(연습 모드 `&practice=1`, 에뮬레이터 `&emu=1`, 실제 Firebase `REAL=1`), 자세한 내용은 `tools/xmas/README.md`에 있어요.
- `ai-office/`는 `tools/ai-office/`(React + Vite)에서 만들어져요. 원본을 고친 뒤 `tools/ai-office`에서 `npm install`, `npm run publish-site`를 돌려요. 자세한 내용은 `tools/ai-office/README.md`에 있어요.
- `pixel-lab/`은 `tools/pixel-lab/`(React + TypeScript + Vite)에서 만들어져요. 원본을 고친 뒤 `tools/pixel-lab`에서 `npm install`, `npm test`, `npm run publish-site`를 돌리면 `pixel-lab/` 폴더가 새로 만들어져요. 자세한 내용은 `tools/pixel-lab/README.md`에 있어요.
- `tools/` 아래에 원본과 만드는 스크립트가 있는 앱이 있어요. `math/math5`, `math/math1`, `math/area5`, 유럽 나라 7개(`tools/walk/`), `roblox`, `pe` 등이에요. 이런 앱은 만들어진 폴더를 직접 고치지 말고 원본을 고친 뒤 스크립트를 다시 돌려요.
- 바꾼 뒤에는 브라우저(Playwright, Chromium은 `/opt/pw-browsers/chromium`)로 `/class-quiz/` 경로 아래에서 열어서 확인해요. 설치 가능 여부, 서비스 워커 범위, 오프라인 동작을 봐요.
