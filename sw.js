const CACHE_NAME = 'royan-oyun-alani-v32';
const CORE_ASSETS = [
  './',
  './index.html',
  './oyunlar/araba.html',
  './oyunlar/yikama.html',
  './oyunlar/bloklar.html',
  './oyunlar/kepce.html',
  './oyunlar/hayvanlar.html',
  './oyunlar/eslestirme.html',
  './oyunlar/muzik.html',
  './oyunlar/boyama.html',
  './oyunlar/tren.html',
  './oyunlar/bateri.html',
  './oyunlar/balon.html',
  './vendor/three.min.js',
  './oyunlar/audio/duck.mp3',
  './oyunlar/audio/elephant.mp3',
  './oyunlar/img/cow.jpg',
  './oyunlar/img/horse.jpg',
  './oyunlar/img/sheep.jpg',
  './oyunlar/img/chicken.jpg',
  './oyunlar/img/duck.jpg',
  './oyunlar/img/cat.jpg',
  './oyunlar/img/dog.jpg',
  './oyunlar/img/lion.jpg',
  './oyunlar/img/elephant.jpg',
  './oyunlar/img/monkey.jpg',
  './oyunlar/img/goat.jpg',
  './oyunlar/img/donkey.jpg',
  './oyunlar/img/wolf.jpg',
  './oyunlar/img/owl.jpg',
  './oyunlar/img/bird.jpg',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './amedspor-logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(CORE_ASSETS.map((url) => cache.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
