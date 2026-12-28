// Offline cache: network first, cache as fallback.
const CACHE = "kalistenika-v25";
const FILES = ["./", "index.html", "plan.js", "plan-po-porodzie.js", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "foto/kot-1.webp", "foto/kot-2.webp", "foto/kot-3.webp", "foto/kot-4.webp", "foto/kot-5.webp", "foto/kot-6.webp", "dzwiek/miau.mp3"];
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
