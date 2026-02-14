const CACHE = "rimborso-cache-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./db.js",
  "./export.js",
  "./manifest.json",
  "https://cdn.jsdelivr.net/npm/idb@8/build/umd.js",
  "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request))
  );
});
