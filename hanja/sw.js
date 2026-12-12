// 나율이 한자 카드 오프라인 지원
// 이 앱(hanja/) 파일만 맡아요. 인터넷이 되면 늘 새 버전을 받아 저장하고, 안 되면 저장해 둔 버전을 보여 줘요.
// 파일을 새로 넣거나 빼면 FILES를 고치고 CACHE 숫자를 하나 올려요.
const CACHE = "hanja-v1";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./quiz.js",
  "./data/hanja-8.js",
  "./manifest.json",
  "./fonts/jua.woff2",
  "./fonts/gowun-dodum.woff2",
  "./fonts/noto-serif-kr-900.woff2",
  "./fonts/noto-serif-kr-600.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png"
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
      Promise.all(keys.filter((key) => key.startsWith("hanja-") && key !== CACHE).map((key) => caches.delete(key)))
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
