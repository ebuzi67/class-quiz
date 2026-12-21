// 우리반 수업 리모컨 오프라인 지원
// 이 앱 파일만 맡아요. 인터넷이 되면 항상 새 버전을 받아 오고, 안 되면 저장해 둔 버전을 보여 줘요.
// Firebase 연결(수업 방·로그인)은 늘 인터넷으로 가요. 화면·파일은 WebRTC라 여기를 지나지 않아요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올려요.
const CACHE = "class-remote-v2";
const FILES = [
  "./",
  "./index.html",
  "./teacher.html",
  "./manifest.json",
  "./firebase-config.js",
  "./css/common.css",
  "./css/student.css",
  "./css/teacher.css",
  "./js/bus.js",
  "./js/characters.js",
  "./js/config.js",
  "./js/fb.js",
  "./js/rtc.js",
  "./js/saver.js",
  "./js/student-firebase.js",
  "./js/student-practice.js",
  "./js/student-rtc.js",
  "./js/student.js",
  "./js/teacher-firebase.js",
  "./js/teacher-practice.js",
  "./js/teacher-rtc.js",
  "./js/teacher.js",
  "./js/zip.js",
  "./vendor/firebase-app-compat.js",
  "./vendor/firebase-auth-compat.js",
  "./vendor/firebase-database-compat.js",
  "./vendor/qrcode.js",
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
      Promise.all(keys.filter((key) => key.startsWith("class-remote-") && key !== CACHE).map((key) => caches.delete(key)))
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
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || caches.match("./index.html")))
  );
});
