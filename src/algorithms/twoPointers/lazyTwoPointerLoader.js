/**
 * @file lazyTwoPointerLoader.js
 * Code-splitting dynamic loader for all 14 AlgoLens Two-Pointer adapters.
 */

import { createBoundedCache } from '../../utils/boundedCache.js';

const LAZY_TWO_POINTER_LOADERS = {
  'pair-with-target-sum': () =>
    import('./pairWithTargetSumAdapter.js').then((m) => m.pairWithTargetSumAdapter),
  'container-with-most-water': () =>
    import('./containerWithMostWaterAdapter.js').then((m) => m.containerWithMostWaterAdapter),
  'trapping-rain-water': () =>
    import('./trappingRainWaterAdapter.js').then((m) => m.trappingRainWaterAdapter),
  'reverse-array': () => import('./reverseArrayAdapter.js').then((m) => m.reverseArrayAdapter),
  'sorted-squares': () => import('./sortedSquaresAdapter.js').then((m) => m.sortedSquaresAdapter),
  'remove-duplicates-sorted-array': () =>
    import('./removeDuplicatesSortedArrayAdapter.js').then(
      (m) => m.removeDuplicatesSortedArrayAdapter
    ),
  'remove-element': () => import('./removeElementAdapter.js').then((m) => m.removeElementAdapter),
  'move-zeroes': () => import('./moveZeroesAdapter.js').then((m) => m.moveZeroesAdapter),
  'merge-two-sorted-arrays': () =>
    import('./mergeTwoSortedArraysAdapter.js').then((m) => m.mergeTwoSortedArraysAdapter),
  'intersection-sorted-arrays': () =>
    import('./intersectionSortedArraysAdapter.js').then((m) => m.intersectionSortedArraysAdapter),
  'three-sum': () => import('./threeSumAdapter.js').then((m) => m.threeSumAdapter),
  'four-sum': () => import('./fourSumAdapter.js').then((m) => m.fourSumAdapter),
  'dutch-national-flag': () =>
    import('./dutchNationalFlagAdapter.js').then((m) => m.dutchNationalFlagAdapter),
  'partition-array': () => import('./partitionArrayAdapter.js').then((m) => m.partitionArrayAdapter),
};

const adapterCache = createBoundedCache(16);

/**
 * Dynamically resolves any of the 14 Two-Pointer adapters by ID.
 * @param {string} id
 * @returns {Promise<import('../../engine/types.js').AlgorithmAdapter|null>}
 */
export async function loadTwoPointerAdapterById(id) {
  if (!id) return null;
  if (adapterCache.has(id)) {
    return adapterCache.get(id);
  }
  const loader = LAZY_TWO_POINTER_LOADERS[id];
  if (!loader) return null;
  const adapter = await loader();
  if (adapter) {
    adapterCache.set(id, adapter);
  }
  return adapter || null;
}

/**
 * Synchronously retrieves an already-loaded Two-Pointer adapter if cached.
 * @param {string} id
 */
export function getCachedTwoPointerAdapterById(id) {
  return adapterCache.get(id) || null;
}

export const ALL_TWO_POINTER_IDS = Object.freeze(Object.keys(LAZY_TWO_POINTER_LOADERS));

/**
 * Loads all 14 Two-Pointer adapters concurrently.
 */
export async function loadAllTwoPointerAdapters() {
  const entries = await Promise.all(
    ALL_TWO_POINTER_IDS.map(async (id) => [id, await loadTwoPointerAdapterById(id)])
  );
  return Object.fromEntries(entries.filter(([, adapter]) => Boolean(adapter)));
}
