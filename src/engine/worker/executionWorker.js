/**
 * @file executionWorker.js
 * Dedicated Web Worker for offloading heavy deterministic algorithm execution
 * and comparison lab computations off the main UI thread.
 */

import { loadSortingAdapterById } from '../../algorithms/sorting/lazySortingLoader.js';
import { SORTING_CATALOGUE, SortingImplementationStatus } from '../../algorithms/sorting/sortingCatalogue.js';
import { validateFrames } from '../frameValidator.js';
import {
  WorkerResponseType,
  WorkerTaskType,
  validateWorkerRequest,
} from './workerContract.js';

const cancelledIds = new Set();

function recordCancelled(requestId) {
  cancelledIds.add(requestId);
  if (cancelledIds.size > 128) {
    const oldest = cancelledIds.values().next().value;
    cancelledIds.delete(oldest);
  }
}

function buildComparisonRow(adapter, cleanInput, options) {
  const catalogueEntry = SORTING_CATALOGUE.find((item) => item.id === adapter.id);
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawFrames = adapter.generateFrames(cleanInput, options);
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const frames = validateFrames(rawFrames);
  const finalFrame = frames[frames.length - 1];
  const custom = finalFrame.stats?.custom || {};

  return {
    id: adapter.id,
    name: adapter.name,
    category: adapter.category,
    complexity: adapter.complexity,
    best: catalogueEntry?.complexity?.best ?? adapter.complexity?.time?.best ?? '—',
    average: catalogueEntry?.complexity?.average ?? adapter.complexity?.time?.average ?? '—',
    worst: catalogueEntry?.complexity?.worst ?? adapter.complexity?.time?.worst ?? '—',
    space: catalogueEntry?.complexity?.space ?? adapter.complexity?.space?.auxiliary ?? '—',
    steps: frames.length,
    genDurationMs: Number((t1 - t0).toFixed(2)),
    stats: { ...finalFrame.stats },
    comparisons: typeof finalFrame.stats.comparisons === 'number' ? finalFrame.stats.comparisons : null,
    swaps: typeof finalFrame.stats.swaps === 'number' ? finalFrame.stats.swaps : null,
    reads: typeof finalFrame.stats.reads === 'number' ? finalFrame.stats.reads : null,
    writes: typeof finalFrame.stats.writes === 'number' ? finalFrame.stats.writes : null,
    shifts: typeof custom.shifts === 'number' ? custom.shifts : null,
    maxRecursionDepth:
      typeof custom.maxHeapifyRecursionDepth === 'number'
        ? custom.maxHeapifyRecursionDepth
        : typeof custom.maxDepthReached === 'number'
          ? custom.maxDepthReached
          : typeof custom.maxRecursionDepth === 'number'
            ? custom.maxRecursionDepth
            : null,
    maxActiveFrames:
      typeof custom.maxActiveFrames === 'number'
        ? custom.maxActiveFrames
        : typeof custom.maxActiveQuickSortFrames === 'number'
          ? custom.maxActiveQuickSortFrames
          : null,
    stable: Boolean(catalogueEntry?.complexity?.stable ?? adapter.educational?.stability?.isStable),
    inPlace: Boolean(catalogueEntry?.complexity?.inPlace),
    finalState: [...finalFrame.state],
    ...(options?.includeFrames ? { frames } : {}),
  };
}

