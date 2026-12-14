/* StevsMedia Mobile / iPhone / Tablet PWA Offline-First Service Worker v1.7.1 */
const SHELL_CACHE = 'stevsmedia-mobile-shell-v171';
const ASSET_CACHE = 'stevsmedia-mobile-assets-v171';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll([
        './',
        './index.html',
        './manifest.json',
        './apple-touch-icon.png',
        './apple-touch-icon-light.png',
        './icon-dark.png',
        './icon-light.png',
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
          .filter((k) => k.startsWith('stevsmedia-mobile-') && k !== SHELL_CACHE && k !== ASSET_CACHE && !k.includes('offline'))
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never intercept live auth, Supabase, or Bot API requests
  if (
    url.pathname.includes('/api/') ||
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('api.github.com') ||
    url.hostname.includes('serveousercontent.com') ||
    url.hostname.includes('pinggy')
  ) {
    return;
  }

  // Navigation requests: Network-first with full offline fallback to cached app shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  // Same-origin JS/CSS/Images/Fonts + StevsMedia covers: Stale-While-Revalidate + Offline fallback
  const isCoverArt =
    url.hostname === 'stevsone.github.io' && url.pathname.includes('/StevsMedia/assets/covers/');
  const isAudioFile = /\.(?:mp3|m4a|ogg|wav|flac)(?:$|\?)/i.test(url.pathname);

  if (url.origin === self.location.origin || isCoverArt) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (isAudioFile && cached) return cached;
        const networkFetch = fetch(req)
          .then((resp) => {
            if (resp && resp.ok && resp.type !== 'opaque' && !isAudioFile) {
              const copy = resp.clone();
              caches.open(ASSET_CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return resp;
          })
          .catch(() => cached || new Response('', { status: 503, statusText: 'Offline' }));
        return cached || networkFetch;
      })
    );
  }
});
