// The location prefix isolates this app from other Pages projects on the same host.
const prefix = "genba-memo:" + self.registration.scope + ":";
const cacheName = prefix + "4";
const shell = new URL("index.html", self.registration.scope).href;
const assets = ["index.html", "manifest.json", "icon.png", "icon512.png"].map(
  (path) => new URL(path, self.registration.scope).href,
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        assets.map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName)
          await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const key = url.href === self.registration.scope ? shell : url.href;
  if (!assets.includes(key)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response.ok && !response.redirected) {
          await cache.put(key, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        const saved = await cache.match(key);
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});
