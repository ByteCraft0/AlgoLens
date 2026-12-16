/**
 * Lazy Singleton Loader for Cloudflare Turnstile Explicit Rendering API
 * - Loads `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`
 *   on demand only when a TurnstileWidget mounts.
 * - Never renders or loads on guest/app-shell startup when CAPTCHA is inactive.
 * - Resets load promise on network/script failure so users can retry safely.
 */

export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__algolensTurnstileOnLoad';

const LOAD_TIMEOUT_MS = 15000;

let loadPromise = null;
let testOverrideApi = null;

export function setTurnstileApiForTests(mockApi) {
  testOverrideApi = mockApi || null;
  if (!mockApi) {
    loadPromise = null;
  }
}

export function resetTurnstileLoaderForTests() {
  testOverrideApi = null;
  loadPromise = null;
  if (typeof window !== 'undefined') {
    try {
      delete window.__algolensTurnstileOnLoad;
    } catch {
      window.__algolensTurnstileOnLoad = undefined;
    }
  }
}

export function loadTurnstileApi({ timeoutMs = LOAD_TIMEOUT_MS } = {}) {
  if (testOverrideApi) {
    return Promise.resolve(testOverrideApi);
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Security verification requires a browser environment.'));
  }

  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile);
  }

  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    let settled = false;
    let timeoutId = null;

    const cleanup = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const fail = (message) => {
      if (settled) return;
      settled = true;
      cleanup();
      loadPromise = null;
      reject(new Error(message));
    };

    const succeed = () => {
      if (settled) return;
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        settled = true;
        cleanup();
        resolve(window.turnstile);
      } else {
        fail('Security verification API did not initialize properly.');
      }
    };

    window.__algolensTurnstileOnLoad = succeed;

    timeoutId = setTimeout(() => {
      fail('Security verification timed out while loading. Check your network connection and retry.');
    }, timeoutMs);

    const existing = document.querySelector('script[data-algolens-turnstile="true"]');
    if (existing) {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        succeed();
        return;
      }
      existing.addEventListener('error', () => {
        fail('Unable to load security verification widget. Check content blockers or network connection.');
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.dataset.algolensTurnstile = 'true';

    script.addEventListener('load', () => {
      // If `onload` query callback didn't fire yet, check synchronously
      if (!settled && window.turnstile && typeof window.turnstile.render === 'function') {
        succeed();
      }
    });

    script.addEventListener('error', () => {
      script.remove();
      fail('Unable to load security verification widget. Check content blockers or network connection.');
    });

    (document.head || document.body || document.documentElement).appendChild(script);
  });

  return loadPromise;
}
