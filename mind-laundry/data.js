// 마음 빨래방에 들어가는 글과 색을 모아 둔 파일이에요.
// 문구를 바꾸고 싶으면 이 파일만 고치면 돼요.

// ① 빨랫감 (감정)
// group: "heavy" 무거운 마음 / "keep" 아끼는 마음
// shape: 그림 모양 이름 (app.js의 SHAPES), after: 다 빨고 난 뒤 모습
const EMOTIONS = [
  { id: "annoyed", group: "heavy", name: "짜증", cloth: "구겨진 셔츠", after: "반듯해진 셔츠", example: "자꾸 일이 꼬일 때", color: "#F5C8A6", shape: "shirt", deco: "wrinkle" },
  { id: "hurt", group: "heavy", name: "서운함", cloth: "젖은 양말", after: "뽀송한 양말", example: "친구가 내 마음을 몰라줬을 때", color: "#A9C8F0", shape: "sock", deco: "drops" },
  { id: "anxious", group: "heavy", name: "불안", cloth: "엉킨 털실 스웨터", after: "술술 풀린 스웨터", example: "내일 일이 걱정될 때", color: "#C7BBEA", shape: "sweater", deco: "tangle" },
  { id: "tired", group: "heavy", name: "피곤함", cloth: "무거운 이불", after: "가벼워진 이불", example: "몸도 마음도 축 처질 때", color: "#B9C6DA", shape: "blanket", deco: "heavy" },
  { id: "sorry", group: "heavy", name: "미안함", cloth: "얼룩진 손수건", after: "깨끗해진 손수건", example: "누군가에게 실수했을 때", color: "#EBD3C6", shape: "hanky", deco: "" },
  { id: "lonely", group: "heavy", name: "외로움", cloth: "한 짝만 남은 장갑", after: "짝을 찾은 장갑", example: "혼자인 것 같을 때", color: "#B3D7E8", shape: "mitten", deco: "" },
  { id: "angry", group: "heavy", name: "화남", cloth: "그을린 앞치마", after: "산뜻해진 앞치마", example: "참기 힘들 만큼 화났을 때", color: "#F0ADA4", shape: "apron", deco: "smoke" },
  { id: "sad", group: "heavy", name: "슬픔", cloth: "비 맞은 우산", after: "활짝 갠 우산", example: "눈물이 날 것 같을 때", color: "#9FBDE6", shape: "umbrella", deco: "rain" },
  { id: "scared", group: "heavy", name: "무서움", cloth: "밤에 젖은 잠옷", after: "포근해진 잠옷", example: "겁이 나고 떨릴 때", color: "#A9A8DB", shape: "pajama", deco: "moon" },
  { id: "unfair", group: "heavy", name: "억울함", cloth: "뒤집혀 빨린 옷", after: "바로 뒤집은 옷", example: "내 잘못이 아닌데 혼났을 때", color: "#D6BBDF", shape: "shirt", deco: "inside" },
  { id: "shy", group: "heavy", name: "창피함", cloth: "실밥 터진 치마", after: "살살 꿰맨 치마", example: "모두 앞에서 실수했을 때", color: "#F5C0CF", shape: "skirt", deco: "rip" },
  { id: "envy", group: "heavy", name: "부러움", cloth: "남의 옷이 비친 거울", after: "내 옷이 비친 거울", example: "친구와 자꾸 비교될 때", color: "#BADDCA", shape: "mirror", deco: "" },
  { id: "aware", group: "heavy", name: "눈치", cloth: "단추 하나 잘못 끼운 셔츠", after: "단추를 다시 끼운 셔츠", example: "단톡방이나 무리에서 신경 쓰일 때", color: "#E8DEB2", shape: "shirt", deco: "buttons" },
  { id: "stuffy", group: "heavy", name: "답답함", cloth: "꽉 끼는 스웨터", after: "넉넉해진 스웨터", example: "하고 싶은 말을 못 했을 때", color: "#C5CDE0", shape: "sweater", deco: "tight" },
  { id: "upset", group: "heavy", name: "속상함", cloth: "구멍 난 장갑", after: "구멍을 기운 장갑", example: "마음대로 안 돼서 울적할 때", color: "#B9CCE6", shape: "mitten", deco: "hole" },
  { id: "letdown", group: "heavy", name: "실망", cloth: "축 처진 원피스", after: "다시 살랑이는 원피스", example: "기대했던 일이 잘 안 됐을 때", color: "#D9C7E8", shape: "dress", deco: "droop" },
  { id: "nervous", group: "heavy", name: "긴장", cloth: "빳빳하게 굳은 셔츠", after: "부드러워진 셔츠", example: "발표나 시험 전에 떨릴 때", color: "#F1D8A8", shape: "shirt", deco: "shake" },
  { id: "bored", group: "heavy", name: "지루함", cloth: "늘어난 양말", after: "탱탱해진 양말", example: "시간이 너무 안 갈 때", color: "#D3D8C2", shape: "sock", deco: "heavy" },
  { id: "lazy", group: "heavy", name: "귀찮음", cloth: "아무렇게나 벗어 둔 잠옷", after: "반듯하게 갠 잠옷", example: "아무것도 하기 싫을 때", color: "#CBD4DF", shape: "pajama", deco: "wrinkle" },
  { id: "miss", group: "heavy", name: "그리움", cloth: "오래된 손수건", after: "포근해진 손수건", example: "보고 싶은 사람이 있을 때", color: "#E6D5C4", shape: "hanky", deco: "drops" },
  { id: "regret", group: "heavy", name: "후회", cloth: "끈이 풀린 앞치마", after: "끈을 다시 묶은 앞치마", example: "그때 다르게 할걸 싶을 때", color: "#D1C6BB", shape: "apron", deco: "loose" },
  { id: "unknown", group: "heavy", name: "나도 모르겠는 마음", cloth: "정체 모를 얼룩", after: "옅어진 얼룩", example: "이유 없이 짜증 나고 울컥할 때", color: "#CFD0DC", shape: "blob", deco: "" },

  { id: "proud", group: "keep", name: "뿌듯함", cloth: "반짝이 단추 셔츠", after: "향기 입은 반짝이 셔츠", example: "내가 해냈을 때", color: "#FFE19A", shape: "shirt", deco: "stars" },
  { id: "excited", group: "keep", name: "설렘", cloth: "리본 달린 원피스", after: "향기 입은 원피스", example: "기다리는 일이 있을 때", color: "#FFC9DD", shape: "dress", deco: "" },
  { id: "thankful", group: "keep", name: "고마움", cloth: "포근한 담요", after: "더 포근해진 담요", example: "누군가 날 도와줬을 때", color: "#F6D8B5", shape: "blanket", deco: "hearts" },
  { id: "calm", group: "keep", name: "편안함", cloth: "햇볕에 말린 잠옷", after: "햇살 향 잠옷", example: "마음이 느긋할 때", color: "#CDE7C5", shape: "pajama", deco: "sun" },
  { id: "joy", group: "keep", name: "기쁨", cloth: "해님 티셔츠", after: "더 환해진 해님 티셔츠", example: "웃음이 멈추지 않을 때", color: "#FFE7A3", shape: "shirt", deco: "sun" },
  { id: "fun", group: "keep", name: "즐거움", cloth: "꽃무늬 치마", after: "향기 입은 꽃무늬 치마", example: "친구랑 신나게 놀았을 때", color: "#FFD3C4", shape: "skirt", deco: "flowers" },
  { id: "hyped", group: "keep", name: "신남", cloth: "통통 양말", after: "더 통통해진 양말", example: "몸이 저절로 들썩일 때", color: "#C6E8F6", shape: "sock", deco: "stars" },
  { id: "loved", group: "keep", name: "사랑받는 마음", cloth: "하트 장갑", after: "따끈해진 하트 장갑", example: "누가 날 꼭 안아 줬을 때", color: "#F9CFE0", shape: "mitten", deco: "hearts" },
  { id: "brave", group: "keep", name: "용기", cloth: "든든한 앞치마", after: "더 든든해진 앞치마", example: "무서워도 한번 해 봤을 때", color: "#C9E3B6", shape: "apron", deco: "stars" },
  { id: "light", group: "keep", name: "홀가분함", cloth: "바람 탄 손수건", after: "산들바람 향 손수건", example: "걱정이 휙 날아갔을 때", color: "#D3E8F8", shape: "hanky", deco: "breeze" },
  { id: "curious", group: "keep", name: "호기심", cloth: "별무늬 스웨터", after: "반짝 향기 스웨터", example: "궁금한 게 생겼을 때", color: "#DAD3F5", shape: "sweater", deco: "stars" },
  { id: "moved", group: "keep", name: "감동", cloth: "반짝이는 손수건", after: "향기 입은 반짝 손수건", example: "마음이 찡하게 좋았을 때", color: "#FCE1EB", shape: "hanky", deco: "stars" },
  { id: "free", group: "keep", name: "자유로움", cloth: "펄럭이는 치마", after: "바람 향 치마", example: "마음껏 뛰어놀 때", color: "#CFEDE2", shape: "skirt", deco: "breeze" },
  { id: "warm", group: "keep", name: "따뜻함", cloth: "하트 털실 스웨터", after: "더 따뜻해진 스웨터", example: "가족이랑 함께 있을 때", color: "#F8D5C2", shape: "sweater", deco: "hearts" },
  { id: "satisfied", group: "keep", name: "만족", cloth: "꽃무늬 셔츠", after: "향기 입은 꽃무늬 셔츠", example: "하고 싶던 걸 다 해냈을 때", color: "#E4EDB8", shape: "shirt", deco: "flowers" },
  { id: "hope", group: "keep", name: "희망", cloth: "무지개 우산", after: "향기 입은 무지개 우산", example: "잘될 것 같은 느낌이 들 때", color: "#CFE2FF", shape: "umbrella", deco: "rainbow" }
];

