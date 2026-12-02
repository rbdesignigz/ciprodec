/* Visor de estructura Lote 10A: funciona sin señal en la obra una vez abierto. Red primero; si no hay señal, lo guardado. */
const C = 'estructura-10a-v5';
const BASE = ['./estructura-hernandarias.html', './estructura-hernandarias-datos.json?v=20261202d', './estructura-icon-192.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => Promise.all(BASE.map(u => fetch(u, u.startsWith('http') ? { mode: 'no-cors' } : {}).then(r => c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('estructura-10a') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = e.request.url;
  if (!(u.includes('/obras/estructura') || u.includes('three') || u.includes('fonts.g'))) return;
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
