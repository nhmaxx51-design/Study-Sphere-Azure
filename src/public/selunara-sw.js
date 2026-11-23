const cacheName = 'selunara-studio-v2';
const offlinePage = '/offline.html';
const cacheableAssets = new Set([
  offlinePage, '/install.html', '/install.css', '/install-support.js',
  '/manifest.webmanifest', '/selunara-icon-192.png', '/selunara-icon-512.png', '/selunara-moon.webp',
  '/studio.html', '/studio.css', '/studio.js', '/studio-runner.html',
  '/studio-worker.js', '/studio-python.js', '/studio-python-stdlib.js', '/studio-sql.js', '/studio-sql.wasm',
]);

function canCache(response) {
  // The hosting login gate may serve HTML for a requested asset. Cache only app-served assets.
  return response.ok && !response.redirected && response.headers.get('X-Selunara-Asset') === '1';
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await Promise.allSettled(Array.from(cacheableAssets, async path => {
      const response = await fetch(path, { cache: 'reload' });
      if (canCache(response)) await cache.put(path, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('selunara-studio-') && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const canStore = !url.search && cacheableAssets.has(url.pathname);
  const page = request.mode === 'navigate';
  if (!canStore && !page) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (canStore && canCache(response)) {
        const cache = await caches.open(cacheName);
        await cache.put(url.pathname, response.clone());
      }
      return response;
    } catch {
      const cache = await caches.open(cacheName);
      const existing = canStore ? await cache.match(url.pathname) : null;
      if (existing) return existing;
      if (page) {
        const offline = await cache.match(offlinePage);
        if (offline) return offline;
      }
      return Response.error();
    }
  })());
});
