/**
 * @file experimentWorkerClient.js
 * External worker controller for P06 Race & Stress-Test Arena.
 * Provides job IDs, stale-result protection, external wall-clock timeout,
 * hard worker.terminate() on cancellation/timeout, queue management, and route cleanup.
 */

import { runAlgorithmRace } from './raceEngine.js';
import { runStressTest } from './stressTestEngine.js';

export function createExperimentWorkerClient(options = {}) {
  const workerFactory =
    options.workerFactory ||
    (() => {
      if (typeof Worker === 'undefined') return null;
      return new Worker(new URL('./experimentWorker.js', import.meta.url), { type: 'module' });
    });

  let worker = null;
  let seq = 0;
  let disposed = false;
  let activeJob = null;
  const queue = [];

  function terminateWorker() {
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Ignore termination errors
      }
      worker = null;
    }
  }

  function settleActive(kind, value) {
    if (!activeJob || activeJob.settled) return;
    const job = activeJob;
    job.settled = true;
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
      const created = workerFactory();
      if (!created) return null;
      created.addEventListener('message', (event) => {
        const msg = event?.data;
        if (!msg || !activeJob || msg.jobId !== activeJob.jobId) {
          // Stale-result protection: ignore messages from superseded or cancelled jobs
          return;
        }
        if (msg.type === 'progress') {
          activeJob.onProgress?.(msg.payload);
          return;
        }
        if (msg.type === 'cancelled') {
          const err = new Error('Experiment cancelled.');
          err.name = 'AbortError';
          settleActive('reject', err);
          pumpQueue();
          return;
        }
        if (msg.type === 'error') {
          settleActive('reject', new Error(msg.error || 'Experiment error.'));
          pumpQueue();
          return;
        }
        if (msg.type === 'result') {
          settleActive('resolve', msg.payload);
          pumpQueue();
        }
      });
      created.addEventListener('error', (errEvent) => {
        terminateWorker();
        settleActive('reject', new Error(errEvent?.message || 'Experiment worker crashed.'));
        pumpQueue();
      });
      worker = created;
      return worker;
    } catch {
      return null;
    }
  }

  function pumpQueue() {
    if (disposed || activeJob || queue.length === 0) return;
    const next = queue.shift();
    dispatchJob(next);
  }

  function dispatchJob(job) {
    if (disposed) {
      const err = new Error('Experiment controller disposed.');
      err.name = 'AbortError';
      job.reject(err);
      return;
    }

    const w = ensureWorker();
    if (!w) {
      // Main-thread fallback (e.g. jsdom unit test environment without Worker)
      activeJob = job;
      Promise.resolve()
        .then(async () => {
          const signal = { aborted: job.cancelled };
          if (job.type === 'run-race') {
            return runAlgorithmRace({ ...job.payload, signal });
          }
          return runStressTest({ ...job.payload, signal, onProgress: job.onProgress });
        })
        .then((res) => {
          if (job.cancelled) {
            const err = new Error('Experiment cancelled.');
            err.name = 'AbortError';
            settleActive('reject', err);
          } else {
            settleActive('resolve', res);
          }
          pumpQueue();
        })
        .catch((err) => {
          settleActive('reject', err);
          pumpQueue();
        });
      return;
    }

    activeJob = job;
    job.timeoutId = setTimeout(() => {
      if (activeJob === job && !job.settled) {
        terminateWorker();
        settleActive('reject', new Error(`Experiment exceeded ${job.timeoutMs} ms time limit and was terminated.`));
        pumpQueue();
      }
    }, job.timeoutMs);

    w.postMessage({
      jobId: job.jobId,
      type: job.type,
      payload: job.payload,
    });
  }

  function submit(type, payload, { timeoutMs = 10000, onProgress = null } = {}) {
    if (disposed) {
      return Promise.reject(new Error('Experiment client has been disposed.'));
    }
    seq += 1;
    const jobId = `exp-${seq}-${Date.now()}`;
    return new Promise((resolve, reject) => {
      const job = {
        jobId,
        type,
        payload,
        timeoutMs: Math.max(500, Math.min(30000, Number(timeoutMs) || 10000)),
        onProgress,
        settled: false,
        cancelled: false,
        timeoutId: null,
        resolve,
        reject,
      };
      if (activeJob) {
        queue.push(job);
      } else {
        dispatchJob(job);
      }
    });
  }

  function cancelAll() {
    while (queue.length > 0) {
      const queued = queue.shift();
      const err = new Error('Experiment cancelled.');
      err.name = 'AbortError';
      queued.reject(err);
    }
    if (activeJob) {
      activeJob.cancelled = true;
      terminateWorker();
      const err = new Error('Experiment cancelled.');
      err.name = 'AbortError';
      settleActive('reject', err);
    }
  }

  function dispose() {
    disposed = true;
    cancelAll();
    terminateWorker();
  }

  return {
    runRace: (payload, opts) => submit('run-race', payload, opts),
    runStressTest: (payload, opts) => submit('run-stress-test', payload, opts),
    cancelAll,
    dispose,
  };
}
