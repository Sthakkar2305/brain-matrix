/**
 * ════════════════════════════════════════════════════
 *  BRAIN MATRIX — Service Worker (PWA)
 *  Cache-first strategy for offline gameplay
 * ════════════════════════════════════════════════════
 */

const CACHE_NAME = 'brain-matrix-v1.0.0';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './game.js',
  './puzzleGenerator.js',
  './ui.js',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Rajdhani:wght@300;400;600;700&family=Space+Mono:wght@400;700&display=swap',
];

// ── Install: cache all assets ─────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell…');
      return cache.addAll(ASSETS.filter(a => !a.startsWith('http')));
    })
  );
  self.skipWaiting();
});

// ── Activate: clean old caches ────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch: cache-first with network fallback ──────
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // Cache successful responses
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline fallback
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

// ── Background sync placeholder ───────────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-scores') {
    // Future: sync scores to server
    console.log('[SW] Score sync triggered');
  }
});
