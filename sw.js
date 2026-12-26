// Garde tout le jeu dans l'appareil. Changer VERSION à chaque mise à jour.
const VERSION = 'gloups-2';
const FILES = ['./', 'style.css', 'three.min.js', 'models.js', 'levels.js', 'game.js', 'titan-one.woff2', 'nunito-800.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gloups-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
