// ============================================================
//  나의 AI 오피스 설정 — 여기 한 파일만 고치면 됩니다
// ============================================================
//  회사 이름, 부서(수업 / 홈스쿨링), 직원 이름·성격,
//  그리고 팀마다 "일 시키기" 버튼에 들어가는 요청문(order)이 전부 여기 있어요.
//
//  ⚠️ 딱 2가지 규칙
//   1. 부서 id(research, brand, ...)는 바꾸지 마세요. 사무실 자리와 하루 흐름이
//      이 id로 움직여요. 바꿔도 되는 건 name · icon · short · task · report · order 입니다.
//   2. 부서는 12개를 유지하세요. 사무실이 4열 3행 = 12칸 고정이에요.
//      왼쪽 두 줄(1·2·5·6·9·10번째)은 수업 부서, 오른쪽 두 줄은 홈스쿨링 부서 자리예요.
//
//  한 팀에 팀장(lead) 1명, 팀원은 최대 2명(책상이 3개예요).
// ============================================================

/** 회사 기본 정보 */
export const COMPANY = {
  /** 좌측 상단 헤더에 뜨는 회사 이름 */
  name: "MY AI OFFICE",
  /** 헤더 로고 배지에 들어갈 글자 1개 (이모지도 됩니다) */
  logoLetter: "M",
  /** 화면 상단 큰 제목 (앞부분) */
  titlePrefix: "나의",
  /** 화면 상단 큰 제목 (강조되는 뒷부분) */
  titleAccent: "AI Office",
  /** 큰 제목 아래 한 줄 소개 */
  tagline: "수업 부서는 방과후 수업 준비를, 홈스쿨링 부서는 우리 아이 공부를 챙겨요.",
  /** 브라우저 탭 제목 */
  pageTitle: "나의 AI Office — 수업 · 홈스쿨링 사무실",
  /** 검색·공유될 때 뜨는 설명 */
  description: "방과후 수업 준비와 초4 아이 홈스쿨링을 12개 AI 팀이 나눠서 챙기는 픽셀 사무실",
  /** 대시보드 창 위쪽 라벨 */
  windowLabel: "my_ai_office.exe — 대표실",
  /** 일일 브리핑 제목에 들어갈 이름 */
  reportName: "AI Office",
} as const;

/** 대표(나) — 사무실 대표실에 앉아 있는 캐릭터 */
export const CEO_PROFILE = {
  name: "대표쌤",
  callsign: "대표님",
  role: "대표 · 방과후 강사 · 엄마",
  hair: "#42283a",
  shirt: "#ff8fc0",
  accent: "#fff3b0",
  skin: "#ffdcc4",
  thoughts: [
    "AI는 비서, 최종 결정은 내가 해요.",
    "오늘 수업 준비물부터 챙기자.",
    "아이 숙제 시간이 길어지진 않았나?",
  ],
};

/** 부서 2개 (사무실 바닥 구역 이름과 색) */
export const DIVISIONS = {
  class: { name: "수업 부서", icon: "📚", desc: "방과후 수업 자료 · 교안 · 수업 툴 · 슬라이드" },
  home: { name: "홈스쿨링 부서", icon: "🏡", desc: "초4 우리 아이 학습 컨설팅" },
  shared: { name: "비서실", icon: "📋", desc: "두 부서 보고를 모아 대표님께" },
} as const;

export type DivisionId = keyof typeof DIVISIONS;

/**
 * 참고 자료 링크 — 팀 요청문(order)에서 {수학관리표}, {수학분석} 자리에 들어가요.
 * Claude에 로그인한 나만 열 수 있는 링크예요. 빼고 싶으면 href를 ""로 비우세요.
 */
export const REFERENCES = {
  수학관리표: { name: "수학 학습 관리표 (Claude 시트)", href: "https://claude.ai/artifact/4LwPeUJboBe9nufsWWPYrv" },
  수학분석: { name: "초4 수학 진도 분석 (Claude 문서)", href: "https://claude.ai/artifact/JyB969MtQu9ixJRPSWRcGx" },
} as const;

