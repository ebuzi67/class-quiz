// 햇살 유리창 공방: 시작
(function () {
  "use strict";
  document.addEventListener("contextmenu", (e) => e.preventDefault()); document.addEventListener("dblclick", (e) => e.preventDefault()); document.addEventListener("gesturestart", (e) => e.preventDefault());
  Village.title();
  // 자주 쓰는 그림을 미리 받아 둬요
  setTimeout(() => ["ui/wall", "ui/shelf", "ui/frame", "ui/disc_on", "ui/lamp", "ui/lamp_on", "ui/glass", "ui/note_on"].forEach((n) => { const i = new Image(); i.src = "img/" + n + ".webp"; }), 700);
  // 설치와 오프라인은 웹 주소로 열었을 때만. 더블클릭으로 열면 놀이만 돼요.
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
