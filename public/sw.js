/* Service worker do Elo Solidário: guarda os arquivos do app para abrir rápido e funcionar como app instalado.
 * Os dados (itens, conversas) sempre vêm do Firebase pela internet. */
const VERSAO = 'elo-v1';
const ARQUIVOS = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
const SDK = 'https://www.gstatic.com/firebasejs/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // SDK do Firebase com versão fixa: pode vir do cache.
  if (req.url.startsWith(SDK)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); return res;
    })));
    return;
  }
  // Só os arquivos do próprio app; nada de /__/ (login do Firebase) nem chamadas ao banco.
  if (url.origin !== location.origin || url.pathname.startsWith('/__/')) return;
  // Internet primeiro (para receber atualizações); sem internet, usa a cópia guardada.
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
