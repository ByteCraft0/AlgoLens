/**
 * @file wasmExecution.worker.js
 * Isolated Web Worker for executing compiled WASI WebAssembly modules.
 * Independently terminable for reliable timeout and user cancellation.
 */

import {
  createRestrictedWasiHost,
  validateWasiMemoryLimits,
  validateWasiModuleImports,
} from '../sandbox/wasiHost.js';

// Disable network APIs inside execution worker
const blockedNetwork = () => Promise.reject(new Error('Network access is disabled in AlgoLens WASI Sandbox.'));
try {
  self.fetch = blockedNetwork;
  self.XMLHttpRequest = function () {
    throw new Error('XMLHttpRequest is disabled in AlgoLens WASI Sandbox.');
  };
  self.WebSocket = function () {
    throw new Error('WebSocket is disabled in AlgoLens WASI Sandbox.');
  };
} catch {
  // Ignore non-configurable globals
}

self.onmessage = async (event) => {
  const { type, requestId, wasmBytes, stdin = '', maxOutputChars = 16384 } = event.data || {};
  if (type !== 'execute' || typeof requestId !== 'string' || !/^[-\w]{1,128}$/.test(requestId)) return;

  const t0 = performance.now();
  try {
    const bytes = wasmBytes instanceof Uint8Array ? wasmBytes : new Uint8Array(wasmBytes);
    if (bytes.byteLength === 0 || bytes.byteLength > 16 * 1024 * 1024 || typeof stdin !== 'string' || stdin.length > 4096 ||
        !Number.isSafeInteger(maxOutputChars) || maxOutputChars < 1 || maxOutputChars > 16384) {
      throw new Error('Invalid or oversized WASI execution request.');
    }
    const wasmModule = await WebAssembly.compile(bytes);
    const importCheck = validateWasiModuleImports(wasmModule);
    if (!importCheck.valid) {
      self.postMessage({
        type: 'execute-result',
        requestId,
        ok: false,
        stdout: '',
        stderr: importCheck.reason,
        exitCode: 1,
        executionDurationMs: Math.round(performance.now() - t0),
        memoryUsageBytes: null,
        error: importCheck.reason,
      });
      return;
    }

    const memoryCheck = validateWasiMemoryLimits(bytes);
    if (!memoryCheck.valid) {
      self.postMessage({
        type: 'execute-result',
        requestId,
        ok: false,
        stdout: '',
        stderr: memoryCheck.reason,
        exitCode: 1,
        executionDurationMs: Math.round(performance.now() - t0),
        memoryUsageBytes: null,
        error: memoryCheck.reason,
      });
      return;
    }

    const host = createRestrictedWasiHost({ stdin, maxOutputChars });
    const instance = await WebAssembly.instantiate(wasmModule, {
      wasi_snapshot_preview1: host.wasiImport,
    });

    if (instance.exports.memory && instance.exports.memory.buffer.byteLength > 64 * 1024 * 1024) {
      throw new Error('WASM memory exceeds the 64 MiB runtime limit.');
    }

    const run = host.start(instance);
    const durationMs = Math.round(performance.now() - t0);
    const memoryUsageBytes = host.getMemoryBytes();

    self.postMessage({
      type: 'execute-result',
      requestId,
      ok: run.exitCode === 0,
      stdout: run.stdout,
      stderr: run.stderr,
      exitCode: run.exitCode,
      executionDurationMs: durationMs,
      memoryUsageBytes,
      error: run.exitCode === 0 ? null : run.stderr || `Program exited with status ${run.exitCode}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'WebAssembly execution failed.';
    self.postMessage({
      type: 'execute-result',
      requestId,
      ok: false,
      stdout: '',
      stderr: msg,
      exitCode: 1,
      executionDurationMs: Math.round(performance.now() - t0),
      memoryUsageBytes: null,
      error: msg,
    });
  }
};
