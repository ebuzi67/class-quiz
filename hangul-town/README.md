# 글자 공방 마을

1~2학년이 손님 말을 듣고 자음과 모음 조각을 놓아 낱말을 만드는 한글 놀이예요. 가게 4곳, 낱말 48개, 마을 사람 12명이 있어요.

주소: `https://ebuzi67.github.io/class-quiz/hangul-town/`

## 놀이 순서

1. 마을에서 가게를 골라요. 단계는 1(받침 없음), 2(받침 있음), 3(소리와 글자가 다름)이에요.
2. 손님이 말한 낱말을 조각으로 만들고 **배달하기**를 눌러요. 끌어도 되고, 조각을 누른 다음 칸을 눌러도 돼요.
3. 틀리면 첫 번째는 그림과 느린 소리, 두 번째는 노란 칸, 세 번째는 흐린 글자가 도와줘요. 점수나 시간 제한은 없어요.
4. 손님 네 명을 도우면 새 이웃과 건물이 생겨요. 끝낸 단계에서는 **간판 고치기**(틀린 글자 고치기)를 할 수 있어요.

## 선생님 메뉴

시작 화면의 제목을 3초 안에 다섯 번 눌러요. 단계 모두 열기, 틀린 글자 고치기 끄기, 조각 크게, 소리 시험, 녹음실, 처음부터 다시가 있어요.

수업 전에 **소리 시험**을 꼭 해 보고, 조각을 자로 재서 2cm보다 작으면 **크게**로 바꿔요.

## 낱말과 그림 바꾸기

- 낱말: `js/words.js` 한 곳. 바꾼 뒤 `node tools/hangul-town/check_words.js`
- 그림: `img/things/` 안의 같은 이름 파일을 바꿔요(투명 배경 webp, 긴 쪽 420px). `tools/hangul-town/pictures.html`에서 한꺼번에 봐요.
- 화면 글자를 바꾸면 `tools/hangul-town/make_fonts.py`를 다시 돌려요. 안 그러면 새 글자가 다른 글꼴로 보여요.
- 색: `css/app.css` 맨 위(진한 남색, 자음 파랑, 모음 노랑, 하늘색)

## 목소리

녹음이 없으면 태블릿의 한국어 읽어 주기로 읽어요. `recorder.html`(녹음실)에서 녹음한 묶음을 풀면 `audio` 폴더가 나와요. 그 폴더를 `hangul-town/audio/`에 겹쳐 넣어요. 따로 만든 소리 파일이면 이름을 맞춰 넣고 `node tools/hangul-town/link_audio.js`를 돌려요.

## 파일을 고친 뒤

1. `JSDOM=<jsdom 폴더> node tools/hangul-town/play_test.js` (낱말 48개를 끌기와 누르기로 모두 해 봐요)
2. `node tools/hangul-town/make_sw_list.js`를 돌리고 `sw.js`의 `CACHE` 숫자를 하나 올려요.

## 저장

진행은 그 기기의 브라우저에만(`hangul-town.save.v1`) 저장하고, 이름은 받지 않아요. 녹음실의 녹음도 그 기기에만 있어요.

## 그림과 글꼴의 출처

- 물건, 가게, 손님, 마을 사람, 건물: 선생님 계정의 Canva AI와 Google Gemini로 이 앱을 위해 새로 만들고, `tools/hangul-town/art/`의 스크립트로 잘랐어요. AI가 만든 그림이에요. 가게는 `trim_shops.py`로 벽을 걷어 내고 간판을 차양 위로 옮겼어요.
- 배경, 나무, 꽃: `tools/hangul-town/art/paint_bg.py`가 붓 자국을 겹쳐 그려요. 시작 단추의 나무 판자는 `paint_start.py`가 그려요.
- 글꼴: 본문과 놀이는 네이버 나눔스퀘어라운드(`fonts/OFL.txt`), 제목과 시작 단추와 가게 간판은 배민 연성체(`fonts/OFL-YeonSung.txt`, 「우리 동네 장터 지도」와 같은 글꼴). 둘 다 SIL Open Font License
- 효과음과 배경음: 앱이 직접 만들어요. 소리 파일은 없어요.
