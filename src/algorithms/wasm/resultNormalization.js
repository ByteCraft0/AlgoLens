import {
  ASCII_PRINTABLE_MAX,
  ASCII_PRINTABLE_MIN,
  INT32_MAX,
  INT32_MIN,
} from './registry.js';

export const ALGOLENS_STATUS = Object.freeze({
  OK: 0,
  ERR_NULL: 1,
  ERR_INVALID_ARG: 2,
  ERR_INVALID_DOMAIN: 3,
  ERR_OVERFLOW: 4,
  ERR_ALLOC: 5,
});

export function statusCodeToMessage(code) {
  switch (code) {
    case ALGOLENS_STATUS.OK:
      return 'OK';
    case ALGOLENS_STATUS.ERR_NULL:
      return 'Null pointer passed to native WASM kernel';
    case ALGOLENS_STATUS.ERR_INVALID_ARG:
      return 'Invalid argument passed to native WASM kernel';
    case ALGOLENS_STATUS.ERR_INVALID_DOMAIN:
      return 'Input violates algorithm domain constraints';
    case ALGOLENS_STATUS.ERR_OVERFLOW:
      return 'Numeric overflow detected in native WASM kernel';
    case ALGOLENS_STATUS.ERR_ALLOC:
      return 'Native WASM memory allocation failed';
    default:
      return `Unknown native WASM status code (${code})`;
  }
}

export function validateInt32Array(values, label = 'input') {
  if (!Array.isArray(values)) {
    throw new TypeError(`${label} must be an array of 32-bit signed integers.`);
  }
  const out = new Int32Array(values.length);
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < INT32_MIN || v > INT32_MAX) {
      throw new RangeError(`${label}[${i}] = ${v} is outside signed 32-bit integer range.`);
    }
    out[i] = v;
  }
  return out;
}

export function validateInt32Scalar(value, label = 'scalar') {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < INT32_MIN || value > INT32_MAX) {
    throw new RangeError(`${label} = ${value} is outside signed 32-bit integer range.`);
  }
  return value | 0;
}

export function packInt64(value, label = 'target') {
  if (typeof value === 'bigint') {
    const lo = Number(BigInt.asIntN(32, value));
    const hi = Number(BigInt.asIntN(32, value >> 32n));
    return { lo, hi };
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new RangeError(`${label} = ${value} must be a safe integer or BigInt.`);
  }
  const big = BigInt(value);
  return {
    lo: Number(BigInt.asIntN(32, big)),
    hi: Number(BigInt.asIntN(32, big >> 32n)),
  };
}

export function unpackInt64(lo, hi) {
  const unsignedLo = BigInt(lo >>> 0);
  const signedHi = BigInt(hi | 0);
  const combined = BigInt.asIntN(64, (signedHi << 32n) | unsignedLo);
  if (combined >= BigInt(Number.MIN_SAFE_INTEGER) && combined <= BigInt(Number.MAX_SAFE_INTEGER)) {
    return Number(combined);
  }
  return combined.toString();
}

export function encodeAsciiBytes(text, label = 'text') {
  if (typeof text !== 'string') {
    throw new TypeError(`${label} must be a string.`);
  }
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < ASCII_PRINTABLE_MIN || code > ASCII_PRINTABLE_MAX) {
      throw new RangeError(
        `${label}[${i}] (charCode ${code}) is outside the printable ASCII contract [${ASCII_PRINTABLE_MIN}, ${ASCII_PRINTABLE_MAX}].`
      );
    }
    bytes[i] = code;
  }
  return bytes;
}

export function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function compareNativeAndJsResult(algorithmId, nativeResult, jsResult) {
  if (!nativeResult || !jsResult) return { match: false, reason: 'Missing result object' };

  switch (algorithmId) {
    case 'bubble-sort':
    case 'merge-sort':
    case 'move-zeroes':
      return arraysEqual(nativeResult.array, jsResult.array)
        ? { match: true }
        : { match: false, reason: `Array mismatch: WASM=${JSON.stringify(nativeResult.array)} vs JS=${JSON.stringify(jsResult.array)}` };
    case 'linear-search':
    case 'binary-search-iterative':
      return nativeResult.index === jsResult.index
        ? { match: true }
        : { match: false, reason: `Index mismatch: WASM=${nativeResult.index} vs JS=${jsResult.index}` };
    case 'pair-with-target-sum':
      return nativeResult.found === jsResult.found &&
        nativeResult.left === jsResult.left &&
        nativeResult.right === jsResult.right
        ? { match: true }
        : { match: false, reason: `Pair mismatch: WASM=${JSON.stringify(nativeResult)} vs JS=${JSON.stringify(jsResult)}` };
    case 'maximum-sum-subarray-k':
      return nativeResult.found === jsResult.found &&
        nativeResult.start === jsResult.start &&
        nativeResult.end === jsResult.end &&
        nativeResult.sum === jsResult.sum
        ? { match: true }
        : { match: false, reason: `Window sum mismatch: WASM=${JSON.stringify(nativeResult)} vs JS=${JSON.stringify(jsResult)}` };
    case 'sliding-window-maximum':
      return nativeResult.found === jsResult.found && arraysEqual(nativeResult.items, jsResult.items)
        ? { match: true }
        : { match: false, reason: `Window max mismatch: WASM=${JSON.stringify(nativeResult)} vs JS=${JSON.stringify(jsResult)}` };
    case 'knuth-morris-pratt':
      return arraysEqual(nativeResult.matches, jsResult.matches)
        ? { match: true }
        : { match: false, reason: `KMP matches mismatch: WASM=${JSON.stringify(nativeResult.matches)} vs JS=${JSON.stringify(jsResult.matches)}` };
    case 'manachers-algorithm':
      return nativeResult.found === jsResult.found &&
        nativeResult.start === jsResult.start &&
        nativeResult.end === jsResult.end &&
        nativeResult.length === jsResult.length
        ? { match: true }
        : { match: false, reason: `Palindrome mismatch: WASM=${JSON.stringify(nativeResult)} vs JS=${JSON.stringify(jsResult)}` };
    default:
      return { match: false, reason: `Unsupported WASM parity check for ${algorithmId}` };
  }
}
