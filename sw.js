/* Daftari service worker (bila cache)
   - Inaruhusu Chrome ikuruhusu kusakinisha app na kuonyesha arifa kwenye Android
   - Haihifadhi chochote: kila ukifungua app unapata toleo jipya moja kwa moja */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.mode === "navigate") event.respondWith(fetch(event.request));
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
