// Lets the app install and open without internet.
// The page itself always comes from the network first, so updates show up straight away.
// Live data (Firebase) is never stored here.
const PREFIX = 'badminton-tracker-';
const CACHE = PREFIX + 'v1';
const SHELL = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const FIXED = ['https://www.gstatic.com/firebasejs/', 'https://fonts.gstatic.com/', 'https://fonts.googleapis.com/css2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Other apps share this github.io address, so only clear this app's own old caches
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (key, res) => {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => keep('./', r)).catch(() => caches.open(CACHE).then(c => c.match('./'))));
  } else if (new URL(req.url).origin === location.origin) {
    e.respondWith(fetch(req).then(r => keep(req, r)).catch(() => caches.open(CACHE).then(c => c.match(req)).then(r => r || Response.error())));
  } else if (FIXED.some(u => req.url.startsWith(u))) {
    // Library and font files have fixed addresses, so a saved copy is always right
    e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(r => r || fetch(req).then(n => keep(req, n))));
  }
});
