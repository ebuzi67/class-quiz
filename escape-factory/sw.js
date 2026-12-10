// 로봇 코비의 탈출 공장 오프라인 지원
// 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
// 혼자 모드는 인터넷 없이도 돼요. 함께 모드(선생님 기기와 연결)는 인터넷이 있어야 해요.
const CACHE = "escape-factory-v4";
const FILES = [
  "./",
  "./index.html",
  "./teacher.html",
  "./manifest.json",
  "./css/app.css",
  "./js/levels.js",
  "./js/logic.js",
  "./js/sound.js",
  "./js/icons.js",
  "./js/art.js",
  "./js/ui.js",
  "./js/puzzles.js",
  "./js/net.js",
  "./js/app.js",
  "./js/teacher.js",
  "./lib/peerjs.min.js",
  "./lib/qrcode.min.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./fonts/jua.woff2",
  "./fonts/gowun-dodum.woff2"
];
// 그림은 아직 없을 수도 있어요. 있으면 저장하고, 없으면 코드로 그린 그림을 써요.
const ASSETS = [
  "./assets/factory.webp",
  "./assets/room-order.webp",
  "./assets/room-pixel.webp",
  "./assets/room-loop.webp",
  "./assets/room-bug.webp",
  "./assets/kobi.webp",
  "./assets/key.webp",
  "./assets/key2.webp",
  "./assets/vault.webp"
];
const SCOPE = self.registration.scope;

self.addEventListener("install", (event) => {
  // GitHub Pages는 파일을 브라우저에 10분까지 저장해 두게 해요. 그 저장분을 건너뛰어야 새 버전이 바로 들어와요.
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all([
    cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))),
    ...ASSETS.map((f) => cache.add(new Request(f, { cache: "reload" })).catch(() => {}))
  ])));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("escape-factory-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// 이 앱 폴더 안의 파일만 맡아요.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(SCOPE)) return;
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then((cached) => cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
      )
  );
});
