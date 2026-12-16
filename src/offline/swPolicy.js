/**
 * @file swPolicy.js
 * Service Worker cache policy & safe update lifecycle helper (P07.11).
 */

export const SW_CACHE_NAME = 'algolens-shell-v5.0.1';

export function isCacheableRequestPolicy({
  url,
  origin,
  method = 'GET',
  mode = 'cors',
  hasAuthorizationHeader = false,
}) {
  if (method !== 'GET' || hasAuthorizationHeader) return false;
  let parsed;
  try {
    parsed = new URL(url, origin);
  } catch {
    return false;
  }
  // Email callback query parameters can carry one-time credentials.
  if (parsed.search) return false;
  if (parsed.origin !== origin) return false;
  if (
    parsed.pathname.includes('/auth/') ||
    parsed.pathname.includes('/rest/') ||
    parsed.pathname.includes('/functions/') ||
    parsed.hostname.includes('supabase')
  ) {
    return false;
  }
  if (mode === 'navigate') return true;
  if (
    parsed.pathname.endsWith('/index.html') ||
    parsed.pathname.endsWith('/manifest.webmanifest') ||
    parsed.pathname.endsWith('/algolens-icon.svg')
  ) {
    return true;
  }
  if (parsed.pathname.includes('/assets/') && /\.(js|css|wasm|svg|png|woff2?)$/i.test(parsed.pathname)) {
    return true;
  }
  return false;
}

export function registerAppServiceWorker({ onUpdateAvailable } = {}) {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve({ supported: false, registration: null });
  }
  if (import.meta?.env?.DEV) {
    return Promise.resolve({ supported: false, reason: 'dev-mode', registration: null });
  }

  const base = import.meta?.env?.BASE_URL || './';
  const swUrl = base.endsWith('/') ? `${base}sw.js` : `${base}/sw.js`;

  return navigator.serviceWorker
    .register(swUrl, { scope: base === './' ? './' : base })
    .then((registration) => {
      if (registration.waiting) {
        onUpdateAvailable?.(registration);
      }
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            onUpdateAvailable?.(registration);
          }
        });
      });
      return { supported: true, registration };
    })
    .catch((err) => ({
      supported: false,
      error: err instanceof Error ? err.message : 'Service worker registration failed.',
      registration: null,
    }));
}

export function applyServiceWorkerUpdate(registration) {
  if (registration?.waiting) {
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    return true;
  }
  return false;
}

/**
 * Activates a waiting service worker and reloads only after `controllerchange` fires
 * (with a bounded timeout fallback) so the reloaded page uses the new worker and bundle.
 */
export function activateServiceWorkerUpdateAndReload(registration, { fallbackMs = 1500 } = {}) {
  if (typeof window === 'undefined') return false;
  if (!registration?.waiting) return false;

  let reloaded = false;
  const triggerReload = () => {
    if (reloaded) return;
    reloaded = true;
    window.location.reload();
  };

  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.addEventListener) {
    const onControllerChange = () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      triggerReload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    setTimeout(() => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      triggerReload();
    }, fallbackMs);
  } else {
    setTimeout(triggerReload, 100);
  }

  return applyServiceWorkerUpdate(registration);
}
