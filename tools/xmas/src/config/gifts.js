// 가게 3곳 × 선물 9개. 선생님이 문구를 자유롭게 고칠 수 있어요.
//   line: 카드에 보이는 한 줄 문구    desc: 골랐을 때 아래에 나오는 설명
//   pick: true면 "오늘의 추천" 배지가 붙어요(가게마다 하나)
export const SHOPS = [
  {
    id: 'yarn', tab: '털실 가게', icon: '🧶', eyebrow: 'Yarn Shop', title: '털실 가게',
    sub: '포근한 털실로 짠 선물이에요. 세 개까지 담을 수 있어요.',
    gifts: [
      { id: 'mittens', name: '손모아장갑', line: '네 손이 따뜻했으면 해', desc: '엄지만 따로 있는 폭신한 장갑. 눈싸움할 때 딱이에요.' },
      { id: 'scarf', name: '줄무늬 목도리', line: '추운 날 생각나라고', desc: '빨강·하양 줄무늬가 길게 이어지는 목도리예요.' },
      { id: 'beanie', name: '방울 털모자', line: '같이 눈사람 만들자', desc: '꼭대기에 동그란 방울이 달린 털모자예요.' },
      { id: 'socks', name: '수면 양말', line: '푹 자고 좋은 꿈 꿔', desc: '보들보들해서 신고 자면 꿈까지 따뜻해요.' },
      { id: 'blanket', name: '무릎 담요', line: '한 학기 동안 고마웠어', desc: '체크무늬 담요. 교실 의자에서도 포근해요.' },
      { id: 'earmuffs', name: '털 귀마개', line: '네 이야기 잘 들을게', desc: '귀를 감싸는 동글동글 털 귀마개예요.' },
      { id: 'sweater', name: '어글리 스웨터', line: '네 덕분에 웃었어', desc: '사슴과 눈송이가 잔뜩 들어간 웃긴 스웨터예요.', pick: true },
      { id: 'knitsnowman', name: '손뜨개 눈사람', line: '너랑 닮은 눈사람이야', desc: '한 코 한 코 떠서 만든 작은 눈사람 인형이에요.' },
      { id: 'pencilcase', name: '털실 필통', line: '2학기에도 같이 공부하자', desc: '말랑한 털실로 감싼 필통이에요.' },
    ],
  },
  {
    id: 'bakery', tab: '과자 굽는 집', icon: '🍪', eyebrow: 'Bakery', title: '과자 굽는 집',
    sub: '달콤한 냄새가 나는 선물이에요. 세 개까지 담을 수 있어요.',
    gifts: [
      { id: 'gingerbread', name: '진저브레드 쿠키', line: '달콤한 하루 보내', desc: '하얀 아이싱으로 웃는 얼굴을 그린 쿠키예요.' },
      { id: 'cocoa', name: '핫초코', line: '마음까지 따뜻해져라', desc: '마시멜로를 동동 띄운 따끈한 핫초코예요.' },
      { id: 'candycane', name: '지팡이 사탕', line: '줄무늬처럼 쭉 친하게', desc: '빨강·하양 줄무늬 지팡이 모양 사탕이에요.' },
      { id: 'cake', name: '딸기 케이크', line: '함께라서 즐거웠어', desc: '생크림 위에 딸기를 듬뿍 올린 케이크예요.', pick: true },
      { id: 'bungeoppang', name: '붕어빵 한 봉지', line: '나눠 먹으면 더 맛있어', desc: '팥이 꽉 찬 붕어빵을 봉지 가득 담았어요.' },
      { id: 'tangerines', name: '귤 한 바구니', line: '겨울엔 역시 귤이지', desc: '새콤달콤한 귤을 바구니에 수북이 담았어요.' },
      { id: 'macarons', name: '마카롱 상자', line: '알록달록 즐거운 방학 보내', desc: '여러 색 마카롱이 나란히 들어 있는 상자예요.' },
      { id: 'sweetpotato', name: '군고구마', line: '호호 불며 같이 먹자', desc: '노릇노릇 김이 모락모락 나는 군고구마예요.' },
      { id: 'hotteok', name: '호떡', line: '네 웃음은 꿀처럼 달아', desc: '안에 달콤한 꿀이 흐르는 쫀득한 호떡이에요.' },
    ],
  },
  {
    id: 'toy', tab: '장난감 가게', icon: '🧸', eyebrow: 'Toy Shop', title: '장난감 가게',
    sub: '누구를 떠올리며 고를까요? 세 개까지 담을 수 있어요.',
    gifts: [
      { id: 'snowglobe', name: '스노우볼', line: '흔들면 오늘이 생각나게', desc: '흔들면 안에 작은 눈꽃마을에 눈이 내려요.' },
      { id: 'musicbox', name: '오르골', line: '네가 좋아하는 노래 같아', desc: '태엽을 감으면 맑은 소리가 흘러나와요.' },
      { id: 'train', name: '나무 기차', line: '어디든 같이 가자', desc: '칙칙폭폭 굴러가는 나무 기차예요.' },
      { id: 'star', name: '별 오너먼트', line: '너는 우리 반의 별이야', desc: '트리에 걸 수 있는 반짝이는 금색 별이에요.' },
      { id: 'bear', name: '곰 인형', line: '포근하게 안아 줄게', desc: '목에 빨간 리본을 맨 폭신한 곰 인형이에요.' },
      { id: 'camera', name: '필름 카메라', line: '같이 찍은 추억 고마워', desc: '찰칵! 오늘을 사진으로 남길 수 있어요.', pick: true },
      { id: 'sled', name: '작은 썰매', line: '눈 오면 같이 타자', desc: '눈 언덕을 씽씽 내려가는 빨간 썰매예요.' },
      { id: 'pencil', name: '반짝이 연필', line: '네 글씨는 반짝반짝', desc: '끝에 별이 달린 반짝이 연필이에요.' },
      { id: 'bracelet', name: '우정 팔찌', line: '우리 우정 영원히', desc: '알록달록 구슬을 꿰어 만든 팔찌예요.' },
    ],
  },
];

export const GIFTS = Object.fromEntries(SHOPS.flatMap((s) => s.gifts.map((g) => [g.id, { ...g, shop: s.id }])));
