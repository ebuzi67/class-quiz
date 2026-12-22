// 수학 퀴즈 모음 페이지 오프라인 지원
// 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
// 이 주소(/class-quiz/math/) 아래에는 수학 앱들이 따로 있어서, 모음 페이지 자체의 파일만 맡아요.
// 각 퀴즈(math5/, fraction4/ 등)는 자기 서비스 워커가 따로 맡아요.
const CACHE = "math-hub-v3";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  "./math5/icons/icon-192.png",
  "./math1/icons/icon-192.png",
  "./area5/icons/icon-192.png",
  "./fraction4/icons/icon-192.png",
  "./yulmath/icons/icon-192.png",
  "./sun-window/icons/icon-192.png"
];
const SCOPE = self.registration.scope;
const MINE = new Set(FILES.map((file) => new URL(file, SCOPE).href));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

// 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((key) => key.startsWith("math-hub-") && key !== CACHE)
        .map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  url.search = "";
  if (event.request.method !== "GET" || !MINE.has(url.href)) return;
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
          .then((cached) => cached || (event.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
      )
  );
});
