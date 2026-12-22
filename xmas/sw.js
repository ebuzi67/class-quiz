// 우리 반 눈꽃마을 오프라인 지원 (빌드할 때 자동으로 만들어져요. tools/xmas/vite.config.js)
// 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
// 실시간 데이터(Firebase)는 다른 주소라서 여기서 맡지 않아요.
const CACHE = "xmas-690dd3fb";
const FILES = [
  "./",
  "./index.html",
  "./teacher.html",
  "./board.html",
  "./assets/board-Bk7hy3iD.css",
  "./assets/main-CjT2TJXy.css",
  "./assets/giftArt-CxqBCL8l.css",
  "./assets/teacher-B89wBT3z.css",
  "./assets/gifts-66JxHY3j.css",
  "./assets/three--k3qEutB.js",
  "./assets/board-BToJFfnF.js",
  "./assets/main-DocX7NQ8.js",
  "./assets/giftArt-EL6cqbKZ.js",
  "./assets/teacher-DFkZFftI.js",
  "./assets/openwarn-DrZPcMs-.js",
  "./assets/assign-CNaBFJq5.js",
  "./assets/gifts-BikBkNvd.js",
  "./assets/firebase-BPAxkT0S.js",
  "./assets/index.esm-BzPkMHsd.js",
  "./assets/index.esm-Cy8Jhct9.js",
  "./assets/index.esm-sKtSey4d.js",
  "./assets/index.esm2017-DxAJvV2-.js",
  "./firebase-config.js",
  "./fonts/gaegu-400.woff2",
  "./fonts/gowun-batang-400.woff2",
  "./fonts/gowun-batang-700.woff2",
  "./fonts/hi-melody-400.woff2",
  "./fonts/xmas-village-sans-400.woff2",
  "./fonts/xmas-village-sans-600.woff2",
  "./fonts/xmas-village-sans-700.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./manifest.json"
];
const SCOPE = self.registration.scope;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith("xmas-") && key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// 이 앱 폴더 안의 파일만 맡아요.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(SCOPE)) return;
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
