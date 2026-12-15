/**
 * @file wasiHost.js
 * Restricted WASI preview1 host for executing compiled C99 and C++17 WebAssembly modules.
 *
 * Security boundaries:
 * - Strict import allowlist: rejects any module importing unapproved namespaces or host functions.
 * - No host filesystem access (fd_prestat_get returns EBADF).
 * - No network, DOM, localStorage, IndexedDB, or auth-token access.
 * - Bounded stdout/stderr capture to prevent memory exhaustion.
 */

export const WASI_ERRNO = Object.freeze({
  SUCCESS: 0,
  EBADF: 8,
  EINVAL: 28,
  ENOSYS: 52,
  ESPIPE: 70,
});

export const ALLOWED_WASI_IMPORTS = new Set([
  'args_get',
  'args_sizes_get',
  'clock_res_get',
  'clock_time_get',
  'environ_get',
  'environ_sizes_get',
  'fd_close',
  'fd_fdstat_get',
  'fd_prestat_get',
  'fd_prestat_dir_name',
  'fd_read',
  'fd_seek',
  'fd_write',
  'proc_exit',
  'random_get',
  'sched_yield',
]);

export const WASI_MEMORY_PAGE_BYTES = 64 * 1024;
export const WASI_MAX_LINEAR_MEMORY_BYTES = 64 * 1024 * 1024;

function readU32Leb(bytes, cursor, limit) {
  let value = 0;
  let shift = 0;
  for (let i = 0; i < 5; i += 1) {
    if (cursor.offset >= limit) throw new Error('Truncated WebAssembly unsigned integer.');
    const byte = bytes[cursor.offset++];
    if (i === 4 && (byte & 0xf0) !== 0) throw new Error('WebAssembly unsigned integer exceeds 32 bits.');
    value |= (byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) return value >>> 0;
    shift += 7;
  }
  throw new Error('Malformed WebAssembly unsigned integer.');
}

/**
 * Validate defined linear-memory maxima before instantiation. Imported memories are
 * rejected separately by validateWasiModuleImports because the host provides functions only.
 */
export function validateWasiMemoryLimits(wasmBytes, maximumBytes = WASI_MAX_LINEAR_MEMORY_BYTES) {
  const bytes = wasmBytes instanceof Uint8Array ? wasmBytes : new Uint8Array(wasmBytes);
  const magicAndVersion = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  if (bytes.length < 8 || magicAndVersion.some((byte, index) => bytes[index] !== byte)) {
    return { valid: false, reason: 'Malformed or unsupported WebAssembly module header.', memories: [] };
  }
  const cursor = { offset: 8 };
  const memories = [];
  let totalMaximumBytes = 0;

  function readLimits(sectionEnd, isImported) {
    const flags = readU32Leb(bytes, cursor, sectionEnd);
    if ((flags & ~0x07) !== 0 || (flags & 0x06) !== 0) {
      throw new Error('Shared or memory64 linear memory is not permitted.');
    }
    const minimumPages = readU32Leb(bytes, cursor, sectionEnd);
    if ((flags & 0x01) === 0) throw new Error('WebAssembly linear memory has no declared maximum.');
    const maximumPages = readU32Leb(bytes, cursor, sectionEnd);
    const maximumMemoryBytes = maximumPages * WASI_MEMORY_PAGE_BYTES;
    if (!Number.isSafeInteger(maximumMemoryBytes) || maximumMemoryBytes > maximumBytes) {
      throw new Error(`WebAssembly linear memory maximum exceeds ${maximumBytes} bytes.`);
    }
    if (minimumPages > maximumPages) throw new Error('WebAssembly linear-memory minimum exceeds its maximum.');
    totalMaximumBytes += maximumMemoryBytes;
    if (totalMaximumBytes > maximumBytes) {
      throw new Error(`Aggregate WebAssembly linear-memory maxima exceed ${maximumBytes} bytes.`);
    }
    memories.push({ minimumPages, maximumPages, maximumBytes: maximumMemoryBytes, imported: isImported });
  }

  function skipName(sectionEnd) {
    const len = readU32Leb(bytes, cursor, sectionEnd);
    if (cursor.offset + len > sectionEnd) throw new Error('Truncated WebAssembly name.');
    cursor.offset += len;
  }

  try {
    while (cursor.offset < bytes.length) {
      const sectionId = bytes[cursor.offset++];
      const sectionSize = readU32Leb(bytes, cursor, bytes.length);
      const sectionEnd = cursor.offset + sectionSize;
      if (sectionEnd > bytes.length) throw new Error('Truncated WebAssembly section.');
      if (sectionId === 2) {
        const count = readU32Leb(bytes, cursor, sectionEnd);
        for (let i = 0; i < count; i += 1) {
          skipName(sectionEnd); // module
          skipName(sectionEnd); // field
          if (cursor.offset >= sectionEnd) throw new Error('Truncated WebAssembly import.');
          const kind = bytes[cursor.offset++];
          if (kind === 0x00) {
            readU32Leb(bytes, cursor, sectionEnd); // typeidx
          } else if (kind === 0x01) {
            cursor.offset += 1; // elemtype
            const flags = readU32Leb(bytes, cursor, sectionEnd);
            readU32Leb(bytes, cursor, sectionEnd);
            if (flags & 0x01) readU32Leb(bytes, cursor, sectionEnd);
          } else if (kind === 0x02) {
            readLimits(sectionEnd, true);
          } else if (kind === 0x03) {
            cursor.offset += 2; // valtype + mut
          } else {
            throw new Error('Unknown WebAssembly import kind.');
          }
        }
      } else if (sectionId === 5) {
        const count = readU32Leb(bytes, cursor, sectionEnd);
        for (let i = 0; i < count; i += 1) {
          readLimits(sectionEnd, false);
        }
        if (cursor.offset !== sectionEnd) throw new Error('Malformed WebAssembly memory section.');
      }
      cursor.offset = sectionEnd;
    }
  } catch (error) {
    return { valid: false, reason: error instanceof Error ? error.message : 'Invalid WebAssembly memory limits.', memories };
  }
  return { valid: true, reason: null, memories, totalMaximumBytes };
}

