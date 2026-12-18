const V = 'v1';
const L = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', L + 'leaflet.js', L + 'leaflet.css'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^v\d+$/.test(k) && k !== V).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.host.includes('overpass')) return;

  // Map tiles: saved tiles first, network as fallback
  if (/(^|\.)tile\./.test(u.host)) {
    e.respondWith(
      caches.open('tiles').then(async c =>
        (await c.match(r.url)) || fetch(r).catch(() => new Response('', { status: 404 }))
      )
    );
    return;
  }

  // App files: cache first, then network (and remember it)
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit =>
      hit || fetch(r).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
        return res;
      })
    )
  );
});
