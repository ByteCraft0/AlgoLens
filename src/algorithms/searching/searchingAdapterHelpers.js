/**
 * @file searchingAdapterHelpers.js
 * Shared pure-JS utilities reused across AlgoLens Phase 02.1 searching adapters
 * to avoid duplicating range construction, frame assembly, presets, and stat tracking.
 */

import { OperationType } from '../../engine/types.js';
import { buildSearchResult, SearchResultType } from '../../engine/searchingContract.js';

/**
 * Builds an inclusive integer index range [start..end].
 * @param {number} start
 * @param {number} end
 * @returns {number[]}
 */
export function makeSearchRange(start, end) {
  if (end < start) return [];
  const res = [];
  for (let i = start; i <= end; i++) {
    res.push(i);
  }
  return res;
}

/**
 * Computes eliminated indices outside the active [low..high] interval.
 */
export function getEliminatedOutsideRange(n, low, high) {
  const res = [];
  for (let i = 0; i < n; i++) {
    if (i < low || i > high) res.push(i);
  }
  return res;
}

/**
 * Normalizes a searching frame payload cleanly.
 */
export function createSearchFrame({
  stepIndex,
  operationType,
  state,
  activeIds = [],
  comparisonIds = [],
  modifiedIds = [],
  finalizedIds = [],
  candidateIds = [],
  explanation,
  codeLine = null,
  codeLines = null,
  stats,
  searchMeta = null,
  searchResult = null,
  formula = null,
  searchBlocks = null,
  recursion = null,
  matrix = null,
  elementTags = null,
  displayMode = 'cells',
}) {
  const custom = { ...(stats?.custom || {}) };
  const frameStats = {
    comparisons: Number(stats?.comparisons) || 0,
    swaps: Number(stats?.swaps) || 0,
    reads: Number(stats?.reads) || 0,
    writes: Number(stats?.writes) || 0,
    custom,
  };

  const metadata = {
    ...(elementTags ? { elementTags } : {}),
    ...(codeLines ? { codeLines } : {}),
    array: {
      displayMode,
      ...(searchMeta?.pointers ? { pointers: searchMeta.pointers } : {}),
    },
    ...(searchMeta ? { search: searchMeta } : {}),
    ...(searchResult ? { searchResult } : {}),
    ...(formula ? { searchFormula: formula } : {}),
    ...(searchBlocks ? { searchBlocks } : {}),
    ...(recursion ? { recursion } : {}),
    ...(matrix ? { matrix } : {}),
  };

  return {
    stepIndex,
    operationType,
    state: Array.isArray(state) ? state.map((item) => (Array.isArray(item) ? [...item] : item)) : [],
    activeIds: [...activeIds],
    comparisonIds: [...comparisonIds],
    modifiedIds: [...modifiedIds],
    finalizedIds: [...finalizedIds],
    candidateIds: [...candidateIds],
    explanation,
    codeLine: codeLines?.javascript ?? codeLine ?? null,
    stats: frameStats,
    metadata,
  };
}

/**
 * Standard empty-array frame sequence for exact-match or boundary algorithms.
 */
