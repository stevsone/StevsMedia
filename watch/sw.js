/* StevsMedia Apple Watch & Wear OS Offline-First Service Worker v1.8.0 */
const WATCH_SHELL_CACHE = 'stevsmedia-watch-shell-v180';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(WATCH_SHELL_CACHE).then((cache) =>
      cache.addAll([
        './',
        './index.html',
        './watch.css?v=3',
        './watch.js?v=2',
        './manifest.json',
        './icon-dark.png',
        './icon-light.png',
        '../bones-catalog.js?v=188',
      ]).catch(() => {})
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('stevsmedia-watch-shell-') && k !== WATCH_SHELL_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(WATCH_SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((h) => h || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((resp) => {
          if (resp && resp.ok && !url.pathname.endsWith('.mp3')) {
            const copy = resp.clone();
            caches.open(WATCH_SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