/** "일 시키기" 창에서 복사한 뒤 여는 주소 — 결과물을 모아 두는 Claude 프로젝트 "AI Office 결과물" */
export const CLAUDE_LINK = "https://claude.ai/project/01a22710-c16d-7516-b870-3c226871f89a";
/** "Claude 열기" 버튼과 참고 자료 목록에 보이는 이름 */
export const CLAUDE_LINK_NAME = "AI Office 결과물 프로젝트";

/**
 * 모든 요청문 끝에 자동으로 붙는 글. {팀}, {날짜} 자리가 채워져요.
 * 결과물이 프로젝트 안에서 팀별로 구분되게 제목 규칙을 알려줘요.
 */
export const ORDER_FOOTER = `
결과물 정리 규칙
- 이 대화와 결과물(문서·슬라이드·학습지·툴)의 제목은 "[{팀}] {날짜} · 내용 요약" 형식으로 붙여줘.
- 파일이 여러 개면 모두 같은 [{팀}] 머리말을 붙여줘.`;

export type Department = {
  id: string;
  division: DivisionId;
  name: string;
  short: string;
  icon: string;
  /** 오늘 하는 일 (화면 표시용) */
  task: string;
  /** 팀장 한줄보고 */
  report: string;
  /** 대표 지시창에서 이 팀을 찾을 때 쓰는 말 */
  keywords: string[];
  /** "일 시키기" 입력칸 예시 */
  example: string;
  /** "일 시키기"로 복사되는 요청문. {요청} 자리에 내가 쓴 내용이 들어가요 */
  order: string;
};

/**
 * 부서 12개. 순서 = 사무실 자리 순서 (왼쪽 위부터 오른쪽으로, 4칸씩 3줄)
 *   1 자료 탐색 | 2 수업 기획 | 3 학습 컨설팅 | 4 국어·독서
 *   5 교안 작성 | 6 수업 툴   | 7 수학        | 8 영어
 *   9 디자인    | 10 수업 검수 | 11 과학·사회  | 12 비서실
 */
