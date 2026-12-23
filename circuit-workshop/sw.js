// 반짝반짝 회로 공방 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/circuit-workshop/make_sw_list.js 를 돌려요.
const CACHE = "circuit-workshop-v2";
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
  "./img/cards/crane.webp",
  "./img/cards/motor.webp",
  "./img/cards/speaker.webp",
  "./img/cards/train.webp",
  "./img/home/bare.webp",
  "./img/home/bare_ok.webp",
  "./img/home/cooler.webp",
  "./img/home/cooler_ok.webp",
  "./img/home/fridge.webp",
  "./img/home/fridge_ok.webp",
  "./img/home/lamp.webp",
  "./img/home/lamp_ok.webp",
  "./img/home/plug.webp",
  "./img/home/plug_ok.webp",
  "./img/home/pull.webp",
  "./img/home/pull_ok.webp",
  "./img/home/strip.webp",
  "./img/home/strip_ok.webp",
  "./img/home/wet.webp",
  "./img/home/wet_ok.webp",
  "./img/house/alley-1.webp",
  "./img/house/alley-1_on.webp",
  "./img/house/alley-2.webp",
  "./img/house/alley-2_on.webp",
  "./img/house/alley-3.webp",
  "./img/house/alley-3_on.webp",
  "./img/house/alley-4.webp",
  "./img/house/alley-4_on.webp",
  "./img/house/alley-5.webp",
  "./img/house/alley-5_on.webp",
  "./img/house/hill-1.webp",
  "./img/house/hill-1_on.webp",
  "./img/house/hill-2.webp",
  "./img/house/hill-2_on.webp",
  "./img/house/hill-3.webp",
  "./img/house/hill-3_on.webp",
  "./img/house/hill-4.webp",
  "./img/house/hill-4_on.webp",
  "./img/house/hill-5.webp",
  "./img/house/hill-5_on.webp",
  "./img/house/magnet.webp",
  "./img/house/magnet_on.webp",
  "./img/house/repair-1.webp",
  "./img/house/repair-1_on.webp",
  "./img/house/repair-2.webp",
  "./img/house/repair-2_on.webp",
  "./img/house/repair-3.webp",
  "./img/house/repair-3_on.webp",
  "./img/house/repair-4.webp",
  "./img/house/repair-4_on.webp",
  "./img/house/repair-5.webp",
  "./img/house/repair-5_on.webp",
  "./img/parts/barebulb.webp",
  "./img/parts/barecell.webp",
  "./img/parts/barecell_hot.webp",
  "./img/parts/bulb.webp",
  "./img/parts/cell.webp",
  "./img/parts/cell_hot.webp",
  "./img/parts/clipend.webp",
  "./img/parts/fan.webp",
  "./img/parts/lever.webp",
  "./img/parts/magnet.webp",
  "./img/parts/motor.webp",
  "./img/parts/switch.webp",
  "./img/parts/terminal.webp",
  "./img/people/boy.webp",
  "./img/people/busdriver.webp",
  "./img/people/cleaner.webp",
  "./img/people/cook.webp",
  "./img/people/farmer.webp",
  "./img/people/father.webp",
  "./img/people/firefighter.webp",
  "./img/people/florist.webp",
  "./img/people/girl.webp",
  "./img/people/grandma.webp",
  "./img/people/guide.webp",
  "./img/people/guide_happy.webp",
  "./img/people/librarian.webp",
  "./img/people/mailcarrier.webp",
  "./img/people/nurse.webp",
  "./img/people/police.webp",
  "./img/people/stationer.webp",
  "./img/people/woman.webp",
  "./img/things/alucan.webp",
  "./img/things/barmagnet.webp",
  "./img/things/beam.webp",
  "./img/things/bottle.webp",
  "./img/things/cart.webp",
  "./img/things/chopstick.webp",
  "./img/things/clip.webp",
  "./img/things/eraser.webp",
  "./img/things/foil.webp",
  "./img/things/nail.webp",
  "./img/things/nails.webp",
  "./img/things/pipe.webp",
  "./img/things/steelcan.webp",
  "./img/things/straw.webp",
  "./img/ui/disc.webp",
  "./img/ui/disc_on.webp",
  "./img/ui/lamp.webp",
  "./img/ui/lamp_on.webp",
  "./img/ui/morning.webp",
  "./img/ui/morning_tall.webp",
  "./img/ui/night.webp",
  "./img/ui/night_tall.webp",
  "./img/ui/note.webp",
  "./img/ui/note_on.webp",
  "./img/ui/scissors.webp",
  "./img/ui/sign.webp",
  "./img/ui/table.webp",
  "./img/yard/cargo.webp",
  "./img/yard/gantry.webp",
  "./img/yard/gate.webp",
  "./img/yard/pulley.webp",
  "./index.html",
  "./js/app.js",
  "./js/board.js",
  "./js/crane.js",
  "./js/draw.js",
  "./js/game.js",
  "./js/journal.js",
  "./js/layout.js",
  "./js/promise.js",
  "./js/puzzles.js",
  "./js/rules.js",
  "./js/save.js",
  "./js/sound.js",
  "./js/teacher.js",
  "./js/type.js",
  "./js/ui.js",
  "./js/village.js",
  "./js/widths.js",
  "./js/words.js",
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
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("circuit-workshop-") && k !== CACHE).map((k) => caches.delete(k)))));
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
