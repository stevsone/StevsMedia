const CACHE = 'stevsmedia-shell-v91';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './playback-sync.js',
  './features.js',
  './redesign.js',
  './backend-config.js',
  './manifest.webmanifest',
  './icon.svg',
  './assets/stevsmedia-logo.png',
  './assets/stevsmedia-hero.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Network-first so local edits & fresh UI always load immediately
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))
  );
});
