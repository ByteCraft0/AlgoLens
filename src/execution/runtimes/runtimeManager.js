/**
 * @file runtimeManager.js
 * Unified P07.6 local runtime lifecycle manager.
 * Coordinates browser capability checks, manifest validation, lazy downloading,
 * SHA-256 verification, IndexedDB caching, deduplicated installation, and cancellation.
 */

import {
  LANGUAGE_TO_RUNTIME_ID,
  RUNTIME_MANIFEST,
  getRuntimeManifestById,
  resolveRuntimeAssetUrl,
  validateRuntimeManifest,
} from './runtimeManifest.js';
import { createRuntimeCache } from './runtimeCache.js';
import { verifyAssetIntegrity } from './runtimeIntegrity.js';
import {
  checkManifestBrowserSupport,
  inspectBrowserRuntimeFeatures,
} from './runtimeCapabilities.js';

export const RUNTIME_LIFECYCLE = Object.freeze({
  UNAVAILABLE: 'unavailable',
  NOT_INSTALLED: 'not-installed',
  CHECKING: 'checking',
  DOWNLOADING: 'downloading',
  VERIFYING: 'verifying',
  INITIALIZING: 'initializing',
  READY: 'ready',
  COMPILING: 'compiling',
  EXECUTING: 'executing',
  CANCELLING: 'cancelling',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

export function getApprovedAssetOrigins(manifest, configuredBase = '') {
  const origins = new Set([new URL(manifest.cdnBase).origin]);
  if (configuredBase) {
    const pageUrl = globalThis.location?.href || 'https://algolens.invalid/';
    origins.add(new URL(configuredBase, pageUrl).origin);
  }
  return origins;
}

export function validateAssetDestination(assetUrl, allowedOrigins) {
  const url = new URL(assetUrl);
  if (!allowedOrigins.has(url.origin)) {
    throw new Error(`Runtime asset origin is not approved: ${url.origin}`);
  }
  const isLocalDevelopment = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(isLocalDevelopment && url.origin === globalThis.location?.origin)) {
    throw new Error(`Runtime asset URL must use HTTPS: ${url.href}`);
  }
}

export async function fetchWithProgress(url, fetchImpl, signal, maxBytes, onChunk = () => {}) {
  if (signal?.aborted) {
    throw new DOMException('Runtime download cancelled.', 'AbortError');
  }
  const response = await fetchImpl(url, { signal, redirect: 'error', cache: 'no-store' });
  if (!response || !response.ok) {
    throw new Error(`Download failed (${response?.status || 'network error'}) for ${url}`);
  }
  if (response.redirected) {
    throw new Error(`Runtime asset redirect rejected for ${url}`);
  }
  if (!response.body || typeof response.body.getReader !== 'function') {
    const buf = new Uint8Array(await response.arrayBuffer());
    if (buf.byteLength > maxBytes) throw new Error(`Runtime asset exceeds its declared size for ${url}`);
    onChunk?.(buf.byteLength, buf.byteLength);
    return buf;
  }

  const contentLengthHeader = response.headers?.get?.('content-length');
  const total = contentLengthHeader ? Number(contentLengthHeader) : 0;
  if (Number.isFinite(total) && total > maxBytes) {
    await response.body.getReader().cancel();
    throw new Error(`Runtime asset exceeds its declared size for ${url}`);
  }

  const targetSize = Number.isFinite(total) && total > 0 ? total : maxBytes;
  let buffer = new Uint8Array(targetSize);
  const reader = response.body.getReader();
  let received = 0;

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel();
        throw new DOMException('Runtime download cancelled.', 'AbortError');
      }
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        if (received + value.byteLength > maxBytes) {
          await reader.cancel();
          throw new Error(`Runtime asset exceeds its declared size for ${url}`);
        }
        if (received + value.byteLength > buffer.byteLength) {
          const grown = new Uint8Array(Math.min(maxBytes, Math.max(buffer.byteLength * 2, received + value.byteLength)));
          grown.set(buffer.subarray(0, received), 0);
          buffer = grown;
        }
        buffer.set(value, received);
        received += value.byteLength;
        onChunk?.(received, total || targetSize);
      }
    }

    if (Number.isFinite(total) && total > 0 && received < total) {
      throw new Error(`Truncated download (${received} of ${total} bytes) for ${url}`);
    }

    return received === buffer.byteLength ? buffer : buffer.subarray(0, received);
  } catch (err) {
    buffer = null;
    throw err;
  }
}

