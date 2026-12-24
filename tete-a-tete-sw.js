// Garde « Tête à Tête » disponible sans connexion.
// Réseau d'abord (pour recevoir les mises à jour), copie locale si le réseau manque.
const CACHE = "tete-a-tete-v1";
const PAGE = "tete-a-tete.html", IMAGE = "tete-a-tete.png";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([PAGE, IMAGE])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const nom = [PAGE, IMAGE].find(f => url.pathname.endsWith("/" + f));
  if (e.request.method !== "GET" || url.origin !== location.origin || !nom) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const reseau = fetch(e.request).then(async r => {
      if (r.ok) await cache.put(nom, r.clone());
      return r;
    });
    const copie = await cache.match(nom);
    if (!copie) return reseau;
    // réseau trop lent ou absent : on sert la copie après 3 s au plus
    const delai = new Promise(ok => setTimeout(() => ok(copie), 3000));
    return Promise.race([reseau.then(r => r.ok ? r : copie, () => copie), delai]);
  })());
});
