import { describe, it, expect } from 'vitest';
import { validateWasiMemoryLimits, WASI_MAX_LINEAR_MEMORY_BYTES } from '../execution/sandbox/wasiHost.js';
import { createLocalClangAdapter } from '../execution/adapters/localClangAdapter.js';
import { EXECUTION_STATUS } from '../execution/executionContract.js';

function buildWasmWithImportMemory(minPages, maxPages) {
  // Magic + version + Type(0) + Import section (id=2, 1 memory import "env"."mem" flags=1 min max)
  const payload = [
    0x01, // 1 import
    0x03, 0x65, 0x6e, 0x76, // "env"
    0x03, 0x6d, 0x65, 0x6d, // "mem"
    0x02, // memory import
    0x01, // has max
    minPages,
    maxPages,
  ];
  return new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x02, payload.length, ...payload]);
}

describe('P08.22 C/C++ Compiler Memory & Worker Containment', () => {
  it('validates imported and defined WASM linear memory maxima', () => {
    const okWasm = buildWasmWithImportMemory(1, 16);
    const resOk = validateWasiMemoryLimits(okWasm, WASI_MAX_LINEAR_MEMORY_BYTES);
    expect(resOk.valid).toBe(true);
    expect(resOk.memories).toHaveLength(1);
    expect(resOk.memories[0].imported).toBe(true);

    const tooBig = buildWasmWithImportMemory(1, 1025); // > 64 MiB (1024 pages)
    // Note: 1025 in ULEB128 is [0x81, 0x08]
    const payload = [
      0x01, 0x03, 0x65, 0x6e, 0x76, 0x03, 0x6d, 0x65, 0x6d, 0x02, 0x01, 0x01, 0x81, 0x08,
    ];
    const bigWasm = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x02, payload.length, ...payload]);
    const resBig = validateWasiMemoryLimits(bigWasm, WASI_MAX_LINEAR_MEMORY_BYTES);
    expect(resBig.valid).toBe(false);
    expect(resBig.reason).toMatch(/exceeds/);
    expect(tooBig).toBeInstanceOf(Uint8Array);
  });

  it('terminates compilerWorker immediately after compilation completes', async () => {
    let compilerTerminated = 0;
    let execTerminated = 0;
    const adapter = createLocalClangAdapter({
      languageId: 'c',
      runtimeManager: {
        getState: () => ({ status: 'ready' }),
        loadVerifiedAssets: async () => new Map([['clang/bundle.js', new Uint8Array([1])]]),
        setPhase: () => {},
      },
      createCompilerWorker: () => ({
        listeners: new Map(),
        addEventListener(type, fn) { this.listeners.set(type, fn); },
        removeEventListener(type) { this.listeners.delete(type); },
        postMessage(msg) {
          queueMicrotask(() => {
            this.listeners.get('message')?.({
              data: {
                type: 'compile-result',
                requestId: msg.requestId,
                ok: true,
                wasmBytes: new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]),
                stderr: '',
                diagnostics: [],
                compileDurationMs: 5,
              },
            });
          });
        },
        terminate() { compilerTerminated++; },
      }),
      createExecutionWorker: () => ({
        listeners: new Map(),
        addEventListener(type, fn) { this.listeners.set(type, fn); },
        removeEventListener(type) { this.listeners.delete(type); },
        postMessage(msg) {
          queueMicrotask(() => {
            this.listeners.get('message')?.({
              data: {
                type: 'execute-result',
                requestId: msg.requestId,
                ok: true,
                stdout: 'ok\n',
                stderr: '',
                exitCode: 0,
                executionDurationMs: 2,
              },
            });
          });
        },
        terminate() { execTerminated++; },
      }),
    });

    const res = await adapter.execute({
      requestId: 'req-c-1',
      languageId: 'c',
      sourceFiles: [{ name: 'main.c', content: 'int main(){return 0;}' }],
      entryFile: 'main.c',
    });

    expect(res.ok).toBe(true);
    expect(res.status).toBe(EXECUTION_STATUS.COMPLETED);
    expect(compilerTerminated).toBeGreaterThanOrEqual(1);
    expect(execTerminated).toBeGreaterThanOrEqual(1);
  });
});
