// Intentionally online-only: never cache profiles, sessions, medical content or old game builds.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate' && event.request.method === 'GET' &&
      new URL(event.request.url).origin === self.location.origin) {
    event.respondWith(fetch(event.request, {cache: 'no-store'}));
  }
});
