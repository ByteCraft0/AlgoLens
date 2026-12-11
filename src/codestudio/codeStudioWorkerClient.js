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

  function terminateWorker() {
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Ignore
      }
      worker = null;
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
        if (!msg || !activeJob || msg.jobId !== activeJob.jobId) return;
        if (msg.type === 'error') {
          settle('reject', new Error(msg.error || 'Execution error.'));
        } else {
          settle('resolve', msg.payload);
        }
      });
      w.addEventListener('error', (errEvent) => {
        terminateWorker();
        settle('reject', new Error(errEvent?.message || 'Code Studio worker crashed.'));
      });
      worker = w;
      return worker;
    } catch {
      return null;
    }
  }

  function execute({ source, rawInput = '' }) {
    if (disposed) return Promise.reject(new Error('Code Studio client disposed.'));
    if (activeJob) {
      terminateWorker();
      const err = new Error('Superseded by new run.');
      err.name = 'AbortError';
      settle('reject', err);
    }

    seq += 1;
    const jobId = `cs-${seq}-${Date.now()}`;
    const w = ensureWorker();

    if (!w) {
      return Promise.resolve(executeEducationalProgram({ source, rawInput }));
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
          terminateWorker();
          settle(
            'reject',
            new Error(`Execution exceeded ${CODE_STUDIO_LIMITS.WALL_CLOCK_TIMEOUT_MS} ms wall-clock limit and was terminated.`)
          );
        }
      }, CODE_STUDIO_LIMITS.WALL_CLOCK_TIMEOUT_MS);

      w.postMessage({ jobId, source, rawInput });
    });
  }

  function cancel() {
    if (!activeJob) return;
    terminateWorker();
    const err = new Error('Execution cancelled by user.');
    err.name = 'AbortError';
    settle('reject', err);
  }

  function dispose() {
    disposed = true;
    cancel();
    terminateWorker();
  }

  return { execute, cancel, dispose };
}
