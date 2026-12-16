// 우리반 사계절 극장 오프라인 지원
// 이 앱(seasons-theater/) 파일만 맡아요. 인터넷이 되면 늘 새 버전을 받아 저장하고, 안 되면 저장해 둔 버전을 보여 줘요.
// 사진·영상·음악은 저장하지 않아요(선생님 컴퓨터의 폴더에서 바로 읽어요).
// 글꼴(구글 폰트·jsDelivr)은 한 번 받으면 저장해 두고 써요.
// 파일을 새로 넣거나 빼면 FILES를 고치고 CACHE 숫자를 하나 올려요.
const CACHE = "seasons-theater-v5";
const FILES = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/archive.js",
  "./js/config.js",
  "./js/dongle.js",
  "./js/effects.js",
  "./js/folder.js",
  "./js/main.js",
  "./js/photos.js",
  "./js/player.js",
  "./js/ready.js",
  "./js/recorder.js",
  "./js/router.js",
  "./js/scenes.js",
  "./js/season.js",
  "./js/stars.js",
  "./js/store.js",
  "./js/ui.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png"
];
const MINE = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("seasons-theater-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // 글꼴: 저장해 둔 것이 있으면 바로 쓰고, 없으면 받아서 저장해요.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(event.request).then((cached) =>
          cached || fetch(event.request).then((response) => {
            if (response.ok || response.type === "opaque") cache.put(event.request, response.clone());
            return response;
          })
        )
      )
    );
    return;
  }

  url.search = "";
  url.hash = "";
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
