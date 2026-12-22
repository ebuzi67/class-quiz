// 우리 동네 장터 지도 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/market-map/make_sw_list.js 를 돌려요.
const CACHE = "market-map-v1";
// [목록 시작]
const FILES = [
  "./",
  "./css/app.css",
  "./fonts/jangteo.woff2",
  "./fonts/round-bold.woff2",
  "./fonts/round-extrabold.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./img/goods/anchovy.webp",
  "./img/goods/apple.webp",
  "./img/goods/carrot.webp",
  "./img/goods/cheese.webp",
  "./img/goods/corn.webp",
  "./img/goods/egg.webp",
  "./img/goods/flour.webp",
  "./img/goods/gim.webp",
  "./img/goods/honey.webp",
  "./img/goods/milk.webp",
  "./img/goods/mushroom.webp",
  "./img/goods/onion.webp",
  "./img/goods/peach.webp",
  "./img/goods/persimmon.webp",
  "./img/goods/purse.webp",
  "./img/goods/redbean.webp",
  "./img/goods/rice.webp",
  "./img/goods/strawberry.webp",
  "./img/goods/tomato.webp",
  "./img/map/blank.webp",
  "./img/map/haessal.webp",
  "./img/map/haessal_symbol.webp",
  "./img/map/region.webp",
  "./img/map/solsup.webp",
  "./img/menus/applepie.webp",
  "./img/menus/berrymilk.webp",
  "./img/menus/corncheese.webp",
  "./img/menus/eggbread.webp",
  "./img/menus/gimbap.webp",
  "./img/menus/honeypeach.webp",
  "./img/menus/hotteok.webp",
  "./img/menus/hwachae.webp",
  "./img/menus/jeon.webp",
  "./img/menus/mandu.webp",
  "./img/menus/milkporridge.webp",
  "./img/menus/noodles.webp",
  "./img/menus/pizza.webp",
  "./img/menus/redbun.webp",
  "./img/menus/redporridge.webp",
  "./img/menus/riceball.webp",
  "./img/menus/ricecake.webp",
  "./img/menus/steamegg.webp",
  "./img/menus/stirfry.webp",
  "./img/menus/yakgwa.webp",
  "./img/people/boy.webp",
  "./img/people/boy_happy.webp",
  "./img/people/busdriver.webp",
  "./img/people/cleaner.webp",
  "./img/people/father.webp",
  "./img/people/father_happy.webp",
  "./img/people/firefighter.webp",
  "./img/people/florist.webp",
  "./img/people/girl.webp",
  "./img/people/girl_happy.webp",
  "./img/people/grandma.webp",
  "./img/people/grandma_happy.webp",
  "./img/people/librarian.webp",
  "./img/people/mailcarrier.webp",
  "./img/people/nurse.webp",
  "./img/people/police.webp",
  "./img/people/stationer.webp",
  "./img/people/woman.webp",
  "./img/people/woman_happy.webp",
  "./img/places/beehive.webp",
  "./img/places/bridge.webp",
  "./img/places/cart.webp",
  "./img/places/clinic.webp",
  "./img/places/dairy.webp",
  "./img/places/farm.webp",
  "./img/places/firestation.webp",
  "./img/places/forest.webp",
  "./img/places/greenhouse.webp",
  "./img/places/henhouse.webp",
  "./img/places/library.webp",
  "./img/places/mill.webp",
  "./img/places/orchard.webp",
  "./img/places/paddy.webp",
  "./img/places/postoffice.webp",
  "./img/places/school.webp",
  "./img/places/stall.webp",
  "./img/towns/haessal.webp",
  "./img/towns/neoreun.webp",
  "./img/towns/pado.webp",
  "./img/towns/solsup.webp",
  "./img/ui/awning.webp",
  "./img/ui/cloth.webp",
  "./img/ui/counter.webp",
  "./img/ui/flag.webp",
  "./img/ui/note.webp",
  "./img/ui/note_on.webp",
  "./img/ui/sign.webp",
  "./img/ui/street.webp",
  "./index.html",
  "./js/app.js",
  "./js/art.js",
  "./js/data.js",
  "./js/extra.js",
  "./js/layout.js",
  "./js/mapstage.js",
  "./js/market.js",
  "./js/rules.js",
  "./js/save.js",
  "./js/sound.js",
  "./js/ui.js",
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
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("market-map-") && k !== CACHE).map((k) => caches.delete(k)))));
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
