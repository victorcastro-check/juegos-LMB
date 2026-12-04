/* Perdido en la ciudad · trabajador de la app (PWA)
   - Guarda solo los archivos del juego para abrirlo sin internet.
   - NO guarda datos de estudiantes: las partidas y los envíos pendientes siguen en el almacenamiento local del juego.
   - No intercepta las comunicaciones con Google Apps Script.
   - index.html y config.js se piden primero a internet: así cada actualización en GitHub llega sola. */
'use strict';
const VERSION = 'plc-1.1.2';
const ARCHIVOS = ['./', './index.html', './config.js', './manifest.webmanifest', './icono-192.png', './icono-512.png', './icono-maskable-512.png', './apple-touch-icon.png', './logo-lmb.jpg', './logo-slep.jpg'];
const FUENTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(ARCHIVOS.map((a) => c.add(new Request(a, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('plc-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function primeroInternet(req, clave) {
  return new Promise((ok) => {
    let listo = false;
    const desdeCache = () => caches.match(clave || req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'));
    const t = setTimeout(() => { if (!listo) { listo = true; desdeCache().then(ok); } }, 5000);
    fetch(req).then((r) => {
      if (r && r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(clave || req, copia)); }
      if (!listo) { listo = true; clearTimeout(t); ok(r); }
    }).catch(() => { if (!listo) { listo = true; clearTimeout(t); desdeCache().then(ok); } });
  });
}
function primeroCache(req) {
  return caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).then((x) => {
    if (x && (x.ok || x.type === 'opaque')) { const copia = x.clone(); caches.open(VERSION).then((c) => c.put(req, copia)); }
    return x;
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FUENTES.test(req.url)) { e.respondWith(primeroCache(req).catch(() => new Response('', { status: 504 }))); return; }
  if (url.origin !== location.origin) return;                       // Apps Script y todo lo externo: sin tocar
  if (req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname)) { e.respondWith(primeroInternet(req, './index.html')); return; }
  if (/\/config\.js$/.test(url.pathname)) { e.respondWith(primeroInternet(req, './config.js')); return; }
  e.respondWith(primeroCache(req));
});