// 얼룩 크기 (감정의 세기)
const SIZES = {
  heavy: ["작은 얼룩", "보통 얼룩", "큰 얼룩"],
  keep: ["살짝", "보통", "가득"]
};

// ② 세제 (돌아갈 때 바라는 기분)
// acts: 나에게 해 줄 작은 일. 글자 하나면 모두 같이 쓰고, { kid, adult }면 아이와 어른이 달라요.
const DETERGENTS = [
  {
    id: "lavender", name: "라벤더", mood: "차분하게", water: "#D8CFF6", label: "#9C8FE0",
    acts: ["숨 크게 세 번 쉬기", "10분 누워 있기", "눈 감고 천천히 열까지 세기"]
  },
  {
    id: "lemon", name: "레몬", mood: "상큼하게", water: "#FFF0B0", label: "#E9C24F",
    acts: ["좋아하는 노래 한 곡 듣기", "창문 열고 바깥 보기", "기지개 쭉 켜기"]
  },
  {
    id: "powder", name: "베이비파우더", mood: "포근하게", water: "#FBDCE6", label: "#E99AB4",
    acts: [{ kid: "엄마나 아빠에게 안아 달라고 하기", adult: "가족을 한 번 꼭 안아 주기" }, "담요 덮고 있기", "따뜻한 물 한 잔 마시기"]
  },
  {
    id: "sea", name: "바다", mood: "시원하게", water: "#BEE2FA", label: "#5FA9E0",
    acts: ["물 한 잔 마시기", "세수하기", "찬물에 손 담가 보기"]
  },
  {
    id: "plain", name: "무향", mood: "그냥 비우게", water: "rgba(220,235,255,0.55)", label: "#9FB3CC",
    acts: ["아무것도 안 하고 쉬기", "멍하니 하늘 보기"]
  }
];

