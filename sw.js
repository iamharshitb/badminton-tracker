// Lets the app install and open without internet.
// The page comes from the network first, so updates show up straight away. On a
// weak or missing connection the saved copy opens instead.
// Your data is not kept here: Firebase stores and syncs it separately.
const PREFIX = 'badminton-tracker-';
const CACHE = PREFIX + 'v2';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/';
const FONT = 'https://fonts.googleapis.com/css2?family=Urbanist:wght@200..700&display=swap';
const NEEDED = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', SDK + 'firebase-app.js', SDK + 'firebase-firestore.js'];
const FIXED = ['https://www.gstatic.com/firebasejs/', 'https://fonts.gstatic.com/', 'https://fonts.googleapis.com/css2'];
const PATIENCE = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(NEEDED).then(() => c.add(new Request(FONT, { mode: 'cors' })).catch(() => {})))
    .then(() => self.skipWaiting()));
});

// Other apps share this github.io address, so only clear this app's own old caches
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const saved = key => caches.open(CACHE).then(c => c.match(key));
const keep = (key, res) => {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
  return res;
};

// Network first, but fall back to the saved copy when it fails or takes too long
async function fresh(e, key) {
  const net = fetch(e.request).then(r => keep(key, r));
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(r => setTimeout(r, PATIENCE)).then(() => saved(key));
  try { return (await Promise.race([net, slow])) || await net; }
  catch (err) { return (await saved(key)) || Response.error(); }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') e.respondWith(fresh(e, './'));
  else if (new URL(req.url).origin === location.origin) e.respondWith(fresh(e, req));
  // Library and font files have fixed addresses, so a saved copy is always right
  else if (FIXED.some(u => req.url.startsWith(u))) e.respondWith(saved(req).then(r => r || fetch(req).then(n => keep(req, n))));
});
