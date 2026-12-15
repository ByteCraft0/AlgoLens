/**
 * @file codeStudioWorkerClient.js
 * External worker controller for P07 Code Studio.
 * Enforces wall-clock timeout via hard worker.terminate(), stale-job protection,
 * explicit cancellation, and route-transition cleanup.
 */

import { CODE_STUDIO_LIMITS } from './interpreter/limits.js';
import { executeEducationalProgram } from './interpreter/interpreter.js';

export function createCodeStudioWorkerClient(options = {}) {
  const workerFactory =
    options.workerFactory ||
    (() => {
      if (typeof Worker === 'undefined') return null;
      return new Worker(new URL('./codeStudioWorker.js', import.meta.url), { type: 'module' });
    });

  let worker = null;
  let seq = 0;
  let disposed = false;
  let activeJob = null;
  let terminationBlocked = false;

  function terminateWorker() {
    if (!worker) return !terminationBlocked;

    const previous = worker;
    worker = null;

    try {
      previous.terminate();
      return true;
    } catch {
      terminationBlocked = true;
      return false;
    }
  }

  function settle(kind, value) {
    if (!activeJob || activeJob.settled) return;
    const job = activeJob;
    activeJob.settled = true;
    activeJob = null;
    if (job.timeoutId) {
      clearTimeout(job.timeoutId);
      job.timeoutId = null;
    }
    if (kind === 'resolve') job.resolve(value);
    else job.reject(value);
  }

  function ensureWorker() {
    if (disposed) return null;
    if (worker) return worker;
    try {
      const w = workerFactory();
      if (!w) return null;
      w.addEventListener('message', (event) => {
        const msg = event?.data;
        if (
          worker !== w ||
          !msg ||
          !activeJob ||
          msg.jobId !== activeJob.jobId
        ) return;
        if (msg.type === 'error') {
          settle('reject', new Error(String(msg.error || 'Execution error.').slice(0, 2000)));
        } else if (msg.type === 'result' && msg.payload && typeof msg.payload === 'object') {
          if (typeof msg.payload.ok !== 'boolean') {
            settle(
              'reject',
              new Error('Invalid JavaScript worker response.')
            );
            return;
          }

          settle('resolve', msg.payload);
        }
      });
      const onWorkerError = errEvent => {
        if (worker !== w) return;

        terminateWorker();

        settle(
          'reject',
          new Error(
            errEvent?.message ||
            'Code Studio worker crashed.'
          )
        );
      };

      w.addEventListener('error', onWorkerError);
      w.addEventListener('messageerror', onWorkerError);
      worker = w;
      return worker;
    } catch {
      return null;
    }
  }

  function execute({ source, rawInput = '' }) {
    if (disposed) return Promise.reject(new Error('Code Studio client disposed.'));
    if (activeJob) {
      cancel();
    }

    if (terminationBlocked) {
      return Promise.reject(
        new Error(
          'Previous worker termination is unconfirmed. Reinitialize the client.'
        )
      );
    }

    seq += 1;
    const jobId = `cs-${seq}-${Date.now()}`;
    const w = ensureWorker();

    if (!w) {
      const isControlledTest =
        options.allowMainThreadFallback === true ||
        (options.allowMainThreadFallback !== false &&
          typeof process !== 'undefined' &&
          process.env?.VITEST === 'true');
      if (isControlledTest) {
        return Promise.resolve(executeEducationalProgram({ source, rawInput }));
      }
      return Promise.reject(new Error('JavaScript execution requires Web Worker isolation.'));
    }

    return new Promise((resolve, reject) => {
      const job = {
        jobId,
        settled: false,
        timeoutId: null,
        resolve,
        reject,
      };
      activeJob = job;

      job.timeoutId = setTimeout(() => {
        if (activeJob === job && !job.settled) {
          const confirmed = terminateWorker();

          settle(
            'reject',
            new Error(
              confirmed
                ? `Execution exceeded ${CODE_STUDIO_LIMITS.WALL_CLOCK_TIMEOUT_MS} ms wall-clock limit and was terminated.`
                : 'Execution timed out; worker termination could not be confirmed.'
            )
          );
        }
      }, CODE_STUDIO_LIMITS.WALL_CLOCK_TIMEOUT_MS);

      try {
        w.postMessage({ jobId, source, rawInput });
      } catch (error) {
        terminateWorker();
        settle('reject', error);
      }
    });
  }

  function cancel() {
    const confirmed = terminateWorker();

    if (activeJob) {
      const err = new Error(
        confirmed
          ? 'Execution cancelled by user.'
          : 'Execution cancellation could not be confirmed.'
      );

      err.name = 'AbortError';
      err.cancellationConfirmed = confirmed;

      settle('reject', err);
    }

    return {
      confirmed,
      mode: confirmed
        ? 'local_worker_terminated'
        : 'unconfirmed',
    };
  }

  function dispose() {
    disposed = true;
    cancel();
    terminateWorker();
  }

  return { execute, cancel, dispose };
}
