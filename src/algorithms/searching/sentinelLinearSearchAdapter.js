/**
 * @file sentinelLinearSearchAdapter.js
 * Sentinel Linear Search Adapter for AlgoLens Phase 02.1 (Batch A).
 * Variant of Linear Search that temporarily writes target into arr[n - 1],
 * scans without per-step bounds checks, and restores the original arr[n - 1].
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import {
  buildEmptySearchFrames,
  buildStandardSearchPresets,
  createSearchFrame,
  makeSearchRange,
} from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/sentinel_linear_search.c?raw';

const CPP_SOURCE = `#include <vector>

int sentinelLinearSearch(std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    int last = arr[n - 1];
    arr[n - 1] = target;
    int i = 0;
    while (arr[i] != target) {
        i++;
    }
    arr[n - 1] = last;
    if (i < n - 1 || arr[n - 1] == target) {
        return i;
    }
    return -1;
}`;

const JS_SOURCE = `function sentinelLinearSearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;
    const last = arr[n - 1];
    arr[n - 1] = target;
    let i = 0;
    while (arr[i] !== target) {
        i++;
    }
    arr[n - 1] = last;
    if (i < n - 1 || arr[n - 1] === target) {
        return i;
    }
    return -1;
}`;

const PYTHON_SOURCE = `def sentinel_linear_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1
    last = arr[n - 1]
    arr[n - 1] = target
    i = 0
    while arr[i] != target:
        i += 1
    arr[n - 1] = last
    if i < n - 1 or arr[n - 1] == target:
        return i
    return -1`;

const JAVA_SOURCE = `public class SentinelLinearSearch {
    public static int sentinelLinearSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int last = arr[n - 1];
        arr[n - 1] = target;
        int i = 0;
        while (arr[i] != target) {
            i++;
        }
        arr[n - 1] = last;
        if (i < n - 1 || arr[n - 1] == target) {
            return i;
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 12, cpp: 3, javascript: 1, python: 1, java: 2 },
  writeSentinel: { c: 17, cpp: 7, javascript: 5, python: 6, java: 6 },
  probe: { c: 20, cpp: 9, javascript: 7, python: 8, java: 8 },
  restore: { c: 24, cpp: 12, javascript: 10, python: 10, java: 11 },
  verify: { c: 25, cpp: 13, javascript: 11, python: 11, java: 12 },
  found: { c: 26, cpp: 14, javascript: 12, python: 12, java: 13 },
  notFound: { c: 28, cpp: 16, javascript: 14, python: 13, java: 15 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  restrictionNote:
    'Temporarily mutates arr[n - 1] as a sentinel and restores it before completion; not read-only.',
};

export const sentinelLinearSearchAdapter = {
  id: 'sentinel-linear-search',
  name: 'Sentinel Linear Search',
  category: 'Searching',
  subCategory: 'Sequential Search (Variant of Linear Search)',
  isVariant: true,
  variantOf: 'linear-search',
  categoryTags: [
    SearchingCategoryTag.UNSORTED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Variant of Linear Search that temporarily replaces arr[n - 1] with the target sentinel to remove per-iteration i < n checks, then restores arr[n - 1] and verifies genuine presence.',
  defaultInput: { array: [24, 11, 45, 8, 37, 19, 52, 14], target: 37 },
  presets: buildStandardSearchPresets({ sorted: false }),
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: false,
    searchFormula: false,
    recursionTree: false,
    callStack: false,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateSearchingInput(input, INPUT_CONSTRAINTS);
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    const n = arr.length;

    if (n === 0) {
      return buildEmptySearchFrames({
        target,
        resultType: SearchResultType.EXACT_MATCH,
        isBoundary: false,
        codeLinesInit: CODE_LINES.init,
        codeLinesDone: CODE_LINES.notFound,
        extraCustomStats: { sentinelWrites: 0 },
      });
    }

    const work = [...arr];
    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let writes = 0;
    let sentinelWrites = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;

    const buildStats = (resultIndex = null) => ({
      comparisons,
      swaps: 0,
      reads,
      writes,
      custom: {
        targetComparisons: comparisons,
        probes,
        iterations,
        rangeReductions,
        eliminatedElements: Math.min(n, rangeReductions),
        candidateUpdates: 0,
        sentinelWrites,
        resultIndex,
      },
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: work,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Sentinel Linear Search for target ${target}. Original last element arr[${n - 1}] = ${work[n - 1]}.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'last', index: n - 1, role: 'sentinel' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
      })
    );

    const savedLast = work[n - 1];
    reads += 1;
    work[n - 1] = target;
    writes += 1;
    sentinelWrites += 1;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.WRITE,
        state: work,
        activeIds: makeSearchRange(0, n - 1),
        modifiedIds: [n - 1],
        explanation: `Sentinel write: saved last = ${savedLast} and temporarily set arr[${n - 1}] = ${target} to guarantee loop termination.`,
        codeLines: CODE_LINES.writeSentinel,
        stats: buildStats(null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [
            { name: 'i', index: 0, role: 'probe' },
            { name: 'SENTINEL', index: n - 1, role: 'sentinel' },
          ],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
      })
    );

    let i = 0;
    while (i < n) {
      iterations += 1;
      probes += 1;
      reads += 1;
      const eliminated = makeSearchRange(0, i - 1);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: work,
          activeIds: makeSearchRange(i, n - 1),
          explanation: `Sentinel scan probe at index ${i}: reading arr[${i}] = ${work[i]} (no i < n bounds check needed).`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(null),
          searchMeta: {
            low: i,
            high: n - 1,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'i', index: i, role: 'probe' },
              ...(i !== n - 1 ? [{ name: 'SENTINEL', index: n - 1, role: 'sentinel' }] : []),
            ],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
        })
      );

      comparisons += 1;
      const eq = work[i] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: work,
          activeIds: makeSearchRange(i, n - 1),
          comparisonIds: [i],
          explanation: eq
            ? `arr[${i}] (${work[i]}) == ${target}: loop halts at index ${i}. Must restore arr[${n - 1}] to verify whether this was a real match or the sentinel.`
            : `arr[${i}] (${work[i]}) != ${target}: advancing cursor i to ${i + 1}.`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(null),
          searchMeta: {
            low: i,
            high: n - 1,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: eliminated,
            pointers: [{ name: 'i', index: i, role: 'probe' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
        })
      );

      if (eq) break;
      rangeReductions += 1;
      i += 1;
    }

    // Restore original last element
    work[n - 1] = savedLast;
    writes += 1;
    sentinelWrites += 1;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.WRITE,
        state: work,
        activeIds: [i, n - 1],
        modifiedIds: [n - 1],
        explanation: `Sentinel restore: restored original arr[${n - 1}] = ${savedLast}. Now checking if i (${i}) < n - 1 (${n - 1}) or restored arr[${n - 1}] == ${target}.`,
        codeLines: CODE_LINES.restore,
        stats: buildStats(null),
        searchMeta: {
          low: i,
          high: n - 1,
          mid: i,
          probeIndex: i,
          target,
          eliminatedIndices: makeSearchRange(0, i - 1),
          pointers: [{ name: 'i', index: i, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
      })
    );

    let genuinelyFound = i < n - 1;
    if (!genuinelyFound) {
      reads += 1;
      comparisons += 1;
      genuinelyFound = work[n - 1] === target;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.TARGET_COMPARE,
        state: work,
        activeIds: [i, n - 1],
        comparisonIds: [i],
        explanation:
          i < n - 1
            ? `Verify termination: i (${i}) < n - 1 (${n - 1}), so match at index ${i} occurred before the sentinel.`
            : genuinelyFound
              ? `Verify termination: i == n - 1 (${n - 1}) and restored arr[${n - 1}] (${work[n - 1]}) == ${target}: genuine tail match!`
              : `Verify termination: i == n - 1 (${n - 1}) and restored arr[${n - 1}] (${savedLast}) != ${target}: sentinel hit only.`,
        codeLines: CODE_LINES.verify,
        stats: buildStats(null),
        searchMeta: {
          low: i,
          high: n - 1,
          mid: i,
          probeIndex: i,
          target,
          eliminatedIndices: makeSearchRange(0, i - 1),
          pointers: [{ name: 'i', index: i, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
      })
    );

    if (genuinelyFound) {
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.FOUND,
          state: work,
          finalizedIds: [i],
          explanation: `Verified match: target ${target} genuinely exists at index ${i} (original array fully restored).`,
          codeLines: CODE_LINES.found,
          stats: buildStats(i),
          searchMeta: {
            low: i,
            high: i,
            mid: i,
            probeIndex: i,
            foundIndex: i,
            target,
            eliminatedIndices: makeSearchRange(0, i - 1),
            pointers: [{ name: 'FOUND', index: i, role: 'found' }],
          },
          searchResult: buildSearchResult({
            status: 'found',
            found: true,
            index: i,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: work[i],
          }),
        })
      );
    } else {
      rangeReductions = n;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.NOT_FOUND,
          state: work,
          explanation: `Stopped at sentinel index ${n - 1} and restored original value ${savedLast} != ${target}. Target ${target} is absent.`,
          codeLines: CODE_LINES.notFound,
          stats: buildStats(null),
          searchMeta: {
            low: n,
            high: n - 1,
            mid: null,
            probeIndex: null,
            target,
            eliminatedIndices: makeSearchRange(0, n - 1),
            pointers: [],
          },
          searchResult: buildSearchResult({
            status: 'not-found',
            found: false,
            index: null,
            resultType: SearchResultType.NOT_FOUND,
            target,
            matchedValue: null,
          }),
        })
      );
    }

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(n)',
      worst: 'O(n)',
      bestNote: 'Target at index 0',
      averageNote: 'Same asymptotic O(n), fewer branch checks',
      worstNote: 'Scans to n - 1 sentinel',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Saves one scalar `last` variable',
    },
    explanation:
      'Sentinel Linear Search reduces the per-iteration loop condition from two checks (i < n && arr[i] != target) to one (arr[i] != target) by placing a sentinel at arr[n - 1], at the cost of temporary array mutation.',
  },

  educationalDetails: {
    definition:
      'Sentinel Linear Search is an optimization variant of Linear Search that temporarily writes the target to arr[n - 1] so the search loop is guaranteed to terminate without checking i < n on every step.',
    coreIntuition:
      'Saving arr[n - 1] and planting target there guarantees the loop finds target at or before index n - 1. Restoring arr[n - 1] afterward tells us whether the match was real or merely our sentinel.',
    howItWorks: [
      'If n == 0, return -1 immediately.',
      'Save last = arr[n - 1] and overwrite arr[n - 1] = target (sentinel write).',
      'Loop i = 0 upward while arr[i] != target.',
      'Restore arr[n - 1] = last.',
      'If i < n - 1 or arr[n - 1] == target, return i; otherwise return -1.',
    ],
    inputRequirements:
      'Works on mutable sorted or unsorted arrays. Not safe for read-only/const memory or concurrent readers because arr[n - 1] is temporarily modified.',
    properties: [
      { name: 'Temporary Mutation', description: 'Mutates arr[n - 1] during the scan and strictly restores it before returning.' },
      { name: 'Single-Condition Loop', description: 'Eliminates the bounds check inside the inner loop.' },
      { name: 'Variant of Linear Search', description: 'Preserves identical O(n) asymptotics and first-match semantics.' },
    ],
    invariant:
      'At iteration i, target is guaranteed to exist in arr[i..n - 1] because arr[n - 1] holds target until restored.',
    pseudocode: `function sentinelLinearSearch(arr, n, target):
  if n == 0: return -1
  last = arr[n - 1]
  arr[n - 1] = target
  i = 0
  while arr[i] != target:
    i = i + 1
  arr[n - 1] = last
  if i < n - 1 or arr[n - 1] == target:
    return i
  return -1`,
    advantages: [
      'Cuts loop branch instructions roughly in half in tight low-level loops.',
      'Works on unsorted data with O(1) auxiliary space.',
    ],
    limitations: [
      'Not read-only: temporarily mutates the input array, making it unsafe for const arrays or multi-threaded shared buffers.',
      'Negligible benefit on modern branch-predicting CPUs compared to standard Linear Search.',
    ],
    commonMistakes: [
      'Forgetting to restore arr[n - 1] before returning when target is absent or found early.',
      'Skipping the n == 0 empty-array check before accessing arr[n - 1].',
      'Misidentifying a sentinel hit at index n - 1 as a real match when last != target.',
    ],
    useCases: [
      'Classic systems/compiler optimization lesson demonstrating sentinel techniques.',
      'Single-threaded mutable buffers where reducing loop overhead matters.',
    ],
    relatedAlgorithms: [
      'Linear Search (read-only baseline without temporary sentinel write)',
    ],
    comparisonWithOthers:
      'Compared to standard Linear Search, Sentinel Linear Search eliminates the i < n branch inside the loop at the expense of two array writes (planting and restoring the sentinel).',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
