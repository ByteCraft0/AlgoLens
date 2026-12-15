/**
 * @file executionController.js
 * Unified, provider-independent local execution scheduler and controller (P07.6).
 * Prevents duplicate concurrent runs, enforces stale-result protection,
 * manages cancellation, and integrates with RuntimeManager and account-change cleanup.
 */

import {
  createExecutionRequest,
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from './executionContract.js';
import { createExecutionRegistry } from './executionRegistry.js';
import { createLocalJsAdapter } from './adapters/localJsAdapter.js';
import { createLocalPythonAdapter } from './adapters/localPythonAdapter.js';
import { createLocalCAdapter } from './adapters/localCAdapter.js';
import { createLocalCppAdapter } from './adapters/localCppAdapter.js';
import { createEducationalJavaAdapter } from './adapters/educationalJavaAdapter.js';
import { createRuntimeManager } from './runtimes/runtimeManager.js';
import { evaluateSubmission } from './submissionEngine.js';

export function createExecutionController(options = {}) {
  const ownsRuntimeManager = !options.runtimeManager;
  const runtimeManager = options.runtimeManager || createRuntimeManager(options.runtimeOptions);

  const jsAdapter = options.jsAdapter || createLocalJsAdapter(options.jsOptions);
  const pythonAdapter = options.pythonAdapter || createLocalPythonAdapter({ runtimeManager, ...options.pythonOptions });
  const cAdapter = options.cAdapter || createLocalCAdapter({ runtimeManager, ...options.cOptions });
  const cppAdapter = options.cppAdapter || createLocalCppAdapter({ runtimeManager, ...options.cppOptions });
  const javaAdapter = options.javaAdapter || createEducationalJavaAdapter(options.javaOptions);

  const registry = createExecutionRegistry({
    jsAdapter,
    pythonAdapter,
    cAdapter,
    cppAdapter,
    javaAdapter,
  });

  let activeSeq = 0;
  let activeSubmitSeq = 0;
  let activeAdapter = null;
  let disposed = false;
  let cancellationBlocked = false;

  function cancelledResult(
    rawParams = {},
    message = 'Execution cancelled.'
  ) {
    return normalizeExecutionResult(
      {
        ok: false,
        cancelled: true,
        cancellationConfirmed: false,
        status: EXECUTION_STATUS.CANCELLED,
        error: message,
      },
      {
        requestId: rawParams.requestId || 'cancelled',
        languageId: rawParams.languageId || 'js-subset',
        executionLocation: EXECUTION_LOCATION.NONE,
      }
    );
  }

  async function runInternal(rawParams = {}, submitSeq = null) {
    if (
      submitSeq !== null &&
      (disposed || submitSeq !== activeSubmitSeq)
    ) {
      return cancelledResult(
        rawParams,
        'Submission was cancelled or superseded.'
      );
    }
    if (disposed) {
      return normalizeExecutionResult({
        ok: false,
        cancelled: true,
        status: EXECUTION_STATUS.CANCELLED,
        error: 'Execution controller disposed.',
      });
    }

    if (cancellationBlocked) {
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.FAILED,
          error: 'Previous execution termination is unconfirmed. Reinitialize the execution controller before running again.',
        },
        {
          requestId: rawParams.requestId || 'blocked',
          languageId: rawParams.languageId || 'js-subset',
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    let request;
    try {
      request = createExecutionRequest(rawParams);
    } catch (err) {
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.FAILED,
          error: err instanceof Error ? err.message : 'Invalid execution request.',
        },
        {
          requestId: rawParams.requestId || 'invalid',
          languageId: rawParams.languageId || 'js-subset',
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    const adapter = registry.getAdapter(request.languageId);
    if (!adapter) {
      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.UNAVAILABLE,
          error: `No execution adapter registered for "${request.languageId}".`,
        },
        {
          requestId: request.requestId,
          languageId: request.languageId,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    }

    // The adapters own mutable workers and runtime state. Always cancel the prior job
    // before starting another, including runs through the same adapter.
    activeSeq += 1;
    const mySeq = activeSeq;

    const previousAdapter = activeAdapter;
    activeAdapter = null;

    if (previousAdapter) {
      try {
        const confirmation = previousAdapter.cancel?.();

        if (confirmation?.confirmed !== true) {
          cancellationBlocked = true;

          return normalizeExecutionResult(
            {
              ok: false,
              status: EXECUTION_STATUS.FAILED,
              error: 'Previous execution termination is unconfirmed. Reinitialize the execution controller before running again.',
            },
            {
              requestId: request.requestId,
              languageId: request.languageId,
              executionLocation: EXECUTION_LOCATION.NONE,
            }
          );
        }
      } catch {
        cancellationBlocked = true;
        return normalizeExecutionResult(
          {
            ok: false,
            status: EXECUTION_STATUS.FAILED,
            error: 'Unable to cancel the previous execution safely.',
          },
          {
            requestId: request.requestId,
            languageId: request.languageId,
            executionLocation: EXECUTION_LOCATION.NONE,
          }
        );
      }
    }

    activeAdapter = adapter;
    const tTotalStart = typeof performance !== 'undefined' ? performance.now() : Date.now();

    try {
      const result = await adapter.execute(request);
      if (disposed || mySeq !== activeSeq) {
        return normalizeExecutionResult(
          {
            ok: false,
            cancelled: true,
            cancellationConfirmed: false,
            status: EXECUTION_STATUS.CANCELLED,
            error: 'Superseded by a newer execution request.',
          },
          {
            requestId: request.requestId,
            languageId: request.languageId,
            executionLocation: result.executionLocation,
          }
        );
      }
      const tTotalEnd = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        ...result,
        totalDurationMs:
          typeof result.totalDurationMs === 'number'
            ? result.totalDurationMs
            : Math.round(tTotalEnd - tTotalStart),
      };
    } catch (err) {
      if (
        disposed ||
        mySeq !== activeSeq ||
        (submitSeq !== null && submitSeq !== activeSubmitSeq) ||
        err?.name === 'AbortError'
      ) {
        return cancelledResult(request);
      }

      return normalizeExecutionResult(
        {
          ok: false,
          status: EXECUTION_STATUS.FAILED,
          error: err instanceof Error
            ? err.message
            : 'Execution failed unexpectedly.',
        },
        {
          requestId: request.requestId,
          languageId: request.languageId,
          executionLocation: EXECUTION_LOCATION.NONE,
        }
      );
    } finally {
      if (mySeq === activeSeq) {
        activeAdapter = null;
      }
    }
  }

  async function run(rawParams = {}) {
    activeSubmitSeq += 1;
    return runInternal(rawParams);
  }

  async function submit({
    languageId,
    sourceFiles,
    entryFile,
    testCases = [],
    runtimeConfig = {},
  }) {
    activeSubmitSeq += 1;
    const mySubmitSeq = activeSubmitSeq;
    return evaluateSubmission({
      controller: {
        run: (params) => runInternal(params, mySubmitSeq),
      },
      languageId,
      sourceFiles,
      entryFile,
      testCases,
      runtimeConfig,
      isCancelled: () => disposed || mySubmitSeq !== activeSubmitSeq,
    });
  }

  function cancel() {
    activeSeq += 1;
    activeSubmitSeq += 1;
    const adapter = activeAdapter;
    activeAdapter = null;

    if (!adapter) {
      return cancellationBlocked
        ? { confirmed: false, mode: 'blocked' }
        : { confirmed: true, mode: 'idle' };
    }

    try {
      const info = adapter.cancel?.();

      if (info?.confirmed !== true) {
        cancellationBlocked = true;

        return {
          confirmed: false,
          mode: 'unconfirmed',
          error: 'Execution termination could not be confirmed.',
        };
      }

      return info;
    } catch {
      cancellationBlocked = true;

      return {
        confirmed: false,
        mode: 'error',
        error: 'Execution cancellation could not be confirmed.',
      };
    }
  }

  function resetOnAccountChange() {
    const cancellation = cancel();

    let confirmed =
      cancellation.confirmed === true;

    for (const adapter of new Set([
      jsAdapter,
      pythonAdapter,
      cAdapter,
      cppAdapter,
      javaAdapter,
    ])) {
      try {
        const result =
          adapter === pythonAdapter &&
          typeof adapter.resetEnvironment === 'function'
            ? adapter.resetEnvironment()
            : adapter.cancel?.();

        if (result?.confirmed !== true) {
          confirmed = false;
        }
      } catch {
        confirmed = false;
      }
    }

    if (!confirmed) {
      cancellationBlocked = true;
    }

    return {
      confirmed,
      mode: confirmed
        ? 'account-reset'
        : 'unconfirmed',
    };
  }

  let disposalReport = null;

  function dispose() {
    if (disposalReport) return disposalReport;

    disposed = true;

    const cancellation = cancel();
    const adapterReport = registry.disposeAll();

    let runtimeManagerDisposed = null;

    if (ownsRuntimeManager) {
      try {
        runtimeManager.dispose();
        runtimeManagerDisposed = true;
      } catch {
        runtimeManagerDisposed = false;
      }
    }

    disposalReport = {
      ok:
        cancellation.confirmed === true &&
        adapterReport.ok &&
        runtimeManagerDisposed !== false,
      cancellation,
      adapters: adapterReport,
      runtimeManagerDisposed,
    };

    return disposalReport;
  }

  return {
    run,
    submit,
    cancel,
    resetOnAccountChange,
    dispose,
    getRuntimeManager: () => runtimeManager,
    getPythonAdapter: () => pythonAdapter,
    getJsAdapter: () => jsAdapter,
    getCAdapter: () => cAdapter,
    getCppAdapter: () => cppAdapter,
    getJavaAdapter: () => javaAdapter,
  };
}
