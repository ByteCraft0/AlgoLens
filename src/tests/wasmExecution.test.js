import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createNodeWasmRuntimeOptions, resolveNodeWasmPaths } from '../../scripts/wasmNodeLoader.mjs';
import {
  INT32_MAX,
  INT32_MIN,
  WASM_PILOT_IDS,
  getWasmPilotSpec,
  isWasmPilotAlgorithm,
} from '../algorithms/wasm/registry.js';
import {
  ALGOLENS_STATUS,
  compareNativeAndJsResult,
  encodeAsciiBytes,
  packInt64,
  statusCodeToMessage,
  unpackInt64,
  validateInt32Array,
  validateInt32Scalar,
} from '../algorithms/wasm/resultNormalization.js';
import { createWasmRuntime, getWasmAssetUrls } from '../algorithms/wasm/runtime.js';
import { EXECUTION_MODES, executeWithWasmPilot, normalizeExecutionMode } from '../algorithms/wasm/executionBridge.js';
import { computePilotJsReference } from '../components/workspace/ExecutionBackendControl.jsx';

function createFakeLinearWasmModule({ forceParityMismatch = false, forceStatusError = null } = {}) {
  const buffer = new ArrayBuffer(65536);
  const HEAP8 = new Int8Array(buffer);
  const HEAPU8 = new Uint8Array(buffer);
  const HEAP32 = new Int32Array(buffer);
  const HEAPU32 = new Uint32Array(buffer);
  let nextPtr = 64;
  const liveAllocs = new Set();

  const alloc = (bytes) => {
    const aligned = ((Math.max(1, bytes) + 7) >> 3) << 3;
    const ptr = nextPtr;
    nextPtr += aligned;
    liveAllocs.add(ptr);
    return ptr;
  };
  const free = (ptr) => {
    if (ptr) liveAllocs.delete(ptr);
  };

  const readIntArr = (ptr, n) => Array.from(HEAP32.subarray(ptr >> 2, (ptr >> 2) + n));
  const writeIntArr = (ptr, arr) => {
    HEAP32.set(arr, ptr >> 2);
  };
  const readAscii = (ptr, len) => String.fromCharCode(...HEAPU8.subarray(ptr, ptr + len));

  const mod = {
    HEAP8,
    HEAPU8,
    HEAP32,
    HEAPU32,
    _liveAllocCount: () => liveAllocs.size,
    _algolens_wasm_api_version: () => 0x010500,
    _algolens_wasm_alloc: alloc,
    _algolens_wasm_free: free,
    _algolens_wasm_bubble_sort(arrPtr, n) {
      if (forceStatusError !== null) return forceStatusError;
      const arr = readIntArr(arrPtr, n).sort((a, b) => a - b);
      if (forceParityMismatch && arr.length > 0) arr[0] += 1;
      writeIntArr(arrPtr, arr);
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_merge_sort(arrPtr, n) {
      if (forceStatusError !== null) return forceStatusError;
      const arr = readIntArr(arrPtr, n).sort((a, b) => a - b);
      writeIntArr(arrPtr, arr);
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_linear_search(arrPtr, n, target, outIdxPtr) {
      const idx = readIntArr(arrPtr, n).indexOf(target);
      HEAP32[outIdxPtr >> 2] = idx;
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_binary_search_iterative(arrPtr, n, target, outIdxPtr) {
      const res = computePilotJsReference('binary-search-iterative', { array: readIntArr(arrPtr, n), target });
      HEAP32[outIdxPtr >> 2] = res.index;
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_move_zeroes(arrPtr, n) {
      const res = computePilotJsReference('move-zeroes', { array: readIntArr(arrPtr, n) });
      writeIntArr(arrPtr, res.array);
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_pair_with_target_sum(arrPtr, n, lo, hi, outLeftPtr, outRightPtr, outFoundPtr) {
      const target = unpackInt64(lo, hi);
      const res = computePilotJsReference('pair-with-target-sum', { array: readIntArr(arrPtr, n), target });
      HEAP32[outLeftPtr >> 2] = res.left;
      HEAP32[outRightPtr >> 2] = res.right;
      HEAP32[outFoundPtr >> 2] = res.found ? 1 : 0;
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_maximum_sum_subarray_k(arrPtr, len, k, outFoundPtr, outStartPtr, outEndPtr, outSumLoPtr, outSumHiPtr) {
      const res = computePilotJsReference('maximum-sum-subarray-k', { array: readIntArr(arrPtr, len), k });
      HEAP32[outFoundPtr >> 2] = res.found ? 1 : 0;
      HEAP32[outStartPtr >> 2] = res.start;
      HEAP32[outEndPtr >> 2] = res.end;
      const packed = packInt64(res.sum);
      HEAP32[outSumLoPtr >> 2] = packed.lo;
      HEAP32[outSumHiPtr >> 2] = packed.hi;
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_sliding_window_maximum(arrPtr, len, k, outFoundPtr, outItemsPtrPtr, outCountPtr) {
      const res = computePilotJsReference('sliding-window-maximum', { array: readIntArr(arrPtr, len), k });
      HEAP32[outFoundPtr >> 2] = res.found ? 1 : 0;
      HEAP32[outCountPtr >> 2] = res.items.length;
      if (res.items.length > 0) {
        const itemsPtr = alloc(res.items.length * 4);
        writeIntArr(itemsPtr, res.items);
        HEAP32[outItemsPtrPtr >> 2] = itemsPtr;
      } else {
        HEAP32[outItemsPtrPtr >> 2] = 0;
      }
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_knuth_morris_pratt(textPtr, textLen, patPtr, patLen, outMatchesPtrPtr, outCountPtr) {
      const text = readAscii(textPtr, textLen);
      const pattern = readAscii(patPtr, patLen);
      const res = computePilotJsReference('knuth-morris-pratt', { text, pattern });
      HEAP32[outCountPtr >> 2] = res.matches.length;
      if (res.matches.length > 0) {
        const mPtr = alloc(res.matches.length * 4);
        writeIntArr(mPtr, res.matches);
        HEAP32[outMatchesPtrPtr >> 2] = mPtr;
      } else {
        HEAP32[outMatchesPtrPtr >> 2] = 0;
      }
      return ALGOLENS_STATUS.OK;
    },
    _algolens_wasm_manachers_algorithm(textPtr, textLen, outFoundPtr, outStartPtr, outEndPtr, outLenPtr) {
      const text = readAscii(textPtr, textLen);
      const res = computePilotJsReference('manachers-algorithm', { text });
      HEAP32[outFoundPtr >> 2] = res.found ? 1 : 0;
      HEAP32[outStartPtr >> 2] = res.start;
      HEAP32[outEndPtr >> 2] = res.end;
      HEAP32[outLenPtr >> 2] = res.length;
      return ALGOLENS_STATUS.OK;
    },
  };

  return mod;
}

describe('Phase 02.5 WebAssembly Registry, Normalization, Runtime & Bridge', () => {
  it('registers exactly 10 unique pilot algorithms and rejects non-pilot IDs', () => {
    expect(WASM_PILOT_IDS).toHaveLength(10);
    expect(new Set(WASM_PILOT_IDS).size).toBe(10);
    for (const id of WASM_PILOT_IDS) {
      expect(isWasmPilotAlgorithm(id)).toBe(true);
      expect(getWasmPilotSpec(id)?.exportName).toMatch(/^_algolens_wasm_/);
    }
    expect(isWasmPilotAlgorithm('selection-sort')).toBe(false);
    expect(getWasmPilotSpec('selection-sort')).toBeNull();
  });

  it('validates int32 arrays, 64-bit lo/hi packing, printable ASCII contracts, and status messages', () => {
    expect(Array.from(validateInt32Array([INT32_MIN, -1, 0, 42, INT32_MAX]))).toEqual([
      INT32_MIN,
      -1,
      0,
      42,
      INT32_MAX,
    ]);
    expect(() => validateInt32Array('bad')).toThrow(TypeError);
    expect(() => validateInt32Array([INT32_MAX + 1])).toThrow(RangeError);
    expect(() => validateInt32Scalar(1.5)).toThrow(RangeError);

    const packedNeg = packInt64(-5000000000);
    expect(unpackInt64(packedNeg.lo, packedNeg.hi)).toBe(-5000000000);
    const packedBig = packInt64(9007199254740993n);
    expect(unpackInt64(packedBig.lo, packedBig.hi)).toBe('9007199254740993');
    expect(() => packInt64(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);

    expect(Array.from(encodeAsciiBytes('ab !~'))).toEqual([97, 98, 32, 33, 126]);
    expect(() => encodeAsciiBytes(123)).toThrow(TypeError);
    expect(() => encodeAsciiBytes('hi\u00e9')).toThrow(RangeError);

    expect(statusCodeToMessage(ALGOLENS_STATUS.OK)).toBe('OK');
    expect(statusCodeToMessage(ALGOLENS_STATUS.ERR_INVALID_DOMAIN)).toContain('domain');
    expect(statusCodeToMessage(ALGOLENS_STATUS.ERR_ALLOC)).toContain('allocation');
    expect(statusCodeToMessage(999)).toContain('999');
  });

  it('handles runtime initialization, concurrency deduplication, failures, missing artifacts, and retry', async () => {
    expect(getWasmAssetUrls('/AlgoLens/').manifestUrl).toBe('/AlgoLens/wasm/manifest.json');

    const noWasm = createWasmRuntime({ hasWebAssembly: () => false });
    const noWasmRes = await noWasm.init();
    expect(noWasmRes.ok).toBe(false);
    expect(noWasm.getSnapshot().state).toBe('unavailable');

    const missingManifest = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: false, status: 404 }),
    });
    expect((await missingManifest.init()).ok).toBe(false);
    expect(missingManifest.getSnapshot().state).toBe('unavailable');

    const badExports = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: true, json: async () => ({ version: '1.5.0' }) }),
      moduleLoader: async () => ({}),
    });
    expect((await badExports.init()).ok).toBe(false);
    expect(badExports.getSnapshot().state).toBe('error');

    let loaderCalls = 0;
    let shouldFail = true;
    const mod = createFakeLinearWasmModule();
    const recoverable = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: true, json: async () => ({ version: '1.5.0' }) }),
      moduleLoader: async () => {
        loaderCalls += 1;
        if (shouldFail) throw new Error('Transient load error');
        return mod;
      },
    });
    expect((await recoverable.init()).ok).toBe(false);
    shouldFail = false;
    const [r1, r2] = await Promise.all([
      recoverable.init({ forceRetry: true }),
      recoverable.init(),
    ]);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(loaderCalls).toBe(2);
    expect(recoverable.getSnapshot().available).toBe(true);
    recoverable.reset();
    expect(recoverable.getSnapshot().state).toBe('uninitialized');
  });

  it('executes all 10 pilots cleanly through the bridge, frees all memory, and detects mismatches/errors', async () => {
    expect(normalizeExecutionMode('unknown')).toBe(EXECUTION_MODES.AUTO);
    const mod = createFakeLinearWasmModule();
    const runtime = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: true, json: async () => ({ version: '1.5.0' }) }),
      moduleLoader: async () => mod,
    });

    const jsOnly = await executeWithWasmPilot('bubble-sort', { array: [3, 1, 2] }, {
      mode: 'javascript',
      runtime,
      jsExecute: (inp) => computePilotJsReference('bubble-sort', inp),
    });
    expect(jsOnly.backendUsed).toBe('javascript');
    expect(runtime.getSnapshot().state).toBe('uninitialized');

    const pilotInputs = [
      ['bubble-sort', { array: [5, -1, 3, 3, 0] }],
      ['merge-sort', { array: [9, -4, 2, 1] }],
      ['linear-search', { array: [4, 7, 1, 7], target: 7 }],
      ['binary-search-iterative', { array: [-5, 0, 3, 8], target: 3 }],
      ['move-zeroes', { array: [0, 1, 0, -2, 0] }],
      ['pair-with-target-sum', { array: [1, 2, 4, 7], target: 9 }],
      ['maximum-sum-subarray-k', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
      ['sliding-window-maximum', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
      ['knuth-morris-pratt', { text: 'aaaaa', pattern: 'aaa' }],
      ['manachers-algorithm', { text: 'babad' }],
    ];

    for (let repeat = 0; repeat < 3; repeat += 1) {
      for (const [id, input] of pilotInputs) {
        const res = await executeWithWasmPilot(id, input, {
          mode: 'auto',
          runtime,
          jsExecute: (inp) => computePilotJsReference(id, inp),
        });
        expect(res.backendUsed).toBe('wasm');
        expect(res.parity?.match).toBe(true);
        expect(res.error).toBeNull();
        expect(mod._liveAllocCount()).toBe(0);
      }
    }

    // Mismatch detection must surface explicitly rather than falling back silently
    const badMod = createFakeLinearWasmModule({ forceParityMismatch: true });
    const badRuntime = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: true, json: async () => ({ version: '1.5.0' }) }),
      moduleLoader: async () => badMod,
    });
    const mismatchRes = await executeWithWasmPilot('bubble-sort', { array: [3, 1, 2] }, {
      mode: 'wasm',
      runtime: badRuntime,
      jsExecute: (inp) => computePilotJsReference('bubble-sort', inp),
    });
    expect(mismatchRes.parity?.match).toBe(false);
    expect(mismatchRes.statusLabel).toBe('WebAssembly parity mismatch');
    expect(badMod._liveAllocCount()).toBe(0);

    // Native error status triggers cleanup + observable fallback
    const errMod = createFakeLinearWasmModule({ forceStatusError: ALGOLENS_STATUS.ERR_INVALID_DOMAIN });
    const errRuntime = createWasmRuntime({
      hasWebAssembly: () => true,
      fetchImpl: async () => ({ ok: true, json: async () => ({ version: '1.5.0' }) }),
      moduleLoader: async () => errMod,
    });
    const errRes = await executeWithWasmPilot('bubble-sort', { array: [3, 1, 2] }, {
      mode: 'wasm',
      runtime: errRuntime,
      jsExecute: (inp) => computePilotJsReference('bubble-sort', inp),
    });
    expect(errRes.backendUsed).toBe('javascript');
    expect(errRes.fallbackUsed).toBe(true);
    expect(errRes.error).toContain('domain');
    expect(errMod._liveAllocCount()).toBe(0);
  });

  it('compares result equality helper across all result shapes', () => {
    expect(compareNativeAndJsResult('linear-search', { index: 2 }, { index: 2 }).match).toBe(true);
    expect(compareNativeAndJsResult('linear-search', { index: 1 }, { index: 2 }).match).toBe(false);
    expect(compareNativeAndJsResult('unknown', {}, {}).match).toBe(false);
  });

  it('supports Node.js filesystem manifest/module/binary loading without calling browser fetch, and preserves browser-relative URLs', async () => {
    expect(getWasmAssetUrls('./')).toEqual({
      manifestUrl: './wasm/manifest.json',
      moduleUrl: './wasm/algolens_wasm.js',
      binaryUrl: './wasm/algolens_wasm.wasm',
    });

    const cacheRoot = path.join(process.cwd(), 'node_modules', '.cache');
    fs.mkdirSync(cacheRoot, { recursive: true });
    const tmpDir = fs.mkdtempSync(path.join(cacheRoot, 'algolens-node-wasm-'));
    try {
      const missingRuntime = createWasmRuntime(createNodeWasmRuntimeOptions(tmpDir));
      const missingRes = await missingRuntime.init();
      expect(missingRes.ok).toBe(false);
      expect(missingRuntime.getSnapshot().state).toBe('error');

      const paths = resolveNodeWasmPaths(tmpDir);
      expect(paths.moduleFileUrl).toBe(pathToFileURL(path.join(tmpDir, 'algolens_wasm.js')).href);

      const wasmBytes = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
      fs.writeFileSync(paths.manifestPath, JSON.stringify({ version: '1.5.0', source: 'node-fs' }));
      fs.writeFileSync(paths.binaryPath, wasmBytes);
      let receivedWasmBinary = null;
      let receivedLocateFile = null;
      const fakeMod = createFakeLinearWasmModule();
      fs.writeFileSync(
        paths.modulePath,
        'export default async function(opts) { globalThis.__algolensNodeTestOpts = opts; return globalThis.__algolensNodeTestMod; }\n'
      );
      globalThis.__algolensNodeTestMod = fakeMod;

      const nodeOpts = createNodeWasmRuntimeOptions(tmpDir);
      expect(nodeOpts.fetchImpl).toBeNull();
      const nodeRuntime = createWasmRuntime(nodeOpts);
      const initRes = await nodeRuntime.init();
      expect(initRes.error).toBeNull();
      expect(initRes.ok).toBe(true);
      expect(initRes.manifest).toEqual({ version: '1.5.0', source: 'node-fs' });
      receivedWasmBinary = globalThis.__algolensNodeTestOpts?.wasmBinary;
      receivedLocateFile = globalThis.__algolensNodeTestOpts?.locateFile;
      expect(receivedWasmBinary).toBeInstanceOf(Uint8Array);
      expect(Array.from(receivedWasmBinary)).toEqual(Array.from(wasmBytes));
      expect(receivedLocateFile('algolens_wasm.wasm')).toBe(paths.binaryPath);
    } finally {
      delete globalThis.__algolensNodeTestOpts;
      delete globalThis.__algolensNodeTestMod;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  const compiledWasmDir = path.resolve(process.cwd(), 'public', 'wasm');
  const compiledWasmJs = path.resolve(compiledWasmDir, 'algolens_wasm.js');
  const compiledWasmBin = path.resolve(compiledWasmDir, 'algolens_wasm.wasm');
  const compiledManifest = path.resolve(compiledWasmDir, 'manifest.json');
  const strictWasm = process.env.ALGOLENS_REQUIRE_WASM === '1';
  const runCompiledParity = strictWasm || fs.existsSync(compiledWasmJs) ? it : it.skip;

  runCompiledParity('executes actual compiled Emscripten WASM binary with full 10-pilot parity', async () => {
    expect(fs.existsSync(compiledWasmJs)).toBe(true);
    expect(fs.existsSync(compiledWasmBin)).toBe(true);
    expect(fs.existsSync(compiledManifest)).toBe(true);

    const realRuntime = createWasmRuntime(createNodeWasmRuntimeOptions(compiledWasmDir));

    const initResult = await realRuntime.init();
    if (!initResult.ok) {
      throw new Error(
        `Compiled WASM runtime initialization failed: ${JSON.stringify(
          {
            artifactLocation: compiledWasmJs,
            binaryLocation: compiledWasmBin,
            runtimeSnapshot: realRuntime.getSnapshot(),
            error: initResult.error,
          },
          null,
          2
        )}`
      );
    }

    const fixtures = [
      ['bubble-sort', { array: [] }],
      ['bubble-sort', { array: [42] }],
      ['bubble-sort', { array: [5, -2, 0, 5, -9] }],
      ['merge-sort', { array: [10, 9, 8, -1, 0] }],
      ['linear-search', { array: [3, 3, 5], target: 3 }],
      ['linear-search', { array: [3, 5], target: 99 }],
      ['binary-search-iterative', { array: [-10, -3, 0, 4, 12], target: -3 }],
      ['binary-search-iterative', { array: [], target: 1 }],
      ['move-zeroes', { array: [0, 0, 1, 0, -5] }],
      ['pair-with-target-sum', { array: [-4, 1, 2, 7, 11], target: 9 }],
      ['maximum-sum-subarray-k', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
      ['sliding-window-maximum', { array: [2, 1, 5, 1, 3, 2], k: 3 }],
      ['knuth-morris-pratt', { text: 'aaaaa', pattern: 'aaa' }],
      ['knuth-morris-pratt', { text: 'abc', pattern: '' }],
      ['manachers-algorithm', { text: 'babad' }],
      ['manachers-algorithm', { text: 'abba' }],
    ];
    for (const [id, input] of fixtures) {
      const res = await executeWithWasmPilot(id, input, {
        mode: 'wasm',
        runtime: realRuntime,
        jsExecute: (inp) => computePilotJsReference(id, inp),
      });
      if (res.backendUsed !== 'wasm' || !res.parity?.match || res.error !== null) {
        throw new Error(
          `Compiled WASM parity failure: ${JSON.stringify(
            {
              algorithmId: id,
              requestedMode: res.requestedMode,
              backendUsed: res.backendUsed,
              fallbackUsed: res.fallbackUsed,
              statusLabel: res.statusLabel,
              runtimeSnapshot: realRuntime.getSnapshot(),
              error: res.error,
              diagnostics: res.diagnostics,
              parity: res.parity,
              artifactLocation: compiledWasmJs,
            },
            null,
            2
          )}`
        );
      }
      expect(res.backendUsed).toBe('wasm');
      expect(res.parity?.match).toBe(true);
      expect(res.error).toBeNull();
    }
  });
});
