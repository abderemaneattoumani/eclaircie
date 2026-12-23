/* Fonctionne sans connexion. Le réseau d'abord, pour toujours servir la dernière version. */
const CACHE = 'eclaircie-1', PAGES = ['./', 'style.css', 'js/page.js', 'js/moteur.js', 'js/ciel.js', 'manifest.webmanifest', 'icones/icone.svg', 'icones/icone-180.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((c) => c.startsWith('eclaircie-') && c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((k) => k.put(e.request, c))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
