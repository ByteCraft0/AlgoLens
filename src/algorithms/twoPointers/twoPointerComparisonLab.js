/**
 * @file twoPointerComparisonLab.js
 * Comparative benchmark and educational technique exploration service for Two-Pointer algorithms.
 * Separates Technique Exploration (pattern overview + complexity contrast without forced equivalence)
 * from Comparable Execution (running genuinely compatible algorithms on shared datasets).
 */

import { TWO_POINTER_CATALOGUE } from './twoPointerCatalogue.js';
import { loadTwoPointerAdapterById } from './lazyTwoPointerLoader.js';

export const TWO_POINTER_LAB_MODES = Object.freeze({
  EXPLORATION: 'exploration',
  COMPARABLE: 'comparable',
});

/**
 * Curated compatible execution cohorts where compared algorithms share compatible inputs.
 */
export const COMPARABLE_TWO_POINTER_GROUPS = Object.freeze([
  {
    id: 'elevation-optimization',
    title: 'Elevation & Water Geometry',
    description:
      'Compares Container With Most Water vs Trapping Rain Water on the exact same non-negative wall elevation array.',
    algorithmIds: ['container-with-most-water', 'trapping-rain-water'],
    defaultInput: { array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] },
  },
  {
    id: 'in-place-compaction',
    title: 'Slow / Fast Compaction Strategies',
    description:
      'Compares Remove Duplicates, Remove Element, and Move Zeroes on sorted arrays containing zeroes and repeated values.',
    algorithmIds: ['remove-duplicates-sorted-array', 'remove-element', 'move-zeroes'],
    defaultInput: { array: [0, 0, 1, 1, 2, 2, 3, 4], target: 0 },
  },
  {
    id: 'dual-sorted-parallel',
    title: 'Parallel Dual-Array Scans',
    description:
      'Runs Merge Two Sorted Arrays alongside Intersection of Sorted Arrays on identical ascending Array A and Array B.',
    algorithmIds: ['merge-two-sorted-arrays', 'intersection-sorted-arrays'],
    defaultInput: { arrayA: [1, 2, 2, 4, 7, 9], arrayB: [2, 2, 3, 4, 8, 9] },
  },
  {
    id: 'multi-pointer-sums',
    title: 'Multi-Pointer Target Sums',
    description:
      'Contrasts O(n^2) Three Sum with O(n^3) Four Sum on the same compact integer array (including explicit Stage 1 sort metrics).',
    algorithmIds: ['three-sum', 'four-sum'],
    defaultInput: { array: [-2, -1, 0, 0, 1, 2], target: 0 },
  },
  {
    id: 'three-way-vs-threshold-partition',
    title: 'In-Place Partitioning Variants',
    description:
      'Compares 3-way Dutch National Flag partitioning against threshold-based Partition Array (pivot=1) on {0,1,2} inputs.',
    algorithmIds: ['dutch-national-flag', 'partition-array'],
    defaultInput: { array: [2, 0, 2, 1, 1, 0, 2, 1, 0], pivot: 1 },
  },
]);

/**
 * Generates Technique Exploration comparison rows across any selected Two-Pointer IDs.
 * Explicitly avoids misleading step-count "winners" across distinct problem formulations.
 */
export function buildTechniqueExplorationSummary(algorithmIds = []) {
  const targetIds =
    algorithmIds.length > 0
      ? algorithmIds
      : TWO_POINTER_CATALOGUE.map((entry) => entry.id);

  return targetIds
    .map((id) => TWO_POINTER_CATALOGUE.find((entry) => entry.id === id))
    .filter(Boolean)
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      group: entry.group,
      primaryCategory: entry.primaryCategory,
      resultType: entry.resultType,
      requiresSorted: Boolean(entry.inputConstraints?.requiresSorted),
      inPlace: Boolean(entry.complexity?.inPlace),
      timeWorst: entry.complexity?.worst,
      space: entry.complexity?.space,
      restrictionNote: entry.inputConstraints?.restrictionNote || '',
    }));
}

/**
 * Runs a genuinely comparable execution cohort on shared input, returning execution metrics
 * with preprocessing counters strictly separated from search/two-pointer counters.
 */
export async function runComparableTwoPointerCohort(groupId, customInput = null) {
  const cohort =
    COMPARABLE_TWO_POINTER_GROUPS.find((g) => g.id === groupId) ||
    COMPARABLE_TWO_POINTER_GROUPS[0];

  const input = customInput || cohort.defaultInput;
  const rows = [];

  for (const id of cohort.algorithmIds) {
    const adapter = await loadTwoPointerAdapterById(id);
    if (!adapter) continue;

    const validation = adapter.validateInput(input);
    if (!validation.valid) {
      rows.push({
        id,
        name: adapter.name,
        valid: false,
        error: validation.error,
        complexity: adapter.complexity,
      });
      continue;
    }

    const frames = adapter.generateFrames(input);
    const lastFrame = frames[frames.length - 1];
    const stats = lastFrame?.stats || { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: {} };
    const tpResult = lastFrame?.metadata?.twoPointerResult || null;

    rows.push({
      id,
      name: adapter.name,
      primaryCategory: adapter.primaryCategory,
      valid: true,
      frameCount: frames.length,
      comparisons: stats.comparisons,
      swaps: stats.swaps,
      reads: stats.reads,
      writes: stats.writes,
      pointerAdvances: stats.custom?.pointerAdvances ?? 0,
      preprocessingComparisons: stats.custom?.preprocessingComparisons ?? 0,
      preprocessingSwaps: stats.custom?.preprocessingSwaps ?? 0,
      summary: tpResult?.summary || lastFrame?.explanation || '',
      complexity: adapter.complexity,
      finalState: lastFrame?.state || [],
    });
  }

  return {
    cohort,
    input,
    rows,
  };
}
