# 이야기 기찻길

책 한 권을 기록할 때마다 기찻길이 한 칸씩 자라는 초등 독서 기록 앱이에요. 코인, 뽑기, 순위는 없어요.

주소: `https://ebuzi67.github.io/class-quiz/story-rail/`

## 쓰는 순서

1. **기관사 정하기**: 별명, 학년 묶음(1~2, 3~4, 5~6학년), 치비 기관사를 골라요. 진짜 이름은 받지 않아요.
2. **책 쓰기**: 제목, 느낌, 책에서 꺼내 온 물건(48개 또는 직접 그리기), 짧은 글. 느낌이 창밖 풍경이 돼요. 두꺼운 책은 읽는 중에 엽서를 세 장까지 보내요.
3. **선로 놓기**: 새 구간이 연필 밑그림으로 놓여요.
4. **도장 찍기**: 어른이 어른 화면에서 읽고 도장을 찍으면 그 구간에 색이 칠해져요. 도장 없이 바로 칠해지게도 할 수 있어요.
5. 다섯 권마다 **역**이 생겨요. 이름을 짓고 한 권을 추천해요. 역을 지날 때마다 하늘이 아침, 낮, 노을, 밤으로 바뀌어요.
6. **기차 타기**로 처음부터 다시 돌아보고, **노선도**를 A4로 인쇄해요.

## 어른 화면

시작 화면이나 기찻길 오른쪽 위의 사람 그림이에요. 처음에 보호자 안내를 읽고 숫자 네 개를 정해요. 도장 찍기, 우리 집 잇기, 보관과 지우기(파일로 내려받기, 불러오기, 모두 지우기), 정하기가 있어요.

숫자는 아이가 실수로 들어가지 않게 하는 문이에요. 진짜 잠금은 Firebase의 아이디와 보안 규칙이 맡아요.

## 기록이 있는 곳

- `firebase-config.js`가 `null`이면 그 기기에만(`story-rail.save.v1`) 저장해요.
- Firebase를 이으면 기기에 먼저 적고, 인터넷이 될 때 올려요. 다른 기기에서도 같은 기찻길이 보여요.
- 볼 수 있는 사람은 허락 목록 `access/{번호}`에 있는 아이디뿐이에요. 허락 목록은 콘솔에서만 고칠 수 있어요.
- 규칙은 `database.rules.json`이에요. 고칠 때는 `tools/story-rail/make-rules.mjs`를 고쳐 다시 만들고, 콘솔에 다시 게시해요.
- 다른 집이나 학급이 쓰기 전에는 보호자 동의를 받는 방법부터 정해야 해요. 지금은 우리 집용이에요.

## 파일을 고친 뒤

1. `JSDOM=<jsdom 폴더> node tools/story-rail/play_test.js` (단추를 눌러 끝까지 해 봐요)
2. Firebase를 고쳤으면 `FB=<firebase-tools 폴더> sh tools/story-rail/test/run.sh rules`와 `run.sh sync auth,database` (에뮬레이터)
3. 글자를 고쳤으면 `tools/story-rail/make_fonts.py`
4. `node tools/story-rail/make_sw_list.js`를 돌리고 `sw.js`의 `CACHE` 숫자를 하나 올려요. 그림은 내용을 바꾸면 새 이름을 붙여요.
5. `node tools/story-rail/files_test.js`

## 내용 바꾸기

- 느낌, 물건, 학년별 질문, 칭찬 말: `js/words.js`
- 색: `css/app.css` 맨 위
- 그림: `tools/story-rail/art/build_art.py`가 원본을 잘라 색칠 그림과 연필 밑그림(`_s`)을 함께 만들어요.

## 그림과 글꼴의 출처

- 기관사, 두더지 역장 두디, 기차, 물건, 풍경, 역: 선생님 계정의 AI(Gemini)로 새로 그린 것이에요.
- 글꼴: Dongle(`fonts/OFL-title.txt`), Gaegu(`fonts/OFL-hand.txt`), 나눔스퀘어라운드(`fonts/OFL-text.txt`), 모두 SIL Open Font License. 쓰는 글자만 남기고 이름을 바꿨어요.
- `vendor/`: Firebase 웹 SDK 10.14.1 (Apache License 2.0)
- 효과음은 앱이 직접 만들어요.
