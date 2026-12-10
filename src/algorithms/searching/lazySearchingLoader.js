/**
 * @file lazySearchingLoader.js
 * Code-splitting dynamic loader for all 20 AlgoLens searching adapters.
 * Every searching adapter loads lazily into its own Vite chunk so the initial
 * application bundle remains compact.
 */

import { createBoundedCache } from '../../utils/boundedCache.js';

const LAZY_SEARCHING_LOADERS = {
  'linear-search': () => import('./linearSearchAdapter.js').then((m) => m.linearSearchAdapter),
  'sentinel-linear-search': () =>
    import('./sentinelLinearSearchAdapter.js').then((m) => m.sentinelLinearSearchAdapter),
  'binary-search-iterative': () =>
    import('./binarySearchIterativeAdapter.js').then((m) => m.binarySearchIterativeAdapter),
  'binary-search-recursive': () =>
    import('./binarySearchRecursiveAdapter.js').then((m) => m.binarySearchRecursiveAdapter),
  'jump-search': () => import('./jumpSearchAdapter.js').then((m) => m.jumpSearchAdapter),
  'interpolation-search': () =>
    import('./interpolationSearchAdapter.js').then((m) => m.interpolationSearchAdapter),
  'exponential-search': () =>
    import('./exponentialSearchAdapter.js').then((m) => m.exponentialSearchAdapter),
  'fibonacci-search': () =>
    import('./fibonacciSearchAdapter.js').then((m) => m.fibonacciSearchAdapter),
  'ternary-search': () => import('./ternarySearchAdapter.js').then((m) => m.ternarySearchAdapter),
  'uniform-binary-search': () =>
    import('./uniformBinarySearchAdapter.js').then((m) => m.uniformBinarySearchAdapter),
  'meta-binary-search': () =>
    import('./metaBinarySearchAdapter.js').then((m) => m.metaBinarySearchAdapter),
  'galloping-search': () =>
    import('./gallopingSearchAdapter.js').then((m) => m.gallopingSearchAdapter),
  'block-search': () => import('./blockSearchAdapter.js').then((m) => m.blockSearchAdapter),
  'first-occurrence-search': () =>
    import('./firstOccurrenceSearchAdapter.js').then((m) => m.firstOccurrenceSearchAdapter),
  'last-occurrence-search': () =>
    import('./lastOccurrenceSearchAdapter.js').then((m) => m.lastOccurrenceSearchAdapter),
  'lower-bound': () => import('./lowerBoundAdapter.js').then((m) => m.lowerBoundAdapter),
  'upper-bound': () => import('./upperBoundAdapter.js').then((m) => m.upperBoundAdapter),
  'rotated-array-search': () =>
    import('./rotatedArraySearchAdapter.js').then((m) => m.rotatedArraySearchAdapter),
  'nearly-sorted-array-search': () =>
    import('./nearlySortedArraySearchAdapter.js').then((m) => m.nearlySortedArraySearchAdapter),
  'sorted-matrix-search': () =>
    import('./sortedMatrixSearchAdapter.js').then((m) => m.sortedMatrixSearchAdapter),
};

const adapterCache = createBoundedCache(20);

/**
 * Dynamically resolves any of the 20 searching adapters by ID/slug.
 * @param {string} id
 * @returns {Promise<import('../../engine/types.js').AlgorithmAdapter|null>}
 */
export async function loadSearchingAdapterById(id) {
  if (!id) return null;
  if (adapterCache.has(id)) {
    return adapterCache.get(id);
  }
  const loader = LAZY_SEARCHING_LOADERS[id];
  if (!loader) return null;
  const adapter = await loader();
  if (adapter) {
    adapterCache.set(id, adapter);
  }
  return adapter || null;
}

/**
 * Synchronously retrieves an already-loaded searching adapter if cached.
 * @param {string} id
 */
export function getCachedSearchingAdapterById(id) {
  return adapterCache.get(id) || null;
}

export const ALL_SEARCHING_IDS = Object.freeze(Object.keys(LAZY_SEARCHING_LOADERS));

/**
 * Loads all 20 searching adapters concurrently (e.g., for Comparison Lab or test suites).
 */
export async function loadAllSearchingAdapters() {
  const entries = await Promise.all(
    ALL_SEARCHING_IDS.map(async (id) => [id, await loadSearchingAdapterById(id)])
  );
  return Object.fromEntries(entries);
}
