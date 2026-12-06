/**
 * WebAssembly Pilot Curriculum Registry (Phase 02.5)
 *
 * Maps the 10 pilot algorithm IDs to their compiled C ABI exports without
 * duplicating algorithm registrations in the main curriculum registry.
 */

export const INT32_MIN = -2147483648;
export const INT32_MAX = 2147483647;
export const ASCII_PRINTABLE_MIN = 32;
export const ASCII_PRINTABLE_MAX = 126;

export const WASM_PILOT_ALGORITHMS = Object.freeze({
  'bubble-sort': Object.freeze({
    id: 'bubble-sort',
    name: 'Bubble Sort',
    category: 'sorting',
    exportName: '_algolens_wasm_bubble_sort',
    kind: 'sort',
  }),
  'merge-sort': Object.freeze({
    id: 'merge-sort',
    name: 'Merge Sort',
    category: 'sorting',
    exportName: '_algolens_wasm_merge_sort',
    kind: 'sort',
  }),
  'linear-search': Object.freeze({
    id: 'linear-search',
    name: 'Linear Search',
    category: 'searching',
    exportName: '_algolens_wasm_linear_search',
    kind: 'search',
  }),
  'binary-search-iterative': Object.freeze({
    id: 'binary-search-iterative',
    name: 'Iterative Binary Search',
    category: 'searching',
    exportName: '_algolens_wasm_binary_search_iterative',
    kind: 'search',
  }),
  'move-zeroes': Object.freeze({
    id: 'move-zeroes',
    name: 'Move Zeroes',
    category: 'two-pointers',
    exportName: '_algolens_wasm_move_zeroes',
    kind: 'mutate-array',
  }),
  'pair-with-target-sum': Object.freeze({
    id: 'pair-with-target-sum',
    name: 'Pair with Target Sum',
    category: 'two-pointers',
    exportName: '_algolens_wasm_pair_with_target_sum',
    kind: 'pair-sum',
  }),
  'maximum-sum-subarray-k': Object.freeze({
    id: 'maximum-sum-subarray-k',
    name: 'Maximum Sum Subarray of Size K',
    category: 'sliding-window',
    exportName: '_algolens_wasm_maximum_sum_subarray_k',
    kind: 'window-sum',
  }),
  'sliding-window-maximum': Object.freeze({
    id: 'sliding-window-maximum',
    name: 'Sliding Window Maximum',
    category: 'sliding-window',
    exportName: '_algolens_wasm_sliding_window_maximum',
    kind: 'window-max',
  }),
  'knuth-morris-pratt': Object.freeze({
    id: 'knuth-morris-pratt',
    name: 'Knuth–Morris–Pratt',
    category: 'strings',
    exportName: '_algolens_wasm_knuth_morris_pratt',
    kind: 'string-search',
  }),
  'manachers-algorithm': Object.freeze({
    id: 'manachers-algorithm',
    name: "Manacher's Algorithm",
    category: 'strings',
    exportName: '_algolens_wasm_manachers_algorithm',
    kind: 'palindrome',
  }),
});

export const WASM_PILOT_IDS = Object.freeze(Object.keys(WASM_PILOT_ALGORITHMS));

export function isWasmPilotAlgorithm(algorithmId) {
  return typeof algorithmId === 'string' && Object.prototype.hasOwnProperty.call(WASM_PILOT_ALGORITHMS, algorithmId);
}

export function getWasmPilotSpec(algorithmId) {
  return isWasmPilotAlgorithm(algorithmId) ? WASM_PILOT_ALGORITHMS[algorithmId] : null;
}
