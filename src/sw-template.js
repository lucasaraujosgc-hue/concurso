/* Service worker da Trilha Fiscal (gerado no build). App em cache; API sempre pela rede. */
const CACHE = 'trilha-__VERSION__';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (e) => {
  // cada arquivo com hash no nome nunca muda; os demais são buscados de novo
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: u.includes('/assets/') ? 'default' : 'reload' })))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('trilha-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  if (e.request.mode === 'navigate') {
    // página nova quando há rede rápida; senão, a do cache
    e.respondWith(
      (async () => {
        const cached = await caches.match('./', { cacheName: CACHE });
        const net = fetch(e.request).then((r) => (r.ok ? r : Promise.reject(r)));
        if (!cached) return net;
        return Promise.race([net, new Promise((ok) => setTimeout(() => ok(cached), 2500))]).catch(() => cached);
      })(),
    );
    return;
  }
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then((hit) => hit || fetch(e.request)));
});
