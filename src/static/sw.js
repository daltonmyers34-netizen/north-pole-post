/* North Pole Quill shell. Network first, so a new deploy shows up.
   The API is a different origin and is never cached. */
const CACHE = 'npp-shell-27';
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './favicon.ico', './icon-48.png', './icon-96.png', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './og.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // The private admin page is never cached or served from the shell.
  if (/\/admin(\/|$)/.test(url.pathname)) return;
  // Leave crawler files to the network, never cached.
  if (/\/(robots\.txt|sitemap\.xml|llms\.txt)$/.test(url.pathname)) return;
  if (/\/[a-f0-9]{32}\.txt$/.test(url.pathname)) return;
  event.respondWith(
    fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(event.request).then((hit) => {
      if (hit) return hit;
      // Guide pages are real documents. Do not substitute the app shell for them.
      if (/\/(for-parents|draw-or-photo-letter-to-santa|safe-ai-santa-letter|best-letter-to-santa-websites|privacy)(\/|$)/.test(url.pathname)) {
        return new Response('This page needs a connection.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      return caches.match('./index.html');
    }))
  );
});
