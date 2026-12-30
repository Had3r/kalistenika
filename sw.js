// Offline cache: network first, cache as fallback.
const CACHE = "kalistenika-v45";
// The programme files and their assets come from the registry, so a new programme needs no change here.
importScripts("plans.js");
const REG = self.KALISTENIKA_REGISTRY || [];
const FILES = ["./", "index.html", "plans.js", "custom.js", "ext.js", "ext-ui.js", "ext.css", "app.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "font/archivo-latin.woff2", "font/archivo-latin-ext.woff2"]
  .concat(REG.map((r) => r.file), ...REG.map((r) => r.assets || []));
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // films are streamed in parts, which the cache cannot store: they go straight to the network
  if (e.request.headers.has("range") || url.pathname.endsWith(".mp4")) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
