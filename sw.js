/* Gipfelform – Service Worker (Offline-Betrieb)
   WICHTIG: Nach jeder Änderung an den App-Dateien VERSION hochzählen, sonst sieht das Handy die alte Version. */
const VERSION = 'gf-1.9.0';
const IMG_CACHE = 'gf-img';
const SHELL = ['./', 'index.html', 'styles.css', 'data.js', 'pics.js', 'alt.js', 'ex2.js', 'ex3.js', 'ski.js', 'app.js', 'eigene.js', 'manifest.webmanifest',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== IMG_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // App-Dateien: aus dem Cache, sonst Netz
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then(hit => hit || fetch(req).catch(() => caches.match('index.html')))
    );
    return;
  }

  // Übungsfotos: einmal laden, dann offline verfügbar
  if (url.hostname === 'raw.githubusercontent.com') {
    e.respondWith(caches.open(IMG_CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      } catch (err) {
        return Response.error();
      }
    }));
  }
  // Alles andere (intervals.icu, YouTube) geht direkt ans Netz.
});
