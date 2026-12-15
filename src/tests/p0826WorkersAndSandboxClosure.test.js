import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import {
  WASI_ERRNO,
  validateWasiMemoryLimits,
  createRestrictedWasiHost,
} from '../execution/sandbox/wasiHost.js';
import {
  RUNTIME_LIFECYCLE,
  createRuntimeManager,
  fetchWithProgress,
  getApprovedAssetOrigins,
  validateAssetDestination,
} from '../execution/runtimes/runtimeManager.js';
import { transformVerifiedTeaVMRuntime, createJavaSandboxWorker } from '../execution/runtimes/javaSandboxHost.js';
import { computeSha256Hex } from '../execution/runtimes/runtimeIntegrity.js';
import { createPythonSandboxClient, PYTHON_RUNTIME_STATUS, buildSandboxSrcdoc } from '../codestudio/pythonSandboxClient.js';

function createMemoryBackedWasm({
  minPages = 1,
  maxPages = 2,
  includeMax = true,
  flagsExtra = 0,
  importedMemory = false,
  withStart = false,
} = {}) {
  const bytes = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  if (withStart) {
    // Type 1: () -> ()
    bytes.push(0x01, 0x04, 0x01, 0x60, 0x00, 0x00);
  }
  if (importedMemory) {
    // Import section: 1 import: mod="env", name="mem", kind=mem(2), limits
    const flags = (includeMax ? 0x01 : 0x00) | flagsExtra;
    const imp = [0x01, 0x03, 0x65, 0x6e, 0x76, 0x03, 0x6d, 0x65, 0x6d, 0x02, flags, minPages];
    if (includeMax) imp.push(maxPages);
    bytes.push(0x02, imp.length, ...imp);
  }
  if (withStart) {
    // Function section: 1 func of type 0
    bytes.push(0x03, 0x02, 0x01, 0x00);
  }
  if (!importedMemory) {
    const flags = (includeMax ? 0x01 : 0x00) | flagsExtra;
    const memSec = [0x01, flags, minPages];
    if (includeMax) memSec.push(maxPages);
    bytes.push(0x05, memSec.length, ...memSec);
  }
  if (withStart) {
    // Export section: _start (func 0) & memory (mem 0)
    const exp = [
      0x02,
      0x06, 0x5f, 0x73, 0x74, 0x61, 0x72, 0x74, 0x00, 0x00,
      0x06, 0x6d, 0x65, 0x6d, 0x6f, 0x72, 0x79, 0x02, 0x00,
    ];
    bytes.push(0x07, exp.length, ...exp);
    // Code section: 1 empty body
    bytes.push(0x0a, 0x04, 0x01, 0x02, 0x00, 0x0b);
  }
  return new Uint8Array(bytes);
}

function createJavaTestWasmBytes() {
  // Minimal valid WASM module importing:
  // - env.memory (memory 1..2 pages)
  // - teavmConsole.readStdin () -> i32
  // - teavmConsole.putcharStdout (i32) -> ()
  // - teavmConsole.putcharStderr (i32) -> ()
  const str = (s) => [s.length, ...Array.from(s, (c) => c.charCodeAt(0))];
  const bytes = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  // Type section: type0 ()->i32, type1 (i32)->()
  bytes.push(0x01, 0x09, 0x02, 0x60, 0x00, 0x01, 0x7f, 0x60, 0x01, 0x7f, 0x00);
  // Import section
  const imports = [
    0x04,
    ...str('env'), ...str('memory'), 0x02, 0x01, 0x01, 0x02,
    ...str('teavmConsole'), ...str('readStdin'), 0x00, 0x00,
    ...str('teavmConsole'), ...str('putcharStdout'), 0x00, 0x01,
    ...str('teavmConsole'), ...str('putcharStderr'), 0x00, 0x01,
  ];
  bytes.push(0x02, imports.length, ...imports);
  return new Uint8Array(bytes);
}

function encodeDataJs(jsSource) {
  return `data:text/javascript;base64,${Buffer.from(jsSource, 'utf8').toString('base64')}`;
}

vi.mock('../execution/runtimes/yowaspBundleTransform.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    transformVerifiedYoWaspBundle: vi.fn(async (bytes) => {
      const marker = new TextDecoder().decode(bytes);
      if (marker === 'USE_SYNTHETIC_CLANG') {
        const syntheticModule = `
          export const commands = {
            async clang(args, vfs, io) {
              return globalThis.__clangTestHook('clang', args, vfs, io);
            },
            async 'clang++'(args, vfs, io) {
              return globalThis.__clangTestHook('clang++', args, vfs, io);
            }
          };
        `;
        return { bytes: new TextEncoder().encode(syntheticModule) };
      }
      return real.transformVerifiedYoWaspBundle(bytes);
    }),
  };
});

