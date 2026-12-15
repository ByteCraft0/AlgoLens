/**
 * @file runtimeIntegrity.js
 * Cryptographic SHA-256 integrity verification for downloaded and cached runtime assets.
 */

export function bufferToHex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export async function computeSha256Hex(data) {
  const bytes = ArrayBuffer.isView(data)
    ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    : data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : new TextEncoder().encode(String(data || ''));

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle?.digest) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
    return bufferToHex(digest);
  }

  throw new Error('Web Crypto SHA-256 digest is unavailable in this environment.');
}

export async function verifyAssetIntegrity(data, expectedSha256, expectedBytes = null) {
  const bytes = ArrayBuffer.isView(data)
    ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    : new Uint8Array(data);
  if (typeof expectedBytes === 'number' && expectedBytes > 0 && bytes.byteLength !== expectedBytes) {
    return {
      ok: false,
      reason: `Size mismatch: expected ${expectedBytes} bytes, received ${bytes.byteLength} bytes.`,
      actualBytes: bytes.byteLength,
      actualSha256: null,
    };
  }

  const actualSha256 = await computeSha256Hex(bytes);
  const normalizedExpected = String(expectedSha256 || '').toLowerCase();
  if (actualSha256 !== normalizedExpected) {
    return {
      ok: false,
      reason: `SHA-256 integrity mismatch (expected ${normalizedExpected.slice(0, 12)}..., got ${actualSha256.slice(0, 12)}...).`,
      actualBytes: bytes.byteLength,
      actualSha256,
    };
  }

  return {
    ok: true,
    reason: null,
    actualBytes: bytes.byteLength,
    actualSha256,
  };
}
