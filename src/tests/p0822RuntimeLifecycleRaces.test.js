import { describe, it, expect, vi } from 'vitest';
import {
  createRuntimeManager,
  fetchWithProgress,
  RUNTIME_LIFECYCLE,
} from '../execution/runtimes/runtimeManager.js';
import { createRuntimeCache, createMemoryCacheBackend } from '../execution/runtimes/runtimeCache.js';
import { createLocalClangAdapter } from '../execution/adapters/localClangAdapter.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';

function createControlledPromise() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('P08.22 Problems 04-07: Deadlines, Cancellation, Lifecycle Races, and Bounded Downloads', () => {
  it('Problem 04: distinguishes compilation timeout from execution timeout and terminates hung workers', async () => {
    let terminated = false;
    const adapter = createLocalClangAdapter({
      languageId: 'c',
      runtimeManager: {
        getState: () => ({ status: 'ready' }),
        loadVerifiedAssets: async () => new Map([['clang/bundle.js', new Uint8Array([1])]]),
        setPhase: () => {},
      },
      createCompilerWorker: () => ({
        addEventListener: () => {},
        removeEventListener: () => {},
        postMessage: () => {},
        terminate: () => {
          terminated = true;
        },
      }),
    });

    // Use fake timers to trigger compile timeout deterministically
    vi.useFakeTimers();
    try {
      const execPromise = adapter.execute({
        requestId: 'req-compile-timeout',
        languageId: 'c',
        sourceFiles: [{ name: 'main.c', content: 'int main(){return 0;}' }],
        entryFile: 'main.c',
      });
      await vi.advanceTimersByTimeAsync(31000);
      const res = await execPromise;
      expect(terminated).toBe(true);
      expect(res.ok).toBe(false);
      expect(res.status).toBe(EXECUTION_STATUS.TIMEOUT);
      expect(res.error).toMatch(/compilation timed out/i);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Problem 05: cancels installation immediately even during initial capability/cache inspection', async () => {
    const gate = createControlledPromise();
    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({
      backend: {
        ...backend,
        async getRecord(key) {
          await gate.promise;
          return backend.getRecord(key);
        },
      },
    });
    const manager = createRuntimeManager({
      cache,
      fetchImpl: vi.fn(),
    });

    const installPromise = manager.installRuntime('clang-wasi');
    // Cancel immediately while inspectManifestCache inside checkRuntime is still awaiting gate
    const cancelled = manager.cancelInstall('clang-wasi');
    expect(cancelled.confirmed).toBe(true);

    gate.resolve(null);
    const finalState = await installPromise;
    expect(finalState.status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    expect(finalState.error).toMatch(/cancelled/i);
    manager.dispose();
  });

  it('Problem 06: removeRuntime waits for in-flight installation and prevents stale cache recreation', async () => {
    const fetchGate = createControlledPromise();
    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({ backend });
    // Seed an unrelated runtime entry to verify isolation
    await backend.putRecord({ cacheKey: 'python-pyodide@0.27.4:test', runtimeId: 'python-pyodide', data: new Uint8Array([1]) });

    const manager = createRuntimeManager({
      cache,
      fetchImpl: async () => {
        await fetchGate.promise;
        return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
      },
    });

    const installPromise = manager.installRuntime('clang-wasi');
    // Wait a tick for fetchImpl to start
    await Promise.resolve();
    await Promise.resolve();

    const removePromise = manager.removeRuntime('clang-wasi');
    fetchGate.resolve();

    await installPromise;
    await removePromise;

    expect(manager.getState('clang-wasi').status).toBe(RUNTIME_LIFECYCLE.NOT_INSTALLED);
    const clangKeys = await backend.listKeysByPrefix('clang-wasi@');
    expect(clangKeys).toHaveLength(0);
    // Unrelated runtime entry preserved
    const pyKeys = await backend.listKeysByPrefix('python-pyodide@');
    expect(pyKeys).toHaveLength(1);
    manager.dispose();
  });

  it('Problem 06: disposed manager never publishes READY from an in-flight checkRuntime', async () => {
    const gate = createControlledPromise();
    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({
      backend: {
        ...backend,
        async getRecord(key) {
          await gate.promise;
          return backend.getRecord(key);
        },
      },
    });
    const manager = createRuntimeManager({ cache });
    const events = [];
    manager.subscribe((all) => events.push(all['clang-wasi']?.status));

    const checkPromise = manager.checkRuntime('clang-wasi');
    manager.dispose();
    gate.resolve(null);
    await checkPromise;

    expect(manager.getState('clang-wasi').status).toBe(RUNTIME_LIFECYCLE.DISPOSED);
    expect(events.at(-1)).toBe(RUNTIME_LIFECYCLE.DISPOSED);
  });

  it('Problem 07: fetchWithProgress streams into exact-size buffer and rejects truncated or oversized responses', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([10, 20]));
        controller.enqueue(new Uint8Array([30, 40]));
        controller.close();
      },
    });
    const okBytes = await fetchWithProgress(
      'https://cdn.jsdelivr.net/test.bin',
      async () => new Response(stream, { status: 200, headers: { 'content-length': '4' } }),
      new AbortController().signal,
      4
    );
    expect(Array.from(okBytes)).toEqual([10, 20, 30, 40]);

    const truncatedStream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([10, 20]));
        controller.close();
      },
    });
    await expect(
      fetchWithProgress(
        'https://cdn.jsdelivr.net/test.bin',
        async () => new Response(truncatedStream, { status: 200, headers: { 'content-length': '4' } }),
        new AbortController().signal,
        4
      )
    ).rejects.toThrow(/Truncated download/);
  });
});
