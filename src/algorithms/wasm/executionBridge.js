import { getWasmPilotSpec, isWasmPilotAlgorithm } from './registry.js';
import {
  ALGOLENS_STATUS,
  compareNativeAndJsResult,
  encodeAsciiBytes,
  packInt64,
  statusCodeToMessage,
  unpackInt64,
  validateInt32Array,
  validateInt32Scalar,
} from './resultNormalization.js';
import { sharedWasmRuntime } from './runtime.js';

export const EXECUTION_MODES = Object.freeze({
  AUTO: 'auto',
  JAVASCRIPT: 'javascript',
  WASM: 'wasm',
});

export function normalizeExecutionMode(mode) {
  if (mode === EXECUTION_MODES.JAVASCRIPT || mode === EXECUTION_MODES.WASM) {
    return mode;
  }
  return EXECUTION_MODES.AUTO;
}

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function readInt32(mod, ptr) {
  return mod.HEAP32[ptr >> 2];
}

function writeInt32(mod, ptr, value) {
  mod.HEAP32[ptr >> 2] = value | 0;
}

function runNativeWasmKernel(mod, algorithmId, input) {
  const allocated = [];
  const alloc = (bytes) => {
    const ptr = mod._algolens_wasm_alloc(bytes);
    if (!ptr) {
      throw new Error('WASM heap allocation returned null.');
    }
    allocated.push(ptr);
    return ptr;
  };

  let copyInMs = 0;
  let nativeMs = 0;
  let copyOutMs = 0;

  try {
    if (algorithmId === 'bubble-sort' || algorithmId === 'merge-sort' || algorithmId === 'move-zeroes') {
      const arr = validateInt32Array(input?.array ?? input ?? [], 'array');
      const tIn0 = nowMs();
      const ptr = arr.length > 0 ? alloc(arr.length * 4) : 0;
      if (arr.length > 0) mod.HEAP32.set(arr, ptr >> 2);
      copyInMs = nowMs() - tIn0;

      const fn =
        algorithmId === 'bubble-sort'
          ? mod._algolens_wasm_bubble_sort
          : algorithmId === 'merge-sort'
            ? mod._algolens_wasm_merge_sort
            : mod._algolens_wasm_move_zeroes;

      const tNat0 = nowMs();
      const status = fn(ptr, arr.length);
      nativeMs = nowMs() - tNat0;
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const out = arr.length > 0 ? Array.from(mod.HEAP32.subarray(ptr >> 2, (ptr >> 2) + arr.length)) : [];
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { array: out }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'linear-search' || algorithmId === 'binary-search-iterative') {
      const arr = validateInt32Array(input?.array ?? [], 'array');
      const target = validateInt32Scalar(input?.target, 'target');
      const tIn0 = nowMs();
      const arrPtr = arr.length > 0 ? alloc(arr.length * 4) : 0;
      const outIdxPtr = alloc(4);
      if (arr.length > 0) mod.HEAP32.set(arr, arrPtr >> 2);
      copyInMs = nowMs() - tIn0;

      const fn =
        algorithmId === 'linear-search'
          ? mod._algolens_wasm_linear_search
          : mod._algolens_wasm_binary_search_iterative;

      const tNat0 = nowMs();
      const status = fn(arrPtr, arr.length, target, outIdxPtr);
      nativeMs = nowMs() - tNat0;
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const index = readInt32(mod, outIdxPtr);
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { index }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'pair-with-target-sum') {
      const arr = validateInt32Array(input?.array ?? [], 'array');
      const { lo, hi } = packInt64(input?.target ?? 0, 'target');
      const tIn0 = nowMs();
      const arrPtr = arr.length > 0 ? alloc(arr.length * 4) : 0;
      const leftPtr = alloc(4);
      const rightPtr = alloc(4);
      const foundPtr = alloc(4);
      if (arr.length > 0) mod.HEAP32.set(arr, arrPtr >> 2);
      copyInMs = nowMs() - tIn0;

      const tNat0 = nowMs();
      const status = mod._algolens_wasm_pair_with_target_sum(arrPtr, arr.length, lo, hi, leftPtr, rightPtr, foundPtr);
      nativeMs = nowMs() - tNat0;
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const found = readInt32(mod, foundPtr) === 1;
      const left = readInt32(mod, leftPtr);
      const right = readInt32(mod, rightPtr);
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { found, left, right }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'maximum-sum-subarray-k') {
      const arr = validateInt32Array(input?.array ?? [], 'array');
      const k = validateInt32Scalar(input?.k ?? 0, 'k');
      const tIn0 = nowMs();
      const arrPtr = arr.length > 0 ? alloc(arr.length * 4) : 0;
      const foundPtr = alloc(4);
      const startPtr = alloc(4);
      const endPtr = alloc(4);
      const sumLoPtr = alloc(4);
      const sumHiPtr = alloc(4);
      if (arr.length > 0) mod.HEAP32.set(arr, arrPtr >> 2);
      copyInMs = nowMs() - tIn0;

      const tNat0 = nowMs();
      const status = mod._algolens_wasm_maximum_sum_subarray_k(
        arrPtr,
        arr.length,
        k,
        foundPtr,
        startPtr,
        endPtr,
        sumLoPtr,
        sumHiPtr
      );
      nativeMs = nowMs() - tNat0;
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const found = readInt32(mod, foundPtr) === 1;
      const start = readInt32(mod, startPtr);
      const end = readInt32(mod, endPtr);
      const sum = unpackInt64(readInt32(mod, sumLoPtr), readInt32(mod, sumHiPtr));
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { found, start, end, sum }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'sliding-window-maximum') {
      const arr = validateInt32Array(input?.array ?? [], 'array');
      const k = validateInt32Scalar(input?.k ?? 0, 'k');
      const tIn0 = nowMs();
      const arrPtr = arr.length > 0 ? alloc(arr.length * 4) : 0;
      const foundPtr = alloc(4);
      const itemsPtrPtr = alloc(4);
      const countPtr = alloc(4);
      writeInt32(mod, itemsPtrPtr, 0);
      writeInt32(mod, countPtr, 0);
      if (arr.length > 0) mod.HEAP32.set(arr, arrPtr >> 2);
      copyInMs = nowMs() - tIn0;

      const tNat0 = nowMs();
      const status = mod._algolens_wasm_sliding_window_maximum(
        arrPtr,
        arr.length,
        k,
        foundPtr,
        itemsPtrPtr,
        countPtr
      );
      nativeMs = nowMs() - tNat0;
      const itemsPtr = readInt32(mod, itemsPtrPtr);
      if (itemsPtr) allocated.push(itemsPtr);
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const found = readInt32(mod, foundPtr) === 1;
      const count = readInt32(mod, countPtr);
      const items = count > 0 && itemsPtr ? Array.from(mod.HEAP32.subarray(itemsPtr >> 2, (itemsPtr >> 2) + count)) : [];
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { found, items }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'knuth-morris-pratt') {
      const textBytes = encodeAsciiBytes(input?.text ?? '', 'text');
      const patternBytes = encodeAsciiBytes(input?.pattern ?? '', 'pattern');
      const tIn0 = nowMs();
      const textPtr = textBytes.length > 0 ? alloc(textBytes.length) : 0;
      const patPtr = patternBytes.length > 0 ? alloc(patternBytes.length) : 0;
      const matchesPtrPtr = alloc(4);
      const countPtr = alloc(4);
      writeInt32(mod, matchesPtrPtr, 0);
      writeInt32(mod, countPtr, 0);
      if (textBytes.length > 0) mod.HEAPU8.set(textBytes, textPtr);
      if (patternBytes.length > 0) mod.HEAPU8.set(patternBytes, patPtr);
      copyInMs = nowMs() - tIn0;

      const tNat0 = nowMs();
      const status = mod._algolens_wasm_knuth_morris_pratt(
        textPtr,
        textBytes.length,
        patPtr,
        patternBytes.length,
        matchesPtrPtr,
        countPtr
      );
      nativeMs = nowMs() - tNat0;
      const matchesPtr = readInt32(mod, matchesPtrPtr);
      if (matchesPtr) allocated.push(matchesPtr);
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const count = readInt32(mod, countPtr);
      const matches = count > 0 && matchesPtr ? Array.from(mod.HEAP32.subarray(matchesPtr >> 2, (matchesPtr >> 2) + count)) : [];
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { matches }, copyInMs, nativeMs, copyOutMs };
    }

    if (algorithmId === 'manachers-algorithm') {
      const textBytes = encodeAsciiBytes(input?.text ?? '', 'text');
      const tIn0 = nowMs();
      const textPtr = textBytes.length > 0 ? alloc(textBytes.length) : 0;
      const foundPtr = alloc(4);
      const startPtr = alloc(4);
      const endPtr = alloc(4);
      const lenPtr = alloc(4);
      if (textBytes.length > 0) mod.HEAPU8.set(textBytes, textPtr);
      copyInMs = nowMs() - tIn0;

      const tNat0 = nowMs();
      const status = mod._algolens_wasm_manachers_algorithm(
        textPtr,
        textBytes.length,
        foundPtr,
        startPtr,
        endPtr,
        lenPtr
      );
      nativeMs = nowMs() - tNat0;
      if (status !== ALGOLENS_STATUS.OK) {
        throw new Error(statusCodeToMessage(status));
      }

      const tOut0 = nowMs();
      const found = readInt32(mod, foundPtr) === 1;
      const start = readInt32(mod, startPtr);
      const end = readInt32(mod, endPtr);
      const length = readInt32(mod, lenPtr);
      copyOutMs = nowMs() - tOut0;
      return { nativeResult: { found, start, end, length }, copyInMs, nativeMs, copyOutMs };
    }

    throw new Error(`Unsupported WASM pilot algorithm: ${algorithmId}`);
  } finally {
    for (let i = allocated.length - 1; i >= 0; i -= 1) {
      mod._algolens_wasm_free(allocated[i]);
    }
  }
}

