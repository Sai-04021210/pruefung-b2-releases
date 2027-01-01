// Keeps the pages on the iPad, so that they open without internet. ipad/build.py fills in the two values.
"use strict";
const PREFIX = "pruefung-app-", STAND = "f03acbf8e3c7", CACHE = PREFIX + STAND, FILES = ["./", "app.js", "fonts.css", "fonts/anton-latin-400-normal.woff2", "fonts/bangers-latin-400-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/bungee-latin-400-normal.woff2", "fonts/dm-serif-display-latin-400-normal.woff2", "fonts/fredoka-latin-700-normal.woff2", "fonts/limelight-latin-400-normal.woff2", "fonts/nunito-latin-900-normal.woff2", "fonts/patrick-hand-latin-400-normal.woff2", "fonts/righteous-latin-400-normal.woff2", "fonts/saira-condensed-latin-800-normal.woff2", "fonts/source-sans-3-latin-400-normal.woff2", "fonts/source-sans-3-latin-600-normal.woff2", "fonts/source-sans-3-latin-900-normal.woff2", "fonts/source-serif-4-latin-400-normal.woff2", "fonts/source-serif-4-latin-600-normal.woff2", "fonts/special-elite-latin-400-normal.woff2", "fonts/staatliches-latin-400-normal.woff2", "fonts/titan-one-latin-400-normal.woff2", "fonts/unbounded-latin-800-normal.woff2", "icon-180.png", "icon-512.png", "index.html", "ipad.css", "ipad.js", "manifest.webmanifest", "mobil.css", "mobil.js", "protokoll.js", "sb/app.js", "sb/bilder.js", "sb/bruecke.css", "sb/bruecke.js", "sb/handy.css", "sb/handy.js", "sb/index.html", "sb/ipad.css", "sb/mehr.js", "sb/saetze.js", "sb/style.css", "sb/training.css", "sb/training.js", "sb/weg.js", "start.css", "start.js", "stift.js", "style.css", "tacho.js", "teil.html", "teile.js", "train.css", "train.js", "wort.css", "wort.js", "ziel.css", "ziel.js"];
// the state in the address: the server may hand out an old file under the plain name for some minutes after a release
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f + "?v=" + STAND, { cache: "reload" }))))));
self.addEventListener("message", e => { if (e.data === "jetzt") self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), da = await c.match(e.request, { ignoreSearch: true }) || e.request.mode === "navigate" && await c.match("index.html", { ignoreSearch: true });
    return da || fetch(e.request);
  })());
});
