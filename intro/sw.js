// 교실 학습 앱 모음 소개 오프라인 지원
// 이 앱 파일만 맡아요. 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
// apps.js를 고치거나 파일을 넣고 빼면 CACHE 숫자를 하나 올려요.
const CACHE = "intro-v1";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./apps.js",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
  // 다이얼에 나오는 앱 아이콘
  "../europe/icons/icon-192.png",
  "../pe/icons/icon-192.png",
  "../quiz-race/icons/icon-192.png",
  "../village/icons/icon-192.png",
  "../escape-factory/icons/icon-192.png",
  "../xmas/icons/icon-192.png",
  "../snowyard/icons/icon-192.png",
  "../island/icons/icon-192.png",
  "../jumpland/icons/icon-192.png"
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
      Promise.all(keys.filter((key) => key.startsWith("intro-") && key !== CACHE).map((key) => caches.delete(key)))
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
