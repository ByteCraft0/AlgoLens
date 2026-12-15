/**
 * @file localJsAdapter.js
 * Adapter wrapping the isolated Educational JS Subset Web Worker client
 * into the unified P07.4 Hybrid Execution contract.
 */

import { createCodeStudioWorkerClient } from '../../codestudio/codeStudioWorkerClient.js';
import {
  EXECUTION_LOCATION,
  EXECUTION_STATUS,
  normalizeExecutionResult,
} from '../executionContract.js';

export function createLocalJsAdapter(options = {}) {
  const client = options.client || createCodeStudioWorkerClient(options);

  async function execute(request) {
    const entry = request.sourceFiles.find((f) => f.name === request.entryFile) || request.sourceFiles[0];
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const raw = await client.execute({
        source: entry?.content || '',
        rawInput: request.stdin || '',
      });
      const elapsed =
        typeof raw?.durationMs === 'number'
          ? raw.durationMs
          : Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2));

      return normalizeExecutionResult(
        {
          ...raw,
          status: raw.ok ? EXECUTION_STATUS.COMPLETED : EXECUTION_STATUS.RUNTIME_ERROR,
          executionDurationMs: elapsed,
          trace: raw,
          events: raw.events || [],
        },
        {
          requestId: request.requestId,
          languageId: 'js-subset',
          runtimeName: 'AlgoLens AST Interpreter',
          runtimeVersion: '1.0 (Isolated Worker)',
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
            error: err.message || 'Execution cancelled by user.',
          },
          {
            requestId: request.requestId,
            languageId: 'js-subset',
            runtimeName: 'AlgoLens AST Interpreter',
            runtimeVersion: '1.0 (Isolated Worker)',
            executionLocation: EXECUTION_LOCATION.LOCAL,
          }
        );
      }
      const msg = err instanceof Error ? err.message : 'JavaScript execution failed.';
      const isTimeout = msg.toLowerCase().includes('wall-clock limit') || msg.toLowerCase().includes('timed out');
      return normalizeExecutionResult(
        {
          ok: false,
          timeout: isTimeout,
          status: isTimeout ? EXECUTION_STATUS.TIMEOUT : EXECUTION_STATUS.RUNTIME_ERROR,
          error: msg,
        },
        {
          requestId: request.requestId,
          languageId: 'js-subset',
          runtimeName: 'AlgoLens AST Interpreter',
          runtimeVersion: '1.0 (Isolated Worker)',
          executionLocation: EXECUTION_LOCATION.LOCAL,
        }
      );
    }
  }

  function cancel() {
    const result = client.cancel();

    return {
      confirmed: result?.confirmed === true,
      mode: result?.confirmed === true
        ? 'local_worker_terminated'
        : 'unconfirmed',
    };
  }

  function dispose() {
    client.dispose();
  }

  return {
    id: 'local-js',
    execute,
    cancel,
    dispose,
    getRawClient: () => client,
  };
}