async function handleExecuteSorting(requestId, payload) {
  const { algorithmId, input, options = {} } = payload;
  const adapter = await loadSortingAdapterById(algorithmId);
  if (cancelledIds.has(requestId)) {
    return { type: WorkerResponseType.CANCELLED, requestId };
  }
  if (!adapter) {
    return {
      type: WorkerResponseType.ERROR,
      requestId,
      error: `Algorithm adapter "${algorithmId}" not found.`,
    };
  }
  const targetInput = input !== undefined && input !== null ? input : adapter.defaultInput;
  const check = adapter.validateInput(targetInput);
  if (!check.isValid) {
    return {
      type: WorkerResponseType.ERROR,
      requestId,
      error: check.error || 'Invalid input.',
    };
  }
  const cleanInput = check.sanitizedInput !== undefined ? check.sanitizedInput : targetInput;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawFrames = adapter.generateFrames(cleanInput, options);
  const frames = validateFrames(rawFrames);
  const durationMs = Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2));

  if (cancelledIds.has(requestId)) {
    return { type: WorkerResponseType.CANCELLED, requestId };
  }

  return {
    type: WorkerResponseType.RESULT,
    requestId,
    payload: {
      algorithmId,
      input: cleanInput,
      frames,
      durationMs,
    },
  };
}

async function handleCompareSorting(requestId, payload) {
  const { adapterIds, input, options = {} } = payload;
  const uniqueIds = Array.from(new Set(adapterIds));
  const results = [];
  const skipped = [];

  const loaded = await Promise.all(
    uniqueIds.map(async (id) => ({
      id,
      adapter: await loadSortingAdapterById(id),
    }))
  );

  if (cancelledIds.has(requestId)) {
    return { type: WorkerResponseType.CANCELLED, requestId };
  }

  for (const { id, adapter } of loaded) {
    if (cancelledIds.has(requestId)) {
      return { type: WorkerResponseType.CANCELLED, requestId };
    }
    const catalogueEntry = SORTING_CATALOGUE.find((item) => item.id === id);
    if (!adapter || catalogueEntry?.status === SortingImplementationStatus.PLANNED) {
      skipped.push({ id, reason: 'Adapter module not found.' });
      continue;
    }
    if (options?.order === 'desc' && adapter.supportsOrder === false) {
      skipped.push({
        id,
        name: adapter.name,
        reason: `${adapter.name} implements ascending order cleanly and does not define a descending variant.`,
      });
      continue;
    }

    const runPayload =
      options && (options.order || options.randomSeed !== undefined)
        ? {
            array: [...input],
            ...(adapter.supportsOrder && options.order ? { order: options.order } : {}),
            ...(adapter.inputConstraints?.supportsRandomSeed && options.randomSeed !== undefined
              ? { randomSeed: options.randomSeed }
              : {}),
          }
        : [...input];

    const inputCheck = adapter.validateInput(runPayload);
    if (!inputCheck.isValid) {
      skipped.push({
        id,
        name: adapter.name,
        reason: inputCheck.error || 'Input did not satisfy algorithm domain constraints.',
      });
      continue;
    }

    const cleanInput =
      inputCheck.sanitizedInput !== undefined ? inputCheck.sanitizedInput : [...input];
    results.push(buildComparisonRow(adapter, cleanInput, options));
  }

  return {
    type: WorkerResponseType.RESULT,
    requestId,
    payload: {
      input: [...input],
      results,
      skipped,
    },
  };
}

export async function processWorkerMessage(msg) {
  const validation = validateWorkerRequest(msg);
  if (!validation.valid) {
    if (msg?.requestId) {
      return {
        type: WorkerResponseType.ERROR,
        requestId: String(msg.requestId),
        error: validation.error,
      };
    }
    return null;
  }

  if (msg.type === WorkerTaskType.CANCEL) {
    recordCancelled(msg.requestId);
    return null;
  }

  try {
    if (msg.type === WorkerTaskType.EXECUTE_SORTING) {
      return await handleExecuteSorting(msg.requestId, msg.payload);
    }
    if (msg.type === WorkerTaskType.COMPARE_SORTING) {
      return await handleCompareSorting(msg.requestId, msg.payload);
    }
    return null;
  } catch (err) {
    return {
      type: WorkerResponseType.ERROR,
      requestId: msg.requestId,
      error: err?.message || 'Worker execution failed.',
    };
  }
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && typeof window === 'undefined') {
  self.addEventListener('message', async (event) => {
    const response = await processWorkerMessage(event?.data);
    if (response) {
      self.postMessage(response);
    }
  });
}
