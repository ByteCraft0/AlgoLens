import { describe, it, expect, vi } from 'vitest';
import {
  WorkerResponseType,
  WorkerTaskType,
  shouldUseComparisonWorker,
  shouldUseSortingWorker,
  validateWorkerRequest,
  validateWorkerResponse,
} from '../engine/worker/workerContract.js';
import { createAlgorithmWorkerClient } from '../engine/worker/workerClient.js';
import { processWorkerMessage } from '../engine/worker/executionWorker.js';
import { compareSortingAdaptersAsync } from '../algorithms/sorting/comparisonLab.js';

function createMockWorker() {
  const listeners = new Map();
  const posted = [];
  let terminated = false;

  return {
    posted,
    get terminated() {
      return terminated;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    postMessage(msg) {
      posted.push(msg);
    },
    terminate() {
      terminated = true;
    },
    emitMessage(data) {
      for (const fn of listeners.get('message') || []) {
        fn({ data });
      }
    },
    emitError(message = 'Mock worker error') {
      for (const fn of listeners.get('error') || []) {
        fn({ message });
      }
    },
  };
}

describe('P02.5 Web Worker Contract, Cancellation, Stale Protection & Deterministic Fallback', () => {
  it('validates worker requests and responses strictly', () => {
    expect(validateWorkerRequest(null).valid).toBe(false);
    expect(validateWorkerRequest({ type: WorkerTaskType.CANCEL, requestId: '' }).valid).toBe(false);
    expect(validateWorkerRequest({ type: 'eval-arbitrary', requestId: 'req-1' }).valid).toBe(false);
    expect(
      validateWorkerRequest({
        type: WorkerTaskType.EXECUTE_SORTING,
        requestId: 'req-1',
        payload: { algorithmId: 'merge-sort', input: [4, 2, 1, 3] },
      }).valid
    ).toBe(true);
    expect(
      validateWorkerRequest({
        type: WorkerTaskType.COMPARE_SORTING,
        requestId: 'req-2',
        payload: { adapterIds: ['merge-sort'], input: [4, 2] },
      }).valid
    ).toBe(true);

    expect(validateWorkerResponse(null).valid).toBe(false);
    expect(validateWorkerResponse({ requestId: 'req-1', type: 'unknown' }).valid).toBe(false);
    expect(
      validateWorkerResponse({ requestId: 'req-1', type: WorkerResponseType.RESULT }).valid
    ).toBe(true);
  });

  it('keeps small computations on main thread and routes large comparisons to worker', () => {
    expect(shouldUseSortingWorker(8)).toBe(false);
    expect(shouldUseSortingWorker(32)).toBe(true);

    expect(shouldUseComparisonWorker(2, 10)).toBe(false);
    expect(shouldUseComparisonWorker(5, 10)).toBe(true);
    expect(shouldUseComparisonWorker(2, 20)).toBe(true);
  });

  it('handles request IDs, stale-response rejection, cancellation, timeout, concurrency and dispose', async () => {
    const createdWorkers = [];
    const client = createAlgorithmWorkerClient({
      workerFactory: () => {
        const w = createMockWorker();
        createdWorkers.push(w);
        return w;
      },
      maxConcurrent: 1,
      timeoutMs: 120,
    });

    // 1. Successful execution
    const p1 = client.executeSorting('merge-sort', [3, 1, 2]);
    const w0 = createdWorkers[0];
    expect(w0.posted).toHaveLength(1);
    const req1Id = w0.posted[0].requestId;

    // Unknown requestId must be ignored cleanly
    w0.emitMessage({ requestId: 'nonexistent-id', type: WorkerResponseType.RESULT, payload: { bad: true } });

    w0.emitMessage({ requestId: req1Id, type: WorkerResponseType.RESULT, payload: { ok: true } });
    await expect(p1).resolves.toEqual({ ok: true });

    // 2. Bounded concurrency + supersedeKey stale protection
    const pOld = client.compareSorting(['bubble-sort'], [5, 4], { supersedeKey: 'cmp' });
    const pNew = client.compareSorting(['merge-sort'], [5, 4], { supersedeKey: 'cmp' });

    // pOld should be rejected/cancelled when superseded by pNew
    await expect(pOld).rejects.toMatchObject({ cancelled: true });
    const latestPosted = w0.posted[w0.posted.length - 1];
    w0.emitMessage({
      requestId: latestPosted.requestId,
      type: WorkerResponseType.RESULT,
      payload: { winner: 'merge-sort' },
    });
    await expect(pNew).resolves.toEqual({ winner: 'merge-sort' });

    // 3. AbortSignal cancellation posts CANCEL frame and rejects with AbortError
    const controller = new AbortController();
    const pAbort = client.executeSorting('quick-sort-hoare', [4, 2, 1, 3], {
      signal: controller.signal,
    });
    const abortReqId = w0.posted[w0.posted.length - 1].requestId;
    controller.abort();
    await expect(pAbort).rejects.toMatchObject({ cancelled: true, name: 'AbortError' });
    expect(w0.posted.some((m) => m.type === WorkerTaskType.CANCEL && m.requestId === abortReqId)).toBe(true);

    // 4. Timeout terminates stalled worker and rejects cleanly
    const pTimeout = client.executeSorting('heap-sort', [9, 1, 5], {
      timeoutMs: 50,
    });
    await expect(pTimeout).rejects.toThrow(/timed out/i);
    expect(w0.terminated).toBe(true);

    // 5. Fallback execution when workerFactory returns null
    const fallbackClient = createAlgorithmWorkerClient({
      workerFactory: () => null,
    });
    const fallbackMock = vi.fn(async () => ({ source: 'main-thread-fallback' }));
    const fallbackRes = await fallbackClient.executeSorting('insertion-sort', [2, 1], {
      fallback: fallbackMock,
    });
    expect(fallbackRes).toEqual({ source: 'main-thread-fallback' });
    expect(fallbackMock).toHaveBeenCalledTimes(1);

    // 6. Dispose cleans up active tasks cleanly
    client.dispose();
    expect(createdWorkers.every((w) => w.terminated)).toBe(true);
  });

  it('preserves deterministic comparison statistics across all compared algorithms and honors AbortSignal', async () => {
    const input = [9, 3, 7, 1, 8, 2, 6, 4];
    const ids = ['bubble-sort', 'insertion-sort', 'merge-sort', 'quick-sort-hoare'];

    const resA = await compareSortingAdaptersAsync(ids, input, { useWorker: false });
    const resB = await compareSortingAdaptersAsync(ids, input, { useWorker: false });

    expect(resA.results).toHaveLength(4);
    expect(resA.skipped).toHaveLength(0);
    for (let i = 0; i < resA.results.length; i += 1) {
      expect(resA.results[i].finalState).toEqual([1, 2, 3, 4, 6, 7, 8, 9]);
      expect(resA.results[i].steps).toBe(resB.results[i].steps);
      expect(resA.results[i].comparisons).toBe(resB.results[i].comparisons);
      expect(resA.results[i].swaps).toBe(resB.results[i].swaps);
      expect(typeof resA.results[i].stats).toBe('object');
    }

    const ac = new AbortController();
    ac.abort();
    await expect(
      compareSortingAdaptersAsync(ids, input, { useWorker: false, signal: ac.signal })
    ).rejects.toMatchObject({ cancelled: true });
  });

  it('executes deterministic sorting, comparison, error reporting, and cancellation inside executionWorker processor', async () => {
    const execRes = await processWorkerMessage({
      requestId: 'exec-1',
      type: WorkerTaskType.EXECUTE_SORTING,
      payload: { algorithmId: 'merge-sort', input: [5, 2, 4, 1, 3] },
    });
    expect(execRes.type).toBe(WorkerResponseType.RESULT);
    expect(execRes.payload.frames[execRes.payload.frames.length - 1].state).toEqual([1, 2, 3, 4, 5]);

    const missingRes = await processWorkerMessage({
      requestId: 'exec-missing',
      type: WorkerTaskType.EXECUTE_SORTING,
      payload: { algorithmId: 'does-not-exist', input: [1, 2] },
    });
    expect(missingRes.type).toBe(WorkerResponseType.ERROR);

    const cmpRes = await processWorkerMessage({
      requestId: 'cmp-1',
      type: WorkerTaskType.COMPARE_SORTING,
      payload: {
        adapterIds: ['bubble-sort', 'insertion-sort', 'does-not-exist'],
        input: [4, 1, 3, 2],
      },
    });
    expect(cmpRes.type).toBe(WorkerResponseType.RESULT);
    expect(cmpRes.payload.results).toHaveLength(2);
    expect(cmpRes.payload.skipped).toHaveLength(1);

    await processWorkerMessage({ requestId: 'pre-cancelled', type: WorkerTaskType.CANCEL });
    const cancelRes = await processWorkerMessage({
      requestId: 'pre-cancelled',
      type: WorkerTaskType.EXECUTE_SORTING,
      payload: { algorithmId: 'bubble-sort', input: [3, 2, 1] },
    });
    expect(cancelRes.type).toBe(WorkerResponseType.CANCELLED);
  });
});
