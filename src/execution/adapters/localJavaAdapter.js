/**
 * @file localJavaAdapter.js
 * Local browser-native Java adapter powered by OpenJDK javac + TeaVM WasmGC.
 * Reports Java 17 compatibility configuration honestly and enforces worker termination on timeout/cancel.
 */

import {
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from '../executionContract.js';
import { HYBRID_EXECUTION_LIMITS } from '../executionLimits.js';
import { RUNTIME_LIFECYCLE } from '../runtimes/runtimeManager.js';
import { getRuntimeManifestById } from '../runtimes/runtimeManifest.js';
import { createJavaSandboxWorker, transformVerifiedTeaVMRuntime } from '../runtimes/javaSandboxHost.js';

export function createLocalJavaAdapter({
  runtimeManager,
  createJavaWorker,
} = {}) {
  const manifest = getRuntimeManifestById('java-teavm');
  const languageStandard = 'Java 17 compatible (TeaVM WasmGC subset)';

  let activeWorker = null;
  let activeTimer = null;
  let activeReject = null;
  let cancelledByUser = false;
  let operationSeq = 0;

  function clearActiveTimer() {
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
  }

  function defaultCreateJavaWorker() {
    if (typeof document !== 'undefined') {
      return createJavaSandboxWorker();
    }
    return new Worker(new URL('../workers/javaRuntime.worker.js', import.meta.url), {
      type: 'module',
    });
  }

  function terminateWorker() {
    clearActiveTimer();
    if (activeWorker) {
      activeWorker.terminate();
      activeWorker = null;
    }
  }

  async function execute(request) {
    const operationId = ++operationSeq;
    cancelledByUser = false;
    const ensureCurrent = () => {
      if (operationId !== operationSeq) throw new DOMException('Execution superseded.', 'AbortError');
    };
    const entry =
      request.sourceFiles.find((f) => f.name === request.entryFile) || request.sourceFiles[0];
    const entryName = entry?.name || 'Main.java';
    const mainClass = entryName.replace(/\.java$/i, '') || 'Main';

    const state = runtimeManager?.getState('java-teavm');
    if (!manifest.executionEnabled || !state || state.status !== RUNTIME_LIFECYCLE.READY) {
      const reason =
        manifest.disabledReason || (state?.status === RUNTIME_LIFECYCLE.UNAVAILABLE
          ? state.error || 'Browser does not support WasmGC (requires Chrome 119+, Edge 119+, Firefox 120+, or Safari 18.2+).'
          : 'Java compiler & WasmGC runtime is not installed. Open Runtime Manager to install (~8 MB, cached offline).');
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: reason,
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    let assetsObj = {};
    try {
      const assetMap = await runtimeManager.loadVerifiedAssets('java-teavm');
      ensureCurrent();
      assetsObj = Object.fromEntries(assetMap.entries());
      const runtimeBytes = assetsObj['teavm/compiler.wasm-runtime.js'] || assetsObj['compiler.wasm-runtime.js'];
      if (runtimeBytes) {
        const transformed = await transformVerifiedTeaVMRuntime(runtimeBytes);
        ensureCurrent();
        assetsObj['teavm/compiler.wasm-runtime.classic.js'] = transformed.bytes;
      }
    } catch (err) {
      if (operationId !== operationSeq) {
        return normalizeExecutionResult({ ok: false, cancelled: true, status: EXECUTION_STATUS.CANCELLED }, {
          requestId: request.requestId, languageId: 'java', runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion, languageStandard, executionLocation: EXECUTION_LOCATION.LOCAL,
        });
      }
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: err instanceof Error ? err.message : 'Verified Java runtime assets unavailable.',
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    const totalTimeoutMs =
      (HYBRID_EXECUTION_LIMITS.LOCAL_COMPILE_TIMEOUT_MS || 30000) +
      (HYBRID_EXECUTION_LIMITS.LOCAL_WASM_EXEC_TIMEOUT_MS || 5000);

    try {
      ensureCurrent();
      runtimeManager.setPhase('java-teavm', RUNTIME_LIFECYCLE.COMPILING, `Compiling ${entryName}...`);
      // Use a fresh worker per run for strict state isolation (no residual heap or VFS state)
      terminateWorker();
      activeWorker = (createJavaWorker || defaultCreateJavaWorker)();

      const res = await new Promise((resolve, reject) => {
        activeReject = reject;
        let settled = false;

        const finish = (fn, val) => {
          if (settled) return;
          settled = true;
          clearActiveTimer();
          activeReject = null;
          activeWorker?.removeEventListener('message', onMsg);
          activeWorker?.removeEventListener('error', onErr);
          fn(val);
        };

        const onMsg = (ev) => {
          const data = ev.data || {};
          if (data.type === 'java-result' && data.requestId === request.requestId) {
            finish(resolve, data);
          }
        };

        const onErr = (err) => {
          finish(reject, new Error(err?.message || 'Java worker failed.'));
        };

        activeWorker.addEventListener('message', onMsg);
        activeWorker.addEventListener('error', onErr);

        activeTimer = setTimeout(() => {
          terminateWorker();
          finish(reject, new Error(`Java execution timed out after ${totalTimeoutMs} ms.`));
        }, totalTimeoutMs);

        activeWorker.postMessage({
          type: 'run',
          requestId: request.requestId,
          source: entry?.content || '',
          sourceFiles: request.sourceFiles,
          entryFile: entryName,
          mainClass,
          stdin: request.stdin || '',
          maxOutputChars: HYBRID_EXECUTION_LIMITS.MAX_OUTPUT_CHARS,
          execTimeoutMs: HYBRID_EXECUTION_LIMITS.LOCAL_WASM_EXEC_TIMEOUT_MS || 5000,
          assets: assetsObj,
        });
      });
      ensureCurrent();

      terminateWorker();
      runtimeManager.setPhase('java-teavm', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');

      if (cancelledByUser) {
        throw new DOMException('Java execution cancelled by user.', 'AbortError');
      }

      const isCompileErr = !res.ok && res.stage === 'compile';
      const isTimeout = Boolean(res.error && String(res.error).toLowerCase().includes('timed out'));

      return normalizeExecutionResult(
        {
          ok: Boolean(res.ok),
          timeout: isTimeout,
          status: res.ok
            ? EXECUTION_STATUS.COMPLETED
            : isTimeout
              ? EXECUTION_STATUS.TIMEOUT
              : isCompileErr
                ? EXECUTION_STATUS.COMPILE_ERROR
                : EXECUTION_STATUS.RUNTIME_ERROR,
          stdout: res.stdout || '',
          stderr: res.stderr || '',
          exitCode: typeof res.exitCode === 'number' ? res.exitCode : res.ok ? 0 : 1,
          compilerDiagnostics: res.diagnostics || [],
          compileDurationMs: typeof res.compileDurationMs === 'number' ? res.compileDurationMs : 'N/A',
          executionDurationMs: typeof res.executionDurationMs === 'number' ? res.executionDurationMs : 'N/A',
          memoryUsageBytes: 'N/A',
          error: res.error || null,
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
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
          requestId: request.requestId, languageId: 'java', runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion, languageStandard, executionLocation: EXECUTION_LOCATION.LOCAL,
        });
      }
      terminateWorker();
      runtimeManager.setPhase('java-teavm', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');

      if (cancelledByUser || err?.name === 'AbortError') {
        return normalizeExecutionResult(
          {
            ok: false,
            cancelled: true,
            cancellationConfirmed: true,
            status: EXECUTION_STATUS.CANCELLED,
            error: 'Java execution cancelled by user.',
          },
          {
            requestId: request.requestId,
            languageId: 'java',
            runtimeName: manifest.name,
            runtimeVersion: manifest.runtimeVersion,
            languageStandard,
            executionLocation: EXECUTION_LOCATION.LOCAL,
          }
        );
      }

      const msg = err instanceof Error ? err.message : 'Java execution failed.';
      const isTimeout = msg.toLowerCase().includes('timed out');
      return normalizeExecutionResult(
        {
          ok: false,
          timeout: isTimeout,
          status: isTimeout ? EXECUTION_STATUS.TIMEOUT : EXECUTION_STATUS.RUNTIME_ERROR,
          error: msg,
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard,
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    }
  }

  function cancel() {
    operationSeq += 1;
    cancelledByUser = true;
    terminateWorker();
    if (activeReject) {
      const rej = activeReject;
      activeReject = null;
      rej(new DOMException('Java execution cancelled by user.', 'AbortError'));
    }
    runtimeManager?.setPhase('java-teavm', RUNTIME_LIFECYCLE.READY, 'Ready for offline local compilation & execution');
    return { confirmed: true, mode: 'local_worker_terminated' };
  }

  function dispose() {
    cancel();
  }

  return {
    id: 'local-java',
    execute,
    cancel,
    dispose,
  };
}
