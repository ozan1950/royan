const CACHE_NAME = 'royan-oyun-alani-v29';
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
  './manifest.json',
  './icon.svg',
  './amedspor-logo.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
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
