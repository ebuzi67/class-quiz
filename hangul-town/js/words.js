// 글자 공방 마을: 낱말 48개, 도움 소리, 틀린 글자, 마을 사람 카드
// 낱말을 바꾸면 node tools/hangul-town/check_words.js 로 규칙에 맞는지 확인해요.
(function (root) {
  "use strict";
  // art: img/things/ 안의 그림 이름, wrong: 간판에 걸리는 틀린 글자, extra: 섞을 헷갈리는 조각
  // hint: 3단계 '숨은 소리' (say: 읽을 말, why: 화면에 보여 줄 짧은 설명)
  const S = "받침 ㅅ이 숨어 있어요", G = "앞 글자 받침 뒤에서 세게 들려요", M = "받침이 뒤로 넘어가서 들려요";
  const SHOPS = [
    { id: "veg", name: "채소 가게", stages: [
      [ { w: "오이", art: "cucumber", wrong: "우이", extra: ["ㅜ", "ㄴ"] },
        { w: "포도", art: "grape", wrong: "포두", extra: ["ㅂ", "ㅜ"] },
        { w: "고추", art: "chili", wrong: "코추", extra: ["ㅋ", "ㅏ"] },
        { w: "토마토", art: "tomato", wrong: "도마토", extra: ["ㄷ", "ㅓ"] } ],
      [ { w: "감", art: "persimmon", wrong: "강", extra: ["ㅇ", "ㅋ", "ㅓ"] },
        { w: "수박", art: "watermelon", wrong: "수밥", extra: ["ㅁ", "ㅋ", "ㅗ"] },
        { w: "당근", art: "carrot", wrong: "단근", extra: ["ㅌ", "ㅁ", "ㅜ"] },
        { w: "양파", art: "onion", wrong: "얀파", extra: ["ㄴ", "ㅂ", "ㅓ"] } ],
      [ { w: "버섯", art: "mushroom", wrong: "버섣", extra: ["ㄷ", "ㅈ", "ㅗ"], hint: { say: "버섯이", why: S } },
        { w: "옥수수", art: "corn", wrong: "옥쑤수", extra: ["ㅆ", "ㅋ", "ㅡ"], hint: { say: "옥, 수, 수", why: G } },
        { w: "복숭아", art: "peach", wrong: "복쑹아", extra: ["ㅆ", "ㄴ", "ㅓ"], hint: { say: "복, 숭, 아", why: G } },
        { w: "팥", art: "redbean", wrong: "팓", extra: ["ㄷ", "ㅂ", "ㅓ"], hint: { say: "팥을", why: "받침 ㅌ이 숨어 있어요" } } ] ] },
    { id: "snack", name: "간식 가게", stages: [
      [ { w: "우유", art: "milk", wrong: "오유", extra: ["ㅗ", "ㅁ"] },
        { w: "쿠키", art: "cookie", wrong: "구키", extra: ["ㄱ", "ㅡ"] },
        { w: "피자", art: "pizza", wrong: "피차", extra: ["ㅂ", "ㅊ"] },
        { w: "치즈", art: "cheese", wrong: "지즈", extra: ["ㅅ", "ㅜ"] } ],
      [ { w: "사탕", art: "candy", wrong: "자탕", extra: ["ㅈ", "ㄷ", "ㅓ"] },
        { w: "만두", art: "mandu", wrong: "망두", extra: ["ㅇ", "ㅂ", "ㅗ"] },
        { w: "빵", art: "bread", wrong: "팡", extra: ["ㅍ", "ㅁ", "ㅓ"] },
        { w: "호떡", art: "hotteok", wrong: "호덕", extra: ["ㄷ", "ㅋ", "ㅏ"] } ],
      [ { w: "초콜릿", art: "chocolate", wrong: "초콜릳", extra: ["ㄷ", "ㄱ", "ㅜ"], hint: { say: "초콜릿이", why: S } },
        { w: "접시", art: "plate", wrong: "접씨", extra: ["ㅆ", "ㅍ", "ㅏ"], hint: { say: "접, 시", why: G } },
        { w: "얼음", art: "ice", wrong: "어름", extra: ["ㄴ", "ㅂ", "ㅜ"], hint: { say: "얼, 음", why: M } },
        { w: "국수", art: "noodles", wrong: "국쑤", extra: ["ㅆ", "ㅋ", "ㅗ"], hint: { say: "국, 수", why: G } } ] ] },
    { id: "paper", name: "문방구", stages: [
      [ { w: "자", art: "ruler", wrong: "저", extra: ["ㅓ", "ㅅ"] },
        { w: "카드", art: "card", wrong: "카두", extra: ["ㄱ", "ㅜ"] },
        { w: "피리", art: "recorder", wrong: "푸리", extra: ["ㅜ", "ㄴ"] },
        { w: "스티커", art: "sticker", wrong: "스디커", extra: ["ㄷ", "ㅏ"] } ],
      [ { w: "공", art: "ball", wrong: "곰", extra: ["ㅁ", "ㅋ", "ㅜ"] },
        { w: "풀", art: "glue", wrong: "폴", extra: ["ㅗ", "ㅂ", "ㄴ"] },
        { w: "연필", art: "pencil", wrong: "연빌", extra: ["ㅂ", "ㅁ", "ㅓ"] },
        { w: "종이", art: "paper", wrong: "존이", extra: ["ㄴ", "ㅊ", "ㅜ"] } ],
      [ { w: "붓", art: "brush", wrong: "붇", extra: ["ㄷ", "ㅍ", "ㅗ"], hint: { say: "붓이", why: S } },
        { w: "딱지", art: "ddakji", wrong: "딱찌", extra: ["ㅉ", "ㄷ", "ㅓ"], hint: { say: "딱, 지", why: G } },
        { w: "로봇", art: "robot", wrong: "로볻", extra: ["ㄷ", "ㄴ", "ㅜ"], hint: { say: "로봇이", why: S } },
        { w: "돋보기", art: "magnifier", wrong: "돋뽀기", extra: ["ㅃ", "ㅅ", "ㅜ"], hint: { say: "돋, 보, 기", why: G } } ] ] },
    { id: "flower", name: "꽃집", stages: [
      [ { w: "나무", art: "tree", wrong: "나모", extra: ["ㅗ", "ㄷ"] },
        { w: "허브", art: "herb", wrong: "호브", extra: ["ㅗ", "ㅍ"] },
        { w: "도라지", art: "bellflower", wrong: "도라치", extra: ["ㅊ", "ㅜ"] },
        { w: "코스모스", art: "cosmos", wrong: "고스모스", extra: ["ㄱ", "ㅜ"] } ],
      [ { w: "장미", art: "rose", wrong: "잔미", extra: ["ㄴ", "ㅊ", "ㅓ"] },
        { w: "난초", art: "orchid", wrong: "난조", extra: ["ㅈ", "ㅁ", "ㅜ"] },
        { w: "튤립", art: "tulip", wrong: "툴립", extra: ["ㅜ", "ㄷ", "ㅍ"] },
        { w: "삽", art: "shovel", wrong: "삼", extra: ["ㅁ", "ㅈ", "ㅓ"] } ],
      [ { w: "꽃", art: "bouquet", wrong: "꼳", extra: ["ㄷ", "ㄱ", "ㅜ"], hint: { say: "꽃이", why: "받침 ㅊ이 숨어 있어요" } },
        { w: "잎", art: "leaf", wrong: "입", extra: ["ㅂ", "ㄴ", "ㅡ"], hint: { say: "잎이", why: "받침 ㅍ이 숨어 있어요" } },
        { w: "선인장", art: "cactus", wrong: "서닌장", extra: ["ㅁ", "ㅊ", "ㅗ"], hint: { say: "선, 인, 장", why: M } },
        { w: "낙엽", art: "fallenleaf", wrong: "나겹", extra: ["ㅍ", "ㅋ", "ㅓ"], hint: { say: "낙, 엽", why: M } } ] ] }
  ];

  // 가게마다 단계를 끝내면 나오는 마을 사람 카드와 새 건물
  const PEOPLE = {
    veg: [
      { id: "greengrocer", name: "채소 가게 주인", say: "채소와 과일을 팔아요.", place: "cart", placeName: "과일 수레" },
      { id: "farmer", name: "농부", say: "채소와 과일을 길러요.", place: "farm", placeName: "텃밭" },
      { id: "busdriver", name: "버스 기사", say: "사람들을 태워 줘요.", place: "busstop", placeName: "버스 정류장" } ],
    snack: [
      { id: "cook", name: "요리사", say: "맛있는 음식을 만들어요.", place: "restaurant", placeName: "식당" },
      { id: "cleaner", name: "환경미화원", say: "거리를 깨끗하게 해요.", place: "recycle", placeName: "분리수거장" },
      { id: "nurse", name: "보건소 간호사", say: "아플 때 도와줘요.", place: "clinic", placeName: "보건소" } ],
    paper: [
      { id: "stationer", name: "문방구 주인", say: "학용품을 팔아요.", place: "playground", placeName: "놀이터" },
      { id: "librarian", name: "도서관 사서", say: "책을 찾아 줘요.", place: "library", placeName: "도서관" },
      { id: "police", name: "경찰관", say: "길을 잃으면 도와줘요.", place: "policebox", placeName: "파출소" } ],
    flower: [
      { id: "florist", name: "꽃집 주인", say: "꽃을 가꾸고 팔아요.", place: "greenhouse", placeName: "온실" },
      { id: "mailcarrier", name: "집배원", say: "편지와 소포를 전해 줘요.", place: "postoffice", placeName: "우체국" },
      { id: "firefighter", name: "소방관", say: "불이 나면 119로 불러요.", place: "firestation", placeName: "소방서" } ]
  };

  // 공통 말 12개 (녹음 파일 이름은 audio/common/c01 ~ c12)
  const LINES = {
    please: ["c01", "주세요!"], thanks: ["c02", "고마워요!"], where: ["c03", "어느 가게로 갈까요?"],
    make: ["c04", "소리를 듣고 글자를 만들어요."], again: ["c05", "다시 한번 들어 볼까요?"],
    yellow: ["c06", "노란 칸을 다시 봐요."], faint: ["c07", "흐린 글자와 같은 조각을 찾아요."],
    hidden: ["c08", "받침이 숨어 있어요. 잘 들어 봐요."], sign: ["c09", "간판 글자가 이상해요. 고쳐 주세요!"],
    grew: ["c10", "마을이 자랐어요!"], neighbor: ["c11", "새 이웃이 왔어요!"], done: ["c12", "손님을 모두 도왔어요!"]
  };

  const api = { SHOPS, PEOPLE, LINES };
  root.Words = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