export async function executeWithWasmPilot(algorithmId, input, options = {}) {
  const mode = normalizeExecutionMode(options.mode);
  const runtime = options.runtime ?? sharedWasmRuntime;
  const jsExecute = options.jsExecute;
  const supported = isWasmPilotAlgorithm(algorithmId);
  const spec = getWasmPilotSpec(algorithmId);

  const runJs = () => {
    const t0 = nowMs();
    const jsResult = typeof jsExecute === 'function' ? jsExecute(input) : null;
    const jsTimingMs = Number((nowMs() - t0).toFixed(4));
    return { jsResult, jsTimingMs };
  };

  if (mode === EXECUTION_MODES.JAVASCRIPT || !supported) {
    const { jsResult, jsTimingMs } = runJs();
    return {
      algorithmId,
      supported,
      requestedMode: mode,
      backendUsed: 'javascript',
      fallbackUsed: false,
      statusLabel:
        mode === EXECUTION_MODES.WASM && !supported
          ? 'WebAssembly unavailable (algorithm uses JavaScript)'
          : 'Executed using JavaScript',
      nativeResult: jsResult,
      parity: null,
      timing: { jsMs: jsTimingMs, nativeMs: null, copyInMs: null, copyOutMs: null },
      error: mode === EXECUTION_MODES.WASM && !supported ? `Algorithm "${algorithmId}" is not in the WASM pilot.` : null,
      spec,
    };
  }

  let initRes;
  try {
    initRes = await runtime.init({ forceRetry: Boolean(options.forceRetry) });
  } catch {
    initRes = { ok: false, error: 'WebAssembly runtime initialization failed.' };
  }
  if (!initRes || typeof initRes !== 'object') {
    initRes = { ok: false, error: 'Invalid WebAssembly runtime response.' };
  }
  if (initRes.ok !== true || !initRes.instance) {
    const { jsResult, jsTimingMs } = runJs();
    let snapshot = null;
    try {
      snapshot = typeof runtime.getSnapshot === 'function' ? runtime.getSnapshot() : null;
    } catch {
      // Optional diagnostics must never prevent a valid JS fallback.
    }
    const errorMsg = initRes.error || 'WebAssembly runtime unavailable.';
    return {
      algorithmId,
      supported: true,
      requestedMode: mode,
      backendUsed: 'javascript',
      fallbackUsed: true,
      statusLabel:
        mode === EXECUTION_MODES.WASM
          ? 'WebAssembly unavailable — JavaScript fallback'
          : 'JavaScript fallback',
      nativeResult: jsResult,
      parity: null,
      timing: { jsMs: jsTimingMs, nativeMs: null, copyInMs: null, copyOutMs: null },
      error: errorMsg,
      diagnostics: {
        algorithmId,
        requestedMode: mode,
        backendUsed: 'javascript',
        runtimeState: initRes.state ?? snapshot?.state ?? 'unavailable',
        runtimeError: errorMsg,
        fallbackReason: errorMsg,
        artifactLocation: initRes.urls?.moduleUrl ?? snapshot?.urls?.moduleUrl ?? null,
      },
      spec,
    };
  }

  try {
    const tEnd0 = nowMs();
    const { nativeResult, copyInMs, nativeMs, copyOutMs } = runNativeWasmKernel(
      initRes.instance,
      algorithmId,
      input
    );
    const endToEndMs = Number((nowMs() - tEnd0).toFixed(4));

    let parity = null;
    if (typeof jsExecute === 'function') {
      const { jsResult } = runJs();
      parity = compareNativeAndJsResult(algorithmId, nativeResult, jsResult);
      if (!parity.match) {
        return {
          algorithmId,
          supported: true,
          requestedMode: mode,
          backendUsed: 'wasm',
          fallbackUsed: false,
          statusLabel: 'WebAssembly parity mismatch',
          nativeResult,
          parity,
          timing: {
            nativeMs: Number(nativeMs.toFixed(4)),
            copyInMs: Number(copyInMs.toFixed(4)),
            copyOutMs: Number(copyOutMs.toFixed(4)),
            endToEndMs,
          },
          error: parity.reason || 'Native WASM result differed from JavaScript reference.',
          spec,
        };
      }
    }

    return {
      algorithmId,
      supported: true,
      requestedMode: mode,
      backendUsed: 'wasm',
      fallbackUsed: false,
      statusLabel: 'Executed using WebAssembly',
      nativeResult,
      parity,
      timing: {
        nativeMs: Number(nativeMs.toFixed(4)),
        copyInMs: Number(copyInMs.toFixed(4)),
        copyOutMs: Number(copyOutMs.toFixed(4)),
        endToEndMs,
      },
      error: null,
      spec,
    };
  } catch (err) {
    if (mode === EXECUTION_MODES.WASM) {
      const { jsResult, jsTimingMs } = runJs();
      return {
        algorithmId,
        supported: true,
        requestedMode: mode,
        backendUsed: 'javascript',
        fallbackUsed: true,
        statusLabel: 'WebAssembly execution error — JavaScript fallback',
        nativeResult: jsResult,
        parity: null,
        timing: { jsMs: jsTimingMs, nativeMs: null, copyInMs: null, copyOutMs: null },
        error: err?.message || 'WebAssembly execution failed.',
        spec,
      };
    }
    const { jsResult, jsTimingMs } = runJs();
    return {
      algorithmId,
      supported: true,
      requestedMode: mode,
      backendUsed: 'javascript',
      fallbackUsed: true,
      statusLabel: 'JavaScript fallback',
      nativeResult: jsResult,
      parity: null,
      timing: { jsMs: jsTimingMs, nativeMs: null, copyInMs: null, copyOutMs: null },
      error: err?.message || 'WebAssembly execution failed.',
      spec,
    };
  }
}