export class WasiExitError extends Error {
  constructor(code) {
    super(`Program exited with status ${code}`);
    this.name = 'WasiExitError';
    this.exitCode = code;
  }
}

/**
 * Validates that a compiled WebAssembly.Module only imports allowlisted WASI preview1 functions.
 */
export function validateWasiModuleImports(wasmModule) {
  const imports = WebAssembly.Module.imports(wasmModule);
  const rejected = [];
  for (const imp of imports) {
    if (imp.kind !== 'function' || imp.module !== 'wasi_snapshot_preview1' || !ALLOWED_WASI_IMPORTS.has(imp.name)) {
      rejected.push(`${imp.module}.${imp.name}`);
    }
  }
  if (rejected.length > 0) {
    return {
      valid: false,
      rejected,
      reason: `Rejected unapproved WebAssembly imports: ${rejected.join(', ')}`,
    };
  }
  return { valid: true, rejected: [], reason: null };
}

export function createRestrictedWasiHost({
  stdin = '',
  args = ['program.wasm'],
  maxOutputChars = 16384,
} = {}) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const stdinBytes = encoder.encode(String(stdin ?? '')).subarray(0, 4096);
  const outputLimit = Math.max(1, Math.min(Number(maxOutputChars) || 16384, 16384));
  let stdinOffset = 0;

  let stdoutText = '';
  let stderrText = '';
  let stdoutTruncated = false;
  let stderrTruncated = false;
  let memory = null;
  let exitCode = 0;

  const encodedArgs = args.map((a) => encoder.encode(`${String(a)}\0`));

  function appendOutput(target, chunkBytes) {
    const text = decoder.decode(chunkBytes, { stream: true });
    if (target === 1) {
      if (stdoutTruncated) return;
      const remaining = outputLimit - stdoutText.length;
      if (remaining <= 0) {
        stdoutTruncated = true;
        return;
      }
      if (text.length > remaining) {
        stdoutText += text.slice(0, remaining);
        stdoutTruncated = true;
      } else {
        stdoutText += text;
      }
    } else if (target === 2) {
      if (stderrTruncated) return;
      const remaining = outputLimit - stderrText.length;
      if (remaining <= 0) {
        stderrTruncated = true;
        return;
      }
      if (text.length > remaining) {
        stderrText += text.slice(0, remaining);
        stderrTruncated = true;
      } else {
        stderrText += text;
      }
    }
  }

  function view() {
    if (!memory) {
      throw new Error('WASI host memory not bound.');
    }
    return new DataView(memory.buffer);
  }

  function u8() {
    if (!memory) {
      throw new Error('WASI host memory not bound.');
    }
    return new Uint8Array(memory.buffer);
  }

  const wasiImport = {
    args_sizes_get(argcPtr, argvBufSizePtr) {
      const dv = view();
      dv.setUint32(argcPtr, encodedArgs.length, true);
      const totalBuf = encodedArgs.reduce((acc, item) => acc + item.byteLength, 0);
      dv.setUint32(argvBufSizePtr, totalBuf, true);
      return WASI_ERRNO.SUCCESS;
    },

    args_get(argvPtr, argvBufPtr) {
      const dv = view();
      const mem = u8();
      let bufCursor = argvBufPtr;
      for (let i = 0; i < encodedArgs.length; i += 1) {
        dv.setUint32(argvPtr + i * 4, bufCursor, true);
        mem.set(encodedArgs[i], bufCursor);
        bufCursor += encodedArgs[i].byteLength;
      }
      return WASI_ERRNO.SUCCESS;
    },

    environ_sizes_get(environCountPtr, environBufSizePtr) {
      const dv = view();
      dv.setUint32(environCountPtr, 0, true);
      dv.setUint32(environBufSizePtr, 0, true);
      return WASI_ERRNO.SUCCESS;
    },

    environ_get() {
      return WASI_ERRNO.SUCCESS;
    },

    clock_res_get(clockId, resolutionPtr) {
      const dv = view();
      if (clockId === 0 || clockId === 1) {
        dv.setBigUint64(resolutionPtr, 1_000_000n, true);
        return WASI_ERRNO.SUCCESS;
      }
      return WASI_ERRNO.EINVAL;
    },

    clock_time_get(clockId, _precision, timePtr) {
      const dv = view();
      if (clockId === 0) {
        dv.setBigUint64(timePtr, BigInt(Date.now()) * 1_000_000n, true);
        return WASI_ERRNO.SUCCESS;
      }
      if (clockId === 1) {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        dv.setBigUint64(timePtr, BigInt(Math.floor(nowMs * 1_000_000)), true);
        return WASI_ERRNO.SUCCESS;
      }
      return WASI_ERRNO.EINVAL;
    },

    fd_close(fd) {
      if (fd <= 2) return WASI_ERRNO.SUCCESS;
      return WASI_ERRNO.EBADF;
    },

    fd_fdstat_get(fd, statPtr) {
      if (fd < 0 || fd > 2) return WASI_ERRNO.EBADF;
      const dv = view();
      // filetype = 2 (CHARACTER_DEVICE), flags = 0, rights = 0
      dv.setUint8(statPtr, 2);
      dv.setUint16(statPtr + 2, 0, true);
      dv.setBigUint64(statPtr + 8, 0n, true);
      dv.setBigUint64(statPtr + 16, 0n, true);
      return WASI_ERRNO.SUCCESS;
    },

    fd_prestat_get() {
      return WASI_ERRNO.EBADF;
    },

    fd_prestat_dir_name() {
      return WASI_ERRNO.EBADF;
    },

    fd_read(fd, iovsPtr, iovsLen, nreadPtr) {
      if (fd !== 0) return WASI_ERRNO.EBADF;
      const dv = view();
      const mem = u8();
      let totalRead = 0;

      for (let i = 0; i < iovsLen; i += 1) {
        const bufPtr = dv.getUint32(iovsPtr + i * 8, true);
        const bufLen = dv.getUint32(iovsPtr + i * 8 + 4, true);
        if (bufLen === 0) continue;
        const available = stdinBytes.byteLength - stdinOffset;
        if (available <= 0) break;
        const toCopy = Math.min(bufLen, available);
        mem.set(stdinBytes.subarray(stdinOffset, stdinOffset + toCopy), bufPtr);
        stdinOffset += toCopy;
        totalRead += toCopy;
      }

      dv.setUint32(nreadPtr, totalRead, true);
      return WASI_ERRNO.SUCCESS;
    },

    fd_seek() {
      return WASI_ERRNO.ESPIPE;
    },

    fd_write(fd, iovsPtr, iovsLen, nwrittenPtr) {
      if (fd !== 1 && fd !== 2) return WASI_ERRNO.EBADF;
      const dv = view();
      const mem = u8();
      let totalWritten = 0;

      for (let i = 0; i < iovsLen; i += 1) {
        const bufPtr = dv.getUint32(iovsPtr + i * 8, true);
        const bufLen = dv.getUint32(iovsPtr + i * 8 + 4, true);
        if (bufLen > 0) {
          appendOutput(fd, mem.subarray(bufPtr, bufPtr + bufLen));
          totalWritten += bufLen;
        }
      }

      dv.setUint32(nwrittenPtr, totalWritten, true);
      return WASI_ERRNO.SUCCESS;
    },

    proc_exit(code) {
      exitCode = Number(code) | 0;
      throw new WasiExitError(exitCode);
    },

    random_get(bufPtr, bufLen) {
      const mem = u8();
      const slice = mem.subarray(bufPtr, bufPtr + bufLen);
      if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
        globalThis.crypto.getRandomValues(slice);
      } else {
        for (let i = 0; i < slice.length; i += 1) {
          slice[i] = Math.floor(Math.random() * 256);
        }
      }
      return WASI_ERRNO.SUCCESS;
    },

    sched_yield() {
      return WASI_ERRNO.SUCCESS;
    },
  };

  function start(instance) {
    if (!instance?.exports?.memory) {
      throw new Error('Compiled WebAssembly module does not export linear memory.');
    }
    memory = instance.exports.memory;
    if (typeof instance.exports._start !== 'function') {
      throw new Error('Compiled WebAssembly module does not export _start entry point.');
    }
    try {
      instance.exports._start();
    } catch (err) {
      if (err instanceof WasiExitError) {
        exitCode = err.exitCode;
      } else {
        throw err;
      }
    }
    return {
      exitCode,
      stdout: stdoutTruncated ? `${stdoutText}\n[Output truncated to sandbox limit]` : stdoutText,
      stderr: stderrTruncated ? `${stderrText}\n[Stderr truncated to sandbox limit]` : stderrText,
    };
  }

  return {
    wasiImport,
    start,
    getMemoryBytes: () => (memory ? memory.buffer.byteLength : null),
  };
}