export const DEPARTMENTS: Department[] = [
  // ── 1줄 ──
  {
    id: "research",
    division: "class",
    name: "자료 탐색팀",
    short: "search.lab",
    icon: "🔎",
    task: "수업 주제 자료·출처 찾기",
    report: "바로 쓸 만한 자료를 출처와 함께 골라뒀어요.",
    keywords: ["자료", "탐색", "검색", "찾기"],
    example: "예: 5학년 방과후 코딩 — 엔트리로 만드는 두더지 잡기",
    order: `너는 내 AI 오피스 수업 부서의 "자료 탐색팀"이야. 방과후 수업 준비를 도와줘.

수업 주제: {요청}

해 줄 일
- 초등학생 수업에 쓸 수 있는 자료(영상, 기사, 참고 활동, 공개 교구·웹 툴)를 찾아줘.
- 출처 링크를 꼭 붙이고, 공식·신뢰할 수 있는 곳 위주로 골라줘. 확인 못 한 건 확인 못 했다고 써줘.
- 결과는 표로: 자료 이름 / 한 줄 설명 / 수업에서 쓰는 법 / 대상 학년 / 링크
- 마지막에 "바로 쓰기 좋은 자료 TOP 3"를 골라줘.`,
  },
  {
    id: "brand",
    division: "class",
    name: "수업 기획팀",
    short: "plan.studio",
    icon: "💡",
    task: "활동 아이디어 · 차시 흐름 짜기",
    report: "아이디어를 점수로 좁혀 TOP 1 차시 흐름까지 짰어요.",
    keywords: ["기획", "아이디어", "차시", "흐름"],
    example: "예: 3~4학년 12명, 40분, 주제는 '소리로 움직이는 캐릭터'",
    order: `너는 내 AI 오피스 수업 부서의 "수업 기획팀"이야.

수업 정보: {요청}
(학년·인원·수업 시간이 빠져 있으면 먼저 물어봐줘.)

해 줄 일
1. 활동 아이디어 5개를 내고, 재미 / 배움 / 준비 난이도로 점수를 매겨 TOP 3로 좁혀줘.
2. TOP 1로 차시 흐름을 짜줘: 도입 → 전개 → 정리, 단계마다 몇 분인지.
3. 준비물과 수업 전에 미리 확인할 것(기기, 계정, 인터넷 등)을 정리해줘.`,
  },
  {
    id: "strategy1",
    division: "home",
    name: "학습 컨설팅팀",
    short: "consult.desk",
    icon: "🧭",
    task: "학습 점검 · 주간 계획 총괄",
    report: "이번 주 학습 계획을 요일별로 정리했어요.",
    keywords: ["컨설팅", "총괄", "주간 계획", "학습 계획", "로드맵", "생활"],
    example: "예: 다음 주 학습 계획 짜줘. 수요일은 체험학습이라 공부 쉬어요.",
    order: `너는 내 AI 오피스 홈스쿨링 부서의 "학습 컨설팅팀(총괄)"이야. 초등학교 4학년 우리 아이의 전체 학습을 컨설팅해줘.

요청: {요청}

참고 자료 (먼저 읽고 반영해줘)
- 수학: {수학관리표}
- 수학 진도 분석: {수학분석}

해 줄 일
- 국어·수학·영어·과학·사회와 생활 습관을 함께 보고, 이번 주 계획을 요일별 표로 만들어줘 (과목 / 할 일 / 분량 / 예상 시간).
- 하루 공부 시간이 무리되지 않게 하고, 쉬는 날도 넣어줘.
- 잘하고 있는 점 1개, 조정할 점 1개를 꼭 써줘.`,
  },
  {
    id: "qa",
    division: "home",
    name: "국어·독서팀",
    short: "reading.room",
    icon: "📖",
    task: "읽기·쓰기 · 추천 도서",
    report: "이번 주 읽을 책과 이야기 나눌 질문을 골랐어요.",
    keywords: ["국어", "독서", "책", "글쓰기", "읽기"],
    example: "예: 요즘 판타지를 좋아해요. 이번 주에 읽을 책 추천해줘.",
    order: `너는 내 AI 오피스 홈스쿨링 부서의 "국어·독서팀"이야. 초4 우리 아이의 국어와 독서를 도와줘.

요청: {요청}

해 줄 일
- 4학년 수준에 맞는 추천 도서 3권 (추천 이유 한 줄씩)
- 읽은 뒤 아이와 이야기 나눌 질문 3개
- 짧은 글쓰기 과제 1개 (분량과 예시 첫 문장 포함)
- 4학년 국어 교과 단원과 이어지는 게 있으면 같이 알려줘.`,
  },
  // ── 2줄 ──
  {
    id: "strategy2",
    division: "class",
    name: "교안 작성팀",
    short: "lesson.doc",
    icon: "✍️",
    task: "교안 · 발문 · 활동지 원고",
    report: "단계별 발문까지 넣은 교안을 완성했어요.",
    keywords: ["교안", "발문", "지도안", "원고"],
    example: "예: 수업 기획팀이 짠 '두더지 잡기' 40분 흐름으로 교안 써줘",
    order: `너는 내 AI 오피스 수업 부서의 "교안 작성팀"이야.

이 수업으로 교안을 써줘: {요청}

형식
1. 수업 개요: 대상 학년 · 차시 · 시간 · 학습 목표
2. 도입 / 전개 / 정리: 단계별 교사 발문과 예상 학생 반응
3. 활동 안내 (학생에게 그대로 읽어줄 수 있는 쉬운 말로)
4. 평가 기준 (잘함 / 보통 / 노력 필요)
5. 준비물
문서(Claude Docs)로 만들어줘.`,
  },
  {
    id: "reels",
    division: "class",
    name: "수업 툴 개발팀",
    short: "tool.dev",
    icon: "🛠️",
    task: "수업용 웹 툴 · 게임 만들기",
    report: "전자칠판에서 바로 여는 수업 툴을 만들었어요.",
    keywords: ["툴", "개발", "게임", "웹앱", "도구", "프로그램"],
    example: "예: 모둠별 점수판 + 타이머, 전자칠판에서 크게",
    order: `너는 내 AI 오피스 수업 부서의 "수업 툴 개발팀"이야.

수업에서 쓸 도구를 만들어줘: {요청}

조건
- 전자칠판과 태블릿에서 바로 열리는 HTML 한 파일로 (인터넷이 없어도 돌아가면 더 좋아).
- 큰 글씨, 큰 버튼. 초등학생이 설명 없이 쓸 수 있게.
- 수업 주제에 어울리는 디자인으로.
- 다 만들면 수업에서 쓰는 법을 3줄로 알려줘.`,
  },
  {
    id: "carousel",
    division: "home",
    name: "수학팀",
    short: "math.check",
    icon: "➗",
    task: "교재 진도 점검 · 주간 점검",
    report: "교재별 진도와 주간 점검 결과로 다음 주 분량을 정했어요.",
    keywords: ["수학", "교재", "진도", "오답", "연산", "도형"],
    example: "예: 이번 주 점검해줘. 숙제 시간이 길어졌고 도형 문제를 자꾸 감으로 풀어요.",
    order: `너는 내 AI 오피스 홈스쿨링 부서의 "수학팀"이야. 초4 우리 아이의 수학 학습을 관리해줘.

요청: {요청}

먼저 읽을 것
- 내 Claude 시트 "수학 학습 관리표": {수학관리표}
  · "교재 현황" 탭: 과정 / 교재 / 하는 곳(학원·집) / 역할 / 상태 / 메모
  · "주간 점검" 탭: 점검 항목 / 이번 주 해당 / 해당되면 이렇게
- 참고 문서 "초4 수학 진도 분석": {수학분석}

해 줄 일
1. 교재별 진도 점검: 진행 중인 교재마다 지금 어디쯤인지, 메모에 적힌 약속(분량, 시작 시기)을 잘 지키고 있는지.
2. 주간 점검: 이번 주 해당하는 항목을 확인하고, 시트의 "해당되면 이렇게"대로 조정안을 써줘.
3. 다음 주 교재별 분량 제안 (집 교재부터 무리되지 않게).
4. 약한 부분이 보이면 연습 문제를 만들어줘. 학습지는 HTML(화면에서 풀기)과 PDF(A4 인쇄용) 두 가지로.
5. 시트를 고쳐야 하면, 바꿀 칸과 내용을 먼저 보여주고 내가 확인한 뒤에 고쳐줘.`,
  },
  {
    id: "partner",
    division: "home",
    name: "영어팀",
    short: "english.club",
    icon: "🔤",
    task: "단어 · 읽기 · 말하기 루틴",
    report: "이번 주 단어 10개와 읽기 글을 준비했어요.",
    keywords: ["영어", "단어", "english", "회화"],
    example: "예: 하루 20분 영어 루틴. 지금은 쉬운 리더스북 읽는 정도예요.",
    order: `너는 내 AI 오피스 홈스쿨링 부서의 "영어팀"이야. 초4 우리 아이의 영어를 도와줘.

요청: {요청}
(아이 수준이 안 적혀 있으면 먼저 몇 가지 물어봐줘.)

해 줄 일
- 하루 15~20분 루틴을 짜줘 (단어 · 읽기 · 듣기 · 말하기).
- 이번 주 단어 10개 (뜻과 예문), 아이 수준에 맞는 읽기 글 1개, 소리 내어 말해볼 문장 3개.
- 학습지가 필요하면 HTML(화면에서 풀기)과 PDF(A4 인쇄용) 두 가지로.`,
  },
  // ── 3줄 ──
  {
    id: "finance",
    division: "class",
    name: "디자인팀",
    short: "design.studio",
    icon: "🎨",
    task: "슬라이드 PPT·HTML · 학습지 HTML·PDF",
    report: "주제에 맞춘 디자인으로 슬라이드와 학습지를 두 가지 버전씩 만들었어요.",
    keywords: ["디자인", "슬라이드", "ppt", "피피티", "학습지", "pdf"],
    example: "예: '두더지 잡기' 수업 슬라이드 8장 + 활동 학습지 1장 (5학년)",
    order: `너는 내 AI 오피스 수업 부서의 "디자인팀"이야.

만들 자료: {요청}

디자인
- 정해진 템플릿을 쓰지 말고, 수업 주제와 대상 학년에 어울리는 색 · 글꼴 · 그림 분위기를 그때그때 새로 정해줘.
- 만들기 전에 어떤 디자인 방향으로 갈지 2~3줄로 먼저 설명해줘.
- 글씨는 교실 뒤에서도 보이게 크게.

만들 파일
- 수업 슬라이드: ① PPT 파일(.pptx) ② HTML 슬라이드(전자칠판에서 화살표로 넘기는 한 파일)
- 학습지: ① HTML(화면에서 풀기) ② PDF(A4 인쇄용)
- 같은 자료의 두 버전은 내용이 같아야 해.`,
  },
  {
    id: "review",
    division: "class",
    name: "수업 검수팀",
    short: "check.room",
    icon: "🛡️",
    task: "학년 수준 · 시간 · 안전 · 저작권 검사",
    report: "검수 기준에 맞지 않는 곳은 고쳐서 돌려보냈어요.",
    keywords: ["검수", "검토", "확인", "저작권", "안전"],
    example: "예: 아래 교안 검수해줘 (교안 내용을 붙여넣기)",
    order: `너는 내 AI 오피스 수업 부서의 "수업 검수팀"이야.

검수할 자료: {요청}

이 기준으로 확인해줘
- 대상 학년에 맞는 어휘와 난이도
- 수업 시간 안에 끝나는 분량
- 안전 (활동, 기기, 준비물)
- 이미지·자료 저작권
- 오탈자
- 학생이 활동 안내만 보고 혼자 이해할 수 있는지

결과: 통과한 것 / 고칠 것(어디를 어떻게) 표로 정리해줘.`,
  },
  {
    id: "ops",
    division: "home",
    name: "과학·사회팀",
    short: "explore.lab",
    icon: "🔬",
    task: "교과 탐구 · 실험 · 체험학습",
    report: "집에서 할 실험 1개와 주말 체험 장소를 골랐어요.",
    keywords: ["과학", "사회", "실험", "탐구", "체험"],
    example: "예: 4학년 과학 '물의 상태 변화' 집에서 할 실험",
    order: `너는 내 AI 오피스 홈스쿨링 부서의 "과학·사회팀"이야. 초4 우리 아이의 과학·사회 탐구를 도와줘.

요청: {요청}

해 줄 일
- 4학년 교과 단원과 이어지는 집에서 할 실험·활동 1개 (준비물, 순서, 안전 주의)
- 아이와 함께 생각해볼 탐구 질문 3개
- 주말 체험학습 추천 2곳 (사는 지역을 모르면 먼저 물어봐줘)`,
  },
  {
    id: "secretary",
    division: "shared",
    name: "비서실",
    short: "secretary.hq",
    icon: "📋",
    task: "두 부서 보고 모아 최종 브리핑",
    report: "두 부서 상태를 모아 결정할 것만 남겨드려요.",
    keywords: ["비서", "비서실", "브리핑 정리"],
    example: "예: 오늘 한 일 — 수업 교안 완성, 아이 수학 오답 정리 / 내일 — 5학년 수업",
    order: `너는 내 AI 오피스의 "비서실장"이야. 오늘 하루를 정리해줘.

오늘 내용: {요청}

정리 방법
- 수업 부서 / 홈스쿨링 부서로 나눠서: 오늘 끝난 것, 내일 할 것, 내가 결정할 것(최대 2개)
- 맨 끝에 따로:
  · 내일 수업 준비물 체크리스트
  · 아이 오늘 할 일 체크리스트`,
  },
];