// ③ 코스 (초 단위)
const COURSES = [
  { id: "quick", name: "빠른 코스", wash: 30, dry: 30, desc: "세탁 30초 · 건조 30초" },
  { id: "normal", name: "보통 코스", wash: 90, dry: 60, desc: "세탁 1분 30초 · 건조 1분" },
  { id: "cozy", name: "포근 코스", wash: 180, dry: 120, desc: "세탁 3분 · 건조 2분" }
];

// 빨래방지기 몽이의 한마디 (확인증에 하나가 골라져요)
const WORDS = {
  annoyed: ["자꾸 꼬이는 날이었구나. 이제 좀 펴졌으면 좋겠다.", "구김은 다 펴졌어. 그럴 수 있어.", "오늘 많이 꼬였지? 여기까지 온 것만으로 충분해."],
  hurt: ["마음이 많이 젖었었구나. 이제 좀 뽀송해졌으면 좋겠다.", "몰라줘서 속상했지. 몽이는 알아.", "젖은 마음도 잘 마르더라."],
  anxious: ["엉킨 실도 천천히 풀려.", "걱정이 많았구나. 여기서 잠깐 쉬어 가자.", "내일 일은 내일의 빨래방이 도와줄 거야."],
  tired: ["오늘 많이 무거웠구나.", "이불이 가벼워졌어. 너도 조금 가벼워졌으면 좋겠다.", "푹 쉬어도 괜찮아."],
  sorry: ["미안한 마음이 드는 건 다정해서야.", "얼룩은 옅어졌어. 마음도 조금 가벼워졌으면.", "실수는 누구나 해. 그럴 수 있어."],
  lonely: ["혼자인 것 같았구나. 여기 몽이가 있어.", "짝 잃은 장갑도 결국 짝을 찾더라.", "오늘 와 줘서 반가웠어."],
  angry: ["그만큼 소중한 게 있었던 거야.", "뜨거웠던 마음, 잘 식혀 왔어.", "화가 나는 것도 그럴 수 있어."],
  sad: ["울고 싶은 날도 있어.", "비는 그쳐. 우산도 잘 말랐어.", "슬픈 마음, 여기 잘 맡겨 줬어."],
  scared: ["떨렸지? 이제 포근한 잠옷이야.", "무서운 마음도 꺼내 놓으니 조금 작아졌어.", "겁이 나는 건 이상한 게 아니야."],
  unfair: ["억울했겠다. 몽이는 네 편이야.", "뒤집힌 옷도 바로 돌려 놨어.", "속상한 마음, 그럴 수 있어."],
  shy: ["누구나 실밥이 터지는 날이 있어.", "살살 꿰맸어. 이제 괜찮아.", "그날의 나도 소중해."],
  envy: ["거울에 이제 네 옷이 비쳐.", "부러운 마음도 그럴 수 있어.", "너만의 옷도 참 예뻐."],
  aware: ["신경 쓰이는 게 많았구나.", "단추는 다시 끼우면 돼.", "눈치 보느라 애썼어."],
  stuffy: ["꽉 막힌 느낌이었구나. 이제 조금 넉넉해졌어.", "말 못 한 마음도 여기 잘 맡겨 줬어.", "답답했던 거, 그럴 수 있어."],
  upset: ["속상했구나. 구멍은 몽이가 살살 기웠어.", "마음대로 안 되는 날도 있어.", "울적한 마음, 잘 맡겨 줬어."],
  letdown: ["기대했던 만큼 아쉬웠겠다.", "축 처진 마음도 다시 살랑일 거야.", "실망한 건 그만큼 바랐다는 거야."],
  nervous: ["떨리는 건 열심히 하고 싶어서야.", "빳빳했던 마음이 조금 풀렸어.", "숨 한 번 크게 쉬어 보자."],
  bored: ["지루한 날도 있어.", "시간이 느릿느릿했구나.", "심심한 마음도 쉬어 가는 시간이야."],
  lazy: ["아무것도 하기 싫은 날도 있어.", "오늘은 천천히 가도 괜찮아.", "쉬고 싶은 마음, 그럴 수 있어."],
  miss: ["보고 싶은 마음은 소중한 마음이야.", "그리운 사람이 있구나.", "그 마음, 포근하게 개어 둘게."],
  regret: ["다르게 하고 싶었구나. 그만큼 생각이 깊은 거야.", "풀린 끈은 다시 묶으면 돼.", "지난 일은 여기 잘 맡겨 두자."],
  unknown: ["이름을 몰라도 괜찮아. 넣어 준 것만으로 충분해.", "몰라도 빨려. 진짜야.", "알쏭달쏭한 날도 있어."],
  proud: ["이 향기, 오래 간직하자.", "해냈구나! 반짝반짝해.", "이 기분 잘 개어 둘게."],
  excited: ["두근두근, 향기가 퍼진다.", "기다리는 마음도 참 예뻐.", "이 설렘 오래 간직하자."],
  thankful: ["고마운 마음은 더 포근해져.", "따뜻한 하루였구나.", "이 담요, 잘 개어 둘게."],
  calm: ["느긋한 마음, 향기로 남겨 두자.", "햇살 냄새가 나.", "이런 날도 꼭 기억하자."],
  joy: ["웃음소리가 여기까지 들려.", "이 기쁨, 오래오래 간직하자.", "환한 날이었구나!"],
  fun: ["신나게 놀았구나! 꽃향기가 퍼져.", "즐거운 기억은 잘 개어 둘게.", "오늘 참 재밌었겠다."],
  hyped: ["통통 튀는 마음, 몽이도 신나!", "들썩들썩, 좋은 에너지야.", "이 신나는 기분 기억하자."],
  loved: ["사랑받은 마음은 오래 따뜻해.", "꼭 안긴 느낌, 잘 간직하자.", "너는 정말 소중해."],
  brave: ["무서웠는데 해 봤구나. 멋지다.", "그 용기, 든든하게 개어 둘게.", "한 걸음 내디딘 거야."],
  light: ["걱정이 날아가니 가볍지?", "산들바람 향기가 나.", "홀가분한 마음, 오래 가자."],
  curious: ["궁금한 마음은 반짝반짝해.", "무엇이 궁금했을까? 멋진 마음이야.", "호기심은 좋은 향기가 나."],
  moved: ["찡한 마음, 반짝반짝 빛나.", "이 감동, 오래 간직하자.", "마음이 크게 움직였구나."],
  free: ["바람처럼 가벼웠구나!", "마음껏 뛰어논 날이야.", "이 자유로운 기분 기억하자."],
  warm: ["함께라서 따뜻했구나.", "이 온기, 잘 개어 둘게.", "포근한 시간이었네."],
  satisfied: ["다 해냈구나! 꽃이 피었어.", "이 만족스러운 기분, 간직하자.", "오늘 참 잘 보냈다."],
  hope: ["무지개가 떴어!", "잘될 거라는 마음, 소중해.", "이 희망, 꼭 간직하자."],
  common: ["그럴 수 있어.", "잘 다녀왔어.", "오늘도 와 줘서 고마워."]
};

