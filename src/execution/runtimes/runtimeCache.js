/**
 * @file runtimeCache.js
 * Versioned, integrity-verified IndexedDB cache for shared AlgoLens compiler/runtime binaries.
 * Strictly isolated from user project storage and account data.
 */

import { verifyAssetIntegrity } from './runtimeIntegrity.js';

const DB_NAME = 'algolens-runtime-cache';
const DB_VERSION = 1;
const STORE_NAME = 'assets';

export function buildCacheKey(runtimeId, version, assetKey) {
  return `${runtimeId}@${version}:${assetKey}`;
}

export function isQuotaExceededError(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const msg = String(err.message || '').toLowerCase();
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    msg.includes('quota') ||
    msg.includes('storage')
  );
}

function openRuntimeDb(idbFactory) {
  return new Promise((resolve, reject) => {
    if (!idbFactory || typeof idbFactory.open !== 'function') {
      reject(new Error('IndexedDB is unavailable in this browser environment.'));
      return;
    }
    const req = idbFactory.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'cacheKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open runtime cache database.'));
  });
}

export function createIndexedDbCacheBackend(idbFactory = globalThis.indexedDB) {
  async function getRecord(cacheKey) {
    const db = await openRuntimeDb(idbFactory);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(cacheKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error('Failed to read runtime asset.'));
      });
    } finally {
      db.close();
    }
  }

  async function putRecord(record) {
    const db = await openRuntimeDb(idbFactory);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).put(record);
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error || new Error('Failed to store runtime asset.'));
      });
    } finally {
      db.close();
    }
  }

  async function deleteRecord(cacheKey) {
    const db = await openRuntimeDb(idbFactory);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).delete(cacheKey);
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error || new Error('Failed to delete runtime asset.'));
      });
    } finally {
      db.close();
    }
  }

  async function listKeysByPrefix(prefix) {
    const db = await openRuntimeDb(idbFactory);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAllKeys();
        req.onsuccess = () => {
          const all = Array.isArray(req.result) ? req.result : [];
          resolve(all.filter((k) => String(k).startsWith(prefix)));
        };
        req.onerror = () => reject(req.error || new Error('Failed to list runtime cache keys.'));
      });
    } finally {
      db.close();
    }
  }

  return {
    getRecord,
    putRecord,
    deleteRecord,
    listKeysByPrefix,
  };
}

export function createMemoryCacheBackend() {
  const store = new Map();
  return {
    async getRecord(cacheKey) {
      return store.get(cacheKey) || null;
    },
    async putRecord(record) {
      store.set(record.cacheKey, record);
      return true;
    },
    async deleteRecord(cacheKey) {
      store.delete(cacheKey);
      return true;
    },
    async listKeysByPrefix(prefix) {
      return Array.from(store.keys()).filter((k) => k.startsWith(prefix));
    },
  };
}

export function createRuntimeCache(options = {}) {
  const backend =
    options.backend ||
    (typeof globalThis.indexedDB !== 'undefined'
      ? createIndexedDbCacheBackend(globalThis.indexedDB)
      : createMemoryCacheBackend());

  async function readVerifiedAsset(runtimeId, version, asset) {
    const cacheKey = buildCacheKey(runtimeId, version, asset.key);
    let record;
    try {
      record = await backend.getRecord(cacheKey);
    } catch {
      return { hit: false, corrupted: false, bytes: null };
    }
    if (!record || !record.data) {
      return { hit: false, corrupted: false, bytes: null };
    }

    const bytes = record.data instanceof Uint8Array ? record.data : new Uint8Array(record.data);
    const check = await verifyAssetIntegrity(bytes, asset.sha256, asset.bytes);
    if (!check.ok) {
      // Remove corrupted entry so the next installation recovers cleanly.
      try {
        await backend.deleteRecord(cacheKey);
      } catch {
        // Ignore cleanup failure
      }
      return {
        hit: false,
        corrupted: true,
        reason: check.reason,
        bytes: null,
      };
    }

    return {
      hit: true,
      corrupted: false,
      bytes,
    };
  }

  async function writeVerifiedAsset(runtimeId, version, asset, data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const check = await verifyAssetIntegrity(bytes, asset.sha256, asset.bytes);
    if (!check.ok) {
      throw new Error(`Refusing to cache unverified asset "${asset.key}": ${check.reason}`);
    }
    const cacheKey = buildCacheKey(runtimeId, version, asset.key);
    try {
      await backend.putRecord({
        cacheKey,
        runtimeId,
        version,
        assetKey: asset.key,
        bytes: bytes.byteLength,
        sha256: asset.sha256,
        cachedAt: new Date().toISOString(),
        data: bytes,
      });
    } catch (err) {
      if (isQuotaExceededError(err)) {
        const quotaErr = new Error(
          `Browser storage quota exceeded while caching ${asset.filename} (${Math.round(bytes.byteLength / (1024 * 1024))} MB). Free space or remove unused runtimes.`
        );
        quotaErr.code = 'QUOTA_EXCEEDED';
        throw quotaErr;
      }
      throw err;
    }
  }

  async function inspectManifestCache(manifest) {
    if (!manifest || !Array.isArray(manifest.assets) || manifest.assets.length === 0) {
      return {
        installed: Boolean(manifest?.bundled),
        cachedBytes: 0,
        missingAssets: [],
        corruptedAssets: [],
      };
    }

    let cachedBytes = 0;
    const missingAssets = [];
    const corruptedAssets = [];

    for (const asset of manifest.assets) {
      const cacheKey = buildCacheKey(manifest.id, manifest.compilerVersion, asset.key);
      let record = null;
      try {
        record = await backend.getRecord(cacheKey);
      } catch {
        missingAssets.push(asset.key);
        continue;
      }
      if (!record || !record.data) {
        missingAssets.push(asset.key);
        continue;
      }
      const bytes = record.data instanceof Uint8Array ? record.data : new Uint8Array(record.data);
      const check = await verifyAssetIntegrity(bytes, asset.sha256, asset.bytes);
      if (!check.ok) {
        corruptedAssets.push({ key: asset.key, reason: check.reason });
        try {
          await backend.deleteRecord(cacheKey);
        } catch {
          // Ignore cleanup error
        }
      } else {
        cachedBytes += bytes.byteLength;
      }
    }

    return {
      installed: missingAssets.length === 0 && corruptedAssets.length === 0,
      cachedBytes,
      missingAssets,
      corruptedAssets,
    };
  }

  async function clearRuntime(runtimeId, version = null) {
    const prefix = version ? `${runtimeId}@${version}:` : `${runtimeId}@`;
    const keys = await backend.listKeysByPrefix(prefix);
    for (const key of keys) {
      await backend.deleteRecord(key);
    }
    return { removedCount: keys.length };
  }

  return {
    readVerifiedAsset,
    writeVerifiedAsset,
    inspectManifestCache,
    clearRuntime,
  };
}