describe('Batch 11: Workers, RuntimeManager, WASI Host, and Java Sandbox Host closure', () => {
  const origCreateObjectUrl = URL.createObjectURL;
  const origRevokeObjectUrl = URL.revokeObjectURL;
  const origPostMessage = self.postMessage;
  const origOnMessage = self.onmessage;
  const origFetch = self.fetch;
  const origXhr = self.XMLHttpRequest;
  const origWs = self.WebSocket;
  const origWasmMemory = WebAssembly.Memory;
  const origWasmInstantiate = WebAssembly.instantiate;
  const origWasmInstantiateStreaming = WebAssembly.instantiateStreaming;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => {
      return globalThis.__nextBlobUrl || 'data:text/javascript,export default {};';
    });
    URL.revokeObjectURL = vi.fn();
  });

  afterAll(() => {
    URL.createObjectURL = origCreateObjectUrl;
    URL.revokeObjectURL = origRevokeObjectUrl;
    self.postMessage = origPostMessage;
    self.onmessage = origOnMessage;
    self.fetch = origFetch;
    self.XMLHttpRequest = origXhr;
    self.WebSocket = origWs;
    WebAssembly.Memory = origWasmMemory;
    WebAssembly.instantiate = origWasmInstantiate;
    WebAssembly.instantiateStreaming = origWasmInstantiateStreaming;
    delete globalThis.__clangTestHook;
    delete globalThis.__javaTestHook;
    delete globalThis.__nextBlobUrl;
  });

  it('wasiHost: validates memory limits errors, all syscalls, output truncation, and exit paths', () => {
    expect(validateWasiMemoryLimits(new Uint8Array([1, 2, 3])).valid).toBe(false);
    expect(validateWasiMemoryLimits(createMemoryBackedWasm({ includeMax: false })).reason).toMatch(/no declared maximum/);
    expect(validateWasiMemoryLimits(createMemoryBackedWasm({ flagsExtra: 0x02 })).reason).toMatch(/Shared or memory64/);
    expect(validateWasiMemoryLimits(createMemoryBackedWasm({ minPages: 5, maxPages: 2 })).reason).toMatch(/minimum exceeds/);
    expect(validateWasiMemoryLimits(createMemoryBackedWasm({ importedMemory: true, minPages: 1, maxPages: 2 })).valid).toBe(true);
    // Truncated LEB / name inside custom section or malformed section
    const truncated = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x02, 0x80]);
    expect(validateWasiMemoryLimits(truncated).reason).toMatch(/Truncated/);
    // Aggregate > 64 MiB (minPages=1, maxPages=2000 -> ULEB >128 -> check single page oversize via custom limit)
    expect(validateWasiMemoryLimits(createMemoryBackedWasm({ minPages: 1, maxPages: 4 }), 64 * 1024).reason).toMatch(/exceeds/);

    const hostNoMem = createRestrictedWasiHost({ stdin: 'abc', maxOutputChars: 5 });
    expect(hostNoMem.getMemoryBytes()).toBeNull();
    expect(() => hostNoMem.wasiImport.environ_sizes_get(0, 4)).toThrow(/not bound/);
    expect(() => hostNoMem.wasiImport.random_get(0, 4)).toThrow(/not bound/);
    expect(() => hostNoMem.start({ exports: {} })).toThrow(/does not export linear memory/);
    expect(() => hostNoMem.start({ exports: { memory: new WebAssembly.Memory({ initial: 1 }) } })).toThrow(/does not export _start/);

    // Full syscall exercise bound via a synthetic _start
    const mem = new WebAssembly.Memory({ initial: 1, maximum: 1 });
    const host = createRestrictedWasiHost({ stdin: 'hi', args: ['p.wasm', '--flag'], maxOutputChars: 4 });
    let capturedResult = null;
    capturedResult = host.start({
      exports: {
        memory: mem,
        _start() {
          const dv = new DataView(mem.buffer);
          const u8 = new Uint8Array(mem.buffer);
          expect(host.wasiImport.args_sizes_get(0, 4)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.args_get(8, 32)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.environ_sizes_get(0, 4)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.environ_get(0, 0)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.clock_res_get(0, 64)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.clock_res_get(1, 64)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.clock_res_get(99, 64)).toBe(WASI_ERRNO.EINVAL);
          expect(host.wasiImport.clock_time_get(0, 0n, 72)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.clock_time_get(1, 0n, 72)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.clock_time_get(99, 0n, 72)).toBe(WASI_ERRNO.EINVAL);
          expect(host.wasiImport.fd_close(1)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.fd_close(9)).toBe(WASI_ERRNO.EBADF);
          expect(host.wasiImport.fd_fdstat_get(1, 80)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.fd_fdstat_get(9, 80)).toBe(WASI_ERRNO.EBADF);
          expect(host.wasiImport.fd_prestat_get(3, 0)).toBe(WASI_ERRNO.EBADF);
          expect(host.wasiImport.fd_prestat_dir_name(3, 0, 0)).toBe(WASI_ERRNO.EBADF);
          expect(host.wasiImport.fd_seek(0, 0n, 0, 0)).toBe(WASI_ERRNO.ESPIPE);
          expect(host.wasiImport.sched_yield()).toBe(WASI_ERRNO.SUCCESS);

          // fd_read invalid fd + zero-len iov + valid iov + EOF iov
          expect(host.wasiImport.fd_read(1, 0, 0, 0)).toBe(WASI_ERRNO.EBADF);
          dv.setUint32(128, 256, true);
          dv.setUint32(132, 0, true);
          dv.setUint32(136, 256, true);
          dv.setUint32(140, 10, true);
          dv.setUint32(144, 270, true);
          dv.setUint32(148, 5, true);
          expect(host.wasiImport.fd_read(0, 128, 3, 160)).toBe(WASI_ERRNO.SUCCESS);
          expect(dv.getUint32(160, true)).toBe(2);

          // fd_write invalid fd + stdout + stderr overflow truncation (limit=4)
          expect(host.wasiImport.fd_write(0, 0, 0, 0)).toBe(WASI_ERRNO.EBADF);
          u8.set(new TextEncoder().encode('123456'), 300);
          dv.setUint32(170, 300, true);
          dv.setUint32(174, 6, true);
          expect(host.wasiImport.fd_write(1, 170, 1, 180)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.fd_write(1, 170, 1, 180)).toBe(WASI_ERRNO.SUCCESS); // already truncated
          expect(host.wasiImport.fd_write(2, 170, 1, 180)).toBe(WASI_ERRNO.SUCCESS);
          expect(host.wasiImport.fd_write(2, 170, 1, 180)).toBe(WASI_ERRNO.SUCCESS); // already truncated

          // random_get both with & without crypto.getRandomValues
          expect(host.wasiImport.random_get(400, 4)).toBe(WASI_ERRNO.SUCCESS);
          const origGetRandom = globalThis.crypto.getRandomValues;
          vi.stubGlobal('crypto', {});
          expect(host.wasiImport.random_get(404, 4)).toBe(WASI_ERRNO.SUCCESS);
          vi.unstubAllGlobals();
          if (origGetRandom) {
            expect(host.getMemoryBytes()).toBe(65536);
          }

          host.wasiImport.proc_exit(42);
        },
      },
    });
    expect(capturedResult.exitCode).toBe(42);
    expect(capturedResult.stdout).toContain('1234');
    expect(capturedResult.stdout).toContain('[Output truncated');
    expect(capturedResult.stderr).toContain('[Stderr truncated');

    // Non-WasiExitError rethrows
    const errHost = createRestrictedWasiHost();
    expect(() => errHost.start({
      exports: {
        memory: mem,
        _start() { throw new Error('boom-wasm'); },
      },
    })).toThrow('boom-wasm');
  });

  it('clangCompiler.worker: handles validation, memory guards, fetch lockdown, C/C++ compile, and limits', async () => {
    const messages = [];
    self.postMessage = (msg) => messages.push(msg);

    await import('../execution/workers/clangCompiler.worker.js');

    // Ignored messages
    await self.onmessage({ data: null });
    await self.onmessage({ data: { type: 'other', requestId: 'r1' } });
    expect(messages).toHaveLength(0);

    // Invalid request params / filenames / sizes
    await self.onmessage({ data: { type: 'compile', requestId: 'bad1', languageId: 'rust', source: '', entryFile: 'main.c', sourceFiles: [] } });
    expect(messages.at(-1).stderr).toMatch(/Invalid compiler worker request/);

    await self.onmessage({ data: { type: 'compile', requestId: 'bad2', languageId: 'c', source: '', entryFile: 'main.c', sourceFiles: [null] } });
    expect(messages.at(-1).stderr).toMatch(/Invalid source file/);

    await self.onmessage({ data: { type: 'compile', requestId: 'bad3', languageId: 'c', source: '', entryFile: 'main.c', sourceFiles: [{ name: '../evil.c', content: '' }] } });
    expect(messages.at(-1).stderr).toMatch(/Invalid source filename/);

    await self.onmessage({ data: { type: 'compile', requestId: 'bad4', languageId: 'c', source: '', entryFile: 'main.c', sourceFiles: [{ name: 'main.c', content: 'a'.repeat(16001) }] } });
    expect(messages.at(-1).stderr).toMatch(/exceeds the size limit/);

    await self.onmessage({
      data: {
        type: 'compile',
        requestId: 'bad5',
        languageId: 'c',
        source: '',
        entryFile: 'main.c',
        sourceFiles: Array.from({ length: 5 }, (_, i) => ({ name: `f${i}.c`, content: 'x'.repeat(13000) })),
      },
    });
    expect(messages.at(-1).stderr).toMatch(/64000 byte/);

    // Missing bundle.js before initialization
    await self.onmessage({
      data: { type: 'compile', requestId: 'nobundle', languageId: 'c', source: 'int main(){}', entryFile: 'main.c', sourceFiles: [{ name: 'main.c', content: 'int main(){}' }], assets: {} },
    });
    expect(messages.at(-1).ok).toBe(false);
    expect(messages.at(-1).stderr).toMatch(/Missing verified Clang bundle.js/);

    // Initialize synthetic clang module
    const syntheticClangJs = `
      export const commands = {
        clang: (args, vfs, io) => globalThis.__clangTestHook('clang', args, vfs, io),
        'clang++': (args, vfs, io) => globalThis.__clangTestHook('clang++', args, vfs, io),
      };
    `;
    globalThis.__nextBlobUrl = encodeDataJs(syntheticClangJs);

    globalThis.__clangTestHook = async (cmdName, args, vfs, io) => {
      expect(cmdName).toBe('clang');
      expect(vfs['main.c']).toBeDefined();
      expect(vfs['defs.h']).toBeDefined();
      io.stderr(new TextEncoder().encode('main.c:3:5: warning: unused var\nmain.c:4:1: note: declared here\n'));
      return { 'program.wasm': new Uint8Array([0x00, 0x61, 0x73, 0x6d]) };
    };

    await self.onmessage({
      data: {
        type: 'compile',
        requestId: 'c_ok',
        languageId: 'c',
        source: 'int main(){return 0;}',
        entryFile: 'main.c',
        sourceFiles: [
          { name: 'main.c', content: 'int main(){return 0;}' },
          { name: 'defs.h', content: '#define X 1' },
        ],
        assets: {
          'clang/bundle.js': new TextEncoder().encode('USE_SYNTHETIC_CLANG'),
          'clang/llvm.core.wasm': new Uint8Array([1, 2, 3]),
          'clang/llvm.core.tar': new Uint8Array([4, 5, 6]),
        },
      },
    });
    const cOk = messages.at(-1);
    expect(cOk.ok).toBe(true);
    expect(cOk.wasmBytes).toBeInstanceOf(Uint8Array);
    expect(cOk.diagnostics.map((d) => d.severity)).toEqual(['warning', 'info']);

    // Test installFetchLockdown & installCompilerMemoryGuard installed by ensureClangInitialized
    const wasmResp = await self.fetch('https://algolens-verified.invalid/clang-wasi/llvm.core.wasm?v=1');
    expect(wasmResp.headers.get('Content-Type')).toBe('application/wasm');
    const jsResp = await self.fetch(new URL('https://algolens-verified.invalid/clang-wasi/bundle.js'));
    expect(jsResp.headers.get('Content-Type')).toBe('application/javascript');
    const tarResp = await self.fetch({ url: 'https://algolens-verified.invalid/clang-wasi/llvm.core.tar' });
    expect(tarResp.headers.get('Content-Type')).toBe('application/octet-stream');
    await expect(self.fetch('https://evil.example/payload')).rejects.toThrow(/Blocked unverified/);
    expect(() => new self.XMLHttpRequest()).toThrow(/XMLHttpRequest is disabled/);
    expect(() => new self.WebSocket('ws://localhost')).toThrow(/WebSocket is disabled/);

    expect(() => new WebAssembly.Memory({ initial: 1, maximum: 2 })).not.toThrow();
    expect(() => new WebAssembly.Memory({ initial: 20000 })).toThrow(/containment cap/);
    await expect(WebAssembly.instantiate(new Uint8Array([1, 2, 3]), {})).rejects.toThrow(/validation failed/);
    if (typeof WebAssembly.instantiateStreaming === 'function') {
      await expect(
        WebAssembly.instantiateStreaming(Promise.resolve(new Response(new Uint8Array([1, 2, 3]))), {})
      ).rejects.toThrow(/validation failed/);
    }

    // C++ compile with missing output, empty sourceFiles fallback, >100 diagnostics cap
    globalThis.__clangTestHook = async (cmdName, args, vfs, io) => {
      expect(cmdName).toBe('clang++');
      expect(vfs['app.cpp']).toBe('int main(){}');
      const manyDiags = Array.from({ length: 110 }, (_, i) => `app.cpp:${i + 1}:2: error: err ${i}`).join('\n');
      io.stderr(new TextEncoder().encode(manyDiags));
      return {};
    };
    await self.onmessage({
      data: {
        type: 'compile',
        requestId: 'cpp_noout',
        languageId: 'cpp',
        source: 'int main(){}',
        entryFile: 'app.cpp',
        sourceFiles: [],
        assets: {},
      },
    });
    const cppFail = messages.at(-1);
    expect(cppFail.ok).toBe(false);
    expect(cppFail.diagnostics).toHaveLength(100);

    // Output > 16 MiB rejection
    globalThis.__clangTestHook = async () => ({
      'program.wasm': new Uint8Array(16 * 1024 * 1024 + 1),
    });
    await self.onmessage({
      data: { type: 'compile', requestId: 'cpp_big', languageId: 'cpp', source: 'int main(){}', entryFile: 'app.cpp', sourceFiles: [] },
    });
    expect(messages.at(-1).ok).toBe(false);
    expect(messages.at(-1).stderr).toMatch(/16 MiB/);
  });

  it('javaRuntime.worker: validates request, policy, TeaVM load/compile/codegen/WasmGC run, output truncation, timeout', async () => {
    const messages = [];
    self.postMessage = (msg) => messages.push(msg);

    await import('../execution/workers/javaRuntime.worker.js');

    await self.onmessage({ data: null });
    await self.onmessage({ data: { type: 'compile', requestId: 'x' } });
    expect(messages).toHaveLength(0);

    // Request bounds checks
    await self.onmessage({ data: { type: 'run', requestId: 'j_bad1', maxOutputChars: 0 } });
    expect(messages.at(-1).error).toMatch(/Invalid or oversized/);

    await self.onmessage({
      data: { type: 'run', requestId: 'j_bad2', sourceFiles: [{ name: '../Bad.java', content: '' }] },
    });
    expect(messages.at(-1).error).toMatch(/Invalid Java source file/);

    await self.onmessage({
      data: {
        type: 'run',
        requestId: 'j_bad3',
        source: '',
        sourceFiles: Array.from({ length: 5 }, (_, i) => ({ name: `C${i}.java`, content: 'x'.repeat(13000) })),
      },
    });
    expect(messages.at(-1).error).toMatch(/64000 byte/);

    // Policy check (org.teavm.jso disallowed)
    await self.onmessage({
      data: { type: 'run', requestId: 'j_policy', source: 'import org.teavm.jso.JSBody;\nclass Main {}' },
    });
    expect(messages.at(-1).error).toMatch(/Disallowed TeaVM JS interop/);

    // Missing runtime js asset before initialization
    await self.onmessage({
      data: { type: 'run', requestId: 'j_nojs', source: 'class Main {}', assets: {} },
    });
    expect(messages.at(-1).error).toMatch(/Missing verified compiler\.wasm-runtime\.js/);

    // Missing compiler.wasm after runtime js loaded
    const syntheticTeaVMJs = `
      export function load(wasmOrBytes, opts) {
        return globalThis.__javaTestHook.load(wasmOrBytes, opts);
      }
    `;
    globalThis.__nextBlobUrl = encodeDataJs(syntheticTeaVMJs);
    await self.onmessage({
      data: {
        type: 'run',
        requestId: 'j_nowasm',
        source: 'class Main {}',
        assets: { 'java/compiler.wasm-runtime.js': new TextEncoder().encode(syntheticTeaVMJs) },
      },
    });
    expect(messages.at(-1).error).toMatch(/Missing verified Java compiler\/classlib/);

    // Also test Java worker fetch lockdown installed during ensureJavaCompiler
    await self.onmessage({
      data: {
        type: 'run',
        requestId: 'j_compile_fail',
        source: 'class Main {}',
        assets: {
          'java/compiler.wasm-runtime.js': new TextEncoder().encode(syntheticTeaVMJs),
          'java/compiler.wasm': new Uint8Array([1]),
          'java/compile-classlib-teavm.bin': new Uint8Array([2]),
          'java/runtime-classlib-teavm.bin': new Uint8Array([3]),
        },
      },
    }).catch(() => {}); // __javaTestHook not yet set, let's set __javaTestHook properly before calling!

    let diagCb = null;
    const validJavaWasm = createJavaTestWasmBytes();
    const fakeCompiler = {
      setSdk: vi.fn(),
      setTeaVMClasslib: vi.fn(),
      onDiagnostic: vi.fn((cb) => { diagCb = cb; }),
      clearSourceFiles: vi.fn(),
      addSourceFile: vi.fn(),
      compile: vi.fn(() => {
        diagCb?.({ severity: 'warning', fileName: 'Main.java', lineNumber: 2, message: 'warn' });
        diagCb?.({ get severity() { throw new Error('bad'); }, fileName: 'Main.java', lineNumber: 3, message: 'err1' });
        for (let i = 0; i < 105; i += 1) {
          diagCb?.({ severity: 'error', fileName: 'Main.java', lineNumber: i + 4, message: `e${i}` });
        }
        return false;
      }),
      generateWebAssembly: vi.fn(() => false),
      getWebAssemblyOutputFile: vi.fn(() => validJavaWasm),
    };

    globalThis.__javaTestHook = {
      load: async (wasmOrBytes, opts) => {
        if (!opts || opts.noAutoImports !== true) {
          return { exports: { createCompiler: () => fakeCompiler } };
        }
        return globalThis.__javaTestHook.runProgram(wasmOrBytes, opts);
      },
      runProgram: null,
    };

    const fullAssets = {
      'java/compiler.wasm-runtime.js': new TextEncoder().encode(syntheticTeaVMJs),
      'java/compiler.wasm': new Uint8Array([1]),
      'java/compile-classlib-teavm.bin': new Uint8Array([2]),
      'java/runtime-classlib-teavm.bin': new Uint8Array([3]),
    };

    // 1. compile() returns false
    await self.onmessage({
      data: {
        type: 'run',
        requestId: 'j_c_fail',
        source: 'class Main {}',
        sourceFiles: [{ name: 'Helper.java', content: 'class Helper {}' }, { name: 'notes.txt', content: 'ignore' }],
        assets: fullAssets,
      },
    });
    expect(messages.at(-1).stage).toBe('compile');
    expect(messages.at(-1).diagnostics).toHaveLength(100);

    // Test Java worker fetch lockdown & XHR/WS
    expect((await self.fetch('https://algolens-verified.invalid/java-teavm/compiler.wasm')).headers.get('Content-Type')).toBe('application/wasm');
    expect((await self.fetch(new URL('https://algolens-verified.invalid/java-teavm/compiler.wasm-runtime.js'))).headers.get('Content-Type')).toBe('application/javascript');
    expect((await self.fetch({ url: 'runtime-classlib-teavm.bin' })).headers.get('Content-Type')).toBe('application/octet-stream');
    await expect(self.fetch('https://evil.example/a.wasm')).rejects.toThrow(/Blocked unverified/);
    expect(() => new self.XMLHttpRequest()).toThrow(/XMLHttpRequest is disabled/);
    expect(() => new self.WebSocket('ws://x')).toThrow(/WebSocket is disabled/);

    // 2. generateWebAssembly() returns false
    fakeCompiler.compile = vi.fn(() => true);
    fakeCompiler.generateWebAssembly = vi.fn(() => false);
    await self.onmessage({ data: { type: 'run', requestId: 'j_gen_fail', source: 'class Main {}' } });
    expect(messages.at(-1).stage).toBe('compile');
    expect(messages.at(-1).error).toMatch(/WebAssembly generation failed/);

    // 3. missing app.wasm
    fakeCompiler.generateWebAssembly = vi.fn(() => true);
    fakeCompiler.getWebAssemblyOutputFile = vi.fn(() => null);
    await self.onmessage({ data: { type: 'run', requestId: 'j_nowasm_out', source: 'class Main {}' } });
    expect(messages.at(-1).error).toMatch(/no WebAssembly output/);

    // 4. Full successful run with I/O truncation, JSO stripping, async step, missing main, and timeout
    fakeCompiler.getWebAssemblyOutputFile = vi.fn(() => validJavaWasm);
    let stoppedFlag = false;
    globalThis.__javaTestHook.runProgram = async (_wasm, opts) => {
      const importsObj = {
        env: { memory: new WebAssembly.Memory({ initial: 1, maximum: 2 }) },
        teavmConsole: {
          readStdin: () => -1,
          putcharStdout: () => {},
          putcharStderr: () => {},
        },
        teavmJso: { global: globalThis, apply: () => {}, setProperty: () => {}, setPropertyPure: () => {} },
      };
      opts.installImports(importsObj);
      expect(importsObj.teavmJso.global).toBeUndefined();
      expect(importsObj.teavmJso.createFunction1('str', 'return str;')('ok')).toBe('ok');
      expect(() => importsObj.teavmJso.createFunction1('x', 'alert(1)')).toThrow();
      return {
        instance: { exports: { teavm_stopped: () => stoppedFlag } },
        exports: {
          main(_args, cb) {
            const c1 = importsObj.teavmConsole.readStdin();
            const c2 = importsObj.teavmConsole.readStdin();
            const eof = importsObj.teavmConsole.readStdin();
            expect([c1, c2, eof]).toEqual([65, 66, -1]);
            for (const ch of 'HelloWorld') {
              importsObj.teavmConsole.putcharStdout(ch.charCodeAt(0));
            }
            for (const ch of 'WarnErr') {
              importsObj.teavmConsole.putcharStderr(ch.charCodeAt(0));
            }
            setTimeout(() => {
              stoppedFlag = true;
              cb();
            }, 0);
          },
        },
      };
    };

    await self.onmessage({
      data: {
        type: 'run',
        requestId: 'j_run_ok',
        source: 'class Main {}',
        stdin: 'AB',
        maxOutputChars: 5,
        execTimeoutMs: 500,
      },
    });
    const jOk = messages.at(-1);
    expect(jOk.ok).toBe(true);
    expect(jOk.stdout).toBe('Hello'); // truncated to maxOutputChars=5
    expect(jOk.stderr).toBe('WarnE');

    // Missing main()
    globalThis.__javaTestHook.runProgram = async () => ({ exports: {} });
    await self.onmessage({ data: { type: 'run', requestId: 'j_nomain', source: 'class Main {}' } });
    expect(messages.at(-1).error).toMatch(/Entry point main/);

    // Timeout
    globalThis.__javaTestHook.runProgram = async () => ({
      instance: { exports: { teavm_stopped: () => false } },
      exports: { main: () => {} },
    });
    await self.onmessage({ data: { type: 'run', requestId: 'j_timeout', source: 'class Main {}', execTimeoutMs: 5 } });
    expect(messages.at(-1).ok).toBe(false);
    expect(messages.at(-1).error).toMatch(/timed out/);
  });

  it('runtimeManager & javaSandboxHost: covers asset validation, streaming, install/cancel/remove/dispose, and TeaVM transform checks', async () => {
    // validateAssetDestination & getApprovedAssetOrigins
    const origins = getApprovedAssetOrigins({ cdnBase: 'https://cdn.example.com/a/' }, 'https://mirror.example.com/rt');
    expect(() => validateAssetDestination('https://evil.example.com/x.wasm', origins)).toThrow(/not approved/);
    const httpOrigins = getApprovedAssetOrigins({ cdnBase: 'http://cdn.example.com/a/' });
    expect(() => validateAssetDestination('http://cdn.example.com/x.wasm', httpOrigins)).toThrow(/must use HTTPS/);

    // fetchWithProgress: aborted, non-ok, redirected, non-stream body & size guard, chunk overflow, truncation
    const ac = new AbortController();
    ac.abort();
    await expect(fetchWithProgress('https://cdn.example.com/a', vi.fn(), ac.signal, 100)).rejects.toThrow(/cancelled/);
    await expect(fetchWithProgress('https://cdn.example.com/a', async () => ({ ok: false, status: 502 }), undefined, 100)).rejects.toThrow(/502/);
    await expect(fetchWithProgress('https://cdn.example.com/a', async () => ({ ok: true, redirected: true }), undefined, 100)).rejects.toThrow(/redirect rejected/);

    // ArrayBuffer fallback without ReadableStream body
    const smallBuf = new Uint8Array([1, 2, 3, 4]);
    const got = await fetchWithProgress('https://cdn.example.com/a', async () => ({
      ok: true,
      arrayBuffer: async () => smallBuf.buffer,
    }), undefined, 10);
    expect(Array.from(got)).toEqual([1, 2, 3, 4]);
    await expect(fetchWithProgress('https://cdn.example.com/a', async () => ({
      ok: true,
      arrayBuffer: async () => smallBuf.buffer,
    }), undefined, 2)).rejects.toThrow(/exceeds/);

    // Stream with unknown total forcing buffer growth, plus chunk overflow & truncation
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
        controller.enqueue(new Uint8Array([4, 5, 6]));
        controller.close();
      },
    });
    const grown = await fetchWithProgress('https://cdn.example.com/a', async () => ({
      ok: true,
      headers: { get: () => '2' }, // deliberately smaller initial buffer to exercise growth ->Wait: contentLength=2 & received=6 -> succeeds? Yes, total=2<=received=6
      body: stream,
    }), undefined, 10);
    expect(grown.byteLength).toBe(6);

    const truncatedStream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.close();
      },
    });
    await expect(fetchWithProgress('https://cdn.example.com/a', async () => ({
      ok: true,
      headers: { get: () => '10' },
      body: truncatedStream,
    }), undefined, 10)).rejects.toThrow(/Truncated download/);

    // RuntimeManager full lifecycle: pyodide lazy initialize, clang-wasi cache hit + failed checksum + remove + dispose
    const mockCache = {
      inspectManifestCache: vi.fn(async (m) => ({
        installed: false,
        cachedBytes: 0,
        corruptedAssets: [{ key: `${m.id}/bad` }],
      })),
      readVerifiedAsset: vi.fn(async () => ({ hit: false, corrupted: true, reason: 'hash mismatch' })),
      writeVerifiedAsset: vi.fn(async () => {}),
      clearRuntime: vi.fn(async () => ({ removedCount: 2 })),
    };

    const rm = createRuntimeManager({
      cache: mockCache,
      fetchImpl: async () => ({
        ok: true,
        headers: { get: () => '4' },
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      }),
      featureOverrides: {
        webAssembly: true,
        webWorker: true,
        indexedDB: true,
        webCrypto: true,
        sandboxedIframe: true,
        wasmGC: true,
      },
    });

    expect(rm.getStateForLanguage('python').runtimeId).toBe('python-pyodide');
    expect(rm.getStateForLanguage('unknown-lang')).toBeNull();
    const unsubNoop = rm.subscribe('not-fn');
    unsubNoop();
    const unsubThrow = rm.subscribe(() => { throw new Error('listener-err'); });

    // Pyodide download + integrity failure
    await expect(rm.installRuntime('python-pyodide')).rejects.toThrow(/Integrity check failed for pyodide/);

    // JavaSandboxHost worker lifecycle (dev/localhost enabled in test environment)
    const jMessages = [];
    const jErrors = [];
    let jIframe = null;
    const origAppendJ = document.body.appendChild.bind(document.body);
    const appendJSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((el) => {
      const res = origAppendJ(el);
      if (el?.getAttribute?.('data-testid') === 'java-sandbox-iframe') {
        jIframe = el;
        Object.defineProperty(el, 'contentWindow', {
          configurable: true,
          value: { postMessage: vi.fn() },
        });
      }
      return res;
    });
    const jWorker = createJavaSandboxWorker();
    const onMsg = (ev) => jMessages.push(ev.data);
    const onErr = (ev) => jErrors.push(ev.message);
    jWorker.addEventListener('message', onMsg);
    jWorker.addEventListener('error', onErr);
    jWorker.postMessage({ type: 'run', requestId: 'pre-boot' });
    const chMatch = jIframe.srcdoc.match(/CHANNEL_ID = "([^"]+)"/);
    const jChannelId = chMatch[1];
    window.dispatchEvent(new MessageEvent('message', {
      source: jIframe.contentWindow,
      data: { __algolensJava: true, channelId: jChannelId, type: 'iframe-booted' },
    }));
    expect(jIframe.contentWindow.postMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'run', requestId: 'pre-boot' }), '*');
    jWorker.postMessage({ type: 'run', requestId: 'post-boot' });
    window.dispatchEvent(new MessageEvent('message', {
      source: jIframe.contentWindow,
      data: { __algolensJava: true, channelId: jChannelId, type: 'java-result', ok: true },
    }));
    window.dispatchEvent(new MessageEvent('message', {
      source: jIframe.contentWindow,
      data: { __algolensJava: true, channelId: jChannelId, type: 'java-error', error: 'crash' },
    }));
    expect(jMessages).toHaveLength(1);
    expect(jErrors).toEqual(['crash']);
    jWorker.removeEventListener('message', onMsg);
    jWorker.terminate();
    jWorker.terminate(); // idempotent
    appendJSpy.mockRestore();

    // Concurrent clang install deduplication + SHA failure (async function returns outer wrapper over same internal task)
    const p1 = rm.installRuntime('clang-wasi');
    const p2 = rm.installRuntime('clang-wasi');
    await Promise.all([
      expect(p1).rejects.toThrow(/Integrity check failed/),
      expect(p2).rejects.toThrow(/Integrity check failed/),
    ]);
    expect(mockCache.readVerifiedAsset).toHaveBeenCalledTimes(2); // 1 pyodide asset #1 + 1 deduplicated clang asset #1

    expect((await rm.removeRuntime('unknown-rt')).removedCount).toBe(0);
    expect((await rm.removeRuntime('js-ast')).note).toMatch(/Built-in/);
    expect((await rm.removeRuntime('clang-wasi')).removedCount).toBe(2);
    await expect(rm.loadVerifiedAssets('unknown-rt')).rejects.toThrow(/Unknown runtime/);
    await expect(rm.loadVerifiedAssets('clang-wasi')).rejects.toThrow(/corrupted/);

    rm.setPhase('js-ast', RUNTIME_LIFECYCLE.EXECUTING, 'Running AST');
    expect(rm.getState('js-ast').environmentInitialized).toBe(true);

    unsubThrow();
    rm.dispose();
    await expect(rm.installRuntime('python-pyodide')).rejects.toThrow(/disposed/);

    // transformVerifiedTeaVMRuntime branches
    const sampleRuntime = 'var x=1,t=2,e=3;export{x as defaults,t as load,e as wrapImport};';
    const rawBytes = new TextEncoder().encode(sampleRuntime);
    const transformedExpected = new TextEncoder().encode(
      'var x=1,t=2,e=3;globalThis.__algolensTeaVMRuntime={defaults:x,load:t,wrapImport:e};'
    );
    const origHash = await computeSha256Hex(rawBytes);
    const transHash = await computeSha256Hex(transformedExpected);

    await expect(transformVerifiedTeaVMRuntime(rawBytes, { transformedSha256: 'bad' })).rejects.toThrow(/No independent/);
    await expect(transformVerifiedTeaVMRuntime(new Uint8Array([1, 2]), {
      sha256: origHash,
      bytes: rawBytes.byteLength,
      transformedSha256: transHash,
    })).rejects.toThrow(/Refusing to transform/);

    const badSig = new TextEncoder().encode('no export');
    await expect(transformVerifiedTeaVMRuntime(badSig, {
      sha256: await computeSha256Hex(badSig),
      bytes: badSig.byteLength,
      transformedSha256: transHash,
    })).rejects.toThrow(/Unexpected compiler\.wasm-runtime\.js/);

    const validResult = await transformVerifiedTeaVMRuntime(rawBytes, {
      sha256: origHash,
      bytes: rawBytes.byteLength,
      transformedSha256: transHash,
    });
    expect(validResult.transformedSha256).toBe(transHash);
  });

  it('pythonSandboxClient: covers iframe boot, init/ready, execution, superseding, factory failures, and missing assets', async () => {
    expect(buildSandboxSrcdoc(null)).toContain("default-src 'none'");
    expect(buildSandboxSrcdoc('ch-1')).toContain('buildPythonWorkerSource' in {} ? '' : 'CHANNEL_ID');

    // Factory failure & recovery
    const badFactoryClient = createPythonSandboxClient({
      runtimeFactory: async () => { throw new Error('factory-boom'); },
    });
    await expect(badFactoryClient.initialize()).rejects.toThrow('factory-boom');

    // Hanging factory timeout + dispose
    let resolveExec;
    const factoryClient = createPythonSandboxClient({
      runtimeFactory: async () => ({
        version: '3.12-test',
        execute: () => new Promise((r) => { resolveExec = r; }),
      }),
    });
    const run1 = factoryClient.execute({ source: 'print(1)' });
    await vi.waitFor(() => expect(resolveExec).toBeTypeOf('function'));
    const run2 = factoryClient.execute({ source: 'print(2)' });
    await expect(run1).rejects.toThrow(/Superseded/);
    resolveExec({ output: ['two'], stderr: [] });
    expect((await run2).output).toEqual(['two']);
    factoryClient.dispose();
    await expect(factoryClient.initialize()).rejects.toThrow(/disposed/);

    // Unavailable when runtimeManager state is not ready or Worker global missing
    const unavailClient = createPythonSandboxClient({
      runtimeManager: { getState: () => ({ status: 'not-installed' }) },
    });
    await expect(unavailClient.initialize()).rejects.toThrow(/unavailable/i);

    const origWorker = globalThis.Worker;
    globalThis.Worker = function StubWorker() {};
    try {
      // Missing verified asset
      const missingAssetClient = createPythonSandboxClient({
        loadAssets: async () => new Map([['pyodide.asm.js', new Uint8Array([1])]]),
      });
      await expect(missingAssetClient.initialize()).rejects.toThrow(/Missing verified Python asset: pyodide\.asm\.wasm/);

      // Real iframe sandbox flow (init -> iframe-booted -> ready -> execute -> result)
      const assetsMap = new Map([
        ['pyodide/pyodide.asm.js', new Uint8Array([1])],
        ['pyodide/pyodide.asm.wasm', new Uint8Array([2])],
        ['pyodide/python_stdlib.zip', new Uint8Array([3])],
        ['pyodide/pyodide-lock.json', new Uint8Array([4])],
      ]);
      const statuses = [];
      const iframeClient = createPythonSandboxClient({
        loadAssets: async () => assetsMap,
        onStatusChange: (s) => statuses.push(s.status),
      });

      const origAppend = document.body.appendChild.bind(document.body);
      let capturedIframe = null;
      const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((el) => {
        const res = origAppend(el);
        if (el?.dataset?.testid === 'python-sandbox-iframe' || el.getAttribute?.('data-testid') === 'python-sandbox-iframe') {
          capturedIframe = el;
          Object.defineProperty(el, 'contentWindow', {
            configurable: true,
            value: {
              postMessage: vi.fn((msg) => {
                if (msg.type === 'init') {
                  window.dispatchEvent(new MessageEvent('message', {
                    source: el.contentWindow,
                    data: { __algolensPython: true, channelId: msg.channelId, type: 'ready', version: '3.12.7', initDurationMs: 12 },
                  }));
                } else if (msg.type === 'run') {
                  window.dispatchEvent(new MessageEvent('message', {
                    source: el.contentWindow,
                    data: {
                      __algolensPython: true,
                      channelId: msg.channelId,
                      type: 'result',
                      jobId: msg.jobId,
                      ok: true,
                      output: ['42'],
                      stderr: [''],
                      error: null,
                      durationMs: 5,
                      wasmMemoryBytes: 1024,
                    },
                  }));
                }
              }),
            },
          });
          queueMicrotask(() => {
            const m = el.srcdoc.match(/var CHANNEL_ID = "([^"]+)"/);
            window.dispatchEvent(new MessageEvent('message', {
              source: el.contentWindow,
              data: { __algolensPython: true, channelId: m[1], type: 'iframe-booted' },
            }));
          });
        }
        return res;
      });

      try {
        const ready = await iframeClient.initialize();
        expect(ready.version).toBe('3.12.7');
        const execRes = await iframeClient.execute({ source: 'print(42)' });
        expect(execRes.ok).toBe(true);
        expect(execRes.output).toEqual(['42']);
        expect(statuses).toContain(PYTHON_RUNTIME_STATUS.READY);
        expect(capturedIframe).not.toBeNull();
      } finally {
        appendSpy.mockRestore();
        iframeClient.dispose();
      }
    } finally {
      if (origWorker === undefined) delete globalThis.Worker;
      else globalThis.Worker = origWorker;
    }
  });
});
