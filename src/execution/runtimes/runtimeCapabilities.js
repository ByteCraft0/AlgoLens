/**
 * @file runtimeCapabilities.js
 * Browser feature detection for WebAssembly, Web Workers, IndexedDB, Web Crypto, and WasmGC.
 */

let cachedWasmGCSupport = null;

/**
 * Probes whether the browser supports WasmGC + wasm:js-string builtins (required by TeaVM Java Wasm).
 */
export async function detectWasmGCSupport() {
  if (cachedWasmGCSupport !== null) return cachedWasmGCSupport;
  if (typeof WebAssembly === 'undefined' || typeof WebAssembly.compile !== 'function') {
    cachedWasmGCSupport = false;
    return false;
  }
  try {
    // Minimal Wasm module importing wasm:js-string.fromCharCode
    const probe = new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 7, 1, 96, 1, 127, 1, 100, 111, 2, 31, 1, 14, 119, 97, 115,
      109, 58, 106, 115, 45, 115, 116, 114, 105, 110, 103, 12, 102, 114, 111, 109, 67, 104, 97,
      114, 67, 111, 100, 101, 0, 0, 3, 1, 0, 5, 4, 1, 1, 0, 0, 7, 10, 1, 6, 109, 101, 109, 111,
      114, 121, 2, 0, 10, 129, 128, 128, 0, 0,
    ]);
    await WebAssembly.compile(probe, { builtins: ['js-string'] });
    cachedWasmGCSupport = true;
  } catch {
    cachedWasmGCSupport = false;
  }
  return cachedWasmGCSupport;
}

export function resetWasmGCProbeCacheForTest() {
  cachedWasmGCSupport = null;
}

export async function inspectBrowserRuntimeFeatures(overrides = {}) {
  const webAssembly =
    typeof overrides.webAssembly === 'boolean'
      ? overrides.webAssembly
      : typeof WebAssembly !== 'undefined' && typeof WebAssembly.instantiate === 'function';
  const webWorker =
    typeof overrides.webWorker === 'boolean'
      ? overrides.webWorker
      : typeof Worker !== 'undefined';
  const indexedDB =
    typeof overrides.indexedDB === 'boolean'
      ? overrides.indexedDB
      : typeof globalThis.indexedDB !== 'undefined';
  const webCrypto =
    typeof overrides.webCrypto === 'boolean'
      ? overrides.webCrypto
      : typeof globalThis.crypto !== 'undefined' && Boolean(globalThis.crypto.subtle?.digest);
  const sandboxedIframe =
    typeof overrides.sandboxedIframe === 'boolean'
      ? overrides.sandboxedIframe
      : typeof document !== 'undefined';
  const wasmGC =
    typeof overrides.wasmGC === 'boolean'
      ? overrides.wasmGC
      : webAssembly
        ? await detectWasmGCSupport()
        : false;

  return Object.freeze({
    webAssembly,
    webWorker,
    indexedDB,
    webCrypto,
    sandboxedIframe,
    wasmGC,
  });
}

export function checkManifestBrowserSupport(manifest, features) {
  if (!manifest || !Array.isArray(manifest.requiredFeatures)) {
    return { supported: true, missing: [] };
  }
  const missing = manifest.requiredFeatures.filter((feat) => !features?.[feat]);
  return {
    supported: missing.length === 0,
    missing,
  };
}
