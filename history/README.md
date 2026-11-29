# 역사 탐험대 (`history/`)

초등 5학년 2학기 사회(한국사) 예습·복습 앱이에요. 빌드 도구 없이 HTML·CSS·JS만으로 만들었어요.

## 파일

| 파일 | 하는 일 |
|---|---|
| `config.js` | 앱 이름, 교과서 단원 ↔ 시대 연결 (`units`) |
| `data/eras/01~09-*.js` | 시대별 이야기·유물·인물·퀴즈·정리·연표 사건 |
| `art.js` | SVG 그림 (유물, 사람, 이야기 장면) |
| `app.js` | 화면과 동작, 학습 기록(localStorage) |
| `style.css` | 화면 꾸미기 |
| `sw.js`, `manifest.json`, `icons/` | 설치(PWA)와 오프라인 |

아이콘: `python3 tools/history/make_icons.py` · 내용 검사: `node tools/history/check_data.js`

## 문항 추가·수정하는 법

시대 파일의 `quiz: [ ... ]` 안에 아래 모양으로 넣어요. **객관식은 `choices`의 첫 번째가 정답**이에요(화면에서는 섞여 나와요).

```js
{ type: "mc", q: "문제", choices: ["정답", "오답1", "오답2", "오답3"], why: "정답 이유", wrong: "오답이 틀린 이유" }
{ type: "ox", q: "문장", answer: true, why: "...", wrong: "..." }
{ type: "order", q: "순서대로 놓아 보세요.", items: ["첫째", "둘째", "셋째"], why: "...", wrong: "..." }
{ type: "match", q: "짝 지어 보세요.", pairs: [["왼쪽", "오른쪽"], ["...", "..."], ["...", "..."]], why: "...", wrong: "..." }
{ type: "pic", art: "celadon", q: "그림 속 유물은?", choices: ["정답", "..."], why: "...", wrong: "..." }
{ type: "picpick", q: "알맞은 그림을 고르세요.", choices: ["정답 유물 id", "다른 유물 id", "..."], why: "...", wrong: "..." }
```

- `person: "p-sejong"`을 붙이면 그 문제를 맞혔을 때 인물 카드가 모여요.
- `art`와 `picpick`의 id는 `art.js`에 그림이 있는 유물 id예요.
- 고친 뒤 `node tools/history/check_data.js`로 확인하고, `sw.js`의 `CACHE` 숫자를 올려 주세요(`history-v2`).

## 학습 기록

이 기기 브라우저의 localStorage(`history-explorer-v1`)에만 저장돼요. 부모 화면(곱셈 문제로 들어가기)에서 초기화할 수 있어요.
