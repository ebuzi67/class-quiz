// 우리반 찰칵 사진관 오프라인 지원
// 이 앱(photo-studio/) 파일만 맡아요. 다른 앱의 요청과 저장소는 건드리지 않아요.
// 인터넷이 되면 늘 새 버전을 받아 저장하고, 안 되면 저장해 둔 버전을 보여 줘요.
// 사진과 영상은 여기에 저장하지 않아요(선생님 사진 폴더에만 저장해요).
// 파일을 새로 넣거나 빼면 FILES를 고치고 CACHE 숫자를 하나 올려요.
const CACHE = "photo-studio-v2";
const FILES = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/booth.js",
  "./js/camera.js",
  "./js/clip.js",
  "./js/decorate.js",
  "./js/fake-camera.js",
  "./js/frames.js",
  "./js/gallery.js",
  "./js/group.js",
  "./js/print.js",
  "./js/saver.js",
  "./js/stickers.js",
  "./js/store.js",
  "./fonts/jua.woff2",
  "./fonts/photo-studio-sans-400.woff2",
  "./fonts/photo-studio-sans-700.woff2",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png"
];
const MINE = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));

self.addEventListener("install", (event) => {
  // GitHub Pages가 잠깐 저장해 둔 옛 파일을 건너뛰고 새로 받아요
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("photo-studio-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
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
