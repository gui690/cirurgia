// Service worker do Elo: deixa o app instalável e abre a interface rapidamente.
// Dados de saúde (/api) NUNCA são guardados em cache: sempre vêm do servidor.
const VERSAO = 'elo-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(['/', '/manifest.webmanifest', '/favicon.svg'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  // Páginas: tenta a rede primeiro; sem internet, usa a última versão guardada.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          const copia = r.clone();
          caches.open(VERSAO).then((c) => c.put('/', copia));
          return r;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Arquivos da interface (JS, CSS, ícones): usa o cache e atualiza em segundo plano.
  e.respondWith(
    caches.match(e.request).then((guardado) => {
      const daRede = fetch(e.request)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(VERSAO).then((c) => c.put(e.request, copia));
          }
          return r;
        })
        .catch(() => guardado);
      return guardado || daRede;
    })
  );
});
