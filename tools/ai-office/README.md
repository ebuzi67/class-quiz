# 나의 AI Office (원본)

AI 직원 32명이 출근하고, 자리에서 일하고, 회의실에 모이고, 대표실로 보고하러 오는 픽셀 사무실이에요.
원작: 갓생맘 🎀(@godseng.mom)이 배포한 "AI OFFICE" (https://www.instagram.com/godseng.mom/)
원작자 조건: 자유롭게 쓰고 고치되 무단 재판매 금지.
화면 구성을 새로 바꾸면서 화면 아래 크레딧 문구는 사용자 요청으로 뺐고, 원작 표시는 이 문서에 남겨둬요.

- 사이트 주소: https://ebuzi67.github.io/class-quiz/ai-office/
- 여기(`tools/ai-office/`)가 원본이고, `npm run publish-site`를 돌리면 `ai-office/` 폴더가 새로 만들어져요.

## 지금 구성 (수업 + 홈스쿨링)

- 📚 수업 부서(왼쪽): 자료 탐색 · 수업 기획 · 교안 작성 · 수업 툴 개발 · 디자인 · 수업 검수
- 🏡 홈스쿨링 부서(오른쪽): 학습 컨설팅(총괄) · 국어·독서 · 수학 · 영어 · 과학·사회
- 📋 비서실: 두 부서 보고를 모아 브리핑
- **🧾 일 시키기**: 팀을 누르고 할 일을 적으면 그 팀용 요청문이 만들어져요. 복사해서 Claude에 붙여넣어요.
  - 디자인팀: 주제에 맞는 디자인으로 슬라이드는 PPT·HTML, 학습지는 HTML·PDF
  - 수학팀·학습 컨설팅팀: Claude 시트 "수학 학습 관리표"를 먼저 읽고 판단 (링크는 `REFERENCES`)
- 📋 브리핑 복사: 지금까지의 하루 브리핑을 글로 복사해요.

## 화면 구성 (차분한 나무 톤)

- 맨 위: 제목 한 줄 · 시계 · 라이브 오피스 / 대시보드 / 대표 할 일
- 도구 막대: 방 바로가기 · 따라가기 / 이름표 / 말풍선 · 업무 시작 · 재생 속도 · 브리핑 복사
- 사무실 지도 → 상태 한 줄(결재가 오면 여기서 승인) → 대표 지시(대화·실시간 기록) / 오늘 진행(원 그래프) → 팀에게 일 시키기
- 색은 `src/globals.css`의 `:root` 변수와 `src/office.css` 맨 아래 "차분한 나무 톤 테마"에서 바꿔요.

## 내 것으로 바꾸기

**`company.config.ts` 한 파일만 고치면 돼요.** 회사 이름, 대표(나), 부서 12개, 직원 명단, 혼잣말이 다 여기 있어요.

지켜야 할 것:
1. 부서 `id`(`research`, `brand`, `strategy1` …)는 바꾸지 않아요. 바꿔도 되는 건 `name`·`icon`·`short`·`task`·`report`.
2. 부서는 12개를 유지해요. (사무실이 4열 3행 고정) 안 쓰는 부서는 이름만 바꿔요.
3. 한 팀에 `rank: "lead"`(팀장)는 1명.

팀 요청문은 `DEPARTMENTS`의 `order`, 결재 안건은 `APPROVAL`, 결과물 목록은 `OUTPUTS`에 있어요.
하루 흐름(진행 단계·회의 대사)은 `src/game/sim.ts`의 `dayScript`에 있어요.

## 고친 뒤

```bash
cd tools/ai-office
npm install          # 처음 한 번
npm run dev          # 고치면서 바로 보기 (http://localhost:5173)
npm run publish-site # 사이트용 ai-office/ 폴더 다시 만들기
```

아이콘을 바꾸려면 `make_icons.py`를 고치고 `python3 tools/ai-office/make_icons.py`를 돌려요.

## 원본과 달라진 점

- 원본은 Next.js + Cloudflare 서버였는데, GitHub Pages는 서버가 없어서 화면만 옮겼어요.
- 그래서 원본의 "보고 발행"(Notion·Discord 전송) 대신 "브리핑 복사"와 "일 시키기"(요청문 복사)를 넣었어요.
- 휴대폰·태블릿에 앱으로 설치되고, 인터넷이 없어도 열려요.
