/**
 * Shared Lazy-Loaded WebAssembly Runtime (Phase 02.5)
 *
 * Framework-agnostic singleton managing artifact discovery, deduplicated
 * initialization, error recovery, and explicit availability reporting.
 */

const EXPECTED_ABI_VERSION = 0x010500;

const REQUIRED_EXPORTS = [
  '_algolens_wasm_api_version',
  '_algolens_wasm_alloc',
  '_algolens_wasm_free',
  '_algolens_wasm_bubble_sort',
  '_algolens_wasm_merge_sort',
  '_algolens_wasm_linear_search',
  '_algolens_wasm_binary_search_iterative',
  '_algolens_wasm_move_zeroes',
  '_algolens_wasm_pair_with_target_sum',
  '_algolens_wasm_maximum_sum_subarray_k',
  '_algolens_wasm_sliding_window_maximum',
  '_algolens_wasm_knuth_morris_pratt',
  '_algolens_wasm_manachers_algorithm',
];

function resolveBaseUrl() {
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
  return base.endsWith('/') ? base : `${base}/`;
}

export function getWasmAssetUrls(baseUrl = resolveBaseUrl()) {
  return {
    manifestUrl: `${baseUrl}wasm/manifest.json`,
    moduleUrl: `${baseUrl}wasm/algolens_wasm.js`,
    binaryUrl: `${baseUrl}wasm/algolens_wasm.wasm`,
  };
}

async function defaultModuleLoader({ moduleUrl, binaryUrl, wasmBinary }) {
  const imported = await import(/* @vite-ignore */ moduleUrl);
  const factory = imported?.default;
  if (typeof factory !== 'function') {
    throw new Error(`WASM ES module (${moduleUrl}) did not export a default Emscripten factory.`);
  }
  return factory({
    ...(wasmBinary ? { wasmBinary } : {}),
    locateFile(file) {
      if (file.endsWith('.wasm')) return binaryUrl;
      return file;
    },
  });
}

export function createWasmRuntime(options = {}) {
  const fetchImpl =
    options.fetchImpl === undefined
      ? typeof fetch === 'function'
        ? fetch.bind(globalThis)
        : null
      : options.fetchImpl;
  const manifestLoader = typeof options.manifestLoader === 'function' ? options.manifestLoader : null;
  const moduleLoader = options.moduleLoader ?? defaultModuleLoader;
  const hasWebAssembly = options.hasWebAssembly ?? (() => typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function');

  let state = 'uninitialized'; // 'uninitialized' | 'loading' | 'ready' | 'unavailable' | 'error'
  let instance = null;
  let manifest = null;
  let lastError = null;
  let lastErrorDetails = null;
  let coldInitMs = null;
  let resolvedUrls = getWasmAssetUrls(options.baseUrl);
  let inflightPromise = null;

  function getSnapshot() {
    return {
      state,
      available: state === 'ready' && instance !== null,
      manifest,
      error: lastError,
      errorDetails: lastErrorDetails,
      coldInitMs,
      urls: resolvedUrls,
    };
  }

  function reset() {
    state = 'uninitialized';
    instance = null;
    manifest = null;
    lastError = null;
    lastErrorDetails = null;
    coldInitMs = null;
    resolvedUrls = getWasmAssetUrls(options.baseUrl);
    inflightPromise = null;
  }

  async function init({ forceRetry = false } = {}) {
    if (forceRetry && state !== 'loading') {
      reset();
    }
    if (state === 'ready' && instance) {
      return { ok: true, instance, manifest, coldInitMs, error: null };
    }
    if ((state === 'unavailable' || state === 'error') && !forceRetry) {
      return { ok: false, instance: null, manifest, coldInitMs, error: lastError };
    }
    if (inflightPromise) {
      return inflightPromise;
    }

    inflightPromise = (async () => {
      state = 'loading';
      lastError = null;
      lastErrorDetails = null;
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

      try {
        if (!hasWebAssembly()) {
          state = 'unavailable';
          lastError = 'WebAssembly is not supported in this environment.';
          return { ok: false, instance: null, manifest: null, coldInitMs: null, error: lastError, errorDetails: null, state, urls: resolvedUrls };
        }

        const urls = getWasmAssetUrls(options.baseUrl);
        resolvedUrls = urls;
        if (manifestLoader) {
          manifest = await manifestLoader(urls);
        } else if (fetchImpl) {
          const resp = await fetchImpl(urls.manifestUrl);
          if (!resp || !resp.ok) {
            state = 'unavailable';
            lastError = `WASM artifact manifest unavailable (HTTP ${resp ? resp.status : 'network error'}) at ${urls.manifestUrl}.`;
            return { ok: false, instance: null, manifest: null, coldInitMs: null, error: lastError, errorDetails: null, state, urls };
          }
          const contentType = resp.headers?.get?.('content-type') || '';
          if (contentType && !contentType.includes('json') && !contentType.includes('text/plain')) {
            state = 'unavailable';
            lastError = `WASM artifact manifest returned unexpected content type (${contentType}).`;
            return { ok: false, instance: null, manifest: null, coldInitMs: null, error: lastError, errorDetails: null, state, urls };
          }
          manifest = await resp.json();
        }

        const mod = await moduleLoader({ ...urls, wasmBinary: options.wasmBinary }, manifest);
        if (!mod) {
          throw new Error('WASM factory resolved to an empty module instance.');
        }
        const missingExports = REQUIRED_EXPORTS.filter((sym) => typeof mod[sym] !== 'function');
        if (missingExports.length > 0) {
          throw new Error(`WASM module missing required exports: ${missingExports.join(', ')}.`);
        }
        const abiVersion = mod._algolens_wasm_api_version();
        if (abiVersion !== EXPECTED_ABI_VERSION) {
          throw new Error(
            `WASM ABI version mismatch: expected 0x${EXPECTED_ABI_VERSION.toString(16)}, got 0x${Number(abiVersion).toString(16)}.`
          );
        }
        if (!mod.HEAP32 || !mod.HEAPU8) {
          throw new Error('WASM module missing HEAP32/HEAPU8 runtime memory views.');
        }

        instance = mod;
        const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        coldInitMs = Number((t1 - t0).toFixed(3));
        state = 'ready';
        return { ok: true, instance, manifest, coldInitMs, error: null, errorDetails: null, state, urls };
      } catch (err) {
        instance = null;
        state = 'error';
        lastError = err?.message || 'Failed to initialize WebAssembly runtime.';
        lastErrorDetails = {
          code: err?.code ?? null,
          stack: err?.stack ?? null,
          cause: err?.cause ? String(err.cause) : null,
        };
        return {
          ok: false,
          instance: null,
          manifest,
          coldInitMs: null,
          error: lastError,
          errorDetails: lastErrorDetails,
          state,
          urls: resolvedUrls,
        };
      } finally {
        inflightPromise = null;
      }
    })();

    return inflightPromise;
  }

  return {
    init,
    reset,
    getSnapshot,
    getInstance: () => instance,
  };
}

export const sharedWasmRuntime = createWasmRuntime();
