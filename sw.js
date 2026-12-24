/* RIHULA combined PWA + Webpushr worker.
   Webpushr is imported into this existing worker to avoid competing root-scope workers. */
try {
  importScripts("https://cdn.webpushr.com/sw-server.min.js");
} catch (error) {
  // Keep the offline app shell installable if the Webpushr CDN is temporarily unavailable.
  console.warn("RIHULA Webpushr worker library could not be loaded:", error);
}

const CACHE = "rihula-v30-2026-12-24-security-chat-finance";
const CACHE_PREFIX = "rihula-";
const CORE = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./webpushr-site.js",
  "./rihula-webpushr.js",
  "./images/icon-192.png",
  "./images/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async path => {
      try { await cache.add(path); }
      catch (error) { console.warn("RIHULA cache skipped:", path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
        return response;
      }).catch(() => caches.match(request).then(cached => cached || caches.match("./offline.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match("./offline.html")))
  );
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
