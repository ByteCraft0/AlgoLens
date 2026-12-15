/**
 * @file educationalJavaAdapter.js
 * Public educational Java execution adapter powered by AlgoLens's bounded AST interpreter
 * inside an isolated Web Worker. Fail-closed when Web Workers are unavailable (no main-thread fallback).
 */

import {
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from '../executionContract.js';
import { JAVA_INTERPRETER_LIMITS } from '../java/javaInterpreter.js';
import { getRuntimeManifestById } from '../runtimes/runtimeManifest.js';

export function createEducationalJavaAdapter({
  createWorker,
  timeoutMs = JAVA_INTERPRETER_LIMITS.TIMEOUT_MS,
} = {}) {
  const manifest = getRuntimeManifestById('educational-java') || {
    name: 'AlgoLens Educational Java Runtime',
    runtimeVersion: '1.0.0 (Educational Subset)',
    standard: 'Educational Java Subset (Java 17 syntax)',
  };

  let active = null;
  let disposed = false;
  let terminationBlocked = false;

  function defaultCreateWorker() {
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are unavailable in this environment.');
    }
    return new Worker(new URL('../workers/javaInterpreter.worker.js', import.meta.url), {
      type: 'module',
    });
  }

  async function execute(request) {
    // Cancellation must be checked before creating a replacement worker.
    if (!disposed && !terminationBlocked) cancel();
    if (disposed || terminationBlocked) {
      return normalizeExecutionResult(
        {
          ok: false,
          cancelled: true,
          status: EXECUTION_STATUS.CANCELLED,
          error: terminationBlocked
            ? 'Previous Java worker termination is unconfirmed.'
            : 'Educational Java adapter has been disposed.',
        },
        {
          requestId: request?.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard: manifest.standard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }
    const entry =
      request.sourceFiles.find((f) => f.name === request.entryFile) || request.sourceFiles[0];
    const entryName = entry?.name || 'Main.java';

    // Fail-closed: never execute on the main thread when Web Workers are unavailable
    let worker;
    try {
      worker = (createWorker || defaultCreateWorker)();
    } catch (err) {
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: err instanceof Error
            ? `Educational Java requires Web Worker isolation: ${err.message}`
            : 'Educational Java requires Web Worker isolation.',
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard: manifest.standard,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    const operation = {
      cancel: null,
      terminated: false,
      terminate() {
        if (this.terminated) return true;

        try {
          worker.terminate();
          this.terminated = true;
          return true;
        } catch {
          terminationBlocked = true;
          return false;
        }
      },
    };
    active = operation;

    const requestedTimeout = Number(timeoutMs);
    const hardDeadlineMs = Math.max(
      1,
      Math.min(
        Number.isFinite(requestedTimeout) && requestedTimeout > 0 ? requestedTimeout : JAVA_INTERPRETER_LIMITS.TIMEOUT_MS,
        JAVA_INTERPRETER_LIMITS.TIMEOUT_MS
      )
    );
    const tStart = typeof performance !== 'undefined' ? performance.now() : Date.now();

    try {
      const res = await new Promise((resolve, reject) => {
        let timer;
        let settled = false;

        const finish = (fn, val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          worker.removeEventListener?.('message', onMsg);
          worker.removeEventListener?.('error', onErr);
          worker.removeEventListener?.('messageerror', onErr);
          fn(val);
        };

        const onMsg = (ev) => {
          const data = ev?.data || {};
          if (data.type === 'java-result' && data.requestId === request.requestId) {
            finish(resolve, data);
          }
        };

        const onErr = (err) => {
          finish(reject, new Error(err?.message || 'Educational Java worker error.'));
        };

        operation.cancel = () => finish(reject, new DOMException('Java execution cancelled.', 'AbortError'));
        worker.addEventListener?.('message', onMsg);
        worker.addEventListener?.('error', onErr);

        worker.addEventListener?.('messageerror', onErr);
        timer = setTimeout(() => {
          const timeoutErr = new Error(`Java execution timed out after ${hardDeadlineMs} ms.`);
          timeoutErr.isTimeout = true;
          finish(reject, timeoutErr);
        }, hardDeadlineMs);

        try {
          worker.postMessage({
            type: 'run',
            requestId: request.requestId,
            source: entry?.content || '',
            sourceFiles: request.sourceFiles,
            entryFile: entryName,
            stdin: request.stdin || '',
            timeoutMs: hardDeadlineMs,
            maxInstructions: JAVA_INTERPRETER_LIMITS.MAX_INSTRUCTIONS,
            maxOutputChars: JAVA_INTERPRETER_LIMITS.MAX_OUTPUT_CHARS,
            args: request.args,
          });
        } catch (error) {
          finish(reject, error);
        }
      });

      if (active !== operation) throw new DOMException('Execution superseded.', 'AbortError');

      const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - tStart);

      const succeeded = res.ok === true && res.timedOut !== true;
      const timedOut = res.timedOut === true;
      return normalizeExecutionResult(
        {
          ok: succeeded,
          status: timedOut ? EXECUTION_STATUS.TIMEOUT : succeeded ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.FAILED,
          timeout: timedOut,
          stdout: res.stdout || '',
          stderr: res.stderr || '',
          error: res.error || null,
          exitCode: typeof res.exitCode === 'number' ? res.exitCode : (succeeded ? 0 : 1),
          diagnostics: res.error
            ? [{
                severity: 'error',
                line: res.line || 1,
                column: res.column || 1,
                message: res.error,
              }]
            : [],
          executionDurationMs: typeof res.executionDurationMs === 'number' ? res.executionDurationMs : elapsed,
          totalDurationMs: elapsed,
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard: manifest.standard,
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    } catch (err) {
      const isCancelled = err?.name === 'AbortError' || active !== operation;
      const isTimeout = Boolean(err?.isTimeout);
      return normalizeExecutionResult(
        {
          ok: false,
          cancelled: isCancelled,
          timeout: isTimeout,
          status: isCancelled
            ? EXECUTION_STATUS.CANCELLED
            : isTimeout
              ? EXECUTION_STATUS.TIMEOUT
              : EXECUTION_STATUS.FAILED,
          error: isCancelled
            ? 'Java execution cancelled.'
            : err instanceof Error ? err.message : 'Java execution failed.',
          exitCode: 1,
        },
        {
          requestId: request.requestId,
          languageId: 'java',
          runtimeName: manifest.name,
          runtimeVersion: manifest.runtimeVersion,
          languageStandard: manifest.standard,
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    } finally {
      if (active === operation) active = null;
      operation.terminate();
    }
  }

  function cancel() {
    if (active) {
      const operation = active;
      active = null;
      operation.cancel?.();
      const confirmed = operation.terminate();

      return {
        confirmed,
        mode: confirmed
          ? 'worker-terminate'
          : 'unconfirmed',
      };
    }

    return {
      confirmed: !terminationBlocked,
      mode: terminationBlocked
        ? 'unconfirmed'
        : 'idle',
    };
  }

  function dispose() {
    disposed = true;
    cancel();
  }

  return {
    id: 'educational-java',
    execute,
    cancel,
    dispose,
  };
}
