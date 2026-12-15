import { describe, expect, it, vi } from 'vitest';
import { createExecutionRequest } from '../execution/executionContract.js';
import { createExecutionController } from '../execution/executionController.js';
import { createRuntimeManager, fetchWithProgress, getApprovedAssetOrigins, validateAssetDestination } from '../execution/runtimes/runtimeManager.js';
import { RUNTIME_MANIFEST } from '../execution/runtimes/runtimeManifest.js';
import { createRuntimeCache, createMemoryCacheBackend } from '../execution/runtimes/runtimeCache.js';
import { computeSha256Hex } from '../execution/runtimes/runtimeIntegrity.js';
import { transformVerifiedYoWaspBundle } from '../execution/runtimes/yowaspBundleTransform.js';
import { createCodeStudioWorkerClient } from '../codestudio/codeStudioWorkerClient.js';
import { validateJavaModuleImportPolicy } from '../execution/runtimes/javaImportPolicy.js';
import { validateWasiMemoryLimits, validateWasiModuleImports } from '../execution/sandbox/wasiHost.js';
import { runCrossLanguageBenchmark } from '../benchmark/benchmarkEngine.js';

describe('P08.12 runtime security regressions', () => {
  it('rejects projects and UTF-8 input that exceed aggregate byte limits', () => {
    expect(() => createExecutionRequest({
      languageId: 'cpp',
      entryFile: 'main.cpp',
      sourceFiles: Array.from({ length: 5 }, (_, i) => ({ name: `f${i}.cpp`, content: 'x'.repeat(16000) })),
    })).toThrow(/total source limit/i);

    expect(() => createExecutionRequest({
      languageId: 'python', entryFile: 'main.py', source: 'print(1)', stdin: '🙂'.repeat(1100),
    })).toThrow(/standard input.*limit/i);
  });

  it('rejects oversized test input instead of silently truncating it', () => {
    expect(() => createExecutionRequest({
      languageId: 'js-subset', source: '',
      testCases: [{ rawInput: 'x'.repeat(5000) }],
    })).toThrow(/test case input.*limit/i);
  });

  it('cancels a prior run before reusing the same mutable adapter', async () => {
    const pending = [];
    const adapter = {
      execute: vi.fn(() => new Promise((resolve) => pending.push(resolve))),
      cancel: vi.fn(() => ({ confirmed: true, mode: 'mock-terminated' })),
    };
    const runtimeManager = createRuntimeManager({
      cache: createRuntimeCache({ backend: createMemoryCacheBackend() }),
      featureOverrides: { webAssembly: true, wasmGC: true, webWorker: true, indexedDB: true, webCrypto: true },
    });
    const controller = createExecutionController({ runtimeManager, jsAdapter: adapter });
    const first = controller.run({ languageId: 'js-subset', entryFile: 'main.js', source: 'a' });
    const second = controller.run({ languageId: 'js-subset', entryFile: 'main.js', source: 'b' });
    expect(adapter.cancel).toHaveBeenCalledTimes(1);
    pending[0]({ ok: true, stdout: 'stale' });
    pending[1]({ ok: true, stdout: 'current' });
    expect((await first).cancelled).toBe(true);
    expect((await second).stdout).toBe('current');
    controller.dispose();
  });

  it('ignores invalid and stale worker messages until a matching result arrives', async () => {
    const handlers = new Map([['message', new Set()], ['error', new Set()], ['messageerror', new Set()]]);
    const fakeWorker = {
      addEventListener: (type, listener) => handlers.get(type).add(listener),
      removeEventListener: (type, listener) => handlers.get(type).delete(listener),
      terminate: vi.fn(),
      postMessage: ({ jobId }) => {
        for (const listener of handlers.get('message')) listener({ data: { type: 'unexpected', jobId, payload: { output: 'bad' } } });
        for (const listener of handlers.get('message')) listener({ data: { type: 'result', jobId: 'stale-job', payload: { ok: true, output: ['stale'] } } });
        for (const listener of handlers.get('message')) listener({ data: { type: 'result', jobId, payload: { ok: true, output: ['valid'] } } });
      },
    };
    const client = createCodeStudioWorkerClient({
      workerFactory: () => fakeWorker,
      allowMainThreadFallback: false,
    });

    await expect(client.execute({
      source: 'console.log(1);',
    })).resolves.toEqual({
      ok: true,
      output: ['valid'],
    });
    client.dispose();
  });

  it('refuses redirected downloads and stops reading when an asset exceeds its pinned size', async () => {
    const redirectedFetch = vi.fn(async () => ({ ok: true, redirected: true, url: 'https://other.invalid/a' }));
    await expect(fetchWithProgress('https://assets.invalid/a', redirectedFetch, undefined, 4)).rejects.toThrow(/redirect rejected/i);
    expect(redirectedFetch).toHaveBeenCalledWith('https://assets.invalid/a', expect.objectContaining({ redirect: 'error' }));

    const reader = { read: vi.fn(async () => ({ done: false, value: new Uint8Array(5) })), cancel: vi.fn() };
    const oversizedFetch = vi.fn(async () => ({
      ok: true, redirected: false, body: { getReader: () => reader }, headers: { get: () => '5' },
    }));
    await expect(fetchWithProgress('https://assets.invalid/a', oversizedFetch, undefined, 4)).rejects.toThrow(/declared size/i);
    expect(reader.cancel).toHaveBeenCalled();
  });

  it('limits runtime downloads to the manifest CDN or an explicitly configured asset origin', () => {
    const manifest = RUNTIME_MANIFEST['clang-wasi'];
    const approved = getApprovedAssetOrigins(manifest);
    expect(() => validateAssetDestination(`${manifest.cdnBase}bundle.js`, approved)).not.toThrow();
    expect(() => validateAssetDestination('https://attacker.invalid/bundle.js', approved)).toThrow(/not approved/i);
    expect(() => validateAssetDestination('http://assets.example/bundle.js', approved)).toThrow(/not approved/i);
    const custom = getApprovedAssetOrigins(manifest, 'https://assets.example/clang/');
    expect(() => validateAssetDestination('https://assets.example/clang/bundle.js', custom)).not.toThrow();
  });

  it('requires an independent transformed YoWASP digest and verifies both byte forms', async () => {
    const original = new TextEncoder().encode('export const base = import.meta.url;');
    const expectedTransformed = new TextEncoder().encode('export const base = "https://algolens-verified.invalid/clang-wasi/bundle.js";');
    const asset = { bytes: original.byteLength, sha256: await computeSha256Hex(original), transformedSha256: await computeSha256Hex(expectedTransformed) };
    const first = await transformVerifiedYoWaspBundle(original, asset, 'https://algolens-verified.invalid/clang-wasi/');
    const second = await transformVerifiedYoWaspBundle(original, asset, 'https://algolens-verified.invalid/clang-wasi/');
    expect(first.originalSha256).toBe(asset.sha256);
    expect(first.replacementCount).toBe(1);
    expect(first.transformedSha256).toBe(second.transformedSha256);
    expect(new TextDecoder().decode(first.bytes)).toContain('https://algolens-verified.invalid/clang-wasi/bundle.js');
    await expect(transformVerifiedYoWaspBundle(original, { ...asset, sha256: '0'.repeat(64) }, 'https://algolens-verified.invalid/clang-wasi/'))
      .rejects.toThrow(/unverified/i);
    await expect(transformVerifiedYoWaspBundle(original, { ...asset, transformedSha256: '0'.repeat(64) }, 'https://algolens-verified.invalid/clang-wasi/'))
      .rejects.toThrow(/independently pinned/i);
    await expect(transformVerifiedYoWaspBundle(original, { bytes: asset.bytes, sha256: asset.sha256 }, 'https://algolens-verified.invalid/clang-wasi/'))
      .rejects.toThrow(/no independent/i);
  });

  it('allows only reviewed TeaVM function imports with provided built-ins', () => {
    const imports = [{ module: 'teavmConsole', name: 'putcharStdout', kind: 'function' }];
    expect(validateJavaModuleImportPolicy(imports, { teavmConsole: { putcharStdout: () => {} } })).toBe(true);
    expect(() => validateJavaModuleImportPolicy([{ module: 'host', name: 'fetch', kind: 'function' }])).toThrow(/not allowed/i);
    expect(() => validateJavaModuleImportPolicy([{ module: 'teavmConsole', name: 'attach', kind: 'function' }])).toThrow(/not allowed/i);
    expect(() => validateJavaModuleImportPolicy([{ module: 'teavmMath', name: 'random', kind: 'function' }])).toThrow(/not allowed/i);
    expect(() => validateJavaModuleImportPolicy([{ module: 'teavmConsole', name: 'memory', kind: 'memory' }])).toThrow(/not allowed/i);
    expect(() => validateJavaModuleImportPolicy(imports, { teavmConsole: {} })).toThrow(/did not provide/i);
  });

  it('checks C/C++ linear-memory maxima before module instantiation', () => {
    const uleb = (value) => {
      const out = [];
      do {
        const byte = value & 0x7f;
        value >>>= 7;
        out.push(value ? byte | 0x80 : byte);
      } while (value);
      return out;
    };
    const wasmModule = (flags, minPages, maxPages) => {
      const payload = [...uleb(1), ...uleb(flags), ...uleb(minPages), ...uleb(maxPages)];
      return new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 5, ...uleb(payload.length), ...payload]);
    };
    expect(validateWasiMemoryLimits(wasmModule(1, 1, 1024)).valid).toBe(true);
    expect(validateWasiMemoryLimits(wasmModule(1, 1, 1025)).reason).toMatch(/exceeds 67108864/i);
    expect(validateWasiMemoryLimits(wasmModule(0, 1, 0)).reason).toMatch(/no declared maximum/i);
    expect(validateWasiMemoryLimits(wasmModule(2, 1, 1024)).reason).toMatch(/Shared or memory64/i);
  });

  it('rejects imported memories and aggregate multi-memory maxima above the 64 MiB budget', async () => {
    const importedMemoryModule = new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0,
      2, 10, 1, 1, 109, 1, 120, 2, 1, 1, 0x80, 0x08,
    ]);
    const compiled = await WebAssembly.compile(importedMemoryModule);
    expect(validateWasiModuleImports(compiled).valid).toBe(false);

    const uleb = (value) => {
      const bytes = [];
      do {
        const byte = value & 0x7f;
        value >>>= 7;
        bytes.push(value ? byte | 0x80 : byte);
      } while (value);
      return bytes;
    };
    const memories = (count, maxPages) => {
      const memoryType = [...uleb(1), ...uleb(1), ...uleb(maxPages)];
      const payload = [...uleb(count), ...memoryType, ...memoryType];
      return new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 5, ...uleb(payload.length), ...payload]);
    };
    expect(validateWasiMemoryLimits(memories(2, 512)).valid).toBe(true);
    expect(validateWasiMemoryLimits(memories(2, 513)).reason).toMatch(/Aggregate.*67108864/i);
  });

  it('keeps unavailable runtimes blocked through direct, benchmark, and Test Case Manager entry points', async () => {
    const workerSpy = vi.fn();
    const controller = createExecutionController({
      cOptions: { createCompilerWorker: workerSpy, createExecutionWorker: workerSpy },
      cppOptions: { createCompilerWorker: workerSpy, createExecutionWorker: workerSpy },
      javaOptions: { createJavaWorker: workerSpy },
    });
    const snippets = {
      python: { entryFile: 'main.py', source: 'print(1)' },
      c: { entryFile: 'main.c', source: '#include <stdio.h>\nint main(void){puts("1");}' },
      cpp: { entryFile: 'main.cpp', source: '#include <iostream>\nint main(){std::cout << 1;}' },
      java: { entryFile: 'Main.java', source: 'public class Main { public static void main(String[] args) { System.out.println(1); } }' },
    };
    for (const [languageId, fixture] of Object.entries(snippets)) {
      const result = await controller.run({
        languageId,
        entryFile: fixture.entryFile,
        source: fixture.source,
      });
      expect(result.status, languageId).toBe('unavailable');
      if (languageId === 'c' || languageId === 'cpp') {
        expect(result.error, languageId).toMatch(/not installed/i);
      } else {
        expect(result.error, languageId).toMatch(/unavailable|disabled|not installed|Web Worker isolation/i);
      }
    }
    const benchmark = await runCrossLanguageBenchmark({
      controller,
      languages: Object.keys(snippets),
      algorithm: {
        buildDataset: () => ({ stdin: '', expected: '1', distribution: 'fixed', seed: 1 }),
        sources: Object.fromEntries(Object.entries(snippets).map(([languageId, fixture]) => [languageId, fixture.source])),
      },
      warmupRuns: 0,
      measuredRuns: 1,
    });
    expect(benchmark.results.map((result) => result.status)).toEqual(Array(4).fill('unavailable'));

    const submission = await controller.submit({
      languageId: 'python',
      entryFile: 'main.py',
      sourceFiles: [{ name: 'main.py', content: 'print(1)' }],
      testCases: [{ name: 'blocked check', rawInput: '', expectedOutput: '1' }],
    });
    expect(submission.allPassed).toBe(false);
    expect(submission.results[0].status).toBe('unavailable');
    expect(workerSpy).not.toHaveBeenCalled();
    controller.dispose();
  });
});
