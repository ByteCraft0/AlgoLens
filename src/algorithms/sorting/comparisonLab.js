/**
 * @file comparisonLab.js
 * Complete Sorting Comparison Laboratory Engine (Phase 01.COMPLETE).
 * Runs fair, transparent comparisons across any selected implemented algorithms
 * (sync via registry or async via lazySortingLoader) on an identical shared input
 * without ever mutating input or conflating JS frame-generation duration with native C speed.
 */

import { SORTING_CATALOGUE, SortingImplementationStatus } from './sortingCatalogue.js';
import { getCachedSortingAdapterById, loadSortingAdapterById } from './lazySortingLoader.js';
import { validateFrames } from '../../engine/frameValidator.js';
import { shouldUseComparisonWorker } from '../../engine/worker/workerContract.js';
import { getSharedAlgorithmWorkerClient } from '../../engine/worker/workerClient.js';

/**
 * Comparable conceptual + complexity profiles across all 25 catalogued sorting algorithms.
 */
export function getComparableSortingProfiles() {
  return SORTING_CATALOGUE.map((entry) => ({
    id: entry.id,
    name: entry.name,
    status: entry.status,
    tier: entry.tier,
    primaryCategory: entry.primaryCategory,
    tags: [...entry.categoryTags],
    best: entry.complexity.best,
    average: entry.complexity.average,
    worst: entry.complexity.worst,
    space: entry.complexity.space,
    stable: entry.complexity.stable,
    inPlace: entry.complexity.inPlace,
  }));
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

/**
 * Synchronous comparison helper for registry-loaded / test-injected adapters.
 */
export function compareAvailableSortingAdapters(adapterIds, input, options = {}) {
  const uniqueIds = Array.from(new Set(Array.isArray(adapterIds) ? adapterIds : []));
  const results = [];
  const skipped = [];

  for (const id of uniqueIds) {
    const adapter = getCachedSortingAdapterById(id);
    const catalogueEntry = SORTING_CATALOGUE.find((item) => item.id === id);

    if (!adapter || catalogueEntry?.status === SortingImplementationStatus.PLANNED) {
      skipped.push({
        id,
        reason: 'Algorithm is not loaded or not yet implemented.',
      });
      continue;
    }

    const inputCheck = adapter.validateInput(input);
    if (!inputCheck.isValid) {
      skipped.push({
        id,
        reason: inputCheck.error || 'Input did not satisfy adapter constraints.',
      });
      continue;
    }

    const cleanInput = inputCheck.sanitizedInput !== undefined ? inputCheck.sanitizedInput : [...input];
    results.push(buildComparisonRow(adapter, cleanInput, options));
  }

  return {
    input: Array.isArray(input) ? [...input] : [],
    results,
    skipped,
  };
}

/**
 * Asynchronous comparison runner supporting ALL 25 lazily loaded sorting adapters.
 * Rejects domain-incompatible inputs explicitly per algorithm without silently altering user input.
 */
export async function compareSortingAdaptersAsync(adapterIds, input, options = {}) {
  const uniqueIds = Array.from(new Set(Array.isArray(adapterIds) ? adapterIds : []));

  const runOnMainThread = async () => {
    const results = [];
    const skipped = [];

    const loaded = await Promise.all(
      uniqueIds.map(async (id) => ({
        id,
        adapter: getCachedSortingAdapterById(id) || (await loadSortingAdapterById(id)),
      }))
    );

    if (options?.signal?.aborted) {
      const err = new Error('Sorting comparison aborted.');
      err.name = 'AbortError';
      err.cancelled = true;
      throw err;
    }

    for (const { id, adapter } of loaded) {
      if (!adapter) {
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

      const payload =
        options && (options.order || options.randomSeed !== undefined)
          ? {
              array: [...input],
              ...(adapter.supportsOrder && options.order ? { order: options.order } : {}),
              ...(adapter.inputConstraints?.supportsRandomSeed && options.randomSeed !== undefined
                ? { randomSeed: options.randomSeed }
                : {}),
            }
          : [...input];

      const inputCheck = adapter.validateInput(payload);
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
      input: Array.isArray(input) ? [...input] : [],
      results,
      skipped,
    };
  };

  if (
    options?.useWorker !== false &&
    typeof Worker !== 'undefined' &&
    shouldUseComparisonWorker(uniqueIds.length, Array.isArray(input) ? input.length : 0)
  ) {
    const { signal, supersedeKey = 'sorting-comparison', ...serializableOptions } = options || {};
    return getSharedAlgorithmWorkerClient().compareSorting(uniqueIds, [...input], {
      options: serializableOptions,
      signal,
      supersedeKey,
      fallback: runOnMainThread,
    });
  }

  return runOnMainThread();
}