export function createRuntimeManager(options = {}) {
  const cache = options.cache || createRuntimeCache(options.cacheOptions);
  const fetchImpl = options.fetchImpl || globalThis.fetch?.bind(globalThis);
  const featureOverrides = options.featureOverrides || {};
  const configuredBase = options.customBase !== undefined
    ? options.customBase
    : typeof import.meta !== 'undefined' && import.meta.env?.VITE_RUNTIME_ASSETS_BASE_URL
      ? import.meta.env.VITE_RUNTIME_ASSETS_BASE_URL
      : '';

  const states = new Map();
  const listeners = new Set();
  const activeInstalls = new Map();
  const installControllers = new Map();
  const generations = new Map();
  let disposed = false;

  function nextGeneration(runtimeId) {
    const next = (generations.get(runtimeId) || 0) + 1;
    generations.set(runtimeId, next);
    return next;
  }

  for (const manifest of Object.values(RUNTIME_MANIFEST)) {
    const disabled = manifest.executionEnabled === false;
    states.set(manifest.id, {
      runtimeId: manifest.id,
      languageIds: manifest.languageIds,
      name: manifest.name,
      compilerVersion: manifest.compilerVersion,
      runtimeVersion: manifest.runtimeVersion,
      standard: manifest.standard,
      status: disabled ? RUNTIME_LIFECYCLE.UNAVAILABLE : manifest.bundled ? RUNTIME_LIFECYCLE.READY : RUNTIME_LIFECYCLE.NOT_INSTALLED,
      offlineReady: Boolean(manifest.bundled),
      assetsCached: Boolean(manifest.bundled),
      environmentInitialized: Boolean(manifest.bundled),
      browserSupported: true,
      missingFeatures: [],
      totalBytes: manifest.totalBytes,
      cachedBytes: 0,
      progress: manifest.bundled ? 100 : 0,
      downloadedBytes: 0,
      detail: disabled ? manifest.disabledReason : manifest.bundled ? 'Built-in local runtime ready' : 'Not installed',
      error: disabled ? manifest.disabledReason : null,
      lastVerifiedAt: manifest.bundled ? new Date().toISOString() : null,
      lastVerifiedVersion: manifest.bundled ? manifest.compilerVersion : null,
    });
  }

  function emit() {
    const snapshot = getAllStates();
    for (const listener of listeners) {
      try {
        listener(snapshot);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  function updateState(runtimeId, patch, { allowDisposed = false } = {}) {
    if (disposed && !allowDisposed) return getState(runtimeId);
    const prev = states.get(runtimeId);
    if (!prev) return null;
    const next = { ...prev, ...patch };
    const manifest = getRuntimeManifestById(runtimeId);
    if (manifest?.executionEnabled === false) {
      Object.assign(next, { status: RUNTIME_LIFECYCLE.UNAVAILABLE, offlineReady: false,
        environmentInitialized: false, detail: manifest.disabledReason, error: manifest.disabledReason });
    }
    states.set(runtimeId, next);
    emit();
    return next;
  }

  function getState(runtimeId) {
    return states.get(runtimeId) || null;
  }

  function getStateForLanguage(languageId) {
    const runtimeId = LANGUAGE_TO_RUNTIME_ID[languageId];
    return runtimeId ? getState(runtimeId) : null;
  }

  function getAllStates() {
    const out = {};
    for (const [id, state] of states.entries()) {
      out[id] = { ...state };
    }
    return out;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async function checkRuntime(runtimeId) {
    if (disposed) return getState(runtimeId);
    const manifest = getRuntimeManifestById(runtimeId);
    if (!manifest) return null;

    const validation = validateRuntimeManifest(manifest);
    if (!validation.valid) {
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.FAILED,
        error: validation.reason,
        detail: validation.reason,
      });
    }

    if (manifest.executionEnabled === false) {
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.UNAVAILABLE,
        offlineReady: false,
        assetsCached: false,
        environmentInitialized: false,
        detail: manifest.disabledReason || 'Runtime execution is disabled by security policy.',
        error: manifest.disabledReason || 'Runtime execution is disabled by security policy.',
      });
    }

    updateState(runtimeId, {
      status: RUNTIME_LIFECYCLE.CHECKING,
      detail: 'Checking browser support and cached assets...',
      error: null,
    });

    const features = await inspectBrowserRuntimeFeatures(featureOverrides);
    const support = checkManifestBrowserSupport(manifest, features);
    if (!support.supported) {
      const reason = `Unsupported browser: missing ${support.missing.join(', ')}.`;
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.UNAVAILABLE,
        browserSupported: false,
        missingFeatures: support.missing,
        offlineReady: false,
        detail: reason,
        error: reason,
      });
    }

    if (manifest.bundled) {
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.READY,
        browserSupported: true,
        missingFeatures: [],
        offlineReady: true,
        progress: 100,
        detail: 'Built-in local runtime ready',
        error: null,
      });
    }

    if (manifest.assets.length === 0) {
      // Lazy-loaded externally managed runtime (e.g. Pyodide sandbox iframe)
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.NOT_INSTALLED,
        browserSupported: true,
        missingFeatures: [],
        offlineReady: false,
        detail: 'Loads on first Python execution',
        error: null,
      });
    }

    const cacheStatus = await cache.inspectManifestCache(manifest);
    if (cacheStatus.installed) {
      const prev = states.get(runtimeId);
      return updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.READY,
        browserSupported: true,
        missingFeatures: [],
        offlineReady: true,
        assetsCached: true,
        environmentInitialized: Boolean(prev?.environmentInitialized),
        cachedBytes: cacheStatus.cachedBytes,
        progress: 100,
        detail: prev?.environmentInitialized
          ? 'Initialized & cached for offline execution'
          : 'Assets verified & cached (initializes on first run)',
        error: null,
        lastVerifiedAt: new Date().toISOString(),
        lastVerifiedVersion: manifest.compilerVersion,
      });
    }

    const corruptedMsg =
      cacheStatus.corruptedAssets.length > 0
        ? `Cached asset integrity check failed (${cacheStatus.corruptedAssets[0].key}). Reinstall required.`
        : null;

    return updateState(runtimeId, {
      status: RUNTIME_LIFECYCLE.NOT_INSTALLED,
      browserSupported: true,
      missingFeatures: [],
      offlineReady: false,
      cachedBytes: cacheStatus.cachedBytes,
      progress: 0,
      detail: corruptedMsg || 'Not installed',
      error: corruptedMsg,
    });
  }

  async function installRuntime(runtimeId, installOptions = {}) {
    if (disposed) {
      throw new Error('Runtime manager disposed.');
    }
    if (activeInstalls.has(runtimeId)) {
      if (!installOptions.force) {
        return activeInstalls.get(runtimeId);
      }
      cancelInstall(runtimeId);
      try {
        await activeInstalls.get(runtimeId);
      } catch {
        // Ignore prior install failure/cancellation before forced reinstall
      }
    }

    const manifest = getRuntimeManifestById(runtimeId);
    if (!manifest) {
      throw new Error(`Unknown runtime "${runtimeId}".`);
    }

    const gen = nextGeneration(runtimeId);
    const abortController = new AbortController();
    installControllers.set(runtimeId, abortController);

    const ensureActive = () => {
      if (abortController.signal.aborted || disposed || generations.get(runtimeId) !== gen) {
        throw new DOMException('Runtime installation cancelled.', 'AbortError');
      }
    };

    const promise = (async () => {
      let completedBytes = 0;

      try {
        ensureActive();
        const checked = await checkRuntime(runtimeId);
        ensureActive();

        if (checked.status === RUNTIME_LIFECYCLE.UNAVAILABLE) {
          throw new Error(checked.error || 'Unsupported browser environment.');
        }
        if (checked.status === RUNTIME_LIFECYCLE.READY && !installOptions.force) {
          return checked;
        }

        if (manifest.assets.length === 0) {
          if (typeof installOptions.onLazyInitialize === 'function') {
            updateState(runtimeId, {
              status: RUNTIME_LIFECYCLE.INITIALIZING,
              detail: `Initializing ${manifest.name}...`,
              error: null,
            });
            await installOptions.onLazyInitialize(abortController.signal);
            ensureActive();
            return updateState(runtimeId, {
              status: RUNTIME_LIFECYCLE.READY,
              offlineReady: false,
              progress: 100,
              detail: 'Initialized for current session',
              error: null,
            });
          }
          return checked;
        }

        if (typeof fetchImpl !== 'function') {
          const errMsg = 'Fetch API is unavailable for downloading runtime assets.';
          updateState(runtimeId, {
            status: RUNTIME_LIFECYCLE.FAILED,
            error: errMsg,
            detail: errMsg,
          });
          throw new Error(errMsg);
        }

        for (const asset of manifest.assets) {
          ensureActive();

          const cached = await cache.readVerifiedAsset(
            manifest.id,
            manifest.compilerVersion,
            asset
          );
          ensureActive();
          if (cached.hit) {
            completedBytes += asset.bytes;
            const pct = Math.min(99, Math.round((completedBytes / manifest.totalBytes) * 100));
            updateState(runtimeId, {
              status: RUNTIME_LIFECYCLE.CHECKING,
              downloadedBytes: completedBytes,
              progress: pct,
              detail: `Verified cached ${asset.filename}`,
            });
            continue;
          }

          const assetUrl = resolveRuntimeAssetUrl(manifest.cdnBase, asset.relativePath, { customBase: configuredBase });
          validateAssetDestination(assetUrl, getApprovedAssetOrigins(manifest, configuredBase));
          updateState(runtimeId, {
            status: RUNTIME_LIFECYCLE.DOWNLOADING,
            detail: `Downloading ${asset.filename}...`,
            error: null,
          });

          const downloaded = await fetchWithProgress(
            assetUrl,
            fetchImpl,
            abortController.signal,
            asset.bytes,
            (received) => {
              if (abortController.signal.aborted || disposed || generations.get(runtimeId) !== gen) return;
              const totalSoFar = completedBytes + received;
              const pct = Math.min(99, Math.round((totalSoFar / manifest.totalBytes) * 100));
              updateState(runtimeId, {
                status: RUNTIME_LIFECYCLE.DOWNLOADING,
                downloadedBytes: totalSoFar,
                progress: pct,
                detail: `Downloading ${asset.filename} (${Math.round(pct)}%)`,
              });
            }
          );
          ensureActive();

          updateState(runtimeId, {
            status: RUNTIME_LIFECYCLE.VERIFYING,
            detail: `Verifying SHA-256 for ${asset.filename}...`,
          });

          const integrity = await verifyAssetIntegrity(downloaded, asset.sha256, asset.bytes);
          ensureActive();
          if (!integrity.ok) {
            throw new Error(`Integrity check failed for ${asset.filename}: ${integrity.reason}`);
          }

          await cache.writeVerifiedAsset(
            manifest.id,
            manifest.compilerVersion,
            asset,
            downloaded
          );
          ensureActive();
          completedBytes += downloaded.byteLength;
        }

        const verified = await cache.inspectManifestCache(manifest);
        ensureActive();
        if (!verified.installed) {
          throw new Error('Runtime cache verification failed after installation.');
        }

        return updateState(runtimeId, {
          status: RUNTIME_LIFECYCLE.READY,
          offlineReady: true,
          assetsCached: true,
          environmentInitialized: false,
          cachedBytes: verified.cachedBytes,
          downloadedBytes: manifest.totalBytes,
          progress: 100,
          detail: 'Assets verified & cached (initializes on first run)',
          error: null,
          lastVerifiedAt: new Date().toISOString(),
          lastVerifiedVersion: manifest.compilerVersion,
        });
      } catch (err) {
        if (err?.name === 'AbortError' || abortController.signal.aborted || disposed || generations.get(runtimeId) !== gen) {
          if (disposed || generations.get(runtimeId) !== gen) {
            return getState(runtimeId);
          }
          return updateState(runtimeId, {
            status: RUNTIME_LIFECYCLE.NOT_INSTALLED,
            progress: 0,
            downloadedBytes: 0,
            detail: 'Installation cancelled',
            error: 'Runtime installation was cancelled.',
          });
        }
        const msg = err instanceof Error ? err.message : 'Runtime installation failed.';
        updateState(runtimeId, {
          status: RUNTIME_LIFECYCLE.FAILED,
          offlineReady: false,
          detail: msg,
          error: msg,
        });
        throw err;
      } finally {
        if (installControllers.get(runtimeId) === abortController) {
          installControllers.delete(runtimeId);
        }
        if (activeInstalls.get(runtimeId) === promise) {
          activeInstalls.delete(runtimeId);
        }
      }
    })();

    activeInstalls.set(runtimeId, promise);
    return promise;
  }

  function cancelInstall(runtimeId) {
    const controller = installControllers.get(runtimeId);
    if (controller) {
      updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.CANCELLING,
        detail: 'Cancelling installation...',
      });
      controller.abort();
      return { confirmed: true };
    }
    return { confirmed: false };
  }

  async function removeRuntime(runtimeId) {
    nextGeneration(runtimeId);
    cancelInstall(runtimeId);
    const inFlight = activeInstalls.get(runtimeId);
    if (inFlight) {
      try {
        await inFlight;
      } catch {
        // Ignore cancelled/failed install error before clearing cache
      }
    }
    const manifest = getRuntimeManifestById(runtimeId);
    if (!manifest) return { removedCount: 0 };
    if (manifest.bundled) {
      return { removedCount: 0, note: 'Built-in runtime cannot be removed.' };
    }
    const res = await cache.clearRuntime(runtimeId);
    if (!disposed) {
      updateState(runtimeId, {
        status: RUNTIME_LIFECYCLE.NOT_INSTALLED,
        offlineReady: false,
        assetsCached: false,
        environmentInitialized: false,
        cachedBytes: 0,
        downloadedBytes: 0,
        progress: 0,
        detail: 'Cache removed',
        error: null,
      });
    }
    return res;
  }

  async function loadVerifiedAssets(runtimeId) {
    const manifest = getRuntimeManifestById(runtimeId);
    if (!manifest) {
      throw new Error(`Unknown runtime "${runtimeId}".`);
    }
    if (manifest.executionEnabled === false) {
      throw new Error(manifest.disabledReason || 'Runtime execution is disabled by security policy.');
    }
    const assetMap = new Map();
    for (const asset of manifest.assets) {
      const res = await cache.readVerifiedAsset(manifest.id, manifest.compilerVersion, asset);
      if (!res.hit) {
        throw new Error(
          res.corrupted
            ? `Cached asset "${asset.filename}" is corrupted (${res.reason}). Please reinstall the runtime.`
            : `Required runtime asset "${asset.filename}" is not installed.`
        );
      }
      assetMap.set(asset.relativePath, res.bytes);
    }
    return assetMap;
  }

  function setPhase(runtimeId, status, detail = null) {
    const cur = states.get(runtimeId);
    if (!cur || disposed) return;
    updateState(runtimeId, {
      status,
      ...(status === RUNTIME_LIFECYCLE.EXECUTING ? { environmentInitialized: true } : {}),
      ...(detail !== null ? { detail } : {}),
    });
  }

  async function refreshAll() {
    for (const id of Object.keys(RUNTIME_MANIFEST)) {
      await checkRuntime(id);
    }
    return getAllStates();
  }

  function dispose() {
    disposed = true;
    for (const id of states.keys()) {
      nextGeneration(id);
    }
    for (const controller of installControllers.values()) {
      controller.abort();
    }
    installControllers.clear();
    activeInstalls.clear();
    for (const id of states.keys()) {
      updateState(id, { status: RUNTIME_LIFECYCLE.DISPOSED }, { allowDisposed: true });
    }
    listeners.clear();
  }

  return {
    getState,
    getStateForLanguage,
    getAllStates,
    subscribe,
    checkRuntime,
    refreshAll,
    installRuntime,
    cancelInstall,
    removeRuntime,
    loadVerifiedAssets,
    setPhase,
    dispose,
  };
}
