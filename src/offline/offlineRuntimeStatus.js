/**
 * @file offlineRuntimeStatus.js
 * Honest offline readiness evaluator for AlgoLens runtimes (P07.11).
 * Never reports 'offline-verified' solely because compiler binaries are in IndexedDB;
 * also checks whether Service Worker shell/worker-chunk caching is active.
 */

export const OFFLINE_STATUS = Object.freeze({
  OFFLINE_VERIFIED: 'offline-verified',
  CACHED_ASSETS_ONLY: 'cached-assets-only',
  HTTP_CACHE_DEPENDENT: 'http-cache-dependent',
  NOT_INSTALLED: 'not-installed',
  UNAVAILABLE: 'unavailable',
});

export function evaluateRuntimeOfflineStatus(runtimeState, { serviceWorkerControlled = false } = {}) {
  if (!runtimeState) {
    return {
      status: OFFLINE_STATUS.NOT_INSTALLED,
      label: 'Not installed',
      offlineReady: false,
      detail: 'Runtime has not been installed yet.',
    };
  }

  if (runtimeState.runtimeId === 'js-ast') {
    return {
      status: serviceWorkerControlled ? OFFLINE_STATUS.OFFLINE_VERIFIED : OFFLINE_STATUS.CACHED_ASSETS_ONLY,
      label: serviceWorkerControlled ? 'Offline Verified' : 'Bundled (SW pending)',
      offlineReady: true,
      detail: 'Bundled Educational JS AST interpreter runs locally in an isolated Web Worker.',
    };
  }

  if (runtimeState.runtimeId === 'python-pyodide') {
    return {
      status: OFFLINE_STATUS.HTTP_CACHE_DEPENDENT,
      label: 'HTTP Cache / Network',
      offlineReady: false,
      detail: 'Pyodide core & stdlib rely on browser HTTP cache after first load; micropip is disabled.',
    };
  }

  if (runtimeState.status === 'unavailable' || runtimeState.browserSupported === false) {
    return {
      status: OFFLINE_STATUS.UNAVAILABLE,
      label: 'Offline Unavailable',
      offlineReady: false,
      detail: runtimeState.error || 'Required browser WebAssembly/IndexedDB features unavailable.',
    };
  }

  if (runtimeState.assetsCached && runtimeState.status === 'ready') {
    if (serviceWorkerControlled) {
      return {
        status: OFFLINE_STATUS.OFFLINE_VERIFIED,
        label: 'Offline Verified',
        offlineReady: true,
        detail: 'Verified toolchain assets cached in IndexedDB and worker chunks cached by Service Worker.',
      };
    }
    return {
      status: OFFLINE_STATUS.CACHED_ASSETS_ONLY,
      label: 'Additional Assets Required (SW)',
      offlineReady: false,
      detail: 'Compiler binaries are cached in IndexedDB, but Service Worker worker-chunk caching is not yet active.',
    };
  }

  return {
    status: OFFLINE_STATUS.NOT_INSTALLED,
    label: 'Not installed',
    offlineReady: false,
    detail: 'Install runtime in Runtime Manager to cache compiler binaries locally.',
  };
}
