/* Offline cache for the browser version (not used inside the Android app). */
const CACHE = 'farbkalender-v3';
const FILES = ['./', 'index.html', 'js/version.js', 'js/core.js', 'js/notify.js', 'js/app.js', 'icon.svg', 'icon-192.png', 'manifest.webmanifest',
  'fonts/caveat-latin-400-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', 'fonts/dancing-script-latin-400-normal.woff2',
  'fonts/dancing-script-latin-700-normal.woff2', 'fonts/pacifico-latin-400-normal.woff2', 'fonts/playfair-display-latin-400-normal.woff2',
  'fonts/playfair-display-latin-700-normal.woff2', 'fonts/comfortaa-latin-400-normal.woff2', 'fonts/comfortaa-latin-700-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
// network first, so updates arrive; cache when offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow('./'))));
});
