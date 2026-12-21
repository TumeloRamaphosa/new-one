// Never cache API responses or private snapshots. Artwork is optional.
self.addEventListener("install",e=>e.waitUntil(caches.open("warehouse-shell-v1").then(async c=>{await c.addAll(["/","/manifest.webmanifest"]);await Promise.all(["/mech.webp","/icon-192.png","/icon-512.png"].map(p=>c.add(p).catch(()=>{})));}).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||!["/","/mech.webp","/manifest.webmanifest","/icon-192.png","/icon-512.png"].includes(u.pathname))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));});
