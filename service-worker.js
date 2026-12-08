// Service Worker — Trilha da Saúde
// Guarda os arquivos do app para abrir mesmo sem internet.
// Os dados não passam por aqui: o Firestore tem o próprio cache offline.
const CACHE_NAME = 'trilha-saude-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './css/app.css',
  './fonts/inter-latin-wght-normal.woff2',
  './fonts/inter-latin-ext-wght-normal.woff2',
  './js/firebase-config.js',
  './js/vendor/chart-4.4.1.umd.min.js',
  './js/vendor/firebase-13.4.0.js',
  './js/core.js',
  './js/nav.js',
  './js/cadastro.js',
  './js/registrar.js',
  './js/agua.js',
  './js/sono.js',
  './js/treino.js',
  './js/home.js',
  './js/historico.js',
  './js/backup.js',
  './js/exames.js',
  './js/analises.js',
  './js/reglayout.js',
  './js/importfit.js',
  './js/auth.js',
  './js/cloud.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Rede primeiro (para receber atualizações), cache se estiver offline.
// Só arquivos do próprio site: login e banco de dados (Google) passam direto.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
