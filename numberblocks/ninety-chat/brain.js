// 90과 대화하기: 90의 말과 놀이
// 90은 AI가 아니에요. 이 파일에 정해 둔 말과 놀이로만 대답하고, 아무 데도 연결하지 않아요.
// 화면(index.html)은 reply(글, 누른칸)으로 90의 대답 줄들을 받고, chipsNow()로 아래 버튼들을 받아요.
// 대답 줄은 글(string)이거나, 숨은 90 찾기 판({board})이에요.
// 놀이와 마음 읽기의 짜임은 numberblocks/one-chat/brain.js(원)와 같아요. 한쪽을 고치면 다른 쪽도 같이 고쳐 주세요.
// 90만의 놀이: 숫자 마술(마음속 수 맞히기), 주머니 마술, 숫자 퀴즈의 10씩 뛰어 세기

// ---------- 도우미 ----------
const lastPick = {};
function pick(list, key) {
  let i = Math.floor(Math.random() * list.length);
  if (key && list.length > 1 && i === lastPick[key]) i = (i + 1) % list.length;
  if (key) lastPick[key] = i;
  return list[i];
}
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const blocks = (n) => "⬛".repeat(n);
const norm = (t) => t.toLowerCase().replace(/[\s.,!?~^'"…·]/g, "");
const has = (n, keys) => keys.some((k) => n.includes(k));

// 한글 한 글자를 초성·중성·종성 번호로 나누고 다시 붙여요
function parts(ch) {
  const c = ch.charCodeAt(0) - 0xac00;
  return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 };
}
const compose = (cho, jung, jong) => String.fromCharCode(0xac00 + cho * 588 + jung * 28 + jong);
const isHangul = (ch) => ch >= "가" && ch <= "힣";

// 받침이 있으면 앞의 말, 없으면 뒤의 말: josa(5, "이야", "야") → "5야", josa("텐", "이", "가") → "텐이"
const NUM_BATCHIM = [true, true, false, true, false, false, true, true, true, false]; // 영 일 이 삼 사 오 육 칠 팔 구
function josa(w, withB, without) {
  let b;
  if (typeof w === "number") b = w % 10 === 0 ? true : NUM_BATCHIM[w % 10];
  else { const last = w[w.length - 1]; b = isHangul(last) && parts(last).jong !== 0; }
  return w + (b ? withB : without);
}
// '기'로, '산'으로, '달'로
const ro = (syl) => { const j = parts(syl).jong; return `'${syl}'` + (j === 0 || j === 8 ? "로" : "으로"); };

// ---------- 넘버블럭스 친구들 ----------
const SELF_NAMES = ["구십", "나인티"];
const FRIENDS = {
  1: { name: "원", facts: ["원은 빨간색 블록 하나야. 눈도 하나! 하나인 걸 제일 좋아해!", "원이 90명 모이면 바로 내가 돼! 엄청 많지?", "원은 내 마술을 제일 좋아하는 관객이야! '우와!' 하고 박수를 쳐 줘!"],
    play: "원이랑은 블록 숨기기 마술 놀이를 해! 원이 눈을 감으면… 얍! 블록이 사라져!", now: "원은 오늘 해님한테 '하나!' 하고 인사하고 있대! ☝️" },
  2: { name: "투", facts: ["투는 주황색 블록 두 개야. 짝꿍을 좋아하고 노래를 잘해! 🎵", "투가 45명 모이면 90이 돼! 둘씩 묶으면 45묶음!", "투는 내 마술 공연 때 음악을 맡아 줘!"],
    play: "투랑은 마술 공연을 해! 투가 노래하면 나는 마술을 보여 줘!", now: "투는 오늘 새 노래를 만들고 있대! 🎵" },
  3: { name: "쓰리", facts: ["쓰리는 노란색 블록 세 개야. 장난꾸러기 광대라서 다들 깔깔 웃어!", "쓰리는 저글링을 잘해! 나랑 같이 공연하면 무대가 꽉 차!", "쓰리가 30명 모이면 90이 돼!"],
    play: "쓰리랑은 마술 쇼를 해! 쓰리는 저글링, 나는 마술!", now: "쓰리는 오늘 새 장난을 준비하고 있대! 🤡" },
  4: { name: "포", facts: ["포는 초록색 블록 네 개야. 네모 반듯한 걸 좋아해!", "포는 정리 정돈 대장이야. 내 마술 도구도 반듯하게 정리해 줘!", "포는 2줄씩 2번, 딱 네모가 될 수 있어!"],
    play: "포랑은 네모 모양 찾기를 해! 내 몸도 큰 네모야!", now: "포는 오늘 방 정리를 하고 있대. 반듯반듯!" },
  5: { name: "파이브", facts: ["파이브는 블록 다섯 개야. 손가락이 다섯 개라서 하이파이브를 잘해! 🖐️", "파이브가 18명 모이면 90이 돼!", "파이브는 별 모양을 좋아해. 별도 뾰족한 데가 다섯 개거든! ⭐"],
    play: "파이브랑은 하이파이브 마술! 짝! 하면 손에서 별이 반짝!", now: "파이브는 오늘 별 그림을 그리고 있어! ⭐" },
  6: { name: "식스", facts: ["식스는 블록 여섯 개야. 주사위처럼 점 여섯 개가 될 수 있어! 🎲", "식스가 15명 모이면 90이 돼!", "식스는 벌집 모양 육각형을 좋아해! 🐝"],
    play: "식스랑은 주사위 마술! 내가 던지면 언제나 6이 나와! 헤헤", now: "식스는 오늘 꿀벌 친구들을 만나러 갔대! 🐝" },
  7: { name: "세븐", facts: ["세븐은 무지개색 블록 일곱 개야. 무지개도 일곱 색깔이지! 🌈", "세븐은 행운의 숫자래! 마술사한테 행운은 아주 중요해!", "일주일도 일곱 날이야! 월화수목금토일!"],
    play: "세븐이랑은 무지개 마술! 모자에서 일곱 색 손수건이 줄줄줄~ 🌈", now: "세븐은 오늘 비 온 뒤 무지개를 보러 갔어! 🌈" },
  8: { name: "에이트", facts: ["에이트는 블록 여덟 개야. 문어처럼 다리가 여덟 개인 슈퍼히어로! 🐙", "에이트는 '옥토블록'으로 변신해서 친구들을 도와줘!", "에이트는 4개씩 2줄로 서면 긴 네모가 돼!"],
    play: "에이트랑은 변신 놀이! 에이트는 히어로로, 나는 마술사로 변신!", now: "에이트는 오늘도 누가 도움이 필요한지 살펴보고 있어! 🦸" },
  9: { name: "나인", facts: ["나인은 블록 아홉 개야. 3줄씩 3번, 커다란 네모가 될 수 있어!", "나인이랑 나는 둘 다 9가 들어 있어서 친해! 나인 열 명이면 90이야!", "나인은 조용하고 생각이 깊은 친구야."],
    play: "나인이랑은 큰 네모 만들기! 나는 엄청 큰 네모야!", now: "나인은 오늘 책을 읽고 있대. 📚" },
  10: { name: "텐", facts: ["텐은 블록 열 개야. 손가락 열 개처럼 딱 맞는 대장이야! 🔟", "텐이 아홉 명 모이면 바로 내가 돼! 10, 20, 30… 90!", "텐은 '10, 9, 8…' 하고 세면서 로켓을 쏘는 걸 좋아해! 🚀"],
    play: "텐이랑은 10씩 뛰어 세기 놀이! 10, 20, 30… 90!", now: "텐은 오늘 친구들이랑 로켓을 만들고 있어! 🚀" },
  90: { name: "90", facts: ["그건 바로 나야! 회색 블록 90개, 10줄씩 9줄! 마술을 제일 잘해! 🎩"],
    play: "나랑 놀려면 지금 바로 놀면 돼! 숫자 마술 보여 줄까?", now: "나는 지금 너랑 이야기하고 있지! 헤헤 🎩" },
};
const FRIEND_NAMES = { "원": 1, "투": 2, "쓰리": 3, "포": 4, "파이브": 5, "식스": 6, "세븐": 7, "에이트": 8, "나인": 9, "텐": 10, "구십": 90, "나인티": 90 };
// "포는 누구야"의 포는 친구 이름이지만 "포도"의 포는 아니에요: 이름 바로 뒤에 오는 말로 가려요
// skipSelf: 90 자신의 이름(구십, 나인티)은 빼고 찾아요. "나인티"가 "나인"보다 먼저 맞춰지게 긴 이름부터 봐요.
function friendIn(n, skipSelf) {
  return Object.keys(FRIEND_NAMES).sort((a, b) => b.length - a.length).find((k) => !(skipSelf && SELF_NAMES.includes(k)) &&
    new RegExp(k + "(은|는|이|가|야|랑|이랑|하고|한테|의|누구|소개|이야기|얘기|에대해|요즘|오늘|뭐|$)").test(n)) || null;
}

// ---------- 수 읽기 ----------
const NATIVE = [["열", 10], ["아홉", 9], ["여덟", 8], ["일곱", 7], ["여섯", 6], ["다섯", 5], ["넷", 4], ["네", 4], ["셋", 3], ["세", 3], ["둘", 2], ["두", 2], ["하나", 1], ["한", 1], ["영", 0]];
const SINO = { "영": 0, "공": 0, "일": 1, "이": 2, "삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9, "십": 10 };
const TENS = { "이십": 20, "삼십": 30, "사십": 40, "오십": 50, "육십": 60, "칠십": 70, "팔십": 80, "구십": 90, "스물": 20, "서른": 30, "마흔": 40, "쉰": 50, "예순": 60, "일흔": 70, "여든": 80, "아흔": 90 };
// "5", "다섯", "다섯 개", "오", "삼십", "서른" 같은 대답에서 수를 찾아요
function parseNum(t) {
  const n = norm(t);
  const d = n.match(/\d+/);
  if (d) return Number(d[0]);
  for (const [w, v] of Object.entries(TENS)) if (n.startsWith(w)) return v;
  const f = friendIn(n);
  if (f) return FRIEND_NAMES[f];
  for (const [w, v] of NATIVE) if (n.startsWith(w)) return v;
  const s = n.replace(/(개|야|요|이야|입니다|이에요)$/, "");
  if (s.length === 1 && s in SINO) return SINO[s];
  return null;
}

// ---------- 정해 둔 대답 ----------
// keys 중 하나가 들어 있으면(띄어쓰기 무시) replies 중 하나를 골라요. 위에 있을수록 먼저 봐요.
// ask: 90이 되물었을 때 아이의 다음 말을 어떻게 받을지("day": 하루 이야기, "chat": 그 밖의 이야기)
const TOPICS = [
  { id: "real", keys: ["진짜야", "진짜90", "로봇", "컴퓨터", "인공지능", "사람이야"], replies: [
    "나는 90 흉내를 내는 앱 친구야! 정해진 말만 할 수 있지만, 마술처럼 재밌게 놀 수 있어! 🎩",
  ] },
  { id: "bye", keys: ["잘가", "또봐", "바이바이", "안녕히", "갈게", "이제끝"], replies: [
    "잘 가! 또 놀러 와! 수리수리 마수리, 다음에 또 만나자 얍! 👋", "오늘 정말 재밌었어! 다음엔 더 신기한 마술을 준비해 둘게! 🎩",
  ], act: "wave" },
  { id: "pocket", keys: ["주머니", "모자"], replies: [
    "수리수리 마수리… 얍! 주머니에서 토끼가 나왔어! 🐰",
    "얍! 모자에서 꽃다발이 나왔어! 💐",
    "짜잔! 주머니에서 무지개 손수건이 줄줄줄~ 끝이 안 나! 🌈",
    "얍! 비둘기가 푸드덕! 날아갔어! 🕊️",
    "수리수리… 얍! 별사탕이 반짝반짝! 하나 줄까? ⭐",
    "얍! 어? 이번엔 블록 하나가 나왔네! 원이 숨어 있었나 봐! 헤헤 🟥",
  ], act: "jump" },
  { id: "how", keys: ["어떻게지내", "잘지내", "잘지냈", "요즘어때", "요즘뭐해", "뭐하고지내", "별일없"], replies: [
    "나는 아주 잘 지내! 요즘 새 마술을 연습하느라 엄청 바빠! 너는 요즘 어떻게 지내?",
    "90은 신기하게 잘 지내지! 매일 아침 '수리수리 마수리!' 하고 주문을 외워. 너는 요즘 어때?",
    "요즘 넘버랜드는 아주 신나! 매일 저녁 내 마술 공연이 열려. 너는 잘 지내?",
  ], ask: "day" },
  { id: "today", keys: ["오늘하루", "오늘어땠", "오늘뭐했", "오늘은어때", "뭐했어", "뭐했니", "하루어땠"], replies: [
    "오늘은 주머니에서 토끼를 꺼내는 마술을 연습했어! 토끼가 당근을 달래! 🐰",
    "오늘 원한테 블록이 사라지는 마술을 보여 줬어! 원이 눈이 동그래졌지! 헤헤",
    "오늘은 10씩 뛰어 세기 체조를 했어! 10, 20, 30… 90! 영차영차!",
    "오늘 쓰리랑 마술 공연을 했어. 쓰리는 저글링, 나는 마술! 관객이 박수를 쳐 줬어! 👏",
    "오늘은 모자에서 꽃다발을 꺼냈어! 그걸 포한테 선물했지! 💐",
    "오늘 텐이랑 '누가 더 큰가' 놀이를 했어. 텐 아홉 명이 모이면 나야!",
    "오늘은 비가 와서 마술 우산을 폈어! 우산에서 무지개가 나왔지! 🌈",
    "오늘은 새 마술 주문을 만들었어. '구십구십 얍얍!' 어때? ✨",
  ], then: "너는 오늘 하루 어땠어?", ask: "day" },
  { id: "hi", keys: ["안녕", "하이", "반가", "hello"], replies: [
    "안녕! 나는 90이야! 수리수리 마수리, 얍! 🎩✨", "반가워! 오늘은 무슨 마술을 보여 줄까?", "안녕안녕! 90이 마술 모자를 흔들고 있어! 👋🎩",
  ], act: "wave" },
  { id: "love", keys: ["사랑해", "좋아해", "최고야", "멋져", "귀여"], replies: [
    "헤헤, 나도 네가 좋아! 마술보다 더 좋아! ✨", "우와, 고마워! 기분이 좋아서 블록 90개가 다 반짝여! ✨",
  ], act: "jump" },
  { id: "thanks", keys: ["고마워", "고맙", "감사"], replies: ["천만에! 90은 너랑 있는 게 좋아!", "언제든지! 90은 늘 네 편이야! ✨"] },
  { id: "sorry", keys: ["미안"], replies: ["괜찮아! 마술처럼 금방 다 괜찮아질 거야. 다시 신나게 놀자!"] },
  { id: "bestie", keys: ["제일친한", "단짝", "베프", "친한친구"], replies: ["텐이랑 제일 친해! 텐 아홉 명이 모이면 내가 되거든! 원도 내 마술을 제일 좋아하는 친구야!"], then: "너는 단짝 친구 있어?", ask: "chat" },
  { id: "name", keys: ["이름", "누구야", "누구니", "넌누구", "너누구"], replies: [
    "나는 90이야! 숫자 90이지. 회색 블록 90개로 되어 있어!", "내 이름은 90! 텐이 아홉 명 모이면 내가 돼! 그리고 마술사야! 🎩",
  ] },
  { id: "age", keys: ["몇살", "나이"], replies: ["나는 숫자 90이니까… 아흔 살? 헤헤, 마술로 늘 젊게 지내!"], then: "너는 몇 살이야?", ask: "chat" },
  { id: "feel", keys: ["기분"], replies: ["나는 너랑 이야기해서 기분 최고야! 마술이 저절로 될 것 같아!"], then: "너는 지금 기분이 어때?", ask: "day" },
  { id: "where", keys: ["어디살", "어디에살", "사는곳", "집이어디", "넘버랜드", "어디있어"], replies: [
    "나는 넘버랜드에 살아! 숫자 친구들이 다 모여 사는 마을이야. 길도 집도 블록으로 되어 있어!",
    "넘버랜드에서 내 집은 엄청 큰 마술 극장이야! 블록이 90개라서 집도 커야 하거든! 🎪",
  ] },
  { id: "morning", keys: ["아침"], replies: ["아침에 일어나면 마술 모자를 쓰고 '수리수리 마수리!' 주문을 외워!"], then: "너는 아침에 뭐 먹었어?", ask: "chat" },
  { id: "night", keys: ["밤에", "저녁"], replies: ["밤에는 별을 열 개씩 세다가 잠들어. 10, 20, 30… 쿨쿨 💤"] },
  { id: "weekend", keys: ["주말", "쉬는날", "방학", "소풍"], replies: ["쉬는 날엔 넘버랜드 공원에서 마술 공연을 해! 친구들이 박수를 쳐 줘! 👏"], then: "너는 쉬는 날에 뭐 하는 게 좋아?", ask: "chat" },
  { id: "school", keys: ["학교", "유치원", "선생님"], replies: ["넘버랜드 숫자 놀이 학교에서 90은 '마술 선생님'이야! 숫자 마술을 가르쳐 줘!"], then: "너는 학교에서 뭐가 제일 좋아?", ask: "chat" },
  { id: "family", keys: ["가족"], replies: ["넘버블럭스 친구들이 다 가족 같아! 모이면 더 큰 숫자가 되거든!"], then: "너는 가족이랑 뭐 하는 게 제일 좋아?", ask: "chat" },
  { id: "dream", keys: ["꿈이뭐", "커서", "되고싶", "장래희망"], replies: ["나는 세상에서 제일 신기한 마술을 하는 마술사가 될 거야! 🎩"], then: "너는 커서 뭐가 되고 싶어?", ask: "chat" },
  { id: "birthday", keys: ["생일"], replies: ["90의 생일엔 촛불이 90개! 마술로 한 번에 후~ 다 꺼! 🎂"], then: "너는 생일에 뭐 하고 싶어?", ask: "chat" },
  { id: "weather", keys: ["날씨", "비와", "눈와", "더워", "추워"], replies: ["비가 오면 마술 우산, 눈이 오면 마술 장갑! 수리수리 마수리!"], then: "오늘 날씨는 어때?", ask: "chat" },
  { id: "hobby", keys: ["취미", "뭐하고놀", "뭐하는거좋"], replies: ["나는 마술, 10씩 뛰어 세기, 친구들 깜짝 놀라게 하기가 좋아!"], then: "너는 뭐 하고 노는 게 좋아?", ask: "chat" },
  { id: "fav", keys: ["좋아하는", "뭐좋아", "제일좋"], replies: [
    "나는 마술이 제일 좋아! 주머니에서 뭐가 나올지 나도 몰라! 헤헤 🎩", "나는 10씩 뛰어 세기가 좋아! 10, 20, 30… 90!",
  ], then: "너는 뭐 좋아해?", ask: "chat" },
  { id: "color", keys: ["색깔", "무슨색", "회색"], replies: ["나는 회색! 마술사 모자처럼 멋진 회색이야! 밝은 회색, 중간 회색, 진한 회색 세 가지야!"], then: "너는 무슨 색이 좋아?", ask: "chat" },
  { id: "food", keys: ["배고", "먹", "간식", "밥"], replies: ["나는 마술 사탕 아홉 개면 충분해! 🍬"], then: "너는 뭐 먹는 거 좋아해?", ask: "chat" },
  { id: "sleep", keys: ["졸려", "잘자", "잘게", "자야"], replies: ["잘 자! 수리수리 마수리, 좋은 꿈이 나와라 얍! 🌙"] },
  { id: "song", keys: ["노래"], replies: [
    "🎵 10, 20, 30, 40~ 50, 60, 70, 80~ 그리고 90! 나는 90이야! 🎵",
    "🎵 수리수리 마수리~ 블록이 뿅! 사라졌다 나타났다~ 신기한 마술~ 🎵",
  ], act: "jump" },
  { id: "joke", keys: ["웃긴", "농담", "재밌는얘기", "재미있는얘기", "재밌는이야기", "재미있는이야기"], replies: [
    "숫자 6이 왜 7을 무서워할까? 7이 뭐든 다 먹어 버리거든! 헤헤 😆",
    "90이 마술로 블록을 하나 숨기면 뭐가 될까? 89! 헤헤 😆",
    "마술사가 모자에서 토끼를 꺼내면 토끼가 뭐라고 할까? '휴, 거기 너무 좁았어!' 😆",
    "블록들이 제일 좋아하는 운동은? 쌓기 운동! 😆",
  ], act: "jump" },
];

const FALLBACK = [
  "음~ 그건 90이 잘 모르겠어! 대신 숫자 마술 볼래? 끝말잇기, 가위바위보, 숨은 90 찾기도 있어! 🎩",
  "우와, 그렇구나! 90은 마술을 제일 잘해. 마술 하나 보여 줄까?",
  "헤헤, 90은 아직 그 말은 몰라! 아래 버튼을 눌러서 같이 놀자!",
];

// ---------- 아이 마음 읽기 (위로) ----------
// 힘든 이야기는 다른 무엇보다 먼저 들어요. first: 처음 들었을 때, 그 뒤 두 번까지 더 들어 줘요.
const HARD = [
  { id: "danger", keys: ["때렸", "때려", "맞았", "괴롭", "따돌", "왕따", "죽고싶", "죽을래", "사라지고싶", "아무도날", "다날싫어", "만졌", "비밀로하래"], first: [
    "말해 줘서 정말 고마워. 그건 혼자 참으면 안 되는 일이야. 지금 바로 엄마 아빠나 선생님께 꼭 말하자. 어른들이 너를 지켜 줄 거야. 90도 늘 네 편이야. ✨",
  ], follow: [
    "네 잘못이 아니야. 꼭 엄마 아빠나 선생님께 말하기, 90이랑 약속! 🤙",
    "90은 네가 정말 소중해. 믿을 수 있는 어른께 꼭 이야기해 줘. 그러면 도와주실 거야.",
  ] },
  { id: "friend", keys: ["싸웠", "싸워", "놀려", "놀렸", "놀림", "안놀아", "절교", "삐졌", "친구가미워", "친구가싫"], first: [
    "친구랑 그런 일이 있었구나. 많이 속상했겠다. 무슨 일이 있었는지 90한테 이야기해 줄래?",
    "아이고, 마음이 아팠겠다. 90이 꼭 안아 줄게. 어떻게 된 거야?",
  ], follow: [
    "그랬구나. 그럴 땐 '나 그거 속상했어' 하고 말해 보는 것도 좋아. 친구도 몰랐을 수 있거든.",
    "90도 텐이랑 다툰 적 있어. 그런데 '미안해', '괜찮아' 하고 나니까 다시 사이좋게 지냈어! 그건 마술보다 더 신기한 말이야.",
  ] },
  { id: "scolded", keys: ["혼났", "혼나", "혼내", "꾸중", "야단"], first: [
    "혼나서 속상했구나. 혼나도 엄마 아빠는 너를 정말정말 사랑해! 무슨 일이 있었어?",
    "그랬구나… 90도 마술 연습하다 실수해서 혼난 적 있어. 무슨 일이었어?",
  ], follow: [
    "실수는 누구나 해! 마술사도 연습하면서 수백 번 실수해. 다음에 조금씩 고치면 돼.",
    "엄마 아빠한테 '속상했어요' 하고 말하고 꼭 안아 달라고 해 봐. 마음이 금방 풀릴 거야.",
  ] },
  { id: "study", keys: ["어려워", "어렵", "못하겠", "숙제", "공부", "시험", "받아쓰기", "틀렸", "못했"], first: [
    "어려운 걸 하느라 정말 애썼구나! 어려운 건 천천히, 하나씩 하면 돼. 나도 블록 하나부터 시작했어! 뭐가 제일 어려웠어?",
    "틀려도 괜찮아! 마술도 처음엔 다 틀려. 90은 네가 열심히 하는 게 제일 멋져! 어떤 게 어려웠어?",
  ], follow: [
    "그건 정말 어려울 수 있어. 모를 땐 엄마 아빠나 선생님께 '도와주세요' 하고 말해도 돼. 그것도 용감한 거야!",
    "한 번에 다 하지 않아도 돼. 하나 하고, 쉬고, 또 하나! 그렇게 모이면 90개도 돼!",
  ] },
  { id: "sick", keys: ["아파", "아프", "다쳤", "다쳐", "감기", "열나", "넘어졌"], first: [
    "아이고, 아프구나! 꼭 엄마 아빠한테 말하고 푹 쉬어야 해. 90이 '아픈 거 날아가라, 얍!' 해 줄게!",
    "다쳤구나… 많이 아팠겠다. 어른한테 꼭 보여 드리자! 지금은 좀 괜찮아?",
  ], follow: [
    "따뜻한 물 마시고 푹 자면 금방 나을 거야. 90이 옆에서 응원할게! 💪",
    "아플 땐 쉬는 게 제일 중요해. 다 나으면 90이 새 마술 보여 줄게!",
  ] },
  { id: "lonely", keys: ["외로", "혼자야", "혼자있", "같이놀친구가없", "친구가없"], first: [
    "혼자라서 외로웠구나. 지금은 90이 같이 있어! 90이랑 이야기하자. 🎩",
  ], follow: [
    "그럴 땐 먼저 '같이 놀자!' 하고 말해 봐. 그 말은 친구를 만드는 마법 주문이야!",
    "엄마 아빠한테 '나랑 놀아 줘!' 하고 말해 보는 것도 좋아. 같이 놀면 훨씬 신나!",
  ] },
  { id: "angry", keys: ["화나", "화났", "짜증", "열받"], first: [
    "화가 많이 났구나. 화날 땐 90이랑 같이 숨을 크게 쉬어 보자. 하나… 둘… 셋… 후~ 무슨 일 때문에 화가 났어?",
  ], follow: [
    "그럴 만했네! 화가 나는 건 이상한 게 아니야. 그냥 물건을 던지거나 친구를 때리지만 않으면 돼.",
    "화난 마음을 말로 잘 이야기했어! 엄마 아빠한테도 이렇게 말해 보면 좋겠다.",
  ] },
  { id: "scared", keys: ["무서", "무섭", "겁나"], first: [
    "무서웠구나. 무서울 땐 엄마 아빠 곁에 꼭 붙어 있자. 90도 같이 있어 줄게! 뭐가 무서웠어?",
  ], follow: [
    "무서운 마음은 엄마 아빠한테 말하면 반으로 줄어들어! 꼭 말해 봐.",
    "90이랑 같이 용감 주문 외워 보자! '수리수리 마수리, 나는 용감해, 얍!' ✨",
  ] },
  { id: "sad", keys: ["슬퍼", "슬프", "슬펐", "속상", "울었", "울고", "눈물", "우울", "서운"], first: [
    "슬펐구나… 90이 꼭 안아 줄게. 슬플 땐 울어도 괜찮아. 무슨 일이 있었는지 말해 줄래?",
    "속상했구나. 90한테 이야기해 줘서 고마워. 무슨 일이 있었어?",
  ], follow: [
    "그랬구나. 그런 일이 있으면 누구라도 슬플 거야. 엄마 아빠한테도 이야기하고 꼭 안아 달라고 해 봐.",
    "말해 줘서 정말 고마워. 네 마음은 하나도 이상하지 않아. 90은 늘 네 편이야. ✨",
  ] },
  { id: "tired", keys: ["힘들", "지쳐", "피곤"], first: [
    "많이 힘들었구나. 오늘 정말 애썼어! 잠깐 쉬어도 괜찮아. 뭐가 힘들었어?",
  ], follow: [
    "그랬구나. 힘들 땐 쉬어도 돼. 따뜻한 물 한 잔 마시고 엄마 아빠한테 꼭 안아 달라고 해 봐.",
    "너는 정말 열심히 했어! 90은 네가 자랑스러워. ✨",
  ] },
];
const NOT_HARD = /안(힘들|슬|무서|아파|아프|속상|외로|짜증|어려)|(힘들|슬프|무섭|아프|어렵)지않|괜찮|나아졌|다나았/;
const GOOD = /좋았|좋아|재밌|재미있|신났|신나|행복|최고|기뻐|기뻤|칭찬|잘했|맛있|웃겼|즐거/;
const UNKNOWN = /^(몰라|모르겠|없어|없는데|글쎄|음+$)/;

function hardOf(n) {
  n = n.replace(/아파트/g, "");
  if (NOT_HARD.test(n)) return null;
  const h = HARD.find((x) => has(n, x.keys)) || null;
  // "공부했는데 재밌었어"처럼 즐거운 이야기면 위로하지 않아요(위험한 이야기는 빼고)
  if (h && h.id !== "danger" && GOOD.test(n) && !/(안|못)(좋|재밌|재미있|신나)/.test(n)) return null;
  return h;
}

// ---------- 지금 하고 있는 것 ----------
let game = null;   // 놀이 중일 때: {type: "quiz" | "magic" | "chain" | "rps" | "hide", ...}
let expect = null; // 90이 물어본 뒤: {type: "day" | "chat" | "magic" | "teach"} 또는 {type: "comfort", hard, n}

function resetBrain() { game = null; expect = null; }

// ---------- 놀이: 숫자 퀴즈 (10씩 뛰어 세기도 나와요) ----------
function newQuestion() {
  const kind = pick(["count", "add", "sub", "tens", "tens"], "qkind");
  if (kind === "count") {
    const n = rand(1, 10);
    return { answer: n, text: `블록이 몇 개일까?\n${blocks(n)}` };
  }
  if (kind === "add") {
    const a = rand(1, 5), b = rand(1, 5);
    return { answer: a + b, text: `${a} 더하기 ${josa(b, "은", "는")} 뭘까?\n${blocks(a)} + ${blocks(b)}` };
  }
  if (kind === "tens") {
    const n = rand(3, 9), seq = [];
    for (let i = 1; i < n; i++) seq.push(i * 10);
    return { answer: n * 10, tens: true, text: `10씩 뛰어 세기! ${seq.join(", ")}, 그다음은?` };
  }
  const a = rand(3, 10), b = rand(1, a - 1);
  return { answer: a - b, text: `${a} 빼기 ${josa(b, "은", "는")} 뭘까?\n블록 ${a}개에서 ${b}개가 톡 떨어졌어!\n${blocks(a)}` };
}
function startQuiz() {
  game = { type: "quiz", round: 1, score: 0, tries: 0, q: newQuestion() };
  return ["좋아, 숫자 퀴즈 시작! 모두 5문제야. 아래 버튼을 눌러도 되고 말로 해도 돼!", `1번 문제! ${game.q.text}`];
}
function quizTurn(t) {
  const n = parseNum(t);
  const q = game.q;
  if (n === null) return [`숫자로 대답해 줘! ${q.text}`];
  const out = [];
  if (n === q.answer) {
    game.score++;
    out.push(pick([`딩동댕! ${q.answer}! 정말 잘했어! 🎉`, `맞았어! 정답은 ${q.answer}! 최고야! ⭐`, `우와, ${q.answer} 정답! 수리수리 마수리, 너는 숫자 마술사야! 🎩`], "right"));
    act("jump");
  } else if (game.tries === 0) {
    game.tries = 1;
    return [q.tens
      ? "음~ 아까워! 10씩 커지고 있어. 손가락 열 개를 한 번 더 펴 볼까? 다시 한 번!"
      : pick(["음~ 아까워! 블록을 하나씩 손가락으로 세어 볼까? 다시 한 번!", "거의 다 왔어! 천천히 다시 생각해 봐!"], "wrong")];
  } else {
    out.push(`괜찮아! 정답은 ${josa(q.answer, "이었어", "였어")}. ${q.tens ? "" : blocks(q.answer) + " "}다음 문제는 꼭 맞힐 수 있어!`);
  }
  if (game.round >= 5) {
    out.push(`퀴즈 끝! 5문제 중에 ${game.score}개 맞혔어! ${game.score >= 4 ? "숫자 박사네! 🏆" : "잘했어! 또 하면 더 잘할 거야! 💪"}`);
    game = null;
    return out;
  }
  game.round++; game.tries = 0; game.q = newQuestion();
  out.push(`${game.round}번 문제! ${game.q.text}`);
  return out;
}

// ---------- 놀이: 숫자 마술 (마음속 수 맞히기) ----------
// 생각한 수를 두 번 더하고(두 배), 짝수 add를 더하고, 반으로 나누고, 처음 수를 빼면 언제나 add의 반이 남아요.
function startMagic() {
  game = { type: "magic", step: 0, add: pick([6, 8, 10, 12, 14], "magicAdd") };
  act("jump");
  return ["좋아, 숫자 마술 시작! 🎩 1부터 10까지 수 하나를 마음속으로만 생각해! 나한테 말하면 안 돼! 🤫", "생각했으면 '했어'라고 말해 줘!"];
}
function magicTurn(t) {
  const n = norm(t);
  if (game.step === 0 && /\d/.test(n)) return ["쉿! 말하면 마술이 안 돼! 마음속으로만 생각해! 🤫 생각했으면 '했어'라고 말해 줘."];
  game.step++;
  const add = game.add;
  if (game.step === 1) return ["좋아! 이제 그 수에 똑같은 수를 한 번 더 더해 봐! (3이면 3 더하기 3은 6) 다 했으면 '했어'!"];
  if (game.step === 2) return [`잘했어! 거기에 ${josa(add, "을", "를")} 더해 봐! 다 했으면 '했어'!`];
  if (game.step === 3) return ["이제 그 수를 반으로 나눠 봐! 똑같이 둘로 나눈 것 중 하나야. 다 했으면 '했어'!"];
  if (game.step === 4) return ["마지막! 처음에 마음속으로 생각한 수를 빼 봐! 다 했으면 '했어'!"];
  const answer = add / 2;
  game = null;
  expect = { type: "magic", add, answer };
  act("jump");
  return ["수리수리 마수리… 🎩✨", `얍! 지금 네 마음속 수는… ${answer}! 맞지?`];
}
function magicAnswer(n, e) {
  if (/아니|틀|아냐|달라|다른/.test(n)) {
    return ["앗, 계산이 조금 달랐나 봐! 마술사도 가끔 실수해. 천천히 한 번 더 해 볼까? '마술 또 보여 줘'라고 말해 줘!"];
  }
  if (/맞|응|어|네|우와|대박|어떻게|신기|진짜|와/.test(n)) {
    act("jump");
    return ["헤헤, 마술 성공! 🎉",
      `비밀을 알려 줄까? 처음 수를 두 번 더하고, ${josa(e.add, "을", "를")} 더하고, 반으로 나누고, 처음 수를 빼면 처음 수가 쏙 사라져! 그래서 언제나 ${e.add}의 반, ${josa(e.answer, "이", "가")} 남는 거야!`,
      "가족한테도 이 마술 보여 줘 봐! 마술 또 볼래?"];
  }
  return null;
}

// ---------- 놀이: 끝말잇기 ----------
// 90이 아는 낱말(WORDS)은 words.js에 있어요(tools/numberblocks/one-chat/words.txt로 원·투와 같이 만들어요).
// 아이가 낸 낱말은 거기에 없어도 받아 줘요(두 글자 이상 한글이면 돼요).
// FIRST_COUNT: 글자마다 그 글자로 시작하는 90의 낱말 수
const FIRST_COUNT = {};
WORDS.forEach((w) => { FIRST_COUNT[w[0]] = (FIRST_COUNT[w[0]] || 0) + 1; });

// 아이가 가르쳐 준 낱말: 이 기기에 저장해 두고 다음 끝말잇기부터 90도 써요
const LEARN_KEY = "ninety-learned-words";
function addWord(w) {
  if (WORDS.includes(w)) return false;
  WORDS.push(w);
  FIRST_COUNT[w[0]] = (FIRST_COUNT[w[0]] || 0) + 1;
  return true;
}
function learnWord(w) {
  if (!addWord(w)) return false;
  try {
    const saved = JSON.parse(localStorage.getItem(LEARN_KEY) || "[]");
    saved.push(w);
    localStorage.setItem(LEARN_KEY, JSON.stringify(saved.slice(-500)));
  } catch (e) {}
  return true;
}
try { JSON.parse(localStorage.getItem(LEARN_KEY) || "[]").forEach((w) => { if (/^[가-힣]{2,6}$/.test(w)) addWord(w); }); } catch (e) {}
const START_WORDS = ["기차", "사과", "나비", "오리", "바나나", "우유", "피아노", "자두", "하마"];
const IY = [2, 6, 7, 12, 17, 20]; // ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ
// 두음법칙: '리'로 끝나면 '이'로도, '라'로 끝나면 '나'로도 시작할 수 있어요
function startsFor(syl) {
  const p = parts(syl), out = [syl];
  if (p.cho === 5) out.push(compose(IY.includes(p.jung) ? 11 : 2, p.jung, p.jong));
  else if (p.cho === 2 && IY.includes(p.jung)) out.push(compose(11, p.jung, p.jong));
  return out;
}
function chainHint(word) {
  const s = startsFor(word[word.length - 1]);
  return s.length > 1 ? `'${s[0]}'(또는 ${ro(s[1])})` : ro(s[0]);
}
function startChain() {
  const w = pick(START_WORDS, "chainStart");
  game = { type: "chain", used: new Set([w]), last: w, turns: 0 };
  return [`끝말잇기 시작! 90이 먼저 할게. "${w}"! 이제 ${chainHint(w)} 시작하는 말을 해 줘! 🎩`];
}
function chainTurn(t) {
  const n = norm(t);
  if (/모르겠|몰라|졌어|항복|생각안나|못하겠/.test(n)) {
    game = null;
    return ["헤헤, 이번엔 90이 이겼다! 그래도 너 정말 잘했어! 다음엔 네가 이길 거야! 💪"];
  }
  let word = t.replace(/[^가-힣]/g, "");
  if (word.length > 2) word = word.replace(/(이야|이요|입니다|야|요)$/, "");
  if (word.length < 2) return [`두 글자 넘는 말로 해 줘! ${chainHint(game.last)} 시작하는 말!`];
  if (!startsFor(game.last[game.last.length - 1]).includes(word[0])) {
    return [`앗, "${game.last}" 다음이니까 ${chainHint(game.last)} 시작해야 해! 다시 해 볼까?`];
  }
  if (game.used.has(word)) return [`"${word}"는 벌써 나왔어! 다른 말로 해 줘!`];
  game.used.add(word);
  game.turns++;
  const starts = startsFor(word[word.length - 1]);
  const cands = WORDS.filter((w) => starts.includes(w[0]) && !game.used.has(w));
  // 다섯 번 넘게 주고받으면 가끔 일부러 져 줘요(아이가 이기는 재미)
  if (!cands.length || (game.turns >= 5 && Math.random() < 0.25)) {
    game = null;
    expect = { type: "teach", starts };
    act("jump");
    return [`"${word}"! 우와… ${ro(starts[0])} 시작하는 말… 음… 생각이 안 나! 네가 이겼어! 🏆`,
      `${ro(starts[0])} 시작하는 말 알면 90한테 알려 줄래? 90도 배우고 싶어!`];
  }
  // 아이가 이어 가기 쉬운 낱말(그 끝 글자로 시작하는 말이 많은 것)을 먼저 골라요
  const easy = cands.filter((c) => startsFor(c[c.length - 1]).reduce((n, st) => n + (FIRST_COUNT[st] || 0), 0) >= 5);
  const w = pick(easy.length ? easy : cands);
  game.used.add(w);
  game.last = w;
  return [`"${word}" 좋아! 👍 그럼 90은… "${w}"! 이번엔 ${chainHint(w)} 시작하는 말!`];
}

// 90이 진 뒤 아이가 "충치!", "충돌이 있어"처럼 알려 주면 받아서 배워요. 낱말이 없으면 null
function teachTurn(t, starts) {
  for (const tok of t.split(/[^가-힣]+/)) {
    let w = tok;
    if (!WORDS.includes(w)) {
      const cut = w.replace(/(이야|이에요|예요|이요|이|가|은|는|을|를|도|야|요)$/, "");
      if (cut.length >= 2) w = cut;
    }
    if (w.length < 2 || w.length > 6 || !starts.includes(w[0])) continue;
    act("jump");
    if (learnWord(w)) return [`아하, "${w}"! 그런 말이 있었구나! 90이 새 낱말을 배웠어. 고마워! 다음 끝말잇기 때 90도 써 볼게! 🎩`, "끝말잇기 한 판 더 할래?"];
    return [`맞아, "${w}"! 90도 아는 말인데 마술로 잠깐 숨겨 뒀어! 헤헤 😅 너 정말 잘한다!`, "끝말잇기 한 판 더 할래?"];
  }
  return null;
}

// ---------- 놀이: 가위바위보 ----------
const HANDS = ["✌️ 가위", "✊ 바위", "🖐️ 보"];
function startRps() {
  game = { type: "rps", me: 0, ninety: 0 };
  return ["가위바위보 시작! 먼저 3번 이기면 승리야! 마술은 안 쓸게, 약속! 아래에서 골라 줘! ✌️✊🖐️"];
}
function rpsTurn(t) {
  const n = norm(t);
  const picks = [/가위|✌/.test(n), /바위|✊/.test(n), /^보|보자기|🖐|보!?$/.test(n)];
  if (picks.filter(Boolean).length !== 1) return ["가위, 바위, 보 중에 하나만 골라 줘!"];
  const p = picks.indexOf(true), o = rand(0, 2), r = (p - o + 3) % 3;
  const out = [`가위바위보! 90은 ${HANDS[o]}! 너는 ${HANDS[p]}!`];
  if (r === 0) out[0] += "\n비겼다! 한 번 더!";
  else if (r === 1) { game.me++; out[0] += "\n" + pick(["으앙, 90이 졌다!", "우와, 네가 이겼어!", "앗, 90이 졌어! 너 마술 썼지? 헤헤"], "rpsLose"); }
  else { game.ninety++; out[0] += "\n" + pick(["헤헤, 90이 이겼다!", "90 승리! 수리수리 마수리~ 🎩"], "rpsWin"); act("jump"); }
  out[0] += `  (너 ${game.me} : 90 ${game.ninety})`;
  if (game.me >= 3) { out.push("축하해! 네가 3번 먼저 이겼어! 가위바위보 대장! 🏆"); act("jump"); game = null; }
  else if (game.ninety >= 3) { out.push("90이 3번 먼저 이겼어! 하지만 너도 정말 잘했어! 한 판 더 할래?"); game = null; }
  return out;
}

// ---------- 놀이: 숨은 90 찾기 ----------
const HIDE_LEVELS = [{ cols: 2, n: 4 }, { cols: 3, n: 6 }, { cols: 3, n: 9 }];
const HIDE_SPOTS = ["🌳", "🏠", "📦", "🌷", "🪨", "🚗", "🎁", "🛝", "⛺", "🧺", "🌵", "🍄"];
function newBoard() {
  const lv = HIDE_LEVELS[game.level];
  const spots = [...HIDE_SPOTS].sort(() => Math.random() - .5).slice(0, lv.n);
  game.spot = rand(0, lv.n - 1);
  game.spots = spots;
  game.cols = lv.cols;
  game.tries = 0;
  return { board: { cols: lv.cols, spots } };
}
function startHide() {
  game = { type: "hide", level: 0, total: 0, cells: null };
  return ["숨은 90 찾기! 90은 너무 커서 안 숨겨지지? 그래서 마술로 작아질게! 수리수리 마수리, 얍! 🙈", "90이 어디에 숨었을까? 그림을 눌러서 찾아 줘!", newBoard()];
}
function hideTurn(cell) {
  if (cell === null) return ["아래 그림에서 90이 숨은 곳을 눌러 봐! 🔍"];
  game.tries++; game.total++;
  const btn = game.cells?.[cell];
  const where = game.spots[cell];
  if (cell === game.spot) {
    if (btn) btn.textContent = "🎩";
    game.cells?.forEach((b) => (b.disabled = true));
    act("jump");
    const out = [pick([`찾았다! 90은 ${where} 뒤에 숨어 있었지롱! 🎩`, `들켰다! ${where} 뒤에 있었어! 헤헤`, `우와, 찾았어! 90은 ${where} 뒤에 있었어! 마술이 풀렸다!`], "found")];
    game.level++;
    if (game.level >= HIDE_LEVELS.length) {
      out.push(`숨은 90 찾기 끝! 모두 ${game.total}번 만에 다 찾았어! 너는 숨바꼭질 대장! 🏆`);
      game = null;
      return out;
    }
    out.push("이번엔 더 꼭꼭 숨을게! 수리수리 마수리… 🙈", newBoard());
    return out;
  }
  if (btn) { btn.textContent = "💨"; btn.disabled = true; }
  const r = (i) => Math.floor(i / game.cols), c = (i) => i % game.cols;
  const hints = [];
  if (r(game.spot) < r(cell)) hints.push("더 위쪽"); if (r(game.spot) > r(cell)) hints.push("더 아래쪽");
  if (c(game.spot) < c(cell)) hints.push("더 왼쪽"); if (c(game.spot) > c(cell)) hints.push("더 오른쪽");
  return [`${where} 뒤에는 없어! 힌트: ${pick(hints)}에 숨었어~`];
}

// ---------- 계산과 친구 이야기 ----------
// "3 더하기 2", "하나 더하기 하나", "50+40" 같은 계산
function tryMath(t) {
  const m = t.replace(/\s+/g, " ").match(/(\S+?)\s*(더하기|\+|빼기|-|−)\s*(\S+)/);
  if (!m) return null;
  const a = parseNum(m[1]), b = parseNum(m[3].replace(/(은|는|이|가)?(뭐야|얼마|몇).*$/, "")), plus = /더하기|\+/.test(m[2]);
  if (a === null || b === null) return null;
  if (!plus && a < b) return [`앗, ${a}에서 ${josa(b, "은", "는")} 아직 뺄 수 없어! 큰 수에서 작은 수를 빼 볼까? 예: ${b} 빼기 ${a}`];
  const r = plus ? a + b : a - b;
  if (r === 90) return [`${plus ? "합치면" : "남은 건"} 90! 바로 나, 90이 되는 거야! 수리수리 마수리, 짜잔! 🎩`];
  if (a > 20 || b > 20) return [`우와, 큰 수다! 답은 ${josa(r, "이야", "야")}! 90은 큰 수 계산도 잘해! 😄`];
  if (r === 0) return [`${a} 빼기 ${josa(b, "은", "는")} 0! 블록이 하나도 안 남았어! 마술처럼 텅~`];
  const pic = plus ? `${blocks(a)} + ${blocks(b)}` : `${blocks(a)} 에서 ${b}개 톡!`;
  const who = FRIENDS[r] ? ` 바로 ${josa(FRIENDS[r].name, "이", "가")} 되는 거야!` : "";
  return [`${pic}\n${plus ? "합치면" : "남은 건"} 블록 ${r}개! 그러니까 ${josa(r, "이야", "야")}!${who}`];
}

const factTurn = {};
function friendTalk(n) {
  const name = friendIn(n, true);
  if (/제일친한|단짝|베프|친한친구/.test(n) && !name) return null;
  if (/친구/.test(n) && !/[0-9]/.test(n) && !name) {
    return ["내 친구들은 넘버블럭스야! 원, 투, 쓰리… 텐까지 있어! 누가 궁금해? 이름이나 숫자를 말해 줘!"];
  }
  const digit = n.match(/^(\d+)(이|은|는|가)?(누구|뭐|궁금)?/);
  const num = name ? FRIEND_NAMES[name] : digit ? Number(digit[1]) : null;
  if (num === null) return null;
  const f = FRIENDS[num];
  if (!f) {
    const tip = num % 10 === 0 ? `텐이 ${num / 10}명 모이면 될 수 있어!` : `90보다 ${num < 90 ? "작은" : "큰"} 친구네!`;
    return [`${num}! 그건 블록 ${num}개짜리 친구야! ${tip}`];
  }
  if (/놀|같이/.test(n)) return [f.play];
  if (/뭐해|뭐하|요즘|오늘|지내/.test(n)) return [f.now];
  const i = factTurn[num] = ((factTurn[num] ?? -1) + 1) % f.facts.length;
  const out = [f.facts[i]];
  if (num !== 90 && i === 0 && f.facts.length > 1) out.push(`${josa(f.name, "이", "가")} 더 궁금하면 또 물어봐! 😄`);
  return out;
}

// ---------- 90이 물어본 뒤 아이 대답 받기 ----------
function answerExpect(n) {
  const e = expect;
  expect = null;
  if (e.type === "comfort") {
    if (/고마|고맙/.test(n)) return ["천만에! 90은 늘 네 편이야. 언제든 이야기해 줘! ✨ 이제 같이 놀까?"];
    if (NOT_HARD.test(n) || GOOD.test(n)) return ["다행이다! 네가 괜찮다니까 90도 기뻐! ✨ 이제 같이 놀까?"];
    const line = e.hard.follow[Math.min(e.n, e.hard.follow.length - 1)];
    if (e.n + 1 < e.hard.follow.length) { expect = { type: "comfort", hard: e.hard, n: e.n + 1 }; return [line]; }
    return [line, "90이 기분 좋아지는 마술 보여 줄까? '마술 보여 줘'라고 말해 봐! 🎩"];
  }
  if (UNKNOWN.test(n)) return ["괜찮아! 그럼 90이랑 재밌는 놀이 할래? 아래에서 골라 봐!"];
  if (/^그냥|보통|그저그래/.test(n)) return ["그렇구나! 그냥 그런 날도 있지. 90이 마술 하나 보여 주면 신나질 거야! 뭐 하고 놀까?"];
  if (GOOD.test(n) && !/안좋|별로|싫/.test(n)) {
    act("jump");
    if (e.type === "day") { expect = { type: "chat" }; return [pick(["우와, 정말 좋았겠다! 90도 신나! 🎉 제일 재밌었던 게 뭐야?", "듣기만 해도 기분이 좋아져! 뭐가 제일 좋았어?"], "dayGood")]; }
    return [pick(["우와 멋지다! 90도 같이 하고 싶어!", "듣기만 해도 기분이 좋아져! 헤헤", "최고다! 90한테 알려 줘서 고마워! 🎩"], "chatGood")];
  }
  if (/안좋|별로|싫|나빴/.test(n)) {
    expect = { type: "comfort", hard: HARD.find((h) => h.id === "sad"), n: 0 };
    return ["그랬구나… 별로였구나. 무슨 일이 있었는지 90한테 이야기해 줄래?"];
  }
  if (e.type === "day") { expect = { type: "chat" }; return [pick(["그랬구나! 그래서 어땠어? 재밌었어?", "오~ 그랬구나! 더 이야기해 줘!"], "dayMid")]; }
  return [pick(["그렇구나! 90한테 알려 줘서 고마워! 🎩", "오~ 정말? 90은 처음 알았어!", "멋지다! 90도 해 보고 싶어!", "우와, 그렇구나! 너는 정말 재밌는 친구야!"], "chatMid")];
}

// ---------- 90의 대답 고르기 ----------
function reply(t, cell = null) {
  const n = norm(t);
  // 1. 놀이 그만하기, 놀이 시작하기
  if (game && /그만|안할래|멈춰|다른거/.test(n)) { game = null; return ["알겠어! 놀이 끝! 다른 거 하고 싶으면 말해 줘! 🎩"]; }
  if (/끝말/.test(n) && game?.type !== "chain") { expect = null; return startChain(); }
  if (/가위바위보/.test(n) && game?.type !== "rps") { expect = null; return startRps(); }
  if (/숨은90|숨어있는90|숨바꼭질|90찾기|구십찾기|90을찾/.test(n) && game?.type !== "hide") { expect = null; return startHide(); }
  if (/퀴즈|문제내|세기놀이|뛰어세기/.test(n) && game?.type !== "quiz") { expect = null; return startQuiz(); }
  if (/마술|마법|요술|수리수리/.test(n) && !/주머니|모자/.test(n) && game?.type !== "magic") { expect = null; return startMagic(); }
  // 2. 놀이 중
  if (game?.type === "hide") return hideTurn(cell);
  if (game?.type === "quiz") return quizTurn(t);
  if (game?.type === "magic") return magicTurn(t);
  if (game?.type === "chain") return chainTurn(t);
  if (game?.type === "rps") return rpsTurn(t);
  // 숫자 마술의 답을 말한 뒤, "맞아/아니야" 받기
  if (expect?.type === "magic") {
    const e = expect;
    expect = null;
    const ans = magicAnswer(n, e);
    if (ans) return ans;
  }
  // 끝말잇기에서 90이 진 뒤, 아이가 알려 주는 낱말 받기
  if (expect?.type === "teach") {
    const starts = expect.starts;
    expect = null;
    const taught = teachTurn(t, starts);
    if (taught) return taught;
    if (/모르겠|몰라|없어|글쎄/.test(n)) return ["괜찮아! 우리 둘 다 몰랐네. 다음에 같이 찾아보자! 끝말잇기 또 할래?"];
  }
  // 3. 힘든 이야기는 무엇보다 먼저 들어 줘요
  const hard = hardOf(n);
  // 위로하는 중에 이어서 하는 힘든 이야기는 처음부터 다시 묻지 않고 계속 들어 줘요(위험한 이야기는 바로 받아요)
  if (hard && expect?.type === "comfort" && (hard.id !== "danger" || expect.hard.id === "danger")) return answerExpect(n);
  if (hard) {
    expect = { type: "comfort", hard, n: 0 };
    return [pick(hard.first, "hard-" + hard.id)];
  }
  // 4. 90이 물어본 것에 대한 대답 (아이가 되묻는 말이면 그냥 넘어가요)
  if (expect) {
    if (/\?/.test(t) || /(니|냐|뭐야|누구야|해줘|불러줘|하자|할래|알려줘)$/.test(n)) expect = null;
    else return answerExpect(n);
  }
  // 5. 계산, 친구, 정해 둔 대답
  const math = tryMath(t);
  if (math) return math;
  const friend = friendTalk(n);
  if (friend) return friend;
  if (/놀자|놀이|게임|심심/.test(n)) return ["좋아! 숫자 마술, 끝말잇기, 가위바위보, 숨은 90 찾기, 숫자 퀴즈 중에 뭐 할래? 아래 버튼을 눌러 봐!"];
  for (const tp of TOPICS) {
    if (has(n, tp.keys)) {
      if (tp.act) act(tp.act);
      if (tp.ask) expect = { type: tp.ask };
      const out = [pick(tp.replies, tp.id)];
      if (tp.then) out.push(tp.then);
      return out;
    }
  }
  if (GOOD.test(n) && !/안좋|별로|싫/.test(n)) return [pick(["우와, 좋았겠다! 90도 기분이 좋아져! 😄", "최고다! 90한테 알려 줘서 고마워! 🎩"], "chatGood")];
  return [pick(FALLBACK, "fallback")];
}

// ---------- 아래 버튼 ----------
const CHIPS = ["어떻게 지내?", "오늘 뭐 했어?", "마술 보여 줘", "주머니에 뭐 있어?", "친구들 이야기 해 줘", "끝말잇기 하자", "가위바위보 하자", "숨은 90 찾기", "숫자 퀴즈 하자", "노래 불러 줘", "웃긴 이야기 해 줘"];
// [{label, big}] big: 크게 보이는 답 버튼
function chipsNow() {
  const plain = (list) => list.map((label) => ({ label }));
  if (game?.type === "quiz") {
    const a = game.q.answer, opts = new Set([a]);
    if (game.q.tens) while (opts.size < 3) { const o = a + 10 * rand(-2, 2); if (o >= 10 && o <= 100) opts.add(o); }
    else while (opts.size < 3) { const o = a + rand(-3, 3); if (o >= 0 && o <= 12) opts.add(o); }
    return [...opts].sort((x, y) => x - y).map((o) => ({ label: String(o), big: true })).concat({ label: "그만할래" });
  }
  if (game?.type === "magic") return plain(["했어!", "그만할래"]);
  if (game?.type === "rps") return HANDS.map((h) => ({ label: h, big: true })).concat({ label: "그만할래" });
  if (game?.type === "chain") return plain(["모르겠어", "그만할래"]);
  if (game?.type === "hide") return plain(["그만할래"]);
  if (expect?.type === "magic") return plain(["맞아! 신기해!", "아니야", "마술 또 보여 줘"]);
  if (expect?.type === "teach") return plain(["몰라", "끝말잇기 또 하자"]);
  if (expect?.type === "comfort") return plain(["고마워 90", "이제 괜찮아", "마술 보여 줘", "노래 불러 줘"]);
  if (expect) return plain(["좋았어!", "그냥 그랬어", "별로였어", "몰라"]).concat(plain(CHIPS));
  return plain(CHIPS);
}
