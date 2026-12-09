const CACHE = "panchangam-v22";
const ASSETS = [
  "./",
  "./index.html",
  "./css/app.css",
  "./app.js",
  "./build.txt",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./images/moon-1-3.png",
  "./images/moon-4-6.png",
  "./images/moon-7-9.png",
  "./images/moon-10-12.png",
  "./images/moon-13-full.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.searchParams.has("fresh")) {
    event.respondWith(fetch(event.request, { cache: "reload" }));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(event.request);
    const network = fetch(event.request).then((response) => {
      if (response && response.ok) cache.put(event.request, response.clone());
      return response;
    }).catch(() => null);
    if (hit) return hit;
    const fresh = await network;
    if (fresh) return fresh;
    if (event.request.mode === "navigate") {
      const page = await cache.match("./index.html");
      if (page) return page;
    }
    return new Response("", { status: 504, statusText: "Offline" });
  })());
});
