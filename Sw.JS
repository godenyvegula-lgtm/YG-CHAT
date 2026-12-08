/* Daftari service worker
   - Inahifadhi "app shell" ili app ipakie haraka na ifunguke hata mtandao ukiwa dhaifu
   - Haigusi Firebase/Cloudinary API (ujumbe unabaki live)
   Ukibadilisha index.html, badilisha namba ya VERSION ili wateja wapate toleo jipya. */
const VERSION = "daftari-v3";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.all(SHELL.map(url => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Firebase SDK (matoleo yamefungwa kwenye URL): cache-first */
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")){
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && res.ok){ const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  /* Mengine ya nje (Firestore, Auth, Cloudinary, fonts): acha browser ishughulikie */
  if (url.origin !== self.location.origin) return;

  /* Kurasa: network-first, cache kama mbadala */
  if (req.mode === "navigate"){
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone(); caches.open(VERSION).then(c => c.put("index.html", copy));
        return res;
      }).catch(() => caches.match("index.html").then(hit => hit || caches.match("./")))
    );
    return;
  }

  /* Faili za app (icons, manifest): stale-while-revalidate */
  event.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok){ const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

/* Bonyeza arifa -> fungua/rudisha app */
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list){ if ("focus" in c) return c.focus(); }
      return self.clients.openWindow("./");
    })
  );
});
