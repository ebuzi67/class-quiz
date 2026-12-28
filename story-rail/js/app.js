// 이야기 기찻길: 시작
(function () {
  "use strict";
  window.addEventListener("pointerdown", () => Sound.unlock(), { once: true, capture: true });
  if ("serviceWorker" in navigator && location.protocol === "https:" && document.querySelector("link[rel=manifest]")) navigator.serviceWorker.register("sw.js").catch(() => {});
  Cloud.start(); Screens.start(); if (!Store.write()) UI.toast("이 기기에 저장할 수 없어요. 비밀 창이면 보통 창으로 열어 주세요.");
})();
