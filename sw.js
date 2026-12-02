// Weighing Station: lets the app open and record even without internet.
// The app itself: network first (new versions show up as soon as you're online), cache when offline.
// The camera QR reader library: kept after the first download so scanning also works offline.
const CACHE = 'weighing-station-v2';
const LIBS = 'weighing-libs-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const LIB_URL = /^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\/jsqr@/;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== LIBS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  if (LIB_URL.test(req.url)) {
    event.respondWith(
      caches.open(LIBS).then(cache => cache.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  if (new URL(req.url).origin !== self.location.origin) return;   // Google Sheet sync goes straight to the network
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
