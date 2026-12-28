// 이야기 기찻길: 화면에 나오는 말과 고를 것 (글을 고칠 때는 이 파일부터 봐요)
(function () {
  "use strict";
  // 느낌 → 창밖 풍경
  const FEELS = [
    { id: "calm", name: "편안했어요", place: "숲길" },
    { id: "fun", name: "신나고 두근두근했어요", place: "바닷가" },
    { id: "warm", name: "마음이 따뜻했어요", place: "불 켜진 마을" },
    { id: "dream", name: "꿈꾸는 것 같았어요", place: "구름 위" },
    { id: "sad", name: "슬프거나 무서웠어요", place: "고요한 호수" },
    { id: "meh", name: "나랑 안 맞았어요", place: "넓은 들판" },
  ];
  // 책에서 꺼내 온 물건 48개
  const THINGS = [
    { id: "ride", name: "탈것", list: { ship: "배", bike: "자전거", balloon: "열기구", rocket: "로켓", submarine: "잠수함", bus: "버스", carriage: "마차", sled: "썰매", plane: "비행기", skate: "스케이트보드", broom: "빗자루", paperboat: "종이배" } },
    { id: "animal", name: "동물", list: { dog: "강아지", cat: "고양이", rabbit: "토끼", bear: "곰", fox: "여우", tiger: "호랑이", bird: "새", whale: "고래", turtle: "거북", bee: "벌", dino: "공룡", dragon: "용" } },
    { id: "food", name: "먹을 것", list: { apple: "사과", bread: "빵", cake: "케이크", ricecake: "떡", riceball: "주먹밥", cookie: "쿠키", soup: "수프", carrot: "당근", berry: "딸기", candy: "사탕", milk: "우유", noodle: "국수" } },
    { id: "magic", name: "신기한 것", list: { key: "열쇠", letter: "편지", map: "지도", hat: "모자", umbrella: "우산", clock: "시계", chest: "보물 상자", star: "별", flower: "꽃", wand: "요술봉", lens: "돋보기", crown: "왕관" } },
  ];
  const THING = { draw: "내가 그린 그림" }; THINGS.forEach((g) => Object.assign(THING, g.list));
  const WHO = [{ id: "hana", name: "하늘 모자" }, { id: "bori", name: "분홍 모자" }, { id: "nabi", name: "노랑 모자" }, { id: "solm", name: "초록 모자" }];
  const BANDS = [{ id: 1, name: "1~2학년", say: "한 문장으로 써요" }, { id: 2, name: "3~4학년", say: "두세 문장으로 써요" }, { id: 3, name: "5~6학년", say: "질문을 골라 써요" }];
  // 글감. a: 첫째 칸, b: 둘째 칸(3~4학년), start: 첫말(1~2학년)
  const ASK = {
    1: { story: [{ id: "one", a: "어떤 책이었나요?", start: ["나는 ", "가장 재미있는 곳은 ", "주인공은 ", "나도 "] }], fact: [{ id: "onef", a: "무엇을 알게 되었나요?", start: ["나는 ", "처음 알았어요. ", "신기한 것은 ", "더 알고 싶은 것은 "] }] },
    2: { story: [{ id: "scene", a: "어떤 장면이 기억에 남나요?", b: "왜 기억에 남나요?" }], fact: [{ id: "learn", a: "새로 알게 된 것은 무엇인가요?", b: "더 궁금한 것은 무엇인가요?" }] },
    3: { story: [{ id: "askhero", card: "주인공에게 묻고 싶은 것", a: "주인공에게 무엇을 묻고 싶나요? 왜 그런가요?" }, { id: "change", card: "바뀐 내 생각", a: "읽고 나서 생각이 어떻게 바뀌었나요?" }, { id: "author", card: "작가가 하고 싶은 말", a: "작가는 무슨 말을 하고 싶었을까요? 왜 그렇게 생각하나요?" }, { id: "mylife", card: "내 생활과 이어지는 점", a: "내 생활에서 비슷한 일이 있었나요?" }],
      fact: [{ id: "newfact", card: "새로 알게 된 것", a: "새로 알게 된 것은 무엇인가요? 전에는 어떻게 생각했나요?" }, { id: "wonder", card: "더 궁금한 것", a: "더 궁금한 것은 무엇인가요? 어떻게 알아볼까요?" }] },
  };
  const QUEST = {}; Object.values(ASK).forEach((k) => Object.values(k).forEach((l) => l.forEach((q) => { QUEST[q.id] = q; })));
  // 보호자 도장과 한마디
  const MARKS = [{ id: "heart", name: "마음에 닿았어" }, { id: "star", name: "반짝이는 생각" }, { id: "smile", name: "웃음이 났어" }];
  const PRAISE = ["네 생각을 읽어서 좋았어.", "나도 이 책이 궁금해졌어.", "그 장면이 눈에 그려져.", "솔직하게 써 줘서 고마워."];
  const MORE = ["그때 마음이 어땠어?", "왜 그렇게 생각했어?", "너라면 어떻게 했을까?", "누구에게 읽어 주고 싶어?"];
  const SKY = ["morning", "noon", "sunset", "night"];
  const STOPS = ["첫 역", "별명 짓는 중"];
  // 전화번호나 집 주소처럼 보이는 글 찾기: 보내기 전에 한 번 물어봐요
  const risky = (t) => /\d[\d\s-]{6,}\d/.test(t || "") || /[가-힣]{2,}(초등학교|아파트)/.test(t || "") || /\S+@\S+\.\S+/.test(t || "");
  // 받침에 따라 붙는 말
  const last = (w) => { const c = (w || "").trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : -1; };
  const josa = (w, a, b) => w + (last(w) > 0 ? a : b);
  window.Words = { FEELS, FEEL: Object.fromEntries(FEELS.map((f) => [f.id, f])), THINGS, THING, WHO, BANDS, ASK, QUEST, MARKS, PRAISE, MORE, SKY, STOPS, risky, josa };
})();
