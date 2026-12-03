/**
 * @file exponentialSearchAdapter.js
 * Exponential Search Adapter for AlgoLens Phase 02.1 (Batch B).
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
  getEliminatedOutsideRange,
  makeSearchRange,
} from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/exponential_search.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <vector>

int exponentialSearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;
    if (arr[0] == target) return 0;

    int bound = 1;
    while (bound < n && arr[bound] < target) {
        bound *= 2;
    }

    int low = bound / 2;
    int high = std::min(bound, n - 1);
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`;

const JS_SOURCE = `function exponentialSearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;
    if (arr[0] === target) return 0;

    let bound = 1;
    while (bound < n && arr[bound] < target) {
        bound *= 2;
    }

    let low = Math.floor(bound / 2);
    let high = Math.min(bound, n - 1);
    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `def exponential_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1
    if arr[0] == target:
        return 0

    bound = 1
    while bound < n and arr[bound] < target:
        bound *= 2

    low = bound // 2
    high = min(bound, n - 1)
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`;

const JAVA_SOURCE = `public class ExponentialSearch {
    public static int exponentialSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        if (arr[0] == target) return 0;

        int bound = 1;
        while (bound < n && arr[bound] < target) {
            bound *= 2;
        }

        int low = bound / 2;
        int high = Math.min(bound, n - 1);
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  checkZero: { c: 14, cpp: 7, javascript: 4, python: 5, java: 5 },
  expandProbe: { c: 19, cpp: 10, javascript: 7, python: 9, java: 8 },
  doubleBound: { c: 20, cpp: 11, javascript: 8, python: 10, java: 9 },
  binaryRange: { c: 23, cpp: 14, javascript: 11, python: 12, java: 12 },
  binaryProbe: { c: 26, cpp: 17, javascript: 14, python: 15, java: 15 },
  found: { c: 28, cpp: 18, javascript: 15, python: 17, java: 16 },
  binaryUpdate: { c: 31, cpp: 19, javascript: 16, python: 19, java: 17 },
  notFound: { c: 36, cpp: 22, javascript: 19, python: 22, java: 20 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote: 'Requires ascending sorted integer array (0 to 50 elements).',
};

export const exponentialSearchAdapter = {
  id: 'exponential-search',
  name: 'Exponential Search',
  category: 'Searching',
  subCategory: 'Range & Interval Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.RANGE_DISTRIBUTION,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Finds a bracketing range by doubling probe indices (1, 2, 4, 8, ...) until exceeding target or array bounds, then runs bounded Binary Search in [bound/2 .. min(bound, n - 1)].',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 34 },
  presets: buildStandardSearchPresets({ sorted: true }),
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: false,
    searchFormula: true,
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
      });
    }

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;

    const buildStats = (curLow, curHigh, resultIndex = null) => {
      const remaining = curHigh >= curLow ? curHigh - curLow + 1 : 0;
      return {
        comparisons,
        swaps: 0,
        reads,
        writes: 0,
        custom: {
          targetComparisons: comparisons,
          probes,
          iterations,
          rangeReductions,
          eliminatedElements: n - remaining,
          candidateUpdates: 0,
          resultIndex,
        },
      };
    };

    const makeFormula = (phase, bound, low, high, mid = null) => ({
      title: 'Exponential Range Expansion & Bounded Binary Search',
      expression: 'bound = 1, 2, 4, 8...; then Binary Search on [bound/2 .. min(bound, n - 1)]',
      substituted:
        phase === 'expand'
          ? `bound = ${bound}, clamped upper = ${Math.min(bound, n - 1)}`
          : `Binary Search on [${low}..${high}]${mid !== null ? `, mid = ${mid}` : ''}`,
      note: 'Optimal O(log i) when target sits near index 0 or in unbounded sorted streams.',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Exponential Search for target ${target}. First check index 0.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'i', index: 0, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula('expand', 1, 0, n - 1),
      })
    );

    // Check index 0
    iterations += 1;
    probes += 1;
    reads += 1;
    comparisons += 1;
    const matchZero = arr[0] === target;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.TARGET_COMPARE,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        comparisonIds: [0],
        explanation: matchZero
          ? `arr[0] (${arr[0]}) == ${target}: immediate match at index 0!`
          : `arr[0] (${arr[0]}) != ${target}: starting exponential range expansion from bound = 1.`,
        codeLines: CODE_LINES.checkZero,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: 0,
          probeIndex: 0,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'i', index: 0, role: 'probe' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula('expand', 1, 0, n - 1),
      })
    );

    if (matchZero) {
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.FOUND,
          state: arr,
          finalizedIds: [0],
          explanation: `Target ${target} found at index 0 in O(1) best case.`,
          codeLines: CODE_LINES.checkZero,
          stats: buildStats(0, 0, 0),
          searchMeta: {
            low: 0,
            high: 0,
            mid: 0,
            probeIndex: 0,
            foundIndex: 0,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, 0, 0),
            pointers: [{ name: 'FOUND', index: 0, role: 'found' }],
          },
          searchResult: buildSearchResult({
            status: 'found',
            found: true,
            index: 0,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: arr[0],
          }),
          formula: makeFormula('expand', 1, 0, 0, 0),
        })
      );
      return frames;
    }

    let bound = 1;
    while (bound < n) {
      iterations += 1;
      probes += 1;
      reads += 1;
      comparisons += 1;
      const less = arr[bound] < target;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.BLOCK_JUMP,
          state: arr,
          activeIds: makeSearchRange(Math.floor(bound / 2), Math.min(bound, n - 1)),
          comparisonIds: [bound],
          explanation: less
            ? `Exponential probe bound = ${bound}: arr[${bound}] (${arr[bound]}) < ${target}; doubling bound to ${bound * 2}.`
            : `Exponential probe bound = ${bound}: arr[${bound}] (${arr[bound]}) >= ${target}; bracket established!`,
          codeLines: CODE_LINES.expandProbe,
          stats: buildStats(0, n - 1, null),
          searchMeta: {
            low: Math.floor(bound / 2),
            high: Math.min(bound, n - 1),
            mid: bound,
            probeIndex: bound,
            target,
            eliminatedIndices: [],
            pointers: [{ name: 'bound', index: bound, role: 'probe' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula('expand', bound, Math.floor(bound / 2), Math.min(bound, n - 1)),
        })
      );

      if (!less) break;
      bound *= 2;
    }

    let low = Math.floor(bound / 2);
    let high = Math.min(bound, n - 1);
    rangeReductions += 1;

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.RANGE_UPDATE,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Phase 2 — Bounded Binary Search on clamped range [${low}..${high}] (bound = ${bound}, clamped to n - 1 = ${n - 1}).`,
        codeLines: CODE_LINES.binaryRange,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
          target,
          eliminatedIndices: getEliminatedOutsideRange(n, low, high),
          pointers: [
            { name: 'low', index: low, role: 'low' },
            { name: 'high', index: high, role: 'high' },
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
        formula: makeFormula('binary', bound, low, high),
      })
    );

    while (low <= high) {
      iterations += 1;
      const mid = low + Math.floor((high - low) / 2);
      probes += 1;
      reads += 1;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Bounded Binary Search probe mid = ${mid} (arr[${mid}] = ${arr[mid]}) in [${low}..${high}].`,
          codeLines: CODE_LINES.binaryProbe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid,
            probeIndex: mid,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'mid', index: mid, role: 'mid' },
              { name: 'high', index: high, role: 'high' },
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
          formula: makeFormula('binary', bound, low, high, mid),
        })
      );

      comparisons += 1;
      const isEq = arr[mid] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid],
          explanation: isEq
            ? `arr[${mid}] (${arr[mid]}) == ${target}: match confirmed!`
            : arr[mid] < target
              ? `arr[${mid}] (${arr[mid]}) < ${target}: advancing low to ${mid + 1}.`
              : `arr[${mid}] (${arr[mid]}) > ${target}: lowering high to ${mid - 1}.`,
          codeLines: isEq ? CODE_LINES.found : CODE_LINES.binaryUpdate,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid,
            probeIndex: mid,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'mid', index: mid, role: 'mid' },
              { name: 'high', index: high, role: 'high' },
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
          formula: makeFormula('binary', bound, low, high, mid),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid],
            explanation: `Target ${target} found at index ${mid} after ${probes} probe(s).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(mid, mid, mid),
            searchMeta: {
              low,
              high,
              mid,
              probeIndex: mid,
              foundIndex: mid,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: mid, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: mid,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[mid],
            }),
            formula: makeFormula('binary', bound, low, high, mid),
          })
        );
        return frames;
      }

      if (arr[mid] < target) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
      rangeReductions += 1;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Bounded Binary Search interval exhausted. Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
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
        formula: makeFormula('binary', bound, low, high),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log i)',
      worst: 'O(log n)',
      bestNote: 'Target is at index 0',
      averageNote: 'i is the target position; both expansion and refinement take O(log i)',
      worstNote: 'Target near end or absent takes ~2 * log2(n) probes',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Iterative doubling + binary search bounds',
    },
    explanation:
      'By expanding bounds exponentially from index 1 (1, 2, 4, 8, ...), Exponential Search locates a bracket of size O(i) in log2(i) probes and finishes with Binary Search in another log2(i) probes.',
  },

  educationalDetails: {
    definition:
      'Exponential Search finds a finite sorted subrange containing the target by doubling the probe index (1, 2, 4, 8, ...) until exceeding target or n, then performs Binary Search on [bound/2 .. min(bound, n - 1)].',
    coreIntuition:
      'When you do not know how big the array is—or suspect the target is near the front—doubling your stride finds a tight bracket in O(log i) steps before bisecting.',
    howItWorks: [
      'If arr[0] == target, return 0 immediately.',
      'Start bound = 1; double bound while bound < n and arr[bound] < target.',
      'Clamp high = min(bound, n - 1) and set low = floor(bound / 2).',
      'Run standard Binary Search on [low..high].',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Output-Sensitive O(log i)', description: 'Complexity depends on target index i rather than total size n when i << n.' },
      { name: 'Unbounded Search Friendly', description: 'Extends naturally to conceptually infinite or stream-backed sorted sequences.' },
    ],
    invariant:
      'After exponential expansion, arr[bound/2 - 1] < target (when bound > 1) and either bound >= n or arr[bound] >= target.',
    pseudocode: `function exponentialSearch(arr, n, target):
  if n == 0: return -1
  if arr[0] == target: return 0
  bound = 1
  while bound < n and arr[bound] < target:
    bound = bound * 2
  return binarySearchRange(arr, floor(bound / 2), min(bound, n - 1), target)`,
    advantages: [
      'Beats standard Binary Search when targets cluster near index 0.',
      'Works on unbounded sorted lists where n is initially unknown.',
    ],
    limitations: [
      'Performs up to 2 * log2(n) comparisons when target is near the far end (twice Binary Search).',
    ],
    commonMistakes: [
      'Forgetting to clamp high = min(bound, n - 1) before running Binary Search.',
      'Starting bound = 0 and multiplying by 2 (stuck at 0 forever!).',
    ],
    useCases: [
      'Galloping merge steps (e.g. TimSort merge runs) and unbounded sorted arrays.',
    ],
    relatedAlgorithms: [
      'Galloping Search (generalizes Exponential Search from an arbitrary starting hint)',
      'Iterative Binary Search',
    ],
    comparisonWithOthers:
      'Exponential Search is essentially Galloping Search anchored at index 0. When a better starting hint is known, Galloping Search generalizes this idea from the hint.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
