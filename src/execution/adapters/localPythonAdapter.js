/**
 * @file localPythonAdapter.js
 * Adapter wrapping the null-origin sandboxed Pyodide client
 * into the unified P07.4 Hybrid Execution contract.
 */

import {
  createPythonSandboxClient,
  PYTHON_RUNTIME_STATUS,
} from '../../codestudio/pythonSandboxClient.js';
import {
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from '../executionContract.js';

export function createLocalPythonAdapter(options = {}) {
  const client = options.client || createPythonSandboxClient(options);

  let operationGeneration = 0;

  async function initialize() {
    return client.initialize();
  }

  function getStatus() {
    return client.getStatus();
  }

  function getRuntimeInfo() {
    return {
      status: client.getStatus(),
      pythonVersion: client.getVersion(),
      initDurationMs: client.getInitDurationMs(),
    };
  }

  async function execute(request) {
    const owner = ++operationGeneration;
    if (client.isAvailable?.() === false) {
      return normalizeExecutionResult(
        { ok: false, status: EXECUTION_STATUS.UNAVAILABLE, error: 'Python execution is disabled until the complete Pyodide asset graph is SHA-256 verified.' },
        { requestId: request.requestId, languageId: 'python', runtimeName: 'Pyodide WebAssembly Sandbox', runtimeVersion: '3.12 (Pyodide 0.27.4)', executionLocation: EXECUTION_LOCATION.NONE }
      );
    }
    const entry = request.sourceFiles.find((f) => f.name === request.entryFile) || request.sourceFiles[0];
    try {
      if (client.getStatus() !== PYTHON_RUNTIME_STATUS.READY) {
        await client.initialize();
      }
      if (owner !== operationGeneration) {
        throw new DOMException(
          'Python execution superseded.',
          'AbortError'
        );
      }

      const raw = await client.execute({
        source: entry?.content || '',
        sourceFiles: request.sourceFiles,
        entryFile: entry?.name || request.entryFile || 'main.py',
        rawInput: request.stdin || '',
      });
      if (owner !== operationGeneration) {
        throw new DOMException(
          'Python execution superseded.',
          'AbortError'
        );
      }

      const isSyntax = typeof raw.error === 'string' && raw.error.startsWith('SyntaxError');
      return normalizeExecutionResult(
        {
          ...raw,
          status: raw.ok
            ? EXECUTION_STATUS.COMPLETED
            : isSyntax
              ? EXECUTION_STATUS.COMPILE_ERROR
              : EXECUTION_STATUS.RUNTIME_ERROR,
          compilerDiagnostics: isSyntax ? [raw.error] : [],
          executionDurationMs: typeof raw.durationMs === 'number' ? raw.durationMs : 'N/A',
          memoryUsageBytes: typeof raw.wasmMemoryBytes === 'number' && raw.wasmMemoryBytes > 0 ? raw.wasmMemoryBytes : 'N/A',
        },
        {
          requestId: request.requestId,
          languageId: 'python',
          runtimeName: 'Pyodide WebAssembly Sandbox',
          runtimeVersion: raw.pythonVersion || client.getVersion() || '3.12 (Pyodide 0.27.4)',
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    } catch (err) {
      if (err?.name === 'AbortError') {
        return normalizeExecutionResult(
          {
            ok: false,
            cancelled: true,
            cancellationConfirmed: err.cancellationConfirmed === true,
            status: EXECUTION_STATUS.CANCELLED,
            error: err.message || 'Python execution cancelled by user.',
          },
          {
            requestId: request.requestId,
            languageId: 'python',
            runtimeName: 'Pyodide WebAssembly Sandbox',
            runtimeVersion: client.getVersion() || '3.12 (Pyodide 0.27.4)',
            executionLocation: EXECUTION_LOCATION.LOCAL,
          }
        );
      }
      const msg = err instanceof Error ? err.message : 'Python execution failed.';
      const isTimeout = msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('timed out');
      return normalizeExecutionResult(
        {
          ok: false,
          timeout: isTimeout,
          status: isTimeout ? EXECUTION_STATUS.TIMEOUT : EXECUTION_STATUS.RUNTIME_ERROR,
          error: msg,
        },
        {
          requestId: request.requestId,
          languageId: 'python',
          runtimeName: 'Pyodide WebAssembly Sandbox',
          runtimeVersion: client.getVersion() || '3.12 (Pyodide 0.27.4)',
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    }
  }

  function cancel() {
    operationGeneration += 1;

    const result = client.cancel();

    return {
      confirmed: result?.confirmed === true,
      mode: result?.confirmed === true
        ? 'local_iframe_destroyed'
        : 'unconfirmed',
    };
  }

  function resetEnvironment() {
    operationGeneration += 1;

    return client.resetEnvironment();
  }

  function dispose() {
    operationGeneration += 1;

    return client.dispose();
  }

  return {
    id: 'local-python',
    initialize,
    getStatus,
    getRuntimeInfo,
    execute,
    cancel,
    resetEnvironment,
    dispose,
    getRawClient: () => client,
  };
}
