// 글자 공방 마을 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴·녹음은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/hangul-town/make_sw_list.js 를 돌려요.
const CACHE = "hangul-town-v5";
// [목록 시작]
const FILES = [
  "./",
  "./audio/list.js",
  "./css/app.css",
  "./fonts/nsr-bold.woff2",
  "./fonts/nsr-extrabold.woff2",
  "./fonts/sign.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./img/bg/street.webp",
  "./img/bg/table.webp",
  "./img/bg/town.webp",
  "./img/bg/town_tall.webp",
  "./img/customers/boy.webp",
  "./img/customers/boy_happy.webp",
  "./img/customers/father.webp",
  "./img/customers/father_happy.webp",
  "./img/customers/girl.webp",
  "./img/customers/girl_happy.webp",
  "./img/customers/grandma.webp",
  "./img/customers/grandma_happy.webp",
  "./img/customers/woman.webp",
  "./img/customers/woman_happy.webp",
  "./img/deco/bells.webp",
  "./img/deco/cactus.webp",
  "./img/deco/cosmos.webp",
  "./img/deco/herb.webp",
  "./img/deco/roses.webp",
  "./img/deco/start.webp",
  "./img/deco/tree.webp",
  "./img/deco/tree_pink.webp",
  "./img/deco/tree_yellow.webp",
  "./img/deco/tulips.webp",
  "./img/people/busdriver.webp",
  "./img/people/cleaner.webp",
  "./img/people/cook.webp",
  "./img/people/farmer.webp",
  "./img/people/firefighter.webp",
  "./img/people/florist.webp",
  "./img/people/greengrocer.webp",
  "./img/people/librarian.webp",
  "./img/people/mailcarrier.webp",
  "./img/people/nurse.webp",
  "./img/people/police.webp",
  "./img/people/stationer.webp",
  "./img/places/busstop.webp",
  "./img/places/cart.webp",
  "./img/places/clinic.webp",
  "./img/places/farm.webp",
  "./img/places/firestation.webp",
  "./img/places/greenhouse.webp",
  "./img/places/library.webp",
  "./img/places/playground.webp",
  "./img/places/policebox.webp",
  "./img/places/postoffice.webp",
  "./img/places/recycle.webp",
  "./img/places/restaurant.webp",
  "./img/shops/flower.webp",
  "./img/shops/paper.webp",
  "./img/shops/snack.webp",
  "./img/shops/veg.webp",
  "./img/things/ball.webp",
  "./img/things/bellflower.webp",
  "./img/things/bouquet.webp",
  "./img/things/bread.webp",
  "./img/things/brush.webp",
  "./img/things/cactus.webp",
  "./img/things/candy.webp",
  "./img/things/card.webp",
  "./img/things/carrot.webp",
  "./img/things/cheese.webp",
  "./img/things/chili.webp",
  "./img/things/chocolate.webp",
  "./img/things/cookie.webp",
  "./img/things/corn.webp",
  "./img/things/cosmos.webp",
  "./img/things/cucumber.webp",
  "./img/things/ddakji.webp",
  "./img/things/fallenleaf.webp",
  "./img/things/glue.webp",
  "./img/things/grape.webp",
  "./img/things/herb.webp",
  "./img/things/hotteok.webp",
  "./img/things/ice.webp",
  "./img/things/leaf.webp",
  "./img/things/magnifier.webp",
  "./img/things/mandu.webp",
  "./img/things/milk.webp",
  "./img/things/mushroom.webp",
  "./img/things/noodles.webp",
  "./img/things/onion.webp",
  "./img/things/orchid.webp",
  "./img/things/paper.webp",
  "./img/things/peach.webp",
  "./img/things/pencil.webp",
  "./img/things/persimmon.webp",
  "./img/things/pizza.webp",
  "./img/things/plate.webp",
  "./img/things/recorder.webp",
  "./img/things/redbean.webp",
  "./img/things/robot.webp",
  "./img/things/rose.webp",
  "./img/things/ruler.webp",
  "./img/things/shovel.webp",
  "./img/things/sticker.webp",
  "./img/things/tomato.webp",
  "./img/things/tree.webp",
  "./img/things/tulip.webp",
  "./img/things/watermelon.webp",
  "./index.html",
  "./js/app.js",
  "./js/art.js",
  "./js/board.js",
  "./js/hangul.js",
  "./js/save.js",
  "./js/sound.js",
  "./js/town.js",
  "./js/words.js",
  "./manifest.json"
];
// [목록 끝]
self.window = self; importScripts("./audio/list.js"); // 녹음 파일도 함께 저장해요
const ALL = FILES.concat(Object.values(self.AUDIO_FILES || {}).map((f) => "./audio/" + f));
const MINE = new Set(ALL.map((f) => new URL(f, self.registration.scope).href));
const STILL = /\.(webp|png|woff2|wav|mp3|m4a|ogg)$/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ALL.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("hangul-town-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const saved = (request) => caches.open(CACHE).then((cache) => cache.match(request, { ignoreSearch: true }));
async function fresh(request) {
  const response = await fetch(request, { cache: "no-cache" });
  if (response.ok && response.status === 200) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); }
  return response;
}
// 아이패드는 소리 파일을 조각으로 달라고 해요. 저장해 둔 파일에서 그만큼 잘라 줘요.
async function part(request, response) {
  const all = await response.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(request.headers.get("range")), n = all.byteLength;
  const from = m && m[1] ? +m[1] : m && m[2] ? Math.max(0, n - m[2]) : 0, to = m && m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  return new Response(all.slice(from, to + 1), { status: 206, headers: { "Content-Type": response.headers.get("Content-Type") || "audio/wav", "Content-Range": `bytes ${from}-${to}/${n}`, "Content-Length": String(to - from + 1), "Accept-Ranges": "bytes" } });
}
self.addEventListener("fetch", (event) => {
  const request = event.request, url = new URL(request.url); url.search = "";
  if (request.method !== "GET" || !MINE.has(url.href)) return;
  event.respondWith((async () => {
    if (STILL.test(url.pathname)) {
      const hit = await saved(url.href); if (!hit) return fetch(request);
      return request.headers.has("range") ? part(request, hit) : hit;
    }
    try { return await fresh(request); } catch (e) { return (await saved(url.href)) || (request.mode === "navigate" ? saved("./index.html") : Response.error()); }
  })());
});
