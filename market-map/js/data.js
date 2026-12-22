// 우리 동네 장터 지도: 지도, 재료, 차림, 손님, 이웃 마을. 내용은 이 파일 한 곳에서 고쳐요.
// 고친 뒤에는 node tools/market-map/check_data.js 로 단서와 장보기가 잘 맞는지 확인해요.
(function () {
  "use strict";
  const BUDGET = 5000;                       // 장날마다 쓰는 돈(선생님 메뉴에서 3,000원·7,000원으로 바꿀 수 있어요)
  const TASTES = { sweet: "달콤한", full: "든든한", cool: "시원한", warm: "따뜻한", salty: "짭짤한" };

  // 재료: p는 한 묶음 값(원). 0원은 이웃 마을과 바꾸거나 나누는 것
  const GOODS = {
    strawberry: { n: "딸기", p: 2000 }, milk: { n: "우유", p: 1000 }, peach: { n: "복숭아", p: 1500 }, rice: { n: "쌀", p: 1000 },
    flour: { n: "밀가루", p: 1000 }, egg: { n: "달걀", p: 1500 }, carrot: { n: "당근", p: 1000 }, onion: { n: "양파", p: 1000 }, mushroom: { n: "버섯", p: 2000 },
    honey: { n: "꿀", p: 2000 }, cheese: { n: "치즈", p: 2000 }, corn: { n: "옥수수", p: 1000 }, redbean: { n: "팥", p: 1500 },
    gim: { n: "김", p: 0 }, anchovy: { n: "멸치", p: 0 }, apple: { n: "사과", p: 0 }, persimmon: { n: "감", p: 0 }, tomato: { n: "토마토", p: 0 }
  };

  // 차림: 재료 두 가지가 있으면 만들 수 있고, 두 접시가 나와요
  const PLATES = 2;
  const MENUS = {
    berrymilk: { n: "딸기우유", need: ["strawberry", "milk"], t: ["sweet", "cool"] },
    hwachae: { n: "과일화채", need: ["strawberry", "peach"], t: ["cool", "sweet"] },
    milkporridge: { n: "우유죽", need: ["milk", "rice"], t: ["warm", "full"] },
    ricecake: { n: "꿀송편", need: ["rice", "honey"], t: ["sweet", "full"] },
    honeypeach: { n: "꿀복숭아", need: ["peach", "honey"], t: ["sweet", "cool"] },
    riceball: { n: "김주먹밥", need: ["rice", "gim"], t: ["full", "salty"] },
    mandu: { n: "버섯만두", need: ["flour", "mushroom"], t: ["full", "warm"] },
    jeon: { n: "채소전", need: ["flour", "onion"], t: ["salty", "warm"] },
    eggbread: { n: "달걀빵", need: ["flour", "egg"], t: ["sweet", "full"] },
    steamegg: { n: "달걀찜", need: ["egg", "carrot"], t: ["warm", "salty"] },
    stirfry: { n: "버섯볶음", need: ["mushroom", "onion"], t: ["salty", "full"] },
    noodles: { n: "멸치국수", need: ["flour", "anchovy"], t: ["warm", "full"] },
    hotteok: { n: "꿀호떡", need: ["flour", "honey"], t: ["sweet", "warm"] },
    redporridge: { n: "팥죽", need: ["redbean", "rice"], t: ["warm", "full"] },
    redbun: { n: "단팥빵", need: ["redbean", "flour"], t: ["sweet", "full"] },
    corncheese: { n: "치즈옥수수", need: ["cheese", "corn"], t: ["salty", "sweet"] },
    pizza: { n: "치즈피자", need: ["cheese", "flour"], t: ["full", "salty"] },
    yakgwa: { n: "약과", need: ["honey", "flour"], t: ["sweet", "full"] },
    gimbap: { n: "김밥", need: ["rice", "gim"], t: ["full", "salty"] },
    applepie: { n: "사과파이", need: ["flour", "apple"], t: ["sweet", "warm"] }
  };

  // 지도에 놓이는 곳: img는 그림 이름, sym은 지도 기호 이름(js/art.js)
  const PLACES = {
    market: "장터", school: "학교", library: "도서관", clinic: "보건소", postoffice: "우체국", firestation: "소방서", bridge: "다리",
    forest: "숲", henhouse: "양계장", greenhouse: "온실", dairy: "목장", mill: "방앗간", farm: "밭", orchard: "과수원", paddy: "논", beehive: "양봉장"
  };

  // 어려운 곳 이름 풀이. 단서 아래에 작게 보여 줘요
  const ABOUT = {
    henhouse: "양계장은 닭을 기르는 곳이에요.", greenhouse: "온실은 유리로 만든 따뜻한 집이에요.", dairy: "목장은 소를 기르는 곳이에요.", mill: "방앗간은 쌀과 밀을 빻는 곳이에요.",
    orchard: "과수원은 과일나무를 기르는 곳이에요.", paddy: "논은 벼를 기르는 땅이에요.", farm: "밭은 채소와 곡식을 기르는 땅이에요.", beehive: "양봉장은 꿀벌을 기르는 곳이에요."
  };

  // 마을 지도: 가로 7칸, 세로 6칸. [곳, x, y] x는 왼쪽(서)에서, y는 위(북)에서 0부터 세요.
  const W = 7, H = 6;
  const MAPS = {
    haessal: {
      n: "햇살마을", river: 4, road: { row: 3, col: 2, from: 1, to: 5 },
      at: [["forest", 0, 0], ["greenhouse", 6, 0], ["henhouse", 1, 1], ["library", 2, 1], ["school", 3, 1], ["dairy", 5, 1], ["forest", 6, 2], ["clinic", 0, 3], ["market", 2, 3], ["bridge", 4, 3], ["postoffice", 5, 3],
        ["mill", 3, 4], ["firestation", 6, 4], ["farm", 0, 5], ["orchard", 2, 5], ["farm", 3, 5], ["paddy", 5, 5]]
    },
    solsup: {
      n: "솔숲마을", river: 4, riverFrom: 2, road: { row: 4, col: 3, from: 0, to: 5 },
      // 높이: 0 낮은 곳(초록) 1(노랑) 2(갈색) 3 가장 높은 곳(고동)
      high: ["1233321", "1223221", "0122210", "0011100", "0000000", "0000000"],
      at: [["dairy", 3, 1], ["beehive", 5, 1], ["farm", 1, 2], ["library", 1, 3], ["school", 0, 4], ["market", 3, 4], ["bridge", 4, 4], ["postoffice", 5, 4], ["mill", 2, 5], ["clinic", 6, 5]]
    }
  };
  const HEIGHTS = ["초록색", "노란색", "갈색", "고동색"];

  // 이웃 마을: kind와 land는 어떤 마을인지. 장날마다 부족한 것과 까닭은 아래 trade에 있어요
  const TOWNS = {
    haessal: { n: "햇살마을", kind: "들판 마을", land: "냇물이 흘러요." },
    pado: { n: "파도마을", dir: "서쪽", kind: "바닷가 마을", land: "바람이 세게 불어요.", plenty: "김, 멸치" },
    solsup: { n: "솔숲마을", dir: "북쪽", kind: "높은 산속 마을", land: "땅이 기울어 있고 봄이 늦게 와요.", plenty: "꿀, 버섯" },
    neoreun: { n: "너른들마을", dir: "동쪽", kind: "넓은 들판 마을", land: "가까이에 숲이 없어요.", plenty: "사과" }
  };

  // 장날 세 번. clue의 go는 [방향, 칸 수]. m은 한 칸의 거리(m), kind는 지도 종류(그림·기호·높낮이)
  const DAYS = [
    { n: "첫째 장날", shop: "간식 가게", map: "haessal", kind: "picture", m: 0, learn: "동서남북 찾기",
      hide: ["greenhouse", "dairy", "orchard", "paddy", "farm", "mill", "henhouse"],
      clues: [
        { at: "orchard", from: "market", go: [["s", 2]], sell: ["peach"] },
        { at: "dairy", from: "school", go: [["e", 2]], sell: ["milk"] },
        { at: "paddy", from: "bridge", go: [["e", 1], ["s", 2]], sell: ["rice"] },
        { at: "greenhouse", from: "postoffice", go: [["n", 3], ["e", 1]], sell: ["strawberry"] }],
      menus: ["berrymilk", "hwachae", "milkporridge", "ricecake", "honeypeach", "riceball"],
      extra: ["tomato", "carrot"],
      trade: [{ town: "pado", want: "tomato", give: "gim", why: "바람이 세서 토마토가 잘 자라지 않아요." }, { town: "solsup", want: "carrot", give: "honey", why: "땅이 기울어서 당근밭이 거의 없어요." }],
      guests: [["boy", "cool"], ["father", "full"], ["girl", "sweet"], ["grandma", "warm"], ["woman", "full"]] },
    { n: "둘째 장날", shop: "점심 가게", map: "haessal", kind: "symbol", m: 100, learn: "기호와 거리 읽기",
      hide: [],
      clues: [
        { at: "henhouse", from: "school", go: [["w", 2]], sell: ["egg"] },
        { at: "mill", from: "market", go: [["e", 1], ["s", 1]], sell: ["flour"] },
        { at: "farm", from: "clinic", go: [["s", 2]], sell: ["carrot", "onion"] },
        { at: "forest", from: "postoffice", go: [["w", 5], ["n", 3]], sell: ["mushroom"] }],
      menus: ["mandu", "jeon", "eggbread", "steamegg", "stirfry", "noodles", "hotteok"],
      extra: ["rice", "strawberry"],
      trade: [{ town: "pado", want: "rice", give: "anchovy", why: "바닷가라서 논이 거의 없어요." }, { town: "solsup", want: "strawberry", give: "honey", why: "봄이 늦게 와서 아직 딸기가 없어요." }],
      guests: [["mailcarrier", "warm"], ["librarian", "sweet"], ["cleaner", "full"], ["stationer", "salty"], ["nurse", "warm"]] },
    { n: "셋째 장날", shop: "잔치 가게", map: "solsup", kind: "height", m: 200, learn: "땅의 높이 읽기",
      hide: ["dairy", "beehive", "farm", "mill"],
      clues: [
        { at: "mill", from: "bridge", go: [["s", 1], ["w", 2]], sell: ["rice", "flour"] },
        { at: "farm", from: "library", go: [["n", 1]], sell: ["corn", "redbean"] },
        { at: "beehive", from: "postoffice", go: [["n", 3]], sell: ["honey"] },
        { at: "dairy", from: "market", up: "n", sell: ["cheese"] }],
      menus: ["redporridge", "redbun", "corncheese", "pizza", "yakgwa", "gimbap", "applepie"],
      extra: ["persimmon", "mushroom"],
      trade: [{ town: "pado", want: "persimmon", give: "gim", why: "바람이 세서 감꽃이 다 떨어져요." }, { town: "neoreun", want: "mushroom", give: "apple", why: "숲이 없어서 버섯이 나지 않아요." }],
      guests: [["florist", "sweet"], ["busdriver", "full"], ["firefighter", "salty"], ["police", "warm"], ["grandma", "sweet"]] }
  ];
  const REASONS = [["use", "여러 음식에 쓸 수 있어서"], ["like", "손님이 좋아할 것 같아서"], ["price", "값이 알맞아서"]];
  const GUESTS = { boy: "노란 옷 어린이", girl: "초록 옷 어린이", father: "아기와 아빠", woman: "초록 목도리 이모", grandma: "장바구니 할머니",
    mailcarrier: "집배원", librarian: "도서관 사서", cleaner: "환경미화원", stationer: "문방구 주인", nurse: "보건소 간호사", florist: "꽃집 주인", busdriver: "버스 기사", firefighter: "소방관", police: "경찰관" };
  window.Data = { BUDGET, TASTES, GOODS, PLATES, MENUS, PLACES, ABOUT, W, H, MAPS, HEIGHTS, TOWNS, DAYS, REASONS, GUESTS };
})();