export function buildEmptySearchFrames({
  target,
  resultType = SearchResultType.EXACT_MATCH,
  isBoundary = false,
  codeLinesInit,
  codeLinesDone,
  extraCustomStats = {},
}) {
  const pendingResult = buildSearchResult({
    status: 'pending',
    found: false,
    ...(isBoundary ? { insertionIndex: null } : { index: null }),
    resultType,
    target,
    matchedValue: null,
  });

  const finalResult = isBoundary
    ? buildSearchResult({
        status: 'boundary-found',
        found: false,
        insertionIndex: 0,
        resultType: SearchResultType.INSERTION_BOUNDARY,
        target,
        matchedValue: null,
      })
    : buildSearchResult({
        status: 'not-found',
        found: false,
        index: null,
        resultType: SearchResultType.NOT_FOUND,
        target,
        matchedValue: null,
      });

  const baseCustom = {
    targetComparisons: 0,
    probes: 0,
    iterations: 0,
    rangeReductions: 0,
    eliminatedElements: 0,
    candidateUpdates: 0,
    resultIndex: isBoundary ? 0 : null,
    ...extraCustomStats,
  };

  return [
    createSearchFrame({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: [],
      explanation: `Initialize search for target ${target} on an empty array (n = 0).`,
      codeLines: codeLinesInit,
      stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: baseCustom },
      searchMeta: {
        low: 0,
        high: -1,
        mid: null,
        target,
        eliminatedIndices: [],
        pointers: [],
        ...(isBoundary ? { insertionIndex: null } : {}),
      },
      searchResult: pendingResult,
    }),
    createSearchFrame({
      stepIndex: 1,
      operationType: isBoundary ? OperationType.BOUNDARY_FOUND : OperationType.NOT_FOUND,
      state: [],
      explanation: isBoundary
        ? `Empty array (n = 0): valid insertion boundary for ${target} is index 0.`
        : `Array is empty (n = 0). Target ${target} cannot be present.`,
      codeLines: codeLinesDone,
      stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: baseCustom },
      searchMeta: {
        low: 0,
        high: -1,
        mid: null,
        target,
        eliminatedIndices: [],
        pointers: [],
        ...(isBoundary ? { insertionIndex: 0 } : {}),
      },
      searchResult: finalResult,
    }),
  ];
}

/**
 * Generates standard presets for sorted or unsorted 1D search adapters.
 */
export function buildStandardSearchPresets({ sorted = true, duplicateFocus = false } = {}) {
  if (!sorted) {
    return [
      { label: 'Default', value: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 37 } },
      { label: 'Target Start', value: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 24 } },
      { label: 'Target End', value: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 14 } },
      { label: 'Absent', value: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 99 } },
      { label: 'Negatives', value: { array: [-18, 42, -5, 0, 17, -30, 9], target: -30 } },
      { label: 'Duplicates', value: { array: [15, 8, 15, 23, 8, 42, 15], target: 15 } },
      { label: 'Single', value: { array: [42], target: 42 } },
      { label: 'Empty', value: { array: [], target: 10 } },
    ];
  }

  if (duplicateFocus) {
    return [
      { label: 'Default Dupes', value: { array: [2, 5, 5, 5, 8, 12, 12, 18, 25], target: 5 } },
      { label: 'All Equal', value: { array: [7, 7, 7, 7, 7, 7], target: 7 } },
      { label: 'Below Min', value: { array: [4, 8, 12, 16, 20], target: 1 } },
      { label: 'Above Max', value: { array: [4, 8, 12, 16, 20], target: 30 } },
      { label: 'Gap Insert', value: { array: [3, 8, 15, 22, 31, 40], target: 18 } },
      { label: 'Negatives', value: { array: [-25, -10, -10, 0, 6, 14], target: -10 } },
      { label: 'Single', value: { array: [10], target: 10 } },
      { label: 'Empty', value: { array: [], target: 10 } },
    ];
  }

  return [
    { label: 'Default', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 42 } },
    { label: 'Target Start', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 3 } },
    { label: 'Target Middle', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 27 } },
    { label: 'Target End', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 81 } },
    { label: 'Absent', value: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 35 } },
    { label: 'Below Min', value: { array: [3, 9, 14, 21, 27, 34, 42], target: -5 } },
    { label: 'Above Max', value: { array: [3, 9, 14, 21, 27, 34, 42], target: 100 } },
    { label: 'Duplicates', value: { array: [4, 8, 8, 8, 15, 23, 23, 42], target: 8 } },
    { label: 'Negatives', value: { array: [-40, -22, -7, 0, 5, 19, 33], target: -22 } },
    { label: 'Single', value: { array: [42], target: 42 } },
    { label: 'Empty', value: { array: [], target: 10 } },
  ];
}
