// 펑펑 눈마당 오프라인 지원(홈 화면에 추가했을 때 빨리 열리고, 인터넷이 끊겨도 혼자 놀기가 돼요)
// 이 앱(snowyard/) 파일과 three.js만 맡아요. 저장소 맨 위 sw.js와 다른 앱은 건드리지 않아요.
// 인터넷이 되면 늘 새 버전을 받아 저장하고(4초 넘게 안 오면 저장해 둔 것), 안 되면 저장해 둔 버전을 보여 줘요.
// 파일을 새로 넣거나 빼면 FILES를 고치고 CACHE 숫자를 하나 올려요.
const CACHE = 'snowyard-v2';
const FILES = [
  './',
  './index.html',
  './teacher.html',
  './manifest.json',
  './css/style.css',
  './css/teacher.css',
  './fonts/jua.woff2',
  './fonts/gowun-dodum.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './js/camera.js', './js/config.js', './js/draw.js', './js/figure.js', './js/fx.js', './js/icons.js', './js/igloo.js',
  './js/input.js', './js/look.js', './js/main.js', './js/net-firebase.js', './js/net-local.js',
  './js/nickname.js', './js/overview.js', './js/player.js', './js/results.js', './js/snowball.js',
  './js/sound.js', './js/teacher.js', './js/throw.js', './js/ui.js', './js/world.js',
];
// 다른 곳에서 불러오는 것 중 저장해 둘 것(버전이 고정된 three.js)
const CDN = ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'];
const MINE = new Set([...FILES.map((f) => new URL(f, self.registration.scope).href), ...CDN]);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await cache.addAll(FILES);
    await Promise.allSettled(CDN.map((u) => cache.add(u))); // 못 받아도 설치는 돼요
  }));
  self.skipWaiting();
});

// 같은 사이트의 다른 앱 저장분은 건드리지 않고, 이 앱의 옛 버전만 지워요.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith('snowyard-') && key !== CACHE).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  if (!MINE.has(url.href)) return; // Firebase 연결 등은 그대로 보내요
  const fromCache = () => caches.match(event.request, { ignoreSearch: true });
  event.respondWith(new Promise((resolve) => {
    let done = false;
    const finish = (res) => { if (!done && res) { done = true; resolve(res); } };
    // 학교 와이파이가 느릴 때: 4초 안에 안 오면 저장해 둔 것부터 보여 줘요.
    const timer = setTimeout(() => fromCache().then(finish), 4000);
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        clearTimeout(timer);
        finish(response);
      })
      .catch(async () => {
        clearTimeout(timer);
        const cached = (await fromCache()) || (await caches.match('./index.html'));
        if (!done) { done = true; resolve(cached || Response.error()); }
      });
  }));
});
