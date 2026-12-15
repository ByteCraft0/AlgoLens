/**
 * @file localClangAdapter.js
 * Shared local browser-native compilation & WASI execution adapter for ISO C99 and ISO C++17.
 */

import {
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from '../executionContract.js';
import { HYBRID_EXECUTION_LIMITS } from '../executionLimits.js';
import { RUNTIME_LIFECYCLE } from '../runtimes/runtimeManager.js';
import { getRuntimeManifestById } from '../runtimes/runtimeManifest.js';

export function createLocalClangAdapter({
  languageId,
  runtimeManager,
  createCompilerWorker,
  createExecutionWorker,
} = {}) {
  const isCpp = languageId === 'cpp';
  const manifest = getRuntimeManifestById('clang-wasi');
  const languageStandard = isCpp ? 'ISO C++17' : 'ISO C99';

  let compilerWorker = null;
  let activeExecWorker = null;
  let activeTimer = null;
  let activeReject = null;
  let cancelledByUser = false;
  let disposed = false;
  let operationSeq = 0;

  function clearActiveTimer() {
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
  }

  function defaultCreateCompilerWorker() {
    return new Worker(new URL('../workers/clangCompiler.worker.js', import.meta.url), {
      type: 'module',
    });
  }

  function defaultCreateExecutionWorker() {
    return new Worker(new URL('../workers/wasmExecution.worker.js', import.meta.url), {
      type: 'module',
    });
  }

  function terminateWorkers() {
    clearActiveTimer();
    if (compilerWorker) {
      compilerWorker.terminate();
      compilerWorker = null;
    }
    if (activeExecWorker) {
      activeExecWorker.terminate();
      activeExecWorker = null;
    }
  }

  function runWorkerTask(worker, payload, timeoutMs, expectedType, onTimeout, phaseLabel = 'Execution') {
    return new Promise((resolve, reject) => {
      activeReject = reject;
      let settled = false;

      const finish = (fn, val) => {
        if (settled) return;
        settled = true;
        clearActiveTimer();
        activeReject = null;
        worker.removeEventListener('message', onMsg);
        worker.removeEventListener('error', onErr);
        fn(val);
      };

      const onMsg = (ev) => {
        const data = ev.data || {};
        if (data.type === expectedType && data.requestId === payload.requestId) {
          finish(resolve, data);
        }
      };

      const onErr = (err) => {
        finish(reject, new Error(err?.message || 'Worker execution failed.'));
      };

      worker.addEventListener('message', onMsg);
      worker.addEventListener('error', onErr);

      activeTimer = setTimeout(() => {
        onTimeout?.();
        const timeoutErr = new Error(`${phaseLabel} timed out after ${timeoutMs} ms.`);
        timeoutErr.isTimeout = true;
        finish(reject, timeoutErr);
      }, timeoutMs);

      worker.postMessage(payload);
    });
  }

  async function execute(request) {
    if (disposed) {
      return normalizeExecutionResult(
        {
          ok: false,
          cancelled: true,
          status: EXECUTION_STATUS.CANCELLED,
          error: 'Local C/C++ adapter has been disposed.',
        },
        {
          requestId: request?.requestId,
          languageId,
          runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }
    const operationId = ++operationSeq;
    cancelledByUser = false;
    const ensureCurrent = () => {
      if (operationId !== operationSeq) throw new DOMException('Execution superseded.', 'AbortError');
    };
    const entry =
      request.sourceFiles.find((f) => f.name === request.entryFile) || request.sourceFiles[0];
    const source = entry?.content || '';

    const state = runtimeManager?.getState('clang-wasi');
    if (!state || state.status !== RUNTIME_LIFECYCLE.READY) {
      const reason =
        state?.status === RUNTIME_LIFECYCLE.UNAVAILABLE
          ? state.error || 'Browser does not support required WebAssembly features.'
          : 'C/C++ compiler toolchain is not installed. Open Runtime Manager to install (~100 MB, cached offline).';
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: reason,
        },
        {
          requestId: request.requestId,
          languageId,
          runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    let assetsObj = {};
    try {
      const assetMap = await runtimeManager.loadVerifiedAssets('clang-wasi');
      ensureCurrent();
      assetsObj = Object.fromEntries(assetMap.entries());
    } catch (err) {
      if (operationId !== operationSeq) {
        return normalizeExecutionResult({ ok: false, cancelled: true, status: EXECUTION_STATUS.CANCELLED }, {
          requestId: request.requestId, languageId, runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion, languageStandard, executionLocation: EXECUTION_LOCATION.LOCAL,
        });
      }
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: err instanceof Error ? err.message : 'Verified runtime assets unavailable.',
        },
        {
          requestId: request.requestId,
          languageId,
          runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    try {
      ensureCurrent();
      runtimeManager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.COMPILING, `Compiling ${entry.name}...`);
      terminateWorkers();
      compilerWorker = (createCompilerWorker || defaultCreateCompilerWorker)();

      const compileRes = await runWorkerTask(
        compilerWorker,
        {
          type: 'compile',
          requestId: request.requestId,
          languageId,
          source,
          sourceFiles: request.sourceFiles,
          entryFile: entry.name,
          assets: assetsObj,
        },
        HYBRID_EXECUTION_LIMITS.LOCAL_COMPILE_TIMEOUT_MS || 30000,
        'compile-result',
        () => {
          compilerWorker?.terminate();
          compilerWorker = null;
        },
        'C/C++ compilation'
      );
      ensureCurrent();

      compilerWorker?.terminate();
      compilerWorker = null;
      assetsObj = null;

      if (cancelledByUser) {
        throw new DOMException('Compilation cancelled by user.', 'AbortError');
      }

      if (!compileRes.ok || !compileRes.wasmBytes) {
        runtimeManager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');
        return normalizeExecutionResult(
          {
            ok: false,
            status: EXECUTION_STATUS.COMPILE_ERROR,
            stderr: compileRes.stderr || 'Compilation failed.',
            compilerDiagnostics: compileRes.diagnostics || [],
            compileDurationMs: compileRes.compileDurationMs,
            error: compileRes.stderr || 'Compilation failed.',
          },
          {
            requestId: request.requestId,
            languageId,
            runtimeName: manifest.name,
            runtimeVersion: manifest.compilerVersion,
            languageStandard,
            executionLocation: EXECUTION_LOCATION.LOCAL,
          }
        );
      }

      runtimeManager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.EXECUTING, `Executing ${entry.name}...`);
      activeExecWorker = (createExecutionWorker || defaultCreateExecutionWorker)();

      const execRes = await runWorkerTask(
        activeExecWorker,
        {
          type: 'execute',
          requestId: request.requestId,
          wasmBytes: compileRes.wasmBytes,
          stdin: request.stdin || '',
          maxOutputChars: HYBRID_EXECUTION_LIMITS.MAX_OUTPUT_CHARS,
        },
        HYBRID_EXECUTION_LIMITS.LOCAL_WASM_EXEC_TIMEOUT_MS || 5000,
        'execute-result',
        () => {
          activeExecWorker?.terminate();
          activeExecWorker = null;
        }
      );
      ensureCurrent();

      activeExecWorker?.terminate();
      activeExecWorker = null;
      runtimeManager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');

      return normalizeExecutionResult(
        {
          ok: execRes.ok,
          status: execRes.ok ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.RUNTIME_ERROR,
          stdout: execRes.stdout,
          stderr: execRes.stderr,
          exitCode: execRes.exitCode,
          compilerDiagnostics: compileRes.diagnostics || [],
          compileDurationMs: compileRes.compileDurationMs,
          executionDurationMs: execRes.executionDurationMs,
          memoryUsageBytes: typeof execRes.memoryUsageBytes === 'number' ? execRes.memoryUsageBytes : 'N/A',
          error: execRes.error,
        },
        {
          requestId: request.requestId,
          languageId,
          runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    } catch (err) {
      if (operationId !== operationSeq) {
        return normalizeExecutionResult({
          ok: false, cancelled: true, cancellationConfirmed: true,
          status: EXECUTION_STATUS.CANCELLED, error: 'Execution cancelled or superseded.',
        }, {
          requestId: request.requestId, languageId, runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion, languageStandard, executionLocation: EXECUTION_LOCATION.LOCAL,
        });
      }
      terminateWorkers();
      runtimeManager.setPhase('clang-wasi', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');

      if (cancelledByUser || err?.name === 'AbortError') {
        return normalizeExecutionResult(
          {
            ok: false,
            cancelled: true,
            cancellationConfirmed: true,
            status: EXECUTION_STATUS.CANCELLED,
            error: 'Execution cancelled by user.',
          },
          {
            requestId: request.requestId,
            languageId,
            runtimeName: manifest.name,
            runtimeVersion: manifest.compilerVersion,
            languageStandard,
            executionLocation: EXECUTION_LOCATION.LOCAL,
          }
        );
      }

      const msg = err instanceof Error ? err.message : 'Local C/C++ execution failed.';
      const isTimeout = Boolean(err?.isTimeout) || msg.toLowerCase().includes('timed out');
      return normalizeExecutionResult(
        {
          ok: false,
          timeout: isTimeout,
          status: isTimeout ? EXECUTION_STATUS.TIMEOUT : EXECUTION_STATUS.RUNTIME_ERROR,
          error: msg,
        },
        {
          requestId: request.requestId,
          languageId,
          runtimeName: manifest.name,
          runtimeVersion: manifest.compilerVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    }
  }

  function cancel() {
    operationSeq += 1;
    cancelledByUser = true;
    terminateWorkers();
    if (activeReject) {
      const rej = activeReject;
      activeReject = null;
      rej(new DOMException('Execution cancelled by user.', 'AbortError'));
    }
    runtimeManager?.setPhase('clang-wasi', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');
    return { confirmed: true, mode: 'local_worker_terminated' };
  }

  function dispose() {
    disposed = true;
    cancel();
  }

  return {
    id: isCpp ? 'local-cpp' : 'local-c',
    execute,
    cancel,
    dispose,
  };
}
