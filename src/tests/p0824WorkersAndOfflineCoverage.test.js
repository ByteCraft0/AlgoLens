import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  SW_CACHE_NAME,
  isCacheableRequestPolicy,
  registerAppServiceWorker,
  applyServiceWorkerUpdate,
} from '../offline/swPolicy.js';
import {
  buildCacheKey,
  createIndexedDbCacheBackend,
  createRuntimeCache,
  isQuotaExceededError,
} from '../execution/runtimes/runtimeCache.js';

function createMockIndexedDb() {
  const store = new Map();
  const makeRequest = (fn) => {
    const req = { result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
    queueMicrotask(() => {
      try {
        req.result = fn(req);
        req.onsuccess?.();
      } catch (err) {
        req.error = err;
        req.onerror?.();
      }
    });
    return req;
  };
  return {
    open() {
      const db = {
        objectStoreNames: { contains: () => false },
        createObjectStore: () => ({}),
        close: () => {},
        transaction() {
          return {
            objectStore() {
              return {
                get: (k) => makeRequest(() => store.get(k)),
                put: (rec) => makeRequest(() => { store.set(rec.cacheKey, rec); return true; }),
                delete: (k) => makeRequest(() => { store.delete(k); return true; }),
                getAllKeys: () => makeRequest(() => Array.from(store.keys())),
              };
            },
          };
        },
      };
      const req = { result: db, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
      queueMicrotask(() => {
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
}

describe('P08.24 Workers, RuntimeCache & Offline Policy Coverage', () => {
  const origSelf = globalThis.self;
  const origNav = globalThis.navigator;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.self = origSelf;
    Object.defineProperty(globalThis, 'navigator', { value: origNav, configurable: true });
    vi.restoreAllMocks();
  });

  it('executes javaInterpreter.worker.js message handler for valid, ignored, and invalid payloads', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg) => posted.push(msg), onmessage: null };
    await import('../execution/workers/javaInterpreter.worker.js');

    globalThis.self.onmessage({ data: { type: 'noop' } });
    expect(posted.length).toBe(0);

    globalThis.self.onmessage({
      data: {
        type: 'run',
        requestId: 'req-java-1',
        source: 'public class Main { public static void main(String[] args) { System.out.print("OK:" + args.length); } }',
        args: ['a'],
        stdin: '',
      },
    });
    expect(posted[0]).toMatchObject({ type: 'java-result', requestId: 'req-java-1', ok: true, stdout: 'OK:1' });

    globalThis.self.onmessage({
      data: {
        type: 'run',
        requestId: 'req-java-err',
        sourceFiles: [{ name: 'Main.java', content: null }],
        entryFile: 'Main.java',
      },
    });
    expect(posted[1].ok).toBe(false);
    expect(posted[1].requestId).toBe('req-java-err');
  });

  it('executes wasmExecution.worker.js network lockdown, validation, and valid WASI execution', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg) => posted.push(msg), onmessage: null };
    await import('../execution/workers/wasmExecution.worker.js');

    await expect(globalThis.self.fetch('https://example.com')).rejects.toThrow(/disabled/i);
    expect(() => new globalThis.self.XMLHttpRequest()).toThrow(/disabled/i);
    expect(() => new globalThis.self.WebSocket()).toThrow(/disabled/i);

    await globalThis.self.onmessage({ data: { type: 'other', requestId: 'x' } });
    await globalThis.self.onmessage({ data: { type: 'execute', requestId: 'bad id!' } });
    expect(posted.length).toBe(0);

    // Invalid empty bytes
    await globalThis.self.onmessage({ data: { type: 'execute', requestId: 'req-empty', wasmBytes: new Uint8Array(0) } });
    expect(posted[0]).toMatchObject({ requestId: 'req-empty', ok: false });

    // Unallowlisted import (env.hack)
    const badImportWasm = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x04, 0x01, 0x60, 0x00, 0x00,
      0x02, 0x0c, 0x01, 0x03, 0x65, 0x6e, 0x76, 0x04, 0x68, 0x61, 0x63, 0x6b, 0x00, 0x00,
    ]);
    await globalThis.self.onmessage({ data: { type: 'execute', requestId: 'req-imp', wasmBytes: badImportWasm } });
    expect(posted[1]).toMatchObject({ requestId: 'req-imp', ok: false });

    // Valid minimal WASI module exporting memory(1,1) and _start()
    const validWasm = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x04, 0x01, 0x60, 0x00, 0x00,
      0x03, 0x02, 0x01, 0x00,
      0x05, 0x04, 0x01, 0x01, 0x01, 0x01,
      0x07, 0x13, 0x02, 0x06, 0x6d, 0x65, 0x6d, 0x6f, 0x72, 0x79, 0x02, 0x00,
      0x06, 0x5f, 0x73, 0x74, 0x61, 0x72, 0x74, 0x00, 0x00,
      0x0a, 0x04, 0x01, 0x02, 0x00, 0x0b,
    ]);
    await globalThis.self.onmessage({ data: { type: 'execute', requestId: 'req-ok', wasmBytes: validWasm } });
    expect(posted[2]).toMatchObject({ requestId: 'req-ok', ok: true, exitCode: 0 });
  });

  it('evaluates swPolicy request cacheability and service worker lifecycle', async () => {
    expect(SW_CACHE_NAME).toContain('algolens-shell');
    const origin = 'https://algolens.app';
    expect(isCacheableRequestPolicy({ url: `${origin}/index.html`, origin })).toBe(true);
    expect(isCacheableRequestPolicy({ url: `${origin}/assets/app.js`, origin })).toBe(true);
    expect(isCacheableRequestPolicy({ url: `${origin}/page`, origin, mode: 'navigate' })).toBe(true);
    expect(isCacheableRequestPolicy({ url: `${origin}/api/data`, origin })).toBe(false);
    expect(isCacheableRequestPolicy({ url: `${origin}/index.html`, origin, method: 'POST' })).toBe(false);
    expect(isCacheableRequestPolicy({ url: `${origin}/index.html`, origin, hasAuthorizationHeader: true })).toBe(false);
    expect(isCacheableRequestPolicy({ url: `${origin}/index.html?token=abc`, origin })).toBe(false);
    expect(isCacheableRequestPolicy({ url: 'https://evil.test/index.html', origin })).toBe(false);
    expect(isCacheableRequestPolicy({ url: `${origin}/auth/v1/token`, origin, mode: 'navigate' })).toBe(false);
    expect(isCacheableRequestPolicy({ url: 'http://[::1', origin })).toBe(false);

    const postMsg = vi.fn();
    expect(applyServiceWorkerUpdate({ waiting: { postMessage: postMsg } })).toBe(true);
    expect(postMsg).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(applyServiceWorkerUpdate(null)).toBe(false);

    Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
    const unsup = await registerAppServiceWorker();
    expect(unsup.supported).toBe(false);
  });

  it('exercises IndexedDB runtimeCache backend CRUD, prefix listing, and quota helpers', async () => {
    expect(isQuotaExceededError(null)).toBe(false);
    expect(isQuotaExceededError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isQuotaExceededError({ message: 'storage limit reached' })).toBe(true);

    const backend = createIndexedDbCacheBackend(createMockIndexedDb());
    const cache = createRuntimeCache({ backend });
    const key = buildCacheKey('python-pyodide', '0.27.4', 'main');
    await backend.putRecord({ cacheKey: key, runtimeId: 'python-pyodide', data: new Uint8Array([1, 2, 3]) });
    expect((await backend.getRecord(key)).data).toEqual(new Uint8Array([1, 2, 3]));
    expect(await backend.listKeysByPrefix('python-pyodide@')).toEqual([key]);
    await cache.clearRuntime('python-pyodide');
    expect(await backend.getRecord(key)).toBeNull();
    const inspected = await cache.inspectManifestCache({
      id: 'python-pyodide',
      compilerVersion: '0.27.4',
      assets: [{ key: 'main', bytes: 3, sha256: '0'.repeat(64) }],
    });
    expect(inspected.installed).toBe(false);
    expect(inspected.missingAssets).toEqual(['main']);
  });
});
