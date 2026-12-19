// 이 소개 페이지는 https://ebuzi67.github.io/ (ebuzi67.github.io 저장소)로 옮겼어요.
// 예전 주소(class-quiz/intro/)에 남은 서비스 워커와 저장분(intro- 로 시작)만 지워서 새 주소로 넘어가게 해요.
// 새 주소의 저장분(site-intro-)은 이름이 달라서 건드리지 않아요.
// icons/는 전체 메뉴 카드가 계속 써요.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("intro-")) await caches.delete(name);
    }
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: "window" });
    clients.forEach((client) => client.navigate(client.url));
  })());
});
