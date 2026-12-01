// Offline cache – při každé změně aplikace zvedni číslo verze.
const VERSION = 'recepty-v13';
const CORE = ['./', './index.html', './manifest.json', './icon-192-v2.png', './icon-512-v2.png', './icon-maskable-512-v2.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Volání serverové části nikdy necachovat
  if (url.pathname.includes('/api/')) return;
  // fonty: cache s doplněním ze sítě
  if (url.hostname.includes('fonts.g')) {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      try { const r = await fetch(e.request); c.put(e.request, r.clone()); return r; } catch { return new Response('', {status: 503}); }
    }));
    return;
  }
  // vlastní soubory: síť napřed (aby se projevily aktualizace), jinak cache
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { caches.open(VERSION).then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request)));
  }
});
