// HQ360 IT Portal - service worker
// App files are cached so the app opens instantly.
// Ticket data always comes live from Google (never cached here).
const CACHE = 'hq360-it-v2';
const SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.json',
  './chart.umd.js',
  './logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle this app's own files. API calls to Google go straight to the network.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  const isPageOrConfig = req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/config.js');

  if (isPageOrConfig) {
    // Network first: you always get the latest design/settings; cache if offline.
    event.respondWith(
      // no-store: always get the newest version from GitHub (skips the 10-minute browser cache)
      fetch(req, { cache: 'no-store' })
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // Cache first for static files (chart library, logo, icons): instant load.
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    }))
  );
});
