const CACHE_NAME = "glenwood-explorer-v14";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg"];
self.addEventListener("install", ev => {
  ev.waitUntil(
    caches.open(CACHE_NAME).then(c =>
      Promise.all(ASSETS.map(a => fetch(new Request(a, { cache: "no-cache" })).then(r => {
        if (r && r.status === 200) return c.put(a, r);
      })))
    ).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", ev => {
  if (ev.request.method !== "GET") return;
  const u = new URL(ev.request.url);
  if (u.origin !== self.location.origin) return;
  const isNav = ev.request.mode === "navigate" || ev.request.destination === "document" || u.pathname.endsWith("/") || u.pathname.endsWith(".html");
  const fetchReq = isNav ? new Request(ev.request.url, { cache: "no-cache", credentials: "same-origin" }) : ev.request;
  ev.respondWith(
    fetch(fetchReq).then(resp => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(ev.request, clone));
      }
      return resp;
    }).catch(() => caches.match(ev.request).then(m => m || caches.match("./index.html")))
  );
});
