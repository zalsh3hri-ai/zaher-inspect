// Zaher Inspect - makes the tool open without internet after the first visit.
// It stores only the tool files. It never stores or sends inspection data.
const PREFIX = 'zaher-inspect-';
const CACHE = PREFIX + 'v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Remove only old copies of this tool. Other tools on the same site are not touched.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// New version first. If there is no internet, or it is slow (3 seconds), use the saved copy.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const saved = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(c.put(e.request, copy)); }
      return r;
    });
    if (!saved) return net;
    const late = new Promise(ok => setTimeout(() => ok(saved), 3000));
    return Promise.race([net.then(r => r.ok ? r : saved).catch(() => saved), late]);
  })());
});
