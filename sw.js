// Guarda la app en el móvil para que abra sin conexión.
// Sirve lo guardado al momento y descarga la versión nueva en segundo plano.
const PRE = 'nevera-', VERSION = PRE + 'v6';
// Fotos de recetas: se guardan las últimas para verlas sin conexión
const FOTOS = PRE + 'fotos', MAXF = 80;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './figtree.woff2', './gabarito.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Solo borra las versiones antiguas de esta app, no las de otras del mismo dominio
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PRE) && k !== VERSION && k !== FOTOS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method === 'GET' && req.destination === 'image' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(req.url)) {
    e.respondWith(caches.open(FOTOS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') e.waitUntil(c.put(req, res.clone()).then(() => c.keys()).then(k => Promise.all(k.slice(0, Math.max(0, k.length - MAXF)).map(x => c.delete(x)))).catch(() => {}));
      return res;
    }));
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
