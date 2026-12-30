const CACHE_NAME = 'ygo-hypergeo-shell-v3';
const APP_SHELL = ['/', '/index.html', '/favicon.svg', '/icon-192.png', '/manifest.webmanifest'];
const MAX_CACHED_ASSETS = 60;

async function trimAssetCache(cache) {
  const keys = await cache.keys();
  const assetKeys = keys.filter((req) => new URL(req.url).pathname.startsWith('/assets/'));
  if (assetKeys.length <= MAX_CACHED_ASSETS) return;
  const excess = assetKeys.slice(0, assetKeys.length - MAX_CACHED_ASSETS);
  await Promise.all(excess.map((req) => cache.delete(req)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Only cache same-origin static assets & navigation (never intercept external APIs)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with offline index.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then((cached) => cached || new Response('Offline', { status: 503 }))
        )
    );
    return;
  }

  // Hashed static assets, favicon, and manifest: cache-first with safe offline fallback
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((res) => {
              if (res.ok && res.status === 200 && res.type === 'basic') {
                const clone = res.clone();
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, clone).then(() => trimAssetCache(cache)))
                  .catch(() => {});
              }
              return res;
            })
            .catch(() => new Response('Offline', { status: 503 }))
      )
    );
  }
});
