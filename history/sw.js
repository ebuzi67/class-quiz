// 역사 탐험대 오프라인 지원
// 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
const CACHE = "history-v1";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./config.js",
  "./art.js",
  "./app.js",
  "./data/core.js",
  "./data/eras/01-prehistory.js",
  "./data/eras/02-gojoseon.js",
  "./data/eras/03-three-kingdoms.js",
  "./data/eras/04-unified-silla.js",
  "./data/eras/05-goryeo.js",
  "./data/eras/06-joseon-early.js",
  "./data/eras/07-joseon-late.js",
  "./data/eras/08-colonial.js",
  "./data/eras/09-modern.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png"
];

self.addEventListener("install", (event) => {
  // GitHub Pages가 저장해 둔 옛 파일을 건너뛰고 새로 받아요.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("history-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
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
