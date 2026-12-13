// GTI Dashboard service worker — installability only.
// Every request passes straight through to the network (no caching),
// so sign-ins, records and certificates always stay fresh.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
