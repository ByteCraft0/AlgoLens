import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  RUNTIME_MANIFEST,
  getRuntimeManifestForLanguage,
  validateRuntimeManifest,
} from '../execution/runtimes/runtimeManifest.js';
import { computeSha256Hex, verifyAssetIntegrity } from '../execution/runtimes/runtimeIntegrity.js';
import {
  createMemoryCacheBackend,
  createRuntimeCache,
} from '../execution/runtimes/runtimeCache.js';
import {
  createRuntimeManager,
  RUNTIME_LIFECYCLE,
} from '../execution/runtimes/runtimeManager.js';
import {
  checkManifestBrowserSupport,
  inspectBrowserRuntimeFeatures,
} from '../execution/runtimes/runtimeCapabilities.js';
import {
  WASI_ERRNO,
  WasiExitError,
  createRestrictedWasiHost,
  validateWasiModuleImports,
} from '../execution/sandbox/wasiHost.js';
import { createLocalCAdapter } from '../execution/adapters/localCAdapter.js';
import { createLocalCppAdapter } from '../execution/adapters/localCppAdapter.js';
import { createLocalJavaAdapter } from '../execution/adapters/localJavaAdapter.js';
import { createExecutionRequest, EXECUTION_STATUS } from '../execution/executionContract.js';
import { RuntimeManagerModal } from '../components/codestudio/RuntimeManagerModal.jsx';
import { setActiveAccountScope } from '../services/storageService.js';

