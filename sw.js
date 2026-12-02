// Foremen Приёмка: offline cache. Pages go network-first (fresh version when online,
// cached copy offline); icons/manifest go cache-first. User data lives in IndexedDB
// and is never touched here.
const CACHE = 'foremen-qc-v10';
const SHELL = ['./', 'index.html', 'manifest.webmanifest?v=3',
  'icons/apple-touch-icon-v3.png', 'icons/icon-192-v3.png', 'icons/icon-512-v3.png',
  'icons/icon-maskable-512-v3.png', 'icons/favicon-32-v3.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('foremen-qc-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('index.html', copy));
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
