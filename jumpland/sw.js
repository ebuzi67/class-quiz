// 별사탕 점프랜드 오프라인 지원
// 이 앱(jumpland/) 파일만 맡아요. 인터넷이 되면 늘 새 버전을 받아 저장하고, 안 되면 저장해 둔 버전을 보여 줘요.
// 파일을 새로 넣거나 빼면 FILES를 고치고 CACHE 숫자를 하나 올려요.
const CACHE = "jumpland-v6";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./js/config.js",
  "./js/storage.js",
  "./js/sound.js",
  "./js/input.js",
  "./js/sprites.js",
  "./js/levels.js",
  "./js/physics.js",
  "./js/player.js",
  "./js/items.js",
  "./js/enemies.js",
  "./js/screens.js",
  "./js/main.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./icons/qr.png"
];
const MINE = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("jumpland-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (!MINE.has(url.href)) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true })
          .then((cached) => cached || caches.match("./index.html"))
      )
  );
});
