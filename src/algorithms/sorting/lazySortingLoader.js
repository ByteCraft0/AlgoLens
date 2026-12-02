/**
 * @file lazySortingLoader.js
 * Code-splitting dynamic loader for all 25 AlgoLens sorting adapters.
 * Serves the 7 foundational baseline adapters eagerly without duplicate dynamic imports,
 * while dynamically splitting all 18 additional sorting adapters into separate Vite chunks.
 */

import { bubbleSortAdapter } from './bubbleSortAdapter.js';
import { selectionSortAdapter } from './selectionSortAdapter.js';
import { insertionSortAdapter } from './insertionSortAdapter.js';
import { mergeSortAdapter } from './mergeSortAdapter.js';
import { quickSortLomutoAdapter } from './quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from './quickSortHoareAdapter.js';
import { heapSortAdapter } from './heapSortAdapter.js';

const EAGER_BASELINE_ADAPTERS = {
  'bubble-sort': bubbleSortAdapter,
  'selection-sort': selectionSortAdapter,
  'insertion-sort': insertionSortAdapter,
  'merge-sort': mergeSortAdapter,
  'quick-sort-lomuto': quickSortLomutoAdapter,
  'quick-sort-hoare': quickSortHoareAdapter,
  'heap-sort': heapSortAdapter,
};

const LAZY_ADAPTER_LOADERS = {
  'shell-sort': () => import('./shellSortAdapter.js').then((m) => m.shellSortAdapter),
  'counting-sort': () => import('./countingSortAdapter.js').then((m) => m.countingSortAdapter),
  'radix-sort': () => import('./radixSortAdapter.js').then((m) => m.radixSortAdapter),
  'bucket-sort': () => import('./bucketSortAdapter.js').then((m) => m.bucketSortAdapter),
  'cocktail-shaker-sort': () => import('./cocktailShakerSortAdapter.js').then((m) => m.cocktailShakerSortAdapter),
  'comb-sort': () => import('./combSortAdapter.js').then((m) => m.combSortAdapter),
  'gnome-sort': () => import('./gnomeSortAdapter.js').then((m) => m.gnomeSortAdapter),
  'cycle-sort': () => import('./cycleSortAdapter.js').then((m) => m.cycleSortAdapter),
  'pigeonhole-sort': () => import('./pigeonholeSortAdapter.js').then((m) => m.pigeonholeSortAdapter),
  'tim-sort': () => import('./timSortAdapter.js').then((m) => m.timSortAdapter),
  'intro-sort': () => import('./introSortAdapter.js').then((m) => m.introSortAdapter),
  'three-way-quick-sort': () => import('./threeWayQuickSortAdapter.js').then((m) => m.threeWayQuickSortAdapter),
  'randomized-quick-sort': () => import('./randomizedQuickSortAdapter.js').then((m) => m.randomizedQuickSortAdapter),
  'bitonic-sort': () => import('./bitonicSortAdapter.js').then((m) => m.bitonicSortAdapter),
  'odd-even-sort': () => import('./oddEvenSortAdapter.js').then((m) => m.oddEvenSortAdapter),
  'pancake-sort': () => import('./pancakeSortAdapter.js').then((m) => m.pancakeSortAdapter),
  'strand-sort': () => import('./strandSortAdapter.js').then((m) => m.strandSortAdapter),
  'tree-sort': () => import('./treeSortAdapter.js').then((m) => m.treeSortAdapter),
};

const adapterCache = new Map(Object.entries(EAGER_BASELINE_ADAPTERS));

/**
 * Resolves any of the 25 sorting adapters by catalogue ID/slug,
 * returning baseline eager adapters cleanly and code-splitting the 18 additional adapters.
 * @param {string} id
 * @returns {Promise<import('../../engine/types.js').AlgorithmAdapter|null>}
 */
export async function loadSortingAdapterById(id) {
  if (!id) return null;
  if (adapterCache.has(id)) {
    return adapterCache.get(id);
  }
  const loader = LAZY_ADAPTER_LOADERS[id];
  if (!loader) return null;
  const adapter = await loader();
  if (adapter) {
    adapterCache.set(id, adapter);
  }
  return adapter || null;
}

/**
 * Synchronously retrieves an already-loaded adapter if cached.
 * @param {string} id
 */
export function getCachedSortingAdapterById(id) {
  return adapterCache.get(id) || null;
}

export const ALL_SORTING_IDS = Object.freeze([
  ...Object.keys(EAGER_BASELINE_ADAPTERS),
  ...Object.keys(LAZY_ADAPTER_LOADERS),
]);

/**
 * Loads all 25 sorting adapters concurrently (e.g. for full Comparison Lab / tests).
 */
export async function loadAllSortingAdapters() {
  const entries = await Promise.all(
    ALL_SORTING_IDS.map(async (id) => [id, await loadSortingAdapterById(id)])
  );
  return Object.fromEntries(entries);
}
