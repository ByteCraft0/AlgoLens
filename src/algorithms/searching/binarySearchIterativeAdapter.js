/**
 * @file binarySearchIterativeAdapter.js
 * Iterative Binary Search Adapter for AlgoLens Phase 02.1 (Batch A).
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
import cSourceRaw from '../../../implementations/c/binary_search_iterative.c?raw';

const CPP_SOURCE = `#include <vector>

int binarySearchIterative(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            return mid;
        }
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return -1;
}`;

const JS_SOURCE = `function binarySearchIterative(arr, target) {
    let low = 0;
    let high = arr.length - 1;
    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) {
            return mid;
        }
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def binary_search_iterative(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`;

const JAVA_SOURCE = `public class BinarySearchIterative {
    public static int binarySearchIterative(int[] arr, int target) {
        if (arr == null) return -1;
        int low = 0;
        int high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) {
                return mid;
            }
            if (arr[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  probe: { c: 17, cpp: 7, javascript: 5, python: 5, java: 7 },
  compareEq: { c: 18, cpp: 8, javascript: 6, python: 6, java: 8 },
  found: { c: 19, cpp: 9, javascript: 7, python: 7, java: 9 },
  goRight: { c: 22, cpp: 12, javascript: 10, python: 9, java: 12 },
  goLeft: { c: 24, cpp: 14, javascript: 12, python: 11, java: 14 },
  notFound: { c: 27, cpp: 17, javascript: 15, python: 12, java: 17 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote: 'Requires ascending sorted integer array (0 to 50 elements).',
};

export const binarySearchIterativeAdapter = {
  id: 'binary-search-iterative',
  name: 'Iterative Binary Search',
  category: 'Searching',
  subCategory: 'Interval Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Halves an ascending sorted search interval [low..high] each iteration using overflow-safe midpoint calculation mid = low + floor((high - low) / 2).',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 42 },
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
    let low = 0;
    let high = n - 1;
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

    const buildFormula = (curLow, curHigh, mid = null) => ({
      title: 'Overflow-Safe Binary Midpoint',
      expression: 'mid = low + floor((high - low) / 2)',
      substituted:
        mid !== null
          ? `mid = ${curLow} + floor((${curHigh} - ${curLow}) / 2) = ${mid}`
          : `low = ${curLow}, high = ${curHigh}`,
      note: 'Using low + (high - low) / 2 avoids signed 32-bit integer overflow when low + high > INT_MAX.',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Initialize Iterative Binary Search for target ${target} on sorted range [0..${n - 1}].`,
        codeLines: CODE_LINES.init,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
          target,
          eliminatedIndices: [],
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
        formula: buildFormula(low, high, null),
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
          explanation: `Iteration ${iterations}: compute overflow-safe mid = ${mid} and probe arr[${mid}] = ${arr[mid]} in active range [${low}..${high}].`,
          codeLines: CODE_LINES.probe,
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
          formula: buildFormula(low, high, mid),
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
            ? `Compare arr[${mid}] (${arr[mid]}) == target (${target}): exact match found at index ${mid}.`
            : arr[mid] < target
              ? `Compare arr[${mid}] (${arr[mid]}) < target (${target}): sorted invariant guarantees target cannot be in [${low}..${mid}].`
              : `Compare arr[${mid}] (${arr[mid]}) > target (${target}): sorted invariant guarantees target cannot be in [${mid}..${high}].`,
          codeLines: isEq ? CODE_LINES.compareEq : arr[mid] < target ? CODE_LINES.goRight : CODE_LINES.goLeft,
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
          formula: buildFormula(low, high, mid),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid],
            explanation: `Target ${target} found at index ${mid} in ${iterations} iteration(s) and ${comparisons} comparison(s).`,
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
            formula: buildFormula(low, high, mid),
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

      const newEliminated = getEliminatedOutsideRange(n, low, high);
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation:
            low <= high
              ? `Range narrowed to [${low}..${high}] (${high - low + 1} element(s) remaining; ${newEliminated.length} eliminated).`
              : `Bounds crossed (low = ${low} > high = ${high}): all ${n} elements eliminated.`,
          codeLines: arr[mid] < target ? CODE_LINES.goRight : CODE_LINES.goLeft,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: null,
            target,
            eliminatedIndices: newEliminated,
            pointers:
              low <= high
                ? [
                    { name: 'low', index: low, role: 'low' },
                    { name: 'high', index: high, role: 'high' },
                  ]
                : [],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: buildFormula(low, high, null),
        })
      );
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Search interval exhausted (low > high). Target ${target} is not in the array.`,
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
        formula: buildFormula(low, high, null),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Target sits at initial middle index',
      averageNote: 'At most floor(log2 n) + 1 probes',
      worstNote: 'Target absent or at final singleton interval',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar pointers low, high, mid',
    },
    explanation:
      'Because each comparison discards at least half of the remaining sorted elements, the active interval shrinks exponentially in at most floor(log2 n) + 1 steps with O(1) iterative space.',
  },

  educationalDetails: {
    definition:
      'Iterative Binary Search locates a target value in an ascending sorted array by repeatedly inspecting the middle element and discarding the half that cannot contain the target.',
    coreIntuition:
      'Because arr is sorted, comparing arr[mid] against target tells us whether target (if present) must lie strictly left of mid or strictly right of mid, cutting the problem size in half each step.',
    howItWorks: [
      'Initialize closed interval bounds low = 0 and high = n - 1.',
      'While low <= high, compute mid = low + floor((high - low) / 2).',
      'If arr[mid] == target, return mid immediately.',
      'If arr[mid] < target, discard left half [low..mid] by setting low = mid + 1; otherwise discard right half [mid..high] by setting high = mid - 1.',
      'If low > high, target is absent; return -1.',
    ],
    inputRequirements: 'Requires an ascending sorted array (arr[0] <= arr[1] <= ... <= arr[n - 1]).',
    properties: [
      { name: 'Overflow-Safe Midpoint', description: 'low + floor((high - low) / 2) prevents signed integer overflow.' },
      { name: 'O(1) Space', description: 'Iterative loop uses zero recursion stack frames.' },
      { name: 'Arbitrary Duplicate Match', description: 'May return any matching index when duplicates exist; use First/Last Occurrence Search for duplicate boundaries.' },
    ],
    invariant:
      'If target exists in arr, its index lies within the active closed interval [low..high].',
    pseudocode: `function binarySearchIterative(arr, n, target):
  low = 0, high = n - 1
  while low <= high:
    mid = low + floor((high - low) / 2)
    if arr[mid] == target: return mid
    if arr[mid] < target: low = mid + 1
    else: high = mid - 1
  return -1`,
    advantages: [
      'Logarithmic O(log n) worst-case lookup time.',
      'Strictly O(1) auxiliary memory (unlike Recursive Binary Search).',
    ],
    limitations: [
      'Requires random-access memory (arrays) and pre-sorted input.',
      'Does not guarantee returning the first or last duplicate index.',
    ],
    commonMistakes: [
      'Computing (low + high) / 2 without overflow guard in fixed-width integer languages.',
      'Using low < high instead of low <= high for closed intervals, skipping single-element checks.',
      'Setting low = mid or high = mid, causing an infinite loop when high - low <= 1.',
    ],
    useCases: [
      'Fast exact lookups in static or infrequently modified sorted arrays.',
      'Foundation for Lower Bound, Upper Bound, and rotated-array searches.',
    ],
    relatedAlgorithms: [
      'Recursive Binary Search (call-stack divide-and-conquer counterpart)',
      'First Occurrence Search / Last Occurrence Search / Lower Bound / Upper Bound',
    ],
    comparisonWithOthers:
      'Iterative Binary Search achieves the same O(log n) comparison complexity as Recursive Binary Search while eliminating O(log n) stack-frame overhead.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
