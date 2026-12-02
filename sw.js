// Service worker: app shell is cached so the installed app opens instantly
// and works offline for everything already loaded. Bump VERSION on deploy.
const VERSION = 'pulse-v5';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/i18n.js', 'js/security.js', 'js/posts.js', 'js/integrations.js', 'js/meetings.js',
  'data/seed.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'qr.svg',
];

self.addEventListener('install', e => {
  // Cache files one by one: one missing file must never block installation.
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first: always the newest version when online; the cached copy when offline
// (or when the network takes more than 3 seconds).
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cached = () => cache.match(req, { ignoreSearch: true });
    try {
      const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3000))]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return (await cached()) || Response.error();
    }
  }));
});
