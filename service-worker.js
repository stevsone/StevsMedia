const CACHE = 'stevsmedia-shell-v189';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './security-shield.js',
  './i18n.js',
  './backend-config.js',
  './bones-catalog.js',
  './app.js',
  './playback-sync.js',
  './features.js',
  './redesign.js',
  './account-settings.js',
  './manifest.webmanifest',
  './icon.svg',
  './assets/app-icon-dark.png',
  './assets/app-icon-light.png',
  './assets/apple-touch-icon.png',
  './assets/apple-touch-icon-light.png',
  './assets/sm-logo.svg',
  './assets/stevsmedia-hero.png',
  './assets/weekly-discoveries-cover.jpg',
  './assets/release-radar-cover.jpg',
  './assets/release-radar-banner.jpg',
  './assets/telegram-playlist-cover.jpg',
  './assets/station-stream.jpg',
  './assets/station-running.jpg',
  './assets/station-vibe.jpg',
  './assets/station-workout.jpg',
  './assets/station-chill.jpg',
  './assets/favorites-cover.jpg'
];

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'STEVS_SHIELD_WIPE') {
    event.waitUntil(
      caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))))
    );
  }
});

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
  if (event.request.headers.has('Authorization')) return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  if (/\/(?:auth|rest|realtime)\//i.test(url.pathname)) return;

  // Network-first so fresh UI & security patches always load immediately
  event.respondWith(
    fetch(event.request)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))
  );
});