// 단계마다 몽이가 하는 말
const GUIDE = {
  basket: "마음에 걸린 빨랫감을 골라 볼까? 3개까지 넣을 수 있어.",
  basketFull: "바구니가 꽉 찼어. 이대로 빨러 가 볼까?",
  unknown: "몰라도 괜찮아. 그냥 넣어도 빨려요.",
  keep: "좋은 마음은 향기를 입혀서 간직해 줄게.",
  detergent: "다 빨고 나면 어떤 기분이면 좋겠어? 세제는 3개까지 섞어도 돼.",
  detergentFull: "세제는 3개까지 넣을 수 있어. 하나를 빼면 다른 걸 넣을 수 있어.",
  course: "얼마나 돌릴까?",
  washing: "퐁퐁, 잘 빨리고 있어.",
  scenting: "솔솔, 향기가 배는 중이야.",
  washed: "다 빨렸어! 이제 말리러 가자.",
  drying: "따뜻하게 말리는 중이야.",
  dried: "뽀송뽀송! 이제 개 볼까?",
  fold: "점선을 따라 반으로 접어 봐. 삐뚤어도 괜찮아.",
  folded: "차곡차곡! 다 갰다.",
  receipt: "잘 다녀왔어."
};

// 그림 비밀번호에 쓰는 그림
const PICTURES = [
  { id: "cloud", icon: "☁️", name: "구름" },
  { id: "star", icon: "⭐", name: "별" },
  { id: "drop", icon: "💧", name: "물방울" },
  { id: "moon", icon: "🌙", name: "달" },
  { id: "sun", icon: "☀️", name: "해" },
  { id: "flower", icon: "🌼", name: "꽃" },
  { id: "rainbow", icon: "🌈", name: "무지개" },
  { id: "heart", icon: "💙", name: "하트" }
];

