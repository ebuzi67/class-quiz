// 이야기 탐정단 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/story-detective/make_sw_list.js 를 돌려요.
const CACHE = "story-detective-v1";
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
  "./img/face/bear.webp",
  "./img/face/duck.webp",
  "./img/face/fox.webp",
  "./img/face/goat.webp",
  "./img/face/gull.webp",
  "./img/face/otter.webp",
  "./img/face/rabbit.webp",
  "./img/face/racc.webp",
  "./img/face/sqw.webp",
  "./img/face/turtle.webp",
  "./img/koki/hi.webp",
  "./img/koki/joy.webp",
  "./img/koki/point.webp",
  "./img/koki/think.webp",
  "./img/prop/bell.webp",
  "./img/prop/boat.webp",
  "./img/prop/book1.webp",
  "./img/prop/book2.webp",
  "./img/prop/book3.webp",
  "./img/prop/covered.webp",
  "./img/prop/mark1.webp",
  "./img/prop/mark2.webp",
  "./img/prop/mark3.webp",
  "./img/prop/open.webp",
  "./img/prop/plate.webp",
  "./img/prop/scarf.webp",
  "./img/scene/bell_a.webp",
  "./img/scene/bell_b.webp",
  "./img/scene/bell_c.webp",
  "./img/scene/museum.webp",
  "./img/scene/room.webp",
  "./img/scene/scarf_a.webp",
  "./img/scene/scarf_b.webp",
  "./img/scene/scarf_c.webp",
  "./img/scene/tteok_a.webp",
  "./img/scene/tteok_b.webp",
  "./img/scene/tteok_c.webp",
  "./img/scene/tteok_d.webp",
  "./img/ui/desk.webp",
  "./img/ui/fog.webp",
  "./img/ui/key.webp",
  "./img/ui/know.webp",
  "./img/ui/panel.webp",
  "./img/ui/round.webp",
  "./img/ui/slip.webp",
  "./img/ui/slip_on.webp",
  "./img/ui/tab.webp",
  "./img/ui/teal.webp",
  "./img/ui/tray.webp",
  "./img/who/bear_h.webp",
  "./img/who/bear_n.webp",
  "./img/who/duck_n.webp",
  "./img/who/duck_s.webp",
  "./img/who/fawn.webp",
  "./img/who/fox_h.webp",
  "./img/who/fox_n.webp",
  "./img/who/goat_h.webp",
  "./img/who/goat_n.webp",
  "./img/who/goat_s.webp",
  "./img/who/gull_h.webp",
  "./img/who/gull_n.webp",
  "./img/who/gull_s.webp",
  "./img/who/otter_h.webp",
  "./img/who/otter_n.webp",
  "./img/who/rabbit_h.webp",
  "./img/who/rabbit_n.webp",
  "./img/who/rabbit_s.webp",
  "./img/who/racc_h.webp",
  "./img/who/racc_n.webp",
  "./img/who/racc_s.webp",
  "./img/who/sqw_h.webp",
  "./img/who/sqw_n.webp",
  "./img/who/turtle_h.webp",
  "./img/who/turtle_n.webp",
  "./index.html",
  "./js/app.js",
  "./js/art.js",
  "./js/case.js",
  "./js/cases.js",
  "./js/ending.js",
  "./js/game.js",
  "./js/layout.js",
  "./js/rules.js",
  "./js/screens.js",
  "./js/sound.js",
  "./js/teacher.js",
  "./js/type.js",
  "./js/ui.js",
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
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("story-detective-") && k !== CACHE).map((k) => caches.delete(k)))));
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