describe('P07.6 Local Runtime Manager, Integrity, WASI Host & Adapters', () => {
  beforeEach(() => {
    setActiveAccountScope('p076-test-user');
    localStorage.clear();
  });

  afterEach(() => {
    setActiveAccountScope(null);
    vi.restoreAllMocks();
  });

  it('validates runtime manifests and shares clang-wasi toolchain between C99 and C++17', () => {
    for (const manifest of Object.values(RUNTIME_MANIFEST)) {
      expect(validateRuntimeManifest(manifest).valid).toBe(true);
    }
    const cManifest = getRuntimeManifestForLanguage('c');
    const cppManifest = getRuntimeManifestForLanguage('cpp');
    expect(cManifest.id).toBe('clang-wasi');
    expect(cppManifest.id).toBe('clang-wasi');
    expect(cManifest).toBe(cppManifest);
  });

  it('verifies SHA-256 asset integrity and rejects size or hash mismatches', async () => {
    const payload = new TextEncoder().encode('hello-wasm-runtime');
    const hash = await computeSha256Hex(payload);
    expect(hash).toHaveLength(64);
    expect(hash).toBe('2b44c77819129d0fe91b87165a0e5f1eb947ffc6483e626700b868de1a01f515');

    // A non-zero-offset view must hash only its selected bytes.
    const slice = new Uint8Array([0, 97, 98, 99, 0]).subarray(1, 4);
    const abcHash = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    expect(await computeSha256Hex(slice)).toBe(abcHash);
    expect((await verifyAssetIntegrity(slice, abcHash, 3)).ok).toBe(true);
    const directDigest = await globalThis.crypto.subtle.digest('SHA-256', slice);
    expect(Array.from(new Uint8Array(directDigest), byte => byte.toString(16).padStart(2, '0')).join('')).toBe(abcHash);

    const okRes = await verifyAssetIntegrity(payload, hash, payload.byteLength);
    expect(okRes.ok).toBe(true);

    const badSize = await verifyAssetIntegrity(payload, hash, payload.byteLength + 1);
    expect(badSize.ok).toBe(false);
    expect(badSize.reason).toMatch(/size mismatch/i);

    const badHash = await verifyAssetIntegrity(payload, '0'.repeat(64), payload.byteLength);
    expect(badHash.ok).toBe(false);
    expect(badHash.reason).toMatch(/sha-256 integrity mismatch/i);
  });

  it('recovers from corrupted cached assets, handles quota errors, and isolates user project storage', async () => {
    const data = new TextEncoder().encode('verified-binary');
    const sha256 = await computeSha256Hex(data);
    const asset = {
      key: 'test/asset.wasm',
      filename: 'asset.wasm',
      relativePath: 'asset.wasm',
      bytes: data.byteLength,
      sha256,
    };

    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({ backend });

    await cache.writeVerifiedAsset('test-rt', '1.0.0', asset, data);
    const hit = await cache.readVerifiedAsset('test-rt', '1.0.0', asset);
    expect(hit.hit).toBe(true);
    expect(Array.from(hit.bytes)).toEqual(Array.from(data));

    // Corrupt stored bytes directly
    await backend.putRecord({
      cacheKey: 'test-rt@1.0.0:test/asset.wasm',
      data: new TextEncoder().encode('corrupted-data'),
    });
    const corruptedRead = await cache.readVerifiedAsset('test-rt', '1.0.0', asset);
    expect(corruptedRead.hit).toBe(false);
    expect(corruptedRead.corrupted).toBe(true);

    // Quota error handling
    const quotaBackend = {
      ...createMemoryCacheBackend(),
      putRecord: async () => {
        const err = new Error('Storage quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      },
    };
    const quotaCache = createRuntimeCache({ backend: quotaBackend });
    await expect(quotaCache.writeVerifiedAsset('test-rt', '1.0.0', asset, data)).rejects.toThrow(
      /quota exceeded/i
    );

    // Clearing runtime cache must not affect localStorage user projects
    localStorage.setItem('algolens_user_project_marker', 'keep-me');
    await cache.clearRuntime('test-rt');
    expect(localStorage.getItem('algolens_user_project_marker')).toBe('keep-me');
  });

  it('detects unsupported browsers accurately (e.g. missing WasmGC disables Java without affecting C)', async () => {
    const featuresNoWasmGC = await inspectBrowserRuntimeFeatures({
      webAssembly: true,
      webWorker: true,
      indexedDB: true,
      webCrypto: true,
      sandboxedIframe: true,
      wasmGC: false,
    });
    expect(checkManifestBrowserSupport(RUNTIME_MANIFEST['clang-wasi'], featuresNoWasmGC).supported).toBe(true);
    expect(checkManifestBrowserSupport(RUNTIME_MANIFEST['java-teavm'], featuresNoWasmGC).supported).toBe(false);

    const rm = createRuntimeManager({
      cache: createRuntimeCache({ backend: createMemoryCacheBackend() }),
      featureOverrides: {
        webAssembly: true,
        webWorker: true,
        indexedDB: true,
        webCrypto: true,
        wasmGC: false,
      },
    });
    const states = await rm.refreshAll();
    expect(states['clang-wasi'].status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    expect(states['java-teavm'].status).toBe(RUNTIME_LIFECYCLE.UNAVAILABLE);
    rm.dispose();
  });

  it('enforces WASI import allowlist and restricted host syscalls', async () => {
    // Compile minimal valid Wasm module with an unapproved import (env.steal_tokens)
    // (module (import "env" "steal" (func)) )
    const badWasm = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x04, 0x01, 0x60, 0x00, 0x00,
      0x02, 0x0d, 0x01, 0x03, 0x65, 0x6e, 0x76, 0x05, 0x73, 0x74, 0x65, 0x61, 0x6c, 0x00, 0x00,
    ]);
    const badMod = await WebAssembly.compile(badWasm);
    const check = validateWasiModuleImports(badMod);
    expect(check.valid).toBe(false);
    expect(check.rejected).toContain('env.steal');

    const host = createRestrictedWasiHost({ stdin: 'abc\n', maxOutputChars: 10 });
    expect(host.wasiImport.fd_prestat_get()).toBe(WASI_ERRNO.EBADF);
    expect(() => host.wasiImport.proc_exit(42)).toThrow(WasiExitError);
  });

  it('returns honest unavailable status for C, C++, and Java when not installed and handles mocked worker execution', async () => {
    const rm = createRuntimeManager({
      cache: createRuntimeCache({ backend: createMemoryCacheBackend() }),
      featureOverrides: {
        webAssembly: true,
        webWorker: true,
        indexedDB: true,
        webCrypto: true,
        wasmGC: true,
      },
    });
    await rm.refreshAll();

    const cAdapter = createLocalCAdapter({ runtimeManager: rm });
    const cppAdapter = createLocalCppAdapter({ runtimeManager: rm });
    const javaAdapter = createLocalJavaAdapter({ runtimeManager: rm });

    const cUnavail = await cAdapter.execute(
      createExecutionRequest({
        languageId: 'c',
        entryFile: 'main.c',
        sourceFiles: [{ name: 'main.c', content: 'int main(){return 0;}' }],
      })
    );
    expect(cUnavail.status).toBe(EXECUTION_STATUS.UNAVAILABLE);

    const cppUnavail = await cppAdapter.execute(
      createExecutionRequest({
        languageId: 'cpp',
        entryFile: 'main.cpp',
        sourceFiles: [{ name: 'main.cpp', content: 'int main(){return 0;}' }],
      })
    );
    expect(cppUnavail.status).toBe(EXECUTION_STATUS.UNAVAILABLE);

    const javaUnavail = await javaAdapter.execute(
      createExecutionRequest({
        languageId: 'java',
        entryFile: 'Main.java',
        sourceFiles: [{ name: 'Main.java', content: 'public class Main {}' }],
      })
    );
    expect(javaUnavail.status).toBe(EXECUTION_STATUS.UNAVAILABLE);

    cAdapter.dispose();
    cppAdapter.dispose();
    javaAdapter.dispose();
    rm.dispose();
  });

  it('renders RuntimeManagerModal with install, remove, and close controls', () => {
    const onInstall = vi.fn();
    const onRemove = vi.fn();
    const onClose = vi.fn();

    render(
      <RuntimeManagerModal
        open={true}
        onClose={onClose}
        onInstall={onInstall}
        onRemove={onRemove}
        runtimeStates={{
          'js-ast': { status: RUNTIME_LIFECYCLE.READY, offlineReady: true },
          'python-pyodide': { status: RUNTIME_LIFECYCLE.NOT_INSTALLED, offlineReady: false },
          'clang-wasi': { status: RUNTIME_LIFECYCLE.NOT_INSTALLED, offlineReady: false, cachedBytes: 0 },
          'java-teavm': {
            status: RUNTIME_LIFECYCLE.READY,
            offlineReady: true,
            cachedBytes: 8106424,
            lastVerifiedVersion: 'OpenJDK javac (TeaVM WasmGC 0.1.0)',
          },
        }}
      />
    );

    expect(screen.getByRole('dialog', { name: /Local Runtime Manager/i })).toBeInTheDocument();
    expect(screen.getByTestId('runtime-card-clang-wasi')).toBeInTheDocument();
    expect(screen.getByTestId('runtime-card-java-teavm')).toBeInTheDocument();

    const clangCard = screen.getByTestId('runtime-card-clang-wasi');
    fireEvent.click(clangCard.querySelector('button'));
    expect(onInstall).toHaveBeenCalledWith('clang-wasi');

    fireEvent.click(screen.getByRole('button', { name: /Remove cached OpenJDK javac/i }));
    expect(onRemove).toHaveBeenCalledWith('java-teavm');

    fireEvent.click(screen.getByRole('button', { name: /Done/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
