// ESMAIRO Hub admin PWA service worker — offline shell + cache-first assets.
const CACHE = 'esmairo-admin-hub-v2';
const ASSETS = ['/admin', '/admin4', '/admin4.html', '/admin-app.json', '/admin-icon.svg', '/admin-sw.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  // API never cached
  if (url.pathname.startsWith('/api/')) return;
  if (req.method !== 'GET') return;
  // cache-first for panel assets
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok && url.origin === self.location.origin) {
        const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp));
      }
      return res;
    }).catch(() => caches.match('/admin4')))
  );
});
