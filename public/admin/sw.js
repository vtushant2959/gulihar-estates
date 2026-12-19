const CACHE_NAME = 'gulihar-admin-shell-v2';
const ADMIN_SHELL_ASSETS = [
  '/admin',
  '/admin/offline.html',
  '/images/brand/gulihar-logo-lockup.png?v=2',
  '/images/brand/gulihar-logo-lockup.png',
  '/images/brand/favicon-192x192.png',
  '/images/brand/icon-512x512.png',
  '/images/brand/icon-maskable-512x512.png',
];

const BYPASS_HOSTS = [
  'googleapis.com',
  'firebaseio.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firestore.googleapis.com',
  'firebasestorage.googleapis.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ADMIN_SHELL_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((oldKey) => caches.delete(oldKey)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept or cache API calls, Firebase auth/Firestore/Storage endpoints
  if (url.pathname.startsWith('/api/') || BYPASS_HOSTS.some((host) => url.hostname.endsWith(host))) {
    return;
  }

  // Only handle requests within our admin shell or icon assets
  const isAdminNavigation = request.mode === 'navigate' && url.pathname.startsWith('/admin');
  const isShellAsset = ADMIN_SHELL_ASSETS.includes(url.pathname);

  if (isAdminNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/admin', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cachedAdmin = await caches.match('/admin');
          if (cachedAdmin) return cachedAdmin;
          const offlineFallback = await caches.match('/admin/offline.html');
          return offlineFallback || Response.error();
        })
    );
    return;
  }

  if (isShellAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
