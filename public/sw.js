// Service worker de TTL Comunidad: instalación como PWA, página sin conexión y notificaciones Web Push.
// No guarda en caché respuestas de la API (pueden tener datos personales).
const CACHE = 'ttl-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_URL, '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

// Navegación sin conexión: muestra una página simple en lugar del error del navegador.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});

self.addEventListener('push', (event) => {
  let payload = { title: 'TTL Comunidad', body: '', data: {} };
  try {
    payload = { ...payload, ...event.data.json() };
  } catch {
    // Mensaje sin JSON: se muestra el aviso genérico.
  }
  const topic = payload.data && payload.data.topic;
  const url = topic === 'EVENTS' ? '/agenda' : topic === 'SERMONS' || topic === 'NEWS' ? '/contenido' : topic === 'PRAYER' ? '/oracion' : '/';
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      lang: 'es-AR',
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
