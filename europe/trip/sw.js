// 비행기로 떠나는 유럽 여행 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/europe-trip/make_sw_list.js 를 돌려요.
// 이름은 eurotrip- 으로 시작해요. 유럽 탐방 모음(europe/sw.js)이 "europe-"로 시작하는 옛 저장분을 지우기 때문이에요.
const CACHE = "eurotrip-v3";
// [목록 시작]
const FILES = [
  "./",
  "./css/app.css",
  "./fonts/text.woff2",
  "./fonts/title.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/airport.js",
  "./js/app.js",
  "./js/build.js",
  "./js/games.js",
  "./js/kit.js",
  "./js/main.js",
  "./js/map.js",
  "./js/mapdata.js",
  "./js/paper.js",
  "./js/people.js",
  "./js/screens.js",
  "./js/sound.js",
  "./js/stage.js",
  "./js/store.js",
  "./js/ui.js",
  "./js/words.js",
  "./land/at-text.js",
  "./land/at.js",
  "./land/cz-text.js",
  "./land/cz.js",
  "./land/de-text.js",
  "./land/de.js",
  "./land/dk-text.js",
  "./land/dk.js",
  "./land/es-text.js",
  "./land/es.js",
  "./land/fr-text.js",
  "./land/fr.js",
  "./land/hu-text.js",
  "./land/hu.js",
  "./land/it-text.js",
  "./land/it.js",
  "./land/no-text.js",
  "./land/no.js",
  "./land/uk-text.js",
  "./land/uk.js",
  "./manifest.json"
];
// [목록 끝]
const MINE = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
const STILL = /\.(png|woff2)$/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("eurotrip-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const saved = (request) => caches.open(CACHE).then((cache) => cache.match(request, { ignoreSearch: true }));
async function fresh(request) {
  const response = await fetch(request, { cache: "no-cache" });
  if (response.ok && response.status === 200) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); }
  return response;
}
self.addEventListener("fetch", (event) => {
  const request = event.request, url = new URL(request.url); url.search = "";
  if (request.method !== "GET" || !MINE.has(url.href)) return;
  event.respondWith((async () => {
    if (STILL.test(url.pathname)) {
      return (await saved(url.href)) || fetch(request);
    }
    try { return await fresh(request); } catch (e) { return (await saved(url.href)) || (request.mode === "navigate" ? saved("./index.html") : Response.error()); }
  })());
});
