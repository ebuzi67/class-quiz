// 햇살 유리창 공방 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/sun-window/make_sw_list.js 를 돌려요.
const CACHE = "sun-window-v2";
// [목록 시작]
const FILES = [
  "./",
  "./css/app.css",
  "./fonts/text-bold.woff2",
  "./fonts/text-extrabold.woff2",
  "./fonts/title.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./img/cards/greenhouse.webp",
  "./img/cards/library.webp",
  "./img/cards/market.webp",
  "./img/cards/post.webp",
  "./img/tiles/bell.webp",
  "./img/tiles/leaf.webp",
  "./img/tiles/rose.webp",
  "./img/tiles/tulip.webp",
  "./img/ui/boy.webp",
  "./img/ui/disc.webp",
  "./img/ui/disc_on.webp",
  "./img/ui/dusk.webp",
  "./img/ui/dusk_tall.webp",
  "./img/ui/dusk_tall_warm.webp",
  "./img/ui/dusk_warm.webp",
  "./img/ui/frame.webp",
  "./img/ui/girl.webp",
  "./img/ui/glass.webp",
  "./img/ui/grandpa.webp",
  "./img/ui/lamp.webp",
  "./img/ui/lamp_on.webp",
  "./img/ui/note.webp",
  "./img/ui/note_on.webp",
  "./img/ui/shelf.webp",
  "./img/ui/sign.webp",
  "./img/ui/wall.webp",
  "./img/village/greenhouse.webp",
  "./img/village/greenhouse_1.webp",
  "./img/village/greenhouse_2.webp",
  "./img/village/greenhouse_3.webp",
  "./img/village/greenhouse_4.webp",
  "./img/village/greenhouse_5.webp",
  "./img/village/greenhouse_warm.webp",
  "./img/village/library.webp",
  "./img/village/library_1.webp",
  "./img/village/library_2.webp",
  "./img/village/library_3.webp",
  "./img/village/library_4.webp",
  "./img/village/library_5.webp",
  "./img/village/library_warm.webp",
  "./img/village/market.webp",
  "./img/village/market_1.webp",
  "./img/village/market_2.webp",
  "./img/village/market_3.webp",
  "./img/village/market_4.webp",
  "./img/village/market_5.webp",
  "./img/village/market_warm.webp",
  "./img/village/post.webp",
  "./img/village/post_1.webp",
  "./img/village/post_2.webp",
  "./img/village/post_3.webp",
  "./img/village/post_4.webp",
  "./img/village/post_5.webp",
  "./img/village/post_warm.webp",
  "./img/windows/greenhouse-1.webp",
  "./img/windows/greenhouse-2.webp",
  "./img/windows/greenhouse-3.webp",
  "./img/windows/greenhouse-4.webp",
  "./img/windows/greenhouse-5.webp",
  "./img/windows/library-1.webp",
  "./img/windows/library-2.webp",
  "./img/windows/library-3.webp",
  "./img/windows/library-4.webp",
  "./img/windows/library-5.webp",
  "./img/windows/market-1.webp",
  "./img/windows/market-2.webp",
  "./img/windows/market-3.webp",
  "./img/windows/market-4.webp",
  "./img/windows/market-5.webp",
  "./img/windows/post-1.webp",
  "./img/windows/post-2.webp",
  "./img/windows/post-3.webp",
  "./img/windows/post-4.webp",
  "./img/windows/post-5.webp",
  "./index.html",
  "./js/app.js",
  "./js/art.js",
  "./js/game.js",
  "./js/journal.js",
  "./js/layout.js",
  "./js/pattern.js",
  "./js/puzzles.js",
  "./js/rules.js",
  "./js/save.js",
  "./js/shop.js",
  "./js/sound.js",
  "./js/story.js",
  "./js/teacher.js",
  "./js/type.js",
  "./js/ui.js",
  "./js/village.js",
  "./js/widths.js",
  "./manifest.json"
];
// [목록 끝]
const MINE = new Set(FILES.map((f) => new URL(f, self.registration.scope).href));
const STILL = /\.(webp|png|woff2)$/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("sun-window-") && k !== CACHE).map((k) => caches.delete(k)))));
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
