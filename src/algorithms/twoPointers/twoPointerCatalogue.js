/**
 * @file twoPointerCatalogue.js
 * Complete Two-Pointer Algorithm Catalogue for AlgoLens (Phase 02.2 — v1.2.0).
 *
 * All 14 Two-Pointer algorithms across 5 pedagogical groups:
 * - Group A: Opposite-Direction Two Pointers (5)
 * - Group B: Slow / Fast & Read / Write Pointers (3)
 * - Group C: Parallel Two Pointers (2)
 * - Group D: Multi-Pointer Sum Algorithms (2)
 * - Group E: Partitioning Algorithms (2)
 */

import { TwoPointerCategoryTag } from '../../engine/types.js';
import {
  TwoPointerResultType,
  SAFE_SQUARE_MIN,
  SAFE_SQUARE_MAX,
} from '../../engine/twoPointerDescriptors.js';
import { TwoPointerImplementationStatus } from './twoPointerIndex.js';

export { TwoPointerImplementationStatus };

export const TWO_POINTER_CATALOGUE = Object.freeze([
  // --- Group A: Opposite-Direction Two Pointers ---
  {
    id: 'pair-with-target-sum',
    slug: 'pair-with-target-sum',
    name: 'Pair with Target Sum',
    group: 'Group A — Opposite-Direction',
    primaryCategory: 'Opposite-Direction',
    categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.TARGET_PAIR,
    description:
      'Converges left and right pointers inward on a sorted array until a matching sum is found or pointers cross.',
    expectedCapabilities: { arrayView: true, cellViewToggle: true, twoPointerResult: true },
    expectedPanels: ['Array Visualizer (Cells)', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: true,
      supportsTarget: true,
      supportsAllPairsMode: true,
      restrictionNote: 'Requires a sorted integer array (ascending). Target is a finite integer.',
    },
    complexity: {
      best: 'O(1)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: true,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/pair_with_target_sum.c (AI-authored Phase 02.2)',
  },
  {
    id: 'container-with-most-water',
    slug: 'container-with-most-water',
    name: 'Container With Most Water',
    group: 'Group A — Opposite-Direction',
    primaryCategory: 'Opposite-Direction',
    categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.MAX_AREA,
    description:
      'Evaluates area = min(h[left], h[right]) * (right - left) and advances the shorter boundary inward.',
    expectedCapabilities: {
      arrayView: false,
      containerView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Container Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      allowNegative: false,
      requiresNonNegative: true,
      restrictionNote: 'Requires non-negative integer heights (>= 0). Need >= 2 walls for area > 0.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/container_with_most_water.c (AI-authored Phase 02.2)',
  },
  {
    id: 'trapping-rain-water',
    slug: 'trapping-rain-water',
    name: 'Trapping Rain Water',
    group: 'Group A — Opposite-Direction',
    primaryCategory: 'Opposite-Direction',
    categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.TRAPPED_WATER,
    description:
      'Uses opposite pointers and running leftMax / rightMax envelopes to accumulate trapped rainwater in O(1) space.',
    expectedCapabilities: {
      arrayView: false,
      rainWaterView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Rain Water Elevation Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      allowNegative: false,
      requiresNonNegative: true,
      restrictionNote: 'Requires non-negative integer heights (>= 0). Fewer than 3 bars traps 0 water.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/trapping_rain_water.c (AI-authored Phase 02.2)',
  },
  {
    id: 'reverse-array',
    slug: 'reverse-array',
    name: 'Reverse Array',
    group: 'Group A — Opposite-Direction',
    primaryCategory: 'Opposite-Direction',
    categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.IN_PLACE_MUTATION,
    description:
      'Swaps outer elements symmetrically inward in-place while preserving element identity tags across duplicates.',
    expectedCapabilities: { arrayView: true, cellViewToggle: true, twoPointerResult: true },
    expectedPanels: ['Array Visualizer (Bars / Cells)', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: false,
      restrictionNote: 'Works on any integer array up to 50 elements.',
    },
    complexity: {
      best: 'O(1)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/reverse_array.c (AI-authored Phase 02.2)',
  },
  {
    id: 'sorted-squares',
    slug: 'sorted-squares',
    name: 'Squares of a Sorted Array',
    group: 'Group A — Opposite-Direction',
    primaryCategory: 'Opposite-Direction',
    categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.MERGED_OUTPUT,
    description:
      'Compares squared magnitudes at left and right tails of a sorted array and fills output right-to-left.',
    expectedCapabilities: {
      arrayView: true,
      cellViewToggle: true,
      compactionView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Array Visualizer', 'Output Build View', 'Two-Pointer Result Panel'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      minValue: SAFE_SQUARE_MIN,
      maxValue: SAFE_SQUARE_MAX,
      requiresSorted: true,
      restrictionNote:
        'Requires ascending sorted integers bounded within [-10,000,000, 10,000,000] so squared values stay exact.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(n)',
      requiresSorted: true,
      inPlace: false,
    },
    canonicalCStatus: 'implementations/c/sorted_squares.c (AI-authored Phase 02.2)',
  },

  // --- Group B: Slow / Fast & Read / Write Pointers ---
  {
    id: 'remove-duplicates-sorted-array',
    slug: 'remove-duplicates-sorted-array',
    name: 'Remove Duplicates from Sorted Array',
    group: 'Group B — Slow / Fast & Read / Write',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.LOGICAL_COMPACTION,
    description:
      'Uses slow write boundary and fast explorer pointer to compact distinct sorted values into prefix [0..k-1].',
    expectedCapabilities: { arrayView: true, compactionView: true, twoPointerResult: true },
    expectedPanels: ['Compaction Boundary Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: true,
      restrictionNote: 'Requires a sorted integer array (ascending). Returns compacted prefix length k.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: true,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/remove_duplicates_sorted_array.c (AI-authored Phase 02.2)',
  },
  {
    id: 'remove-element',
    slug: 'remove-element',
    name: 'Remove Element',
    group: 'Group B — Slow / Fast & Read / Write',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.LOGICAL_COMPACTION,
    description:
      'Retains all elements != target in relative order inside [0..write-1] while marking discarded tail cells.',
    expectedCapabilities: { arrayView: true, compactionView: true, twoPointerResult: true },
    expectedPanels: ['Compaction Boundary Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: false,
      supportsTarget: true,
      restrictionNote: 'Works on sorted or unsorted integer arrays up to 50 elements with target value.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/remove_element.c (AI-authored Phase 02.2)',
  },
  {
    id: 'move-zeroes',
    slug: 'move-zeroes',
    name: 'Move Zeroes',
    group: 'Group B — Slow / Fast & Read / Write',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.IN_PLACE_MUTATION,
    description:
      'Preserves relative order of non-zero elements in front and fills trailing positions with zeroes (or swaps directly).',
    expectedCapabilities: { arrayView: true, compactionView: true, twoPointerResult: true },
    expectedPanels: ['Compaction Boundary Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: false,
      supportsMoveZeroesStrategy: true,
      restrictionNote: 'Supports Fill-Tail (canonical C99 default) or Single-Pass Swap visualization mode.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/move_zeroes.c (AI-authored Phase 02.2)',
  },

  // --- Group C: Parallel Two Pointers ---
  {
    id: 'merge-two-sorted-arrays',
    slug: 'merge-two-sorted-arrays',
    name: 'Merge Two Sorted Arrays',
    group: 'Group C — Parallel Pointers',
    primaryCategory: 'Parallel Pointers',
    categoryTags: [TwoPointerCategoryTag.PARALLEL_POINTERS],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.MERGED_OUTPUT,
    description:
      'Advances parallel cursors i and j over two sorted sequences to construct a merged ascending array.',
    expectedCapabilities: {
      arrayView: false,
      dualArrayView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Dual-Array Parallel Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 25,
      requiresSorted: true,
      supportsDualArrays: true,
      restrictionNote: 'Both Array A and Array B must be sorted ascending (each up to 25 elements).',
    },
    complexity: {
      best: 'O(n + m)',
      average: 'O(n + m)',
      worst: 'O(n + m)',
      space: 'O(n + m)',
      requiresSorted: true,
      inPlace: false,
    },
    canonicalCStatus: 'implementations/c/merge_two_sorted_arrays.c (AI-authored Phase 02.2)',
  },
  {
    id: 'intersection-sorted-arrays',
    slug: 'intersection-sorted-arrays',
    name: 'Intersection of Sorted Arrays',
    group: 'Group C — Parallel Pointers',
    primaryCategory: 'Parallel Pointers',
    categoryTags: [TwoPointerCategoryTag.PARALLEL_POINTERS],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.INTERSECTION_OUTPUT,
    description:
      'Synchronizes i and j across two sorted arrays to emit the sorted multiset intersection cleanly.',
    expectedCapabilities: {
      arrayView: false,
      dualArrayView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Dual-Array Parallel Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 25,
      requiresSorted: true,
      supportsDualArrays: true,
      restrictionNote:
        'Requires two sorted arrays (ascending). Computes multiset intersection preserving matched multiplicity.',
    },
    complexity: {
      best: 'O(n + m)',
      average: 'O(n + m)',
      worst: 'O(n + m)',
      space: 'O(min(n, m))',
      requiresSorted: true,
      inPlace: false,
    },
    canonicalCStatus: 'implementations/c/intersection_sorted_arrays.c (AI-authored Phase 02.2)',
  },

  // --- Group D: Multi-Pointer Sum Algorithms ---
  {
    id: 'three-sum',
    slug: 'three-sum',
    name: 'Three Sum',
    group: 'Group D — Multi-Pointer Sum',
    primaryCategory: 'Multi-Pointer Sum',
    categoryTags: [TwoPointerCategoryTag.MULTI_POINTER],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.UNIQUE_TRIPLETS,
    description:
      'Sorts input explicitly as Stage 1 preprocessing, then fixes anchor i and scans (left, right) to collect unique triplets.',
    expectedCapabilities: {
      arrayView: true,
      cellViewToggle: true,
      combinationResultsView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Array Visualizer', 'Combination Results Panel', 'Two-Pointer Result Panel'],
    inputConstraints: {
      minSize: 0,
      maxSize: 20,
      requiresSorted: false,
      supportsTarget: true,
      restrictionNote:
        'Capped at 20 elements to keep explicit sort preprocessing + O(n^2) two-pointer visualization within 5000 frames.',
    },
    complexity: {
      best: 'O(n^2)',
      average: 'O(n^2)',
      worst: 'O(n^2)',
      space: 'O(n) preprocessing sort',
      requiresSorted: false,
      inPlace: false,
    },
    canonicalCStatus: 'implementations/c/three_sum.c (AI-authored Phase 02.2)',
  },
  {
    id: 'four-sum',
    slug: 'four-sum',
    name: 'Four Sum',
    group: 'Group D — Multi-Pointer Sum',
    primaryCategory: 'Multi-Pointer Sum',
    categoryTags: [TwoPointerCategoryTag.MULTI_POINTER],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.UNIQUE_QUADRUPLETS,
    description:
      'Runs sort preprocessing then fixes anchors (i, j) with deduplicated inward (left, right) scan for target quadruplets.',
    expectedCapabilities: {
      arrayView: true,
      cellViewToggle: true,
      combinationResultsView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Array Visualizer', 'Combination Results Panel', 'Two-Pointer Result Panel'],
    inputConstraints: {
      minSize: 0,
      maxSize: 14,
      requiresSorted: false,
      supportsTarget: true,
      restrictionNote:
        'Capped at 14 elements to keep explicit sort preprocessing + O(n^3) scan responsive inside the 5000-frame budget.',
    },
    complexity: {
      best: 'O(n^3)',
      average: 'O(n^3)',
      worst: 'O(n^3)',
      space: 'O(n) preprocessing sort',
      requiresSorted: false,
      inPlace: false,
    },
    canonicalCStatus: 'implementations/c/four_sum.c (AI-authored Phase 02.2)',
  },

  // --- Group E: Partitioning ---
  {
    id: 'dutch-national-flag',
    slug: 'dutch-national-flag',
    name: 'Dutch National Flag / Sort Colors',
    group: 'Group E — Partitioning',
    primaryCategory: 'Partitioning',
    categoryTags: [TwoPointerCategoryTag.PARTITIONING],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.PARTITION_REGIONS,
    description:
      'Three-way in-place partitioning separating 0s, 1s, and 2s in one pass via low, mid, and high boundaries.',
    expectedCapabilities: {
      arrayView: true,
      cellViewToggle: true,
      partitionRegionView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Partition Region Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      minValue: 0,
      maxValue: 2,
      allowNegative: false,
      requiresDutchFlagValues: true,
      supportsDutchFlagPreset: true,
      restrictionNote:
        'Strictly accepts only values in {0, 1, 2} (Red/White/Blue or LeetCode 75 Sort Colors presets).',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/dutch_national_flag.c (AI-authored Phase 02.2)',
  },
  {
    id: 'partition-array',
    slug: 'partition-array',
    name: 'Partition Array',
    group: 'Group E — Partitioning',
    primaryCategory: 'Partitioning',
    categoryTags: [TwoPointerCategoryTag.PARTITIONING],
    status: TwoPointerImplementationStatus.AVAILABLE,
    isImplemented: true,
    resultType: TwoPointerResultType.PARTITION_REGIONS,
    description:
      'Maintains boundary and scan cursors to separate elements < pivot into [0..boundary-1] and >= pivot into [boundary..n-1].',
    expectedCapabilities: {
      arrayView: true,
      cellViewToggle: true,
      partitionRegionView: true,
      twoPointerResult: true,
    },
    expectedPanels: ['Partition Region Visualizer', 'Two-Pointer Result Panel', 'Execution Stats'],
    inputConstraints: {
      minSize: 0,
      maxSize: 50,
      requiresSorted: false,
      supportsPivot: true,
      restrictionNote: 'Accepts any integer array up to 50 elements with an integer pivot threshold.',
    },
    complexity: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      space: 'O(1)',
      requiresSorted: false,
      inPlace: true,
    },
    canonicalCStatus: 'implementations/c/partition_array.c (AI-authored Phase 02.2)',
  },
]);

export function getTwoPointerCatalogueById(id) {
  return TWO_POINTER_CATALOGUE.find((entry) => entry.id === id) || null;
}
