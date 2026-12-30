// 이야기 탐정단: 그림 이름과 기호. 그림 파일은 tools/story-detective/art/build_art.py 가 만들어요.
(function (root) {
  "use strict";
  const WHO = { tteok: { "곰": "bear", "여우": "fox", "너구리": "racc", "다람쥐": "sq", "토끼 할머니": "gran" }, bell: { "거북": "turtle", "수달": "otter", "오리": "duck", "갈매기": "gull" }, scarf: { "염소 선생님": "goat", "토끼": "rabbit", "다람쥐": "sqw", "아기 고라니": "fawn" } };
  const src = (n) => `img/${n}.webp`;
  const img = (n, cls, alt) => { const e = document.createElement("img"); e.src = src(n); e.className = cls || ""; e.alt = alt || ""; e.draggable = false; e.decoding = "async"; return e; };
  const S = (d, more) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${more || ""}</svg>`;
  const ICON = {
    back: S('<path d="M14.6 4.8 7.4 12l7.4 7.3"/>'), close: S('<path d="M6 6.2 18 18M18 6 6.1 18.1"/>'), next: S('<path d="M9.2 4.8 16.6 12l-7.2 7.3"/>'), again: S('<path d="M19.4 12a7.5 7.5 0 1 1-2.4-5.4"/><path d="M19.6 3.6v4.6h-4.6"/>'),
    sound: S('<path d="M4 9.6v5h3.4l4.8 4V5.4l-4.8 4.2z" fill="currentColor"/><path d="M15.6 9.2a4 4 0 0 1 0 5.8M18.2 6.6a7.6 7.6 0 0 1 0 11"/>'), mute: S('<path d="M4 9.6v5h3.4l4.8 4V5.4l-4.8 4.2z" fill="currentColor"/><path d="m15.8 9.6 5 5M20.8 9.6l-5 5"/>'),
    how: S('<path d="M8.4 9a3.7 3.7 0 1 1 5.6 3.2c-1.3.8-1.9 1.5-1.9 2.9"/><path d="M12.1 18.900v.1" stroke-width="3.2"/>'), note: S('<path d="M5.2 4.300h13.700v10.400l-4.7 5H5.200z"/><path d="M18.7 14.900h-4.400v4.500M8.4 8.600h7.200M8.4 12h5"/>'),
    say: S('<path d="M4 9.6v5h3.4l4.8 4V5.4l-4.8 4.2z" fill="currentColor"/><path d="M15.6 9.2a4 4 0 0 1 0 5.8"/>'), book: S('<path d="M12 6.600C9.8 5 7 4.7 3.8 5v13.200c3.2-.3 6 0 8.2 1.6 2.2-1.6 5-1.9 8.2-1.600V5C17 4.7 14.2 5 12 6.600zM12 6.600v13"/>'), check: S('<path d="m5 12.6 4.7 4.700L19.2 7.2"/>'),
  };
  // 글과 어긋나지 않는 장면 그림. p는 문단: 사건 1은 셋째 문단에서 접시가 마루로, 사건 3은 셋째 문단(다음 날 아침)에 목도리가 없어요
  const told = (id, p) => "scene/" + id + (p < 3 || id === "bell" ? "_c" : id === "tteok" ? "_d" : "_a");
  root.Art = { WHO, told, src, img, ICON, who: (c, name) => WHO[c.id][name] };
})(window);
