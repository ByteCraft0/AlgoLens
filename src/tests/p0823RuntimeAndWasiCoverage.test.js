import { describe, it, expect } from 'vitest';
import {
  createRestrictedWasiHost,
  validateWasiMemoryLimits,
  validateWasiModuleImports,
  WASI_ERRNO,
} from '../execution/sandbox/wasiHost.js';
import {
  buildCacheKey,
  createMemoryCacheBackend,
  createRuntimeCache,
  isQuotaExceededError,
} from '../execution/runtimes/runtimeCache.js';

describe('P08.23 WASI Sandbox Host & Runtime Cache Coverage', () => {
  it('exercises restricted WASI syscalls, memory reads/writes, and security denials', () => {
    const host = createRestrictedWasiHost({
      stdin: 'hello\n',
      args: ['prog.wasm', '--flag'],
      maxOutputChars: 128,
    });

    const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 });
    const dv = new DataView(memory.buffer);
    const bytes = new Uint8Array(memory.buffer);
    const instance = { exports: { memory, _start: () => {} } };

    // Bind instance via start
    const startRes = host.start(instance);
    expect(startRes.exitCode).toBe(0);

    // args_sizes_get & args_get
    expect(host.wasiImport.args_sizes_get(0, 4)).toBe(WASI_ERRNO.SUCCESS);
    expect(dv.getUint32(0, true)).toBe(2);
    expect(host.wasiImport.args_get(16, 64)).toBe(WASI_ERRNO.SUCCESS);

    // environ_sizes_get & environ_get
    expect(host.wasiImport.environ_sizes_get(0, 4)).toBe(WASI_ERRNO.SUCCESS);
    expect(dv.getUint32(0, true)).toBe(0);
    expect(host.wasiImport.environ_get(16, 64)).toBe(WASI_ERRNO.SUCCESS);

    // fd_write to stdout (fd=1)
    const msg = new TextEncoder().encode('WASI_OK\n');
    bytes.set(msg, 256);
    dv.setUint32(128, 256, true);
    dv.setUint32(132, msg.length, true);
    expect(host.wasiImport.fd_write(1, 128, 1, 140)).toBe(WASI_ERRNO.SUCCESS);
    expect(dv.getUint32(140, true)).toBe(msg.length);

    // fd_read from stdin (fd=0)
    dv.setUint32(128, 512, true);
    dv.setUint32(132, 16, true);
    expect(host.wasiImport.fd_read(0, 128, 1, 140)).toBe(WASI_ERRNO.SUCCESS);
    expect(dv.getUint32(140, true)).toBe(6);

    // Denied/unsupported fds and syscalls
    expect(host.wasiImport.fd_prestat_get(3, 0)).toBe(WASI_ERRNO.EBADF);
    expect(host.wasiImport.fd_prestat_dir_name(3, 0, 10)).toBe(WASI_ERRNO.EBADF);
    expect(host.wasiImport.fd_fdstat_get(1, 200)).toBe(WASI_ERRNO.SUCCESS);
    expect(host.wasiImport.fd_fdstat_get(9, 200)).toBe(WASI_ERRNO.EBADF);
    expect(host.wasiImport.fd_seek(0, 0n, 0, 200)).toBe(WASI_ERRNO.ESPIPE);
    expect(host.wasiImport.fd_close(1)).toBe(WASI_ERRNO.SUCCESS);
    expect(host.wasiImport.clock_res_get(0, 200)).toBe(WASI_ERRNO.SUCCESS);
    expect(host.wasiImport.clock_time_get(0, 0n, 200)).toBe(WASI_ERRNO.SUCCESS);
    expect(host.wasiImport.random_get(300, 16)).toBe(WASI_ERRNO.SUCCESS);
    expect(host.wasiImport.sched_yield()).toBe(WASI_ERRNO.SUCCESS);
  });

  it('rejects malformed WASM headers and unallowlisted imports', async () => {
    expect(validateWasiMemoryLimits(new Uint8Array([1, 2, 3])).valid).toBe(false);

    // Minimal valid WASM module with 1 unapproved import: env.hack()
    const wasm = new Uint8Array([
      0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
      0x01, 0x04, 0x01, 0x60, 0x00, 0x00, // type () -> ()
      0x02, 0x0c, 0x01, 0x03, 0x65, 0x6e, 0x76, 0x04, 0x68, 0x61, 0x63, 0x6b, 0x00, 0x00, // import env.hack
    ]);
    const mod = await WebAssembly.compile(wasm);
    const check = validateWasiModuleImports(mod);
    expect(check.valid).toBe(false);
    expect(check.rejected).toContain('env.hack');
  });

  it('exercises runtimeCache CRUD, integrity verification, and quota detection', async () => {
    expect(buildCacheKey('clang-wasi', '1.0', 'a.wasm')).toBe('clang-wasi@1.0:a.wasm');
    expect(isQuotaExceededError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isQuotaExceededError({ message: 'Storage limit' })).toBe(true);
    expect(isQuotaExceededError(null)).toBe(false);

    const backend = createMemoryCacheBackend();
    const cache = createRuntimeCache({ backend });
    const data = new Uint8Array([1, 2, 3, 4]);
    // Compute SHA-256 hex for [1,2,3,4]
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const sha256 = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');

    const asset = { key: 'test.bin', filename: 'test.bin', sha256, bytes: data.byteLength };
    await cache.writeVerifiedAsset('clang-wasi', '1.0', asset, data);

    const hit = await cache.readVerifiedAsset('clang-wasi', '1.0', asset);
    expect(hit.hit).toBe(true);
    expect(hit.bytes).toEqual(data);

    const inspectOk = await cache.inspectManifestCache({
      id: 'clang-wasi',
      compilerVersion: '1.0',
      assets: [asset],
    });
    expect(inspectOk.installed).toBe(true);
    expect(inspectOk.cachedBytes).toBe(4);

    // Tampered sha256 should return hit:false, corrupted:true and evict
    const bad = await cache.readVerifiedAsset('clang-wasi', '1.0', { ...asset, sha256: '0'.repeat(64) });
    expect(bad.hit).toBe(false);
    expect(bad.corrupted).toBe(true);
    expect(await backend.listKeysByPrefix('clang-wasi@')).toHaveLength(0);

    await cache.writeVerifiedAsset('clang-wasi', '1.0', asset, data);
    const cleared = await cache.clearRuntime('clang-wasi', '1.0');
    expect(cleared.removedCount).toBe(1);
  });
});