// 프로필에 고를 수 있는 동물
const ANIMALS = ["🐰", "🐻", "🐧", "🐱", "🐶", "🦊", "🐼", "🐨", "🐹", "🦔", "🐳", "🦄"];

// 처음 프로필
const DEFAULT_PROFILES = [
  { id: "kid", name: "나율", animal: "🐰", kid: true },
  { id: "mom", name: "엄마", animal: "🐻", kid: false },
  { id: "dad", name: "아빠", animal: "🐧", kid: false }
];

// 특별한 날 도장
const STAMPS = { 1: "첫 빨래", 10: "10번째 빨래", 30: "30번째 빨래", 50: "50번째 빨래", 100: "100번째 빨래" };

// ───── 2차: 가족 기능 ─────

// 편지에 붙이는 말
const MAIL_TAGS = [
  { id: "talk", text: "말 걸어줘", icon: "💬" },
  { id: "know", text: "그냥 알고만 있어줘", icon: "🤍" }
];

// 답장 대신 건네는 음료
const DRINKS = [
  { id: "cocoa", name: "코코아", icon: "🍫", color: "#C9A28C", band: "#8E6450" },
  { id: "milk", name: "우유", icon: "🥛", color: "#EEF4FB", band: "#6FA8F5" },
  { id: "barley", name: "보리차", icon: "🌾", color: "#EBCB92", band: "#B98C45" },
  { id: "lemonade", name: "레모네이드", icon: "🍋", color: "#FFE58C", band: "#E3B535" }
];

// 오늘의 상태 (이름표 색)
const STATUSES = [
  { id: "talk", text: "말 걸어줘", icon: "💬" },
  { id: "quiet", text: "오늘은 그냥 둬줘", icon: "🌫️" }
];

// 조용한 안전장치와 하루 판 수 안내
const CARE = {
  done: "오늘 빨래 끝! 내일 또 와.",
  again: "오늘 빨래는 벌써 했어. 한 번 더 해도 괜찮아.",
  many: { kid: "오늘은 빨래가 많은 날이네. 엄마나 아빠랑 잠깐 이야기해 볼래?", adult: "오늘은 빨래가 많은 날이네. 가족이랑 잠깐 이야기해 볼래?" },
  heavy: { kid: "이런 날이 계속되면 믿는 어른한테 한 번 말해 봐도 좋아.", adult: "이런 날이 계속되면 믿는 사람한테 한 번 말해 봐도 좋아." }
};
