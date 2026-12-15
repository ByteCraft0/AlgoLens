import { describe, it, expect, vi } from 'vitest';
import { executeWithWasmPilot } from '../algorithms/wasm/executionBridge.js';

describe('WASM initialization fallback', () => {
  it.each(['auto', 'wasm'])('falls back after an initialization rejection (%s)', async mode => {
    const runtime = { init: vi.fn(async () => { throw new Error('Load failed'); }) };
    const jsExecute = vi.fn(() => ({ array: [1, 2] }));
    const input = { array: [2, 1] };
    const result = await executeWithWasmPilot('bubble-sort', input, {
      mode, runtime, jsExecute, forceRetry: true,
    });
    expect(runtime.init).toHaveBeenCalledWith({ forceRetry: true });
    expect(jsExecute).toHaveBeenCalledTimes(1);
    expect(jsExecute).toHaveBeenCalledWith(input);
    expect(result).toMatchObject({
      backendUsed: 'javascript', fallbackUsed: true,
      nativeResult: { array: [1, 2] },
      error: 'WebAssembly runtime initialization failed.',
    });
  });

  it.each([null, undefined, false, 'invalid'])('falls back for malformed init result %s', async response => {
    const result = await executeWithWasmPilot('bubble-sort', { array: [1] }, {
      runtime: { init: async () => response },
      jsExecute: () => ({ array: [1] }),
    });
    expect(result).toMatchObject({
      backendUsed: 'javascript', fallbackUsed: true,
      nativeResult: { array: [1] },
      error: 'Invalid WebAssembly runtime response.',
    });
  });

  it('rejects a non-boolean success flag', async () => {
    const result = await executeWithWasmPilot('bubble-sort', { array: [1] }, {
      runtime: { init: async () => ({ ok: 'true', instance: {} }) },
      jsExecute: () => ({ array: [1] }),
    });
    expect(result.backendUsed).toBe('javascript');
    expect(result.fallbackUsed).toBe(true);
  });

  it('preserves fallback when optional diagnostics throw', async () => {
    const result = await executeWithWasmPilot('bubble-sort', { array: [1] }, {
      runtime: {
        init: async () => ({ ok: false, error: 'Unavailable' }),
        getSnapshot: () => { throw new Error('Diagnostics failed'); },
      },
      jsExecute: () => ({ array: [1] }),
    });
    expect(result).toMatchObject({
      fallbackUsed: true, nativeResult: { array: [1] },
      diagnostics: { runtimeError: 'Unavailable', runtimeState: 'unavailable' },
    });
  });
});
