/* AlgoLens Scoped Service Worker (P07.11)
 * Strictly allowlists same-origin static application shell & worker chunks.
 * NEVER caches Supabase auth/API requests, tokens, OTP responses, or private account data.
 */
const CACHE_NAME = 'algolens-shell-v5.0.0-p0821';
const SHELL_URLS = ['./', './index.html', './manifest.webmanifest', './algolens-icon.svg'];

function isSafeStaticAssetRequest(request) {
  if (!request || request.method !== 'GET') return false;
  if (request.headers && request.headers.get('Authorization')) return false;

  const url = new URL(request.url);
  // Email callback query parameters can carry one-time credentials.
  if (url.search) return false;
  if (url.origin !== self.location.origin) return false;

  // Never cache auth, API, or Supabase endpoints
  if (
    url.pathname.includes('/auth/') ||
    url.pathname.includes('/rest/') ||
    url.pathname.includes('/functions/')
  ) {
    return false;
  }

  // Allowlist: navigation / root shell / manifest / icons / Vite assets (js, css, wasm, svg, woff2)
  if (request.mode === 'navigate') return true;
  if (url.pathname.endsWith('/index.html') || url.pathname.endsWith('/manifest.webmanifest') || url.pathname.endsWith('/algolens-icon.svg')) {
    return true;
  }
  if (url.pathname.includes('/assets/') && /\.(js|css|wasm|svg|png|woff2?)$/i.test(url.pathname)) {
    return true;
  }
  if (url.pathname.includes('/sandboxes/') && /\.(html|js)$/i.test(url.pathname)) {
    return true;
  }
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('algolens-shell-')).map((k) => caches.delete(k)))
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
  if (!isSafeStaticAssetRequest(event.request)) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
