const CACHE = "disca-film-v1";
/** Caches of this app, including those from when it was called Kamar Film. */
const OWN_CACHES = ["disca-film-", "kamar-film-"];
const PRECACHE = ["/", "/icons/disca-192.png", "/icons/disca-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const stale = (await caches.keys()).filter((key) => OWN_CACHES.some((prefix) => key.startsWith(prefix)) && key !== CACHE);
      await Promise.all(stale.map((key) => caches.delete(key)));
      await self.clients.claim();
      // The very first version served scripts cache-first, so its open pages still run the old bundle.
      // Reload those once; later versions are network-first and must not be interrupted mid-shot.
      // Not awaited: the reload itself waits for this activation to finish.
      if (stale.includes("kamar-film-next-v1")) {
        const pages = await self.clients.matchAll({ type: "window" });
        pages.forEach((page) => page.navigate(page.url).catch(() => undefined));
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(() => caches.match("/")),
    );
    return;
  }

  // Network first: an updated build is never hidden by the cache, which only serves offline use.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error())),
    );
  }
});
