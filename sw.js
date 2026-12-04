/* HTV Flash : fonctionne hors ligne (cache de l'application) */
const CACHE = 'htvflash-v1.11.0';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'fonds.js', 'fonds-scenes.js', 'fonds-biblio.js', 'tirage.js', 'texte.js', 'polices/mountains-of-christmas.woff2', 'polices/snowburst-one.woff2', 'polices/creepster.woff2', 'polices/great-vibes.woff2', 'polices/parisienne.woff2', 'polices/pacifico.woff2', 'polices/dancing-script.woff2', 'polices/amatic-sc.woff2', 'polices/monoton.woff2', 'polices/chewy.woff2', 'polices/playfair-display.woff2', 'polices/lobster.woff2', 'vendor/qrcode.js', 'manifest.webmanifest',
  'icons/logo-htvflash.svg', 'icons/logo-htvflash-light.svg', 'icons/telethon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// réseau d'abord (pour recevoir les mises à jour), cache si pas de connexion
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
