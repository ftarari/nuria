// Service worker de NurIA: la app funciona sin conexión.
const VERSION = 'v2.9-2026-12-22';
const SHELL = 'nuria-shell-' + VERSION;
const IMG = 'nuria-img';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/temas.css', 'css/progreso.css', 'css/pueblo.css', 'css/articulos.css', 'css/duelo.css',
  'js/main.js', 'js/ui.js', 'js/util.js', 'js/store.js', 'js/tema.js', 'js/anim.js', 'js/progreso.js', 'js/reloj.js', 'js/content.js', 'js/engine.js', 'js/ayuda.js', 'js/zoom.js', 'js/pueblo.js', 'js/monedas.js', 'js/favoritos.js', 'js/instalar.js', 'js/pueblo-datos.js', 'js/pueblo3d.js', 'js/pueblo-modelos.js', 'js/pueblo-modelos2.js', 'js/lib/three.min.js', 'js/articulos.js',
  'js/ex/common.js', 'js/ex/lang.js', 'js/ex/mem.js', 'js/ex/razon.js', 'js/ex/coord.js',
  'js/ex/palabras.js', 'js/ex/vocab.js', 'js/ex/tablero.js', 'js/ex/imagen.js', 'js/ex/mesa.js', 'js/ex/musica.js',
  'js/duelo/nucleo.js', 'js/duelo/juegos.js', 'js/duelo/comun.js', 'js/duelo/mesa-motor.js', 'js/duelo/tablero.js', 'js/duelo/escondida.js', 'js/duelo/letras.js',
  'js/duelo/sopa.js', 'js/duelo/grupos.js', 'js/duelo/hilera.js', 'js/duelo/parejas.js', 'js/duelo/eco.js',
  'js/sonido.js', 'js/sintes.js', 'js/melodias.js',
  'fonts/figtree-latin.woff2', 'fonts/figtree-latin-ext.woff2', 'fonts/fraunces-latin.woff2',
  'fonts/outfit-latin.woff2', 'fonts/nunito-latin.woff2', 'fonts/playfair-latin.woff2', 'fonts/literata-latin.woff2', 'fonts/lexend-latin.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/logo.svg',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nuria-shell-') && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Imágenes de Wikimedia: primero la copia guardada
  if (url.hostname === 'upload.wikimedia.org') {
    e.respondWith(caches.open(IMG).then(async (c) => {
      const hit = await c.match(req.url);
      if (hit) return hit;
      try {
        const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
        if (r.ok) c.put(req.url, r.clone());
        return r;
      } catch (err) { return Response.error(); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // El contenido lo gestiona la propia app (botón «Actualizar contenido»)
  if (url.pathname.includes('/content/')) return;
  e.respondWith(caches.open(SHELL).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { return (await c.match('index.html')) || Response.error(); }
  }));
});