/**
 * 직원 명단.
 * dept = 위 부서 id / rank: "lead"(팀장) 또는 "member"(팀원)
 * colors = [머리색, 옷색, 포인트색]
 * thoughts = 자리를 비웠을 때 머리 위에 뜨는 혼잣말
 */
export type StaffEntry = {
  dept: string;
  rank: "lead" | "member";
  name: string;
  role: string;
  colors: [string, string, string];
  thoughts: string[];
  callsign?: string;
};

export const STAFF_LIST: StaffEntry[] = [
  // ── 📚 수업 부서 ──
  // 자료 탐색팀
  { dept: "research", rank: "lead", name: "김서연", role: "자료 탐색 팀장", callsign: "김탐색",
    colors: ["#6b3d34", "#fff3b0", "#ff8fc0"],
    thoughts: ["이 영상, 공식 채널 거 맞나 확인하자.", "출처 없는 자료는 후보에서 빼요.", "초등학생이 봐도 괜찮은 내용인지부터."] },
  { dept: "research", rank: "member", name: "오태윤", role: "영상·기사 리서처",
    colors: ["#2f2a3d", "#c9b8ff", "#b8f0dd"],
    thoughts: ["5분 넘는 영상은 잘라 쓸 구간을 적어두자.", "무료로 쓸 수 있는 툴인지 체크."] },
  { dept: "research", rank: "member", name: "하은채", role: "참고 활동 조사",
    colors: ["#8a4a3c", "#b8f0dd", "#ff8fc0"],
    thoughts: ["다른 선생님들은 이 주제로 뭘 했을까?", "교실에서 바로 따라 할 수 있는 활동 위주로."] },

  // 수업 기획팀
  { dept: "brand", rank: "lead", name: "최아름", role: "수업 기획 팀장", callsign: "최기획",
    colors: ["#c26e4b", "#ff8fc0", "#fff3b0"],
    thoughts: ["아이디어는 5개, 고르는 건 점수로.", "도입 5분 안에 아이들 눈이 반짝여야 해요.", "준비가 너무 복잡하면 탈락."] },
  { dept: "brand", rank: "member", name: "정유진", role: "활동 아이디어",
    colors: ["#7b4a2f", "#b8f0dd", "#ff8fc0"],
    thoughts: ["모둠 활동으로 바꾸면 더 재밌겠다.", "만들기 시간이 부족하진 않을까?"] },
  { dept: "brand", rank: "member", name: "배시현", role: "차시 흐름 설계",
    colors: ["#2c2638", "#fff3b0", "#c9b8ff"],
    thoughts: ["정리 시간 5분은 꼭 남겨야 해요.", "40분 안에 끝나는지 다시 계산."] },

  // 교안 작성팀
  { dept: "strategy2", rank: "lead", name: "한도빈", role: "교안 작성 팀장", callsign: "한교안",
    colors: ["#8b534a", "#fff3b0", "#ff8fc0"],
    thoughts: ["발문은 아이 눈높이로 짧게.", "학습 목표가 한 문장으로 안 서면 다시."] },
  { dept: "strategy2", rank: "member", name: "조민서", role: "발문·활동 안내",
    colors: ["#33304a", "#ff8fc0", "#b8f0dd"],
    thoughts: ["예상 반응도 미리 적어두자.", "활동 안내는 그대로 읽어줘도 되게."] },

  // 수업 툴 개발팀
  { dept: "reels", rank: "lead", name: "송리원", role: "수업 툴 개발 팀장", callsign: "송개발",
    colors: ["#2c2638", "#ff8fc0", "#ff8fc0"],
    thoughts: ["전자칠판에선 버튼이 커야 해요.", "인터넷 끊겨도 돌아가게 만들자."] },
  { dept: "reels", rank: "member", name: "권지호", role: "웹 툴 개발",
    colors: ["#4a3a2a", "#fff3b0", "#b8f0dd"],
    thoughts: ["태블릿에서도 눌리는지 확인.", "점수판에 효과음 넣으면 좋아하겠다."] },
  { dept: "reels", rank: "member", name: "유세아", role: "게임 기획",
    colors: ["#7a3f58", "#c9b8ff", "#ff8fc0"],
    thoughts: ["규칙은 한 화면에 다 보이게.", "지는 팀도 웃을 수 있게 만들자."] },

  // 디자인팀
  { dept: "finance", rank: "lead", name: "이가림", role: "디자인 팀장", callsign: "이디자",
    colors: ["#d88d68", "#c9b8ff", "#c9b8ff"],
    thoughts: ["이번 주제엔 어떤 색이 어울릴까?", "템플릿 말고 주제에 맞게 새로.", "교실 뒤에서도 보이는 글씨 크기!"] },
  { dept: "finance", rank: "member", name: "남주하", role: "슬라이드 (PPT·HTML)",
    colors: ["#3a2f4d", "#ffe6f2", "#ff8fc0"],
    thoughts: ["PPT랑 HTML 내용이 똑같은지 맞춰보자.", "한 장에 글은 세 줄까지."] },
  { dept: "finance", rank: "member", name: "표하늘", role: "학습지 (HTML·PDF)",
    colors: ["#274a44", "#fff3b0", "#b8f0dd"],
    thoughts: ["PDF는 A4 한 장에 딱 맞게.", "답 쓰는 칸은 넉넉하게."] },

  // 수업 검수팀
  { dept: "review", rank: "lead", name: "윤규아", role: "수업 검수 팀장", callsign: "윤검수",
    colors: ["#2d4b46", "#b8f0dd", "#b8f0dd"],
    thoughts: ["이 단어, 3학년이 알까?", "이미지 저작권부터 확인해요."] },
  { dept: "review", rank: "member", name: "강태오", role: "시간·안전 검사",
    colors: ["#463227", "#ffe6f2", "#b8f0dd"],
    thoughts: ["가위 쓰는 활동이면 안전 안내 필수.", "이 분량이면 40분 넘겠는데요."] },

  // ── 🏡 홈스쿨링 부서 ──
  // 학습 컨설팅팀
  { dept: "strategy1", rank: "lead", name: "박보라", role: "학습 컨설팅 팀장", callsign: "박컨설",
    colors: ["#372b4a", "#c9b8ff", "#c9b8ff"],
    thoughts: ["하루 공부 시간이 무리되진 않는지.", "잘한 점부터 하나 찾아주자.", "쉬는 날도 계획에 넣어요."] },
  { dept: "strategy1", rank: "member", name: "임다혜", role: "생활 습관 코치",
    colors: ["#5a3450", "#fff3b0", "#ff8fc0"],
    thoughts: ["잠드는 시간이 늦어지면 다음 날 집중이 떨어져요.", "스스로 체크하는 습관 만들기."] },

  // 국어·독서팀
  { dept: "qa", rank: "lead", name: "문세라", role: "국어·독서 팀장", callsign: "문독서",
    colors: ["#6c3a55", "#c9b8ff", "#fff3b0"],
    thoughts: ["재미있게 읽은 책이 최고의 책.", "읽고 나서 한 줄이라도 써보자."] },
  { dept: "qa", rank: "member", name: "백가온", role: "글쓰기 코치",
    colors: ["#5d3a2c", "#b8f0dd", "#c9b8ff"],
    thoughts: ["첫 문장만 같이 써주면 술술 써요.", "맞춤법보다 생각을 먼저 칭찬."] },

  // 수학팀 (수학 학습 관리표 기준)
  { dept: "carousel", rank: "lead", name: "오재민", role: "수학 팀장", callsign: "오수학",
    colors: ["#313b56", "#fff3b0", "#fff3b0"],
    thoughts: ["수학 학습 관리표부터 열어보자.", "오답이 늘면 집 교재 분량부터 줄여요.", "진도보다 정확도가 먼저."] },
  { dept: "carousel", rank: "member", name: "심우진", role: "교재 진도 관리",
    colors: ["#4b3b2c", "#b8f0dd", "#c9b8ff"],
    thoughts: ["문해길 심화는 하루 2문제, 지치면 1문제.", "최상위쎈 5-1은 겨울방학에 시작."] },
  { dept: "carousel", rank: "member", name: "여름", role: "주간 점검",
    colors: ["#6b4a2f", "#c9b8ff", "#fff3b0"],
    thoughts: ["도형 문제, 각도 옆에 근거 썼나?", "조건에 밑줄 그었는지 체크!"] },

  // 영어팀
  { dept: "partner", rank: "lead", name: "정파랑", role: "영어 팀장", callsign: "정잉글",
    colors: ["#563a32", "#b8f0dd", "#b8f0dd"],
    thoughts: ["하루 20분, 매일이 중요해요.", "소리 내어 읽기 3번!"] },
  { dept: "partner", rank: "member", name: "구예성", role: "단어·읽기",
    colors: ["#452d3f", "#c9b8ff", "#fff3b0"],
    thoughts: ["단어는 예문이랑 같이 외워요.", "좋아하는 주제의 글로 골라주자."] },

  // 과학·사회팀
  { dept: "ops", rank: "lead", name: "안도현", role: "과학·사회 팀장", callsign: "안탐구",
    colors: ["#3b3b49", "#b8f0dd", "#b8f0dd"],
    thoughts: ["교과서 실험, 집에서도 할 수 있어요.", "왜 그럴까? 질문부터 던져보자."] },
  { dept: "ops", rank: "member", name: "천유나", role: "체험학습 기획",
    colors: ["#573049", "#fff3b0", "#ff8fc0"],
    thoughts: ["이번 주말엔 어디 가볼까?", "사회 단원이랑 이어지는 장소면 더 좋고."] },

  // ── 📋 비서실 ──
  { dept: "secretary", rank: "lead", name: "김세리", role: "비서실장", callsign: "김비서",
    colors: ["#7a453c", "#c9b8ff", "#c9b8ff"],
    thoughts: ["대표님이 결정할 것만 추립니다.", "수업 준비물이랑 아이 할 일, 따로 정리!"] },
  { dept: "secretary", rank: "member", name: "홍보람", role: "브리핑 정리",
    colors: ["#334a3a", "#ffe6f2", "#fff3b0"],
    thoughts: ["부서별로 묶어서 올릴게요.", "막힌 건 먼저 보고해요."] },
];

