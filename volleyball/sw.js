// 팡팡 배구단 오프라인 지원
// 이 앱 파일만 맡아요. 화면과 글(html·css·js)은 인터넷이 되면 새 버전을 먼저 받고, 그림·글꼴은 저장해 둔 것을 바로 써요.
// 그림·글꼴의 내용을 바꾸면 꼭 새 이름을 붙여요. 옛 버전을 쓰던 기기는 처음 열 때 저장해 둔 옛것을 쓰기 때문이에요(tools/volleyball/update_test.js).
// 파일을 고치거나 넣고 빼면 CACHE 숫자를 하나 올리고 node tools/volleyball/make_sw_list.js 를 돌려요.
const CACHE = "volleyball-v9";
// [목록 시작]
const FILES = [
  "./",
  "./css/app.css",
  "./fonts/text-3b475631.woff2",
  "./fonts/title-3f4a56dc.woff2",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./img/animal/0.webp",
  "./img/animal/1.webp",
  "./img/animal/10.webp",
  "./img/animal/11.webp",
  "./img/animal/12.webp",
  "./img/animal/13.webp",
  "./img/animal/14.webp",
  "./img/animal/15.webp",
  "./img/animal/16.webp",
  "./img/animal/17.webp",
  "./img/animal/18.webp",
  "./img/animal/19.webp",
  "./img/animal/2.webp",
  "./img/animal/20.webp",
  "./img/animal/21.webp",
  "./img/animal/22.webp",
  "./img/animal/23.webp",
  "./img/animal/3.webp",
  "./img/animal/4.webp",
  "./img/animal/5.webp",
  "./img/animal/6.webp",
  "./img/animal/7.webp",
  "./img/animal/8.webp",
  "./img/animal/9.webp",
  "./img/ball.webp",
  "./img/bench.webp",
  "./img/body/arm_s.webp",
  "./img/body/arm_u.webp",
  "./img/body/fist_s.webp",
  "./img/body/fore_s.webp",
  "./img/body/hand_s.webp",
  "./img/body/open_s.webp",
  "./img/body/shin_s.webp",
  "./img/body/shin_u.webp",
  "./img/body/shoe_c.webp",
  "./img/body/shoe_u.webp",
  "./img/body/thigh_s.webp",
  "./img/body/thigh_u.webp",
  "./img/body/torso_s.webp",
  "./img/body/torso_u.webp",
  "./img/coach/box.webp",
  "./img/coach/clap.webp",
  "./img/coach/fist.webp",
  "./img/coach/talk.webp",
  "./img/crowd/boy.webp",
  "./img/crowd/boy_h.webp",
  "./img/crowd/busdriver.webp",
  "./img/crowd/cook.webp",
  "./img/crowd/farmer.webp",
  "./img/crowd/father.webp",
  "./img/crowd/father_h.webp",
  "./img/crowd/firefighter.webp",
  "./img/crowd/florist.webp",
  "./img/crowd/girl.webp",
  "./img/crowd/girl_h.webp",
  "./img/crowd/grandma.webp",
  "./img/crowd/grandma_h.webp",
  "./img/crowd/librarian.webp",
  "./img/crowd/mailcarrier.webp",
  "./img/crowd/nurse.webp",
  "./img/crowd/police.webp",
  "./img/crowd/stationer.webp",
  "./img/crowd/woman.webp",
  "./img/crowd/woman_h.webp",
  "./img/gym.webp",
  "./img/hair/0_calm.webp",
  "./img/hair/0_joy.webp",
  "./img/hair/1_calm.webp",
  "./img/hair/1_joy.webp",
  "./img/hair/2_calm.webp",
  "./img/hair/2_joy.webp",
  "./img/hair/3_calm.webp",
  "./img/hair/3_joy.webp",
  "./img/hair/4_calm.webp",
  "./img/hair/4_joy.webp",
  "./img/hair/5_calm.webp",
  "./img/hair/5_joy.webp",
  "./img/hair/6_calm.webp",
  "./img/hair/6_joy.webp",
  "./img/hair/7_calm.webp",
  "./img/hair/7_joy.webp",
  "./img/head/0_calm.webp",
  "./img/head/0_joy.webp",
  "./img/head/1_calm.webp",
  "./img/head/1_joy.webp",
  "./img/head/2_calm.webp",
  "./img/head/2_joy.webp",
  "./img/head/3_calm.webp",
  "./img/head/3_joy.webp",
  "./img/head/4_calm.webp",
  "./img/head/4_joy.webp",
  "./img/head/5_calm.webp",
  "./img/head/5_joy.webp",
  "./img/head/6_calm.webp",
  "./img/head/6_joy.webp",
  "./img/head/7_calm.webp",
  "./img/head/7_joy.webp",
  "./img/line.webp",
  "./img/post.webp",
  "./img/ref_box.webp",
  "./img/ref_in.webp",
  "./img/ref_out.webp",
  "./img/ref_point.webp",
  "./img/ref_stand.webp",
  "./img/ref_touch.webp",
  "./img/stand.webp",
  "./img/ui/board.webp",
  "./img/ui/bottle.webp",
  "./img/ui/button.webp",
  "./img/ui/button_blue.webp",
  "./img/ui/button_white.webp",
  "./img/ui/cooler.webp",
  "./img/ui/hands.webp",
  "./img/ui/paper.webp",
  "./img/ui/round_blue.webp",
  "./img/ui/round_white.webp",
  "./img/ui/round_yellow.webp",
  "./img/ui/star.webp",
  "./img/ui/star_off.webp",
  "./img/ui/tactic.webp",
  "./img/ui/towel.webp",
  "./img/ui/trophy.webp",
  "./img/ui/tv.webp",
  "./img/ui/whistle.webp",
  "./index.html",
  "./js/app.js",
  "./js/art.js",
  "./js/ball.js",
  "./js/brain.js",
  "./js/call.js",
  "./js/config.js",
  "./js/dress.js",
  "./js/duel.js",
  "./js/friend.js",
  "./js/game.js",
  "./js/hud.js",
  "./js/input.js",
  "./js/install.js",
  "./js/mascot.js",
  "./js/match.js",
  "./js/names.js",
  "./js/net.js",
  "./js/pal.js",
  "./js/parts.js",
  "./js/pose.js",
  "./js/practice.js",
  "./js/puppet.js",
  "./js/rules.js",
  "./js/screens.js",
  "./js/show.js",
  "./js/sound.js",
  "./js/store.js",
  "./js/teams.js",
  "./js/ui.js",
  "./js/view.js",
  "./js/words.js",
  "./lib/peerjs.min.js",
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
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("volleyball-") && k !== CACHE).map((k) => caches.delete(k)))));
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
