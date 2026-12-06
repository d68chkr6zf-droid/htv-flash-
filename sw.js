/* HTV Flash : fonctionne hors ligne (cache de l'application) */
const CACHE = 'htvflash-v1.11.8';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'fonds.js', 'fonds-scenes.js', 'fonds-biblio.js', 'tirage.js', 'texte.js', 'polices/mountains-of-christmas.woff2', 'polices/snowburst-one.woff2', 'polices/creepster.woff2', 'polices/great-vibes.woff2', 'polices/parisienne.woff2', 'polices/pacifico.woff2', 'polices/dancing-script.woff2', 'polices/amatic-sc.woff2', 'polices/monoton.woff2', 'polices/chewy.woff2', 'polices/playfair-display.woff2', 'polices/lobster.woff2', 'vendor/qrcode.js', 'manifest.webmanifest',
  'icons/logo-htvflash.svg', 'icons/logo-htvflash-light.svg', 'icons/telethon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' : on prend bien les fichiers de la nouvelle version, pas ceux du cache du navigateur
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// ouverture rapide : on répond tout de suite avec la copie en cache, et on la met à jour en arrière-plan.
// Les mises à jour de l'appli arrivent par un nouveau sw.js (nouvelle version installée au lancement suivant).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const cached = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : null);
    const net = fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; });
    if (cached) { e.waitUntil(net.catch(() => {})); return cached; }
    return net.catch(() => c.match('index.html'));
  }));
});
