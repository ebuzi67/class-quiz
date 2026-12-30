// 이야기 탐정단: 시작
(function () {
  "use strict";
  ["contextmenu", "dblclick", "gesturestart", "dragstart"].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));
  Screens.title();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (UI.cur && UI.cur.name === "title" && !UI.sheet) UI.redraw(); });
  // 자주 쓰는 그림을 미리 받아 둬요
  setTimeout(() => ["scene/tteok_a", "scene/tteok_c", "ui/panel", "ui/slip", "ui/slip_on", "ui/know", "koki/hi", "koki/joy", "koki/think", "koki/point", "who/racc_n", "who/racc_s", "who/bear_n", "who/fox_n"].forEach((n) => { new Image().src = Art.src(n); }), 600);
  // 설치와 오프라인은 웹 주소로 열었을 때만. 더블클릭으로 열면 놀이만 돼요
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
