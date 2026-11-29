# 나의 AI Office (원본)

AI 직원 32명이 출근하고, 자리에서 일하고, 회의실에 모이고, 대표실로 보고하러 오는 픽셀 사무실이에요.
갓생맘 🎀(@godseng.mom)이 배포한 "AI OFFICE"를 GitHub Pages에서 돌아가도록 옮긴 것이에요.
화면 아래 크레딧은 지우지 않아요. (원작자 조건: 자유롭게 쓰고 고치되 무단 재판매 금지)

- 사이트 주소: https://ebuzi67.github.io/class-quiz/ai-office/
- 여기(`tools/ai-office/`)가 원본이고, `npm run publish-site`를 돌리면 `ai-office/` 폴더가 새로 만들어져요.

## 내 것으로 바꾸기

**`company.config.ts` 한 파일만 고치면 돼요.** 회사 이름, 대표(나), 부서 12개, 직원 명단, 혼잣말이 다 여기 있어요.

지켜야 할 것:
1. 부서 `id`(`research`, `brand`, `strategy1` …)는 바꾸지 않아요. 바꿔도 되는 건 `name`·`icon`·`short`·`task`·`report`.
2. 부서는 12개를 유지해요. (사무실이 4열 3행 고정) 안 쓰는 부서는 이름만 바꿔요.
3. 한 팀에 `rank: "lead"`(팀장)는 1명.

화면에 박혀 있는 문구(결재 안건 "AI 회사가 매일 아침…", 빠른 지시 버튼, 진행 단계 이름)는
`src/page.tsx`, `src/game/sim.ts`에 있어요. 더 깊게 바꿀 때 고쳐요.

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
- 그래서 "보고 발행"(Notion·Discord 전송)은 항상 **미설정**으로 떠요. 원본도 연동을 안 하면 똑같이 떠요.
  나중에 붙이려면 `src/game/report.ts`의 `publish`, `fetchIntegrations` 두 함수를 바꾸면 돼요.
- 휴대폰·태블릿에 앱으로 설치되고, 인터넷이 없어도 열려요.
