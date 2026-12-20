// The Crazy Fruits service worker.
// Network first: when online you ALWAYS get the newest game straight from GitHub Pages.
// The saved copy is only used when there is no internet, so the installed app still opens offline.
const CACHE = 'tcf-offline';
const CORE = ['./', './index.html', './css/style.css', './js/game.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res.ok) { // keep a copy (without the ?t= cache-buster) for offline play
        const copy = res.clone(), key = url.origin + url.pathname;
        caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await caches.match('./index.html'));
      if (hit) return hit;
      throw err;
    }
  })());
});
