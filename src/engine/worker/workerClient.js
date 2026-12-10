/**
 * @file workerClient.js
 * Managed Web Worker client with request IDs, stale-response protection,
 * bounded concurrency, cancellation, timeout recovery, and main-thread fallback.
 */

import {
  WORKER_THRESHOLDS,
  WorkerResponseType,
  WorkerTaskType,
  validateWorkerRequest,
  validateWorkerResponse,
} from './workerContract.js';

export function createCancelledError(message = 'Worker execution cancelled.') {
  const err = new Error(message);
  err.name = 'AbortError';
  err.cancelled = true;
  return err;
}

export function createAlgorithmWorkerClient(options = {}) {
  const workerFactory =
    options.workerFactory ||
    (() => {
      if (typeof Worker === 'undefined') return null;
      return new Worker(new URL('./executionWorker.js', import.meta.url), { type: 'module' });
    });

  const maxConcurrent = Math.max(
    1,
    Math.min(2, Number(options.maxConcurrent) || WORKER_THRESHOLDS.MAX_CONCURRENT_WORKERS)
  );
  const defaultTimeoutMs = Math.max(
    100,
    Number(options.timeoutMs) || WORKER_THRESHOLDS.DEFAULT_TIMEOUT_MS
  );

  let worker = null;
  let seq = 0;
  let disposed = false;

  const activeTasks = new Map(); // requestId -> task record
  const queuedTasks = [];
  const latestKeyToken = new Map(); // supersedeKey -> requestId

  function cleanupWorkerInstance() {
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // Ignore termination failure
      }
      worker = null;
    }
  }

  function settleTask(task, kind, value) {
    if (!task || task.settled) return;
    task.settled = true;
    if (task.timeoutId) {
      clearTimeout(task.timeoutId);
      task.timeoutId = null;
    }
    if (task.abortCleanup) {
      task.abortCleanup();
      task.abortCleanup = null;
    }
    activeTasks.delete(task.requestId);

    if (kind === 'resolve') {
      task.resolve(value);
    } else {
      task.reject(value);
    }
  }

  function ensureWorker() {
    if (disposed) return null;
    if (worker) return worker;

    try {
      const created = workerFactory();
      if (!created) return null;

      created.addEventListener('message', (event) => {
        const msg = event?.data;
        const validation = validateWorkerResponse(msg);
        if (!validation.valid) return;

        const task = activeTasks.get(msg.requestId);
        // Stale-response protection: ignore responses for unknown/already-settled requests
        if (!task || task.settled) return;

        if (task.supersedeKey && latestKeyToken.get(task.supersedeKey) !== msg.requestId) {
          settleTask(task, 'reject', createCancelledError('Stale worker response discarded.'));
          pumpQueue();
          return;
        }

        if (msg.type === WorkerResponseType.CANCELLED) {
          settleTask(task, 'reject', createCancelledError('Worker request cancelled.'));
        } else if (msg.type === WorkerResponseType.ERROR) {
          settleTask(task, 'reject', new Error(msg.error || 'Worker task error.'));
        } else {
          settleTask(task, 'resolve', msg.payload);
        }
        pumpQueue();
      });

      created.addEventListener('error', (errEvent) => {
        const err = new Error(errEvent?.message || 'Web Worker crashed.');
        const tasks = Array.from(activeTasks.values());
        cleanupWorkerInstance();
        for (const t of tasks) {
          settleTask(t, 'reject', err);
        }
        pumpQueue();
      });

      worker = created;
      return worker;
    } catch {
      return null;
    }
  }

  function cancelTask(requestId, reason = 'Cancelled') {
    const qIdx = queuedTasks.findIndex((t) => t.requestId === requestId);
    if (qIdx >= 0) {
      const [removed] = queuedTasks.splice(qIdx, 1);
      settleTask(removed, 'reject', createCancelledError(reason));
      return true;
    }
    const active = activeTasks.get(requestId);
    if (active) {
      if (worker) {
        try {
          worker.postMessage({ type: WorkerTaskType.CANCEL, requestId });
        } catch {
          // Ignore cancel post failure
        }
      }
      settleTask(active, 'reject', createCancelledError(reason));
      pumpQueue();
      return true;
    }
    return false;
  }

  function cancelByKey(supersedeKey) {
    if (!supersedeKey) return;
    for (let i = queuedTasks.length - 1; i >= 0; i -= 1) {
      if (queuedTasks[i].supersedeKey === supersedeKey) {
        const [removed] = queuedTasks.splice(i, 1);
        settleTask(removed, 'reject', createCancelledError('Superseded by newer request.'));
      }
    }
    for (const task of Array.from(activeTasks.values())) {
      if (task.supersedeKey === supersedeKey) {
        cancelTask(task.requestId, 'Superseded by newer request.');
      }
    }
  }

  function startTask(task) {
    const w = ensureWorker();
    if (!w) {
      if (typeof task.fallback === 'function') {
        Promise.resolve()
          .then(() => {
            if (task.settled) return null;
            return task.fallback();
          })
          .then((res) => {
            if (task.supersedeKey && latestKeyToken.get(task.supersedeKey) !== task.requestId) {
              settleTask(task, 'reject', createCancelledError('Stale fallback response discarded.'));
              return;
            }
            settleTask(task, 'resolve', res);
          })
          .catch((err) => settleTask(task, 'reject', err))
          .finally(() => pumpQueue());
      } else {
        settleTask(task, 'reject', new Error('Web Worker unavailable and no fallback provided.'));
        pumpQueue();
      }
      return;
    }

    activeTasks.set(task.requestId, task);
    task.timeoutId = setTimeout(() => {
      if (task.settled) return;
      cleanupWorkerInstance();
      settleTask(task, 'reject', new Error(`Worker execution timed out after ${task.timeoutMs}ms.`));
      pumpQueue();
    }, task.timeoutMs);

    try {
      w.postMessage(task.request);
    } catch (err) {
      settleTask(task, 'reject', err);
      pumpQueue();
    }
  }

  function pumpQueue() {
    while (!disposed && activeTasks.size < maxConcurrent && queuedTasks.length > 0) {
      const next = queuedTasks.shift();
      if (next && !next.settled) {
        startTask(next);
      }
    }
  }

  function runTask({ type, payload, supersedeKey = null, signal = null, timeoutMs = defaultTimeoutMs, fallback = null }) {
    if (disposed) {
      return Promise.reject(createCancelledError('Worker client has been disposed.'));
    }
    if (signal?.aborted) {
      return Promise.reject(createCancelledError('Execution aborted before start.'));
    }

    const requestId = `algolens-worker-${++seq}`;
    const request = { type, requestId, payload };
    const reqCheck = validateWorkerRequest(request);
    if (!reqCheck.valid) {
      return Promise.reject(new Error(reqCheck.error));
    }

    if (supersedeKey) {
      cancelByKey(supersedeKey);
      latestKeyToken.set(supersedeKey, requestId);
    }

    return new Promise((resolve, reject) => {
      const task = {
        requestId,
        request,
        supersedeKey,
        timeoutMs,
        fallback,
        resolve,
        reject,
        settled: false,
        timeoutId: null,
        abortCleanup: null,
      };

      if (signal && typeof signal.addEventListener === 'function') {
        const onAbort = () => cancelTask(requestId, 'Aborted via AbortSignal.');
        signal.addEventListener('abort', onAbort, { once: true });
        task.abortCleanup = () => signal.removeEventListener('abort', onAbort);
      }

      if (activeTasks.size < maxConcurrent) {
        startTask(task);
      } else {
        queuedTasks.push(task);
      }
    });
  }

  return {
    executeSorting(algorithmId, input, opts = {}) {
      return runTask({
        type: WorkerTaskType.EXECUTE_SORTING,
        payload: { algorithmId, input, options: opts.options || {} },
        supersedeKey: opts.supersedeKey || null,
        signal: opts.signal || null,
        timeoutMs: opts.timeoutMs || defaultTimeoutMs,
        fallback: opts.fallback || null,
      });
    },
    compareSorting(adapterIds, input, opts = {}) {
      return runTask({
        type: WorkerTaskType.COMPARE_SORTING,
        payload: { adapterIds, input, options: opts.options || {} },
        supersedeKey: opts.supersedeKey || null,
        signal: opts.signal || null,
        timeoutMs: opts.timeoutMs || defaultTimeoutMs,
        fallback: opts.fallback || null,
      });
    },
    cancel: cancelTask,
    cancelByKey,
    cancelAll() {
      while (queuedTasks.length > 0) {
        const t = queuedTasks.shift();
        settleTask(t, 'reject', createCancelledError('All worker tasks cancelled.'));
      }
      for (const id of Array.from(activeTasks.keys())) {
        cancelTask(id, 'All worker tasks cancelled.');
      }
    },
    dispose() {
      disposed = true;
      this.cancelAll();
      latestKeyToken.clear();
      cleanupWorkerInstance();
    },
    getStats() {
      return {
        activeCount: activeTasks.size,
        queuedCount: queuedTasks.length,
        hasWorker: Boolean(worker),
        disposed,
      };
    },
  };
}

let sharedWorkerClient = null;

export function getSharedAlgorithmWorkerClient() {
  if (!sharedWorkerClient || sharedWorkerClient.getStats().disposed) {
    sharedWorkerClient = createAlgorithmWorkerClient();
  }
  return sharedWorkerClient;
}