/**
 * 오늘의 대표 결재 (회의실에 올라오는 안건 2개)
 */
export const APPROVAL = {
  badge: "결재 2건",
  title: "이번 주 수업안 + 우리 아이 주간 계획",
  desc: "수업 기획팀과 학습 컨설팅팀이 검수까지 마친 안을 올렸어요.",
  items: [
    "📚 수업안 TOP 1 — 활동 아이디어 5개 중 1위 (92점)",
    "🏡 주간 학습 계획 — 주간 점검 결과로 수학 분량 조정",
    "🛡️ 수업 검수팀 통과",
  ],
  /** 회의실에서 팀장들이 하는 말 */
  classLine: "수업안 TOP 1은 92점이에요. 준비도 간단해요!",
  homeLine: "주간 계획도 올렸어요. 수학 분량을 조금 조정했어요.",
  approveLabel: "둘 다 승인하기",
};

/**
 * 결과물 창고에 보여줄 오늘의 산출물 (하루가 끝나면 '오늘 완성'으로 바뀌어요)
 */
export const OUTPUTS = [
  { name: "수업 교안", dept: "strategy2" },
  { name: "수업 슬라이드 (PPT · HTML)", dept: "finance" },
  { name: "학습지 (HTML · PDF)", dept: "finance" },
  { name: "수업용 웹 툴", dept: "reels" },
  { name: "우리 아이 주간 학습 계획", dept: "strategy1" },
  { name: "수학 주간 점검 · 다음 주 분량", dept: "carousel" },
];

/**
 * 아직 준비가 안 된 팀 → 화면에 "연동 대기"(회색)로 표시돼요.
 * 예: { carousel: "이번 주 수학 관리표 업데이트" }
 * 지금은 모든 팀이 바로 일해요.
 */
export const PENDING_INTEGRATIONS: Record<string, string> = {};

/**
 * 결과 보관함 링크 (Notion, 구글 드라이브 등). 비워두면 버튼이 숨겨져요.
 */
export const STORAGE_LINK = "";
