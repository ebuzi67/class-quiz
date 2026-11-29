// ─────────────────────────────────────────────
// 역사 탐험대 설정 파일
// 앱 이름, 교과서 단원 연결은 여기 한 곳에서 바꿔요.
// (홈 화면에 설치될 때 쓰는 이름은 manifest.json의 "name", "short_name"도 같이 바꿔 주세요.)
// ─────────────────────────────────────────────
window.APP_CONFIG = {
  name: "역사 탐험대",
  subtitle: "5학년 2학기 사회 · 한국사",
  emoji: "🧭",

  // 교과서 단원별 보기
  // title: 교과서 단원 이름, lessons: 소단원 목록
  // eras 칸에는 아래 시대 id를 적어요.
  //   prehistory(선사), gojoseon(고조선과 청동기), three-kingdoms(삼국과 가야),
  //   unified-silla(통일신라와 발해), goryeo(고려), joseon-early(조선 전기),
  //   joseon-late(조선 후기), colonial(개항과 일제강점기), modern(광복과 대한민국)
  // 아래는 2022 개정 5-2 사회(비상교육) 차례를 보고 연결한 예시예요. 학교 교과서에 맞게 고쳐 쓰세요.
  units: [
    {
      title: "1. 유적과 유물로 살펴본 옛사람들의 생활",
      lessons: [
        { title: "① 선사 시대와 고조선 사람들의 생활 모습", eras: ["prehistory", "gojoseon"] },
        { title: "② 고대 사람들의 생활 모습", eras: ["three-kingdoms", "unified-silla"] },
        { title: "③ 고려 시대 사회 모습과 사람들의 생활 모습", eras: ["goryeo"] }
      ]
    },
    {
      title: "2. 달라지는 시대, 변화하는 생활 모습",
      lessons: [
        { title: "① 조선 시대의 유교 문화", eras: ["joseon-early"] },
        { title: "② 조선 후기의 변화와 달라진 생활 모습", eras: ["joseon-late"] }
      ]
    },
    {
      title: "3. 식민 통치와 저항, 전쟁이 바꾼 사회와 생활",
      lessons: [
        { title: "① 일제 식민 통치와 우리 민족의 저항", eras: ["colonial"] },
        { title: "② 8·15 광복과 6·25 전쟁", eras: ["modern"] }
      ]
    }
  ]
};
