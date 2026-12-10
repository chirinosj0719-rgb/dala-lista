/* Lista DALA · funciona sin señal: guarda la app en el equipo.
   La app primero intenta la red (para recibir cambios) y, si no hay, usa lo guardado.
   Las librerías de Firebase y las letras no cambian: se guardan una vez y se usan desde aquí.
   Los datos de la lista no pasan por aquí: Firebase los guarda en el equipo por su cuenta. */
const V = 'dala-lista-v3';
const BASE = ['./', 'index.html', 'estilos.css', 'app.css', 'estilo.js', 'parser.js', 'config.js', 'nube.js', 'app.js', 'manifest.webmanifest', 'img/fondo.jpg', 'img/logo-blanco.png', 'img/logo-oscuro.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const guardar = res => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(V).then(k => k.put(r, c)); } return res; };
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(guardar).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'))) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(guardar)));
  }
});
