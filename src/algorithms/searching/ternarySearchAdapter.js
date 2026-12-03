/**
 * @file ternarySearchAdapter.js
 * Ternary Search (Sorted Array Exact Target Lookup) Adapter for AlgoLens Phase 02.1 (Batch B).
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
import cSourceRaw from '../../../implementations/c/ternary_search.c?raw';

const CPP_SOURCE = `#include <vector>

int ternarySearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high) {
        int third = (high - low) / 3;
        int mid1 = low + third;
        int mid2 = high - third;

        if (arr[mid1] == target) return mid1;
        if (arr[mid2] == target) return mid2;

        if (target < arr[mid1]) {
            high = mid1 - 1;
        } else if (target > arr[mid2]) {
            low = mid2 + 1;
        } else {
            low = mid1 + 1;
            high = mid2 - 1;
        }
    }
    return -1;
}`;

const JS_SOURCE = `function ternarySearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;

    while (low <= high) {
        const third = Math.floor((high - low) / 3);
        const mid1 = low + third;
        const mid2 = high - third;

        if (arr[mid1] === target) return mid1;
        if (arr[mid2] === target) return mid2;

        if (target < arr[mid1]) {
            high = mid1 - 1;
        } else if (target > arr[mid2]) {
            low = mid2 + 1;
        } else {
            low = mid1 + 1;
            high = mid2 - 1;
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def ternary_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        third = (high - low) // 3
        mid1 = low + third
        mid2 = high - third

        if arr[mid1] == target:
            return mid1
        if arr[mid2] == target:
            return mid2

        if target < arr[mid1]:
            high = mid1 - 1
        elif target > arr[mid2]:
            low = mid2 + 1
        else:
            low = mid1 + 1
            high = mid2 - 1
    return -1`;

const JAVA_SOURCE = `public class TernarySearch {
    public static int ternarySearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int low = 0;
        int high = arr.length - 1;

        while (low <= high) {
            int third = (high - low) / 3;
            int mid1 = low + third;
            int mid2 = high - third;

            if (arr[mid1] == target) return mid1;
            if (arr[mid2] == target) return mid2;

            if (target < arr[mid1]) {
                high = mid1 - 1;
            } else if (target > arr[mid2]) {
                low = mid2 + 1;
            } else {
                low = mid1 + 1;
                high = mid2 - 1;
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  probeMid1: { c: 19, cpp: 9, javascript: 7, python: 7, java: 9 },
  probeMid2: { c: 20, cpp: 10, javascript: 8, python: 8, java: 10 },
  foundMid1: { c: 22, cpp: 12, javascript: 10, python: 11, java: 12 },
  foundMid2: { c: 25, cpp: 13, javascript: 11, python: 13, java: 13 },
  goLeft: { c: 29, cpp: 16, javascript: 14, python: 16, java: 16 },
  goRight: { c: 31, cpp: 18, javascript: 16, python: 18, java: 18 },
  goMiddle: { c: 33, cpp: 20, javascript: 18, python: 20, java: 20 },
  notFound: { c: 37, cpp: 24, javascript: 22, python: 22, java: 24 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Implements exact target lookup on an ascending sorted array (not unimodal optimization).',
};

export const ternarySearchAdapter = {
  id: 'ternary-search',
  name: 'Ternary Search',
  category: 'Searching',
  subCategory: 'Interval Search',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.RANGE_DISTRIBUTION,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Exact target lookup in an ascending sorted array that splits [low..high] at two points mid1 and mid2, eliminating two-thirds of the interval per iteration.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 21 },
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

    const makeFormula = (curLow, curHigh, m1 = null, m2 = null) => ({
      title: 'Sorted-Array Ternary Midpoints',
      expression: 'mid1 = low + floor((high - low)/3), mid2 = high - floor((high - low)/3)',
      substituted:
        m1 !== null && m2 !== null
          ? `low=${curLow}, high=${curHigh} => mid1=${m1}, mid2=${m2}`
          : `low=${curLow}, high=${curHigh}`,
      note: 'Sorted ternary search uses 2 comparisons per 1/3 reduction (~2*log3(n) vs Binary Search ~1*log2(n)).',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Initialize Ternary Search (sorted exact lookup) for target ${target} on [0..${n - 1}].`,
        codeLines: CODE_LINES.init,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
          mid1: null,
          mid2: null,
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
        formula: makeFormula(low, high),
      })
    );

    while (low <= high) {
      iterations += 1;
      const third = Math.floor((high - low) / 3);
      const mid1 = low + third;
      const mid2 = high - third;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      // Probe mid1
      probes += 1;
      reads += 1;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Iteration ${iterations}: computed mid1=${mid1} (arr[${mid1}]=${arr[mid1]}) and mid2=${mid2} (arr[${mid2}]=${arr[mid2]}).`,
          codeLines: CODE_LINES.probeMid1,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: mid1,
            mid1,
            mid2,
            probeIndex: mid1,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'm1', index: mid1, role: 'mid' },
              ...(mid2 !== mid1 ? [{ name: 'm2', index: mid2, role: 'mid' }] : []),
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
          formula: makeFormula(low, high, mid1, mid2),
        })
      );

      comparisons += 1;
      if (arr[mid1] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [mid1],
            explanation: `Compare arr[mid1] (arr[${mid1}]) == target (${target}): exact match!`,
            codeLines: CODE_LINES.foundMid1,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid: mid1,
              mid1,
              mid2,
              probeIndex: mid1,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'm1', index: mid1, role: 'mid' }],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(low, high, mid1, mid2),
          })
        );
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid1],
            explanation: `arr[mid1] (arr[${mid1}]) == ${target}: target found!`,
            codeLines: CODE_LINES.foundMid1,
            stats: buildStats(mid1, mid1, mid1),
            searchMeta: {
              low,
              high,
              mid: mid1,
              mid1,
              mid2,
              probeIndex: mid1,
              foundIndex: mid1,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: mid1, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: mid1,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[mid1],
            }),
            formula: makeFormula(low, high, mid1, mid2),
          })
        );
        return frames;
      }

      // Probe mid2
      probes += 1;
      reads += 1;
      comparisons += 1;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid1, mid2],
          explanation:
            arr[mid2] === target
              ? `arr[mid2] (arr[${mid2}]) == ${target}: match found at mid2=${mid2}!`
              : `arr[mid1]=${arr[mid1]} != ${target} and arr[mid2]=${arr[mid2]} != ${target}: selecting one of three sub-intervals.`,
          codeLines: arr[mid2] === target ? CODE_LINES.foundMid2 : CODE_LINES.probeMid2,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: mid2,
            mid1,
            mid2,
            probeIndex: mid2,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'm1', index: mid1, role: 'mid' },
              ...(mid2 !== mid1 ? [{ name: 'm2', index: mid2, role: 'mid' }] : []),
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
          formula: makeFormula(low, high, mid1, mid2),
        })
      );

      if (arr[mid2] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid2],
            explanation: `Target ${target} found at mid2 = ${mid2}.`,
            codeLines: CODE_LINES.foundMid2,
            stats: buildStats(mid2, mid2, mid2),
            searchMeta: {
              low,
              high,
              mid: mid2,
              mid1,
              mid2,
              probeIndex: mid2,
              foundIndex: mid2,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: mid2, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: mid2,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[mid2],
            }),
            formula: makeFormula(low, high, mid1, mid2),
          })
        );
        return frames;
      }

      comparisons += 1;
      let branchDesc;
      let branchLine;
      if (target < arr[mid1]) {
        high = mid1 - 1;
        branchDesc = `target < arr[${mid1}]: keeping left third [${low}..${high}].`;
        branchLine = CODE_LINES.goLeft;
      } else {
        comparisons += 1;
        if (target > arr[mid2]) {
          low = mid2 + 1;
          branchDesc = `target > arr[${mid2}]: keeping right third [${low}..${high}].`;
          branchLine = CODE_LINES.goRight;
        } else {
          low = mid1 + 1;
          high = mid2 - 1;
          branchDesc = `arr[${mid1}] < target < arr[${mid2}]: keeping middle third [${low}..${high}].`;
          branchLine = CODE_LINES.goMiddle;
        }
      }
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: branchDesc,
          codeLines: branchLine,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: null,
            mid1: null,
            mid2: null,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, low, high),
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
          formula: makeFormula(low, high),
        })
      );
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Interval exhausted (low > high). Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: null,
          mid1: null,
          mid2: null,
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
        formula: makeFormula(low, high),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log_3 n)',
      worst: 'O(log_3 n)',
      bestNote: 'Target matches at initial mid1 or mid2',
      averageNote: 'Reduces interval to 1/3 each iteration, but with more comparisons per step than Binary Search',
      worstNote: '2 * log_3(n) ≈ 1.26 * log_2(n) midpoint comparisons',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds and midpoints',
    },
    explanation:
      'Although Ternary Search performs fewer loop iterations (log_3 n) than Binary Search (log_2 n), each iteration performs up to 2 probes and 4 comparisons, making Binary Search faster in total comparisons on sorted arrays.',
  },

  educationalDetails: {
    definition:
      'Ternary Search (for sorted arrays) splits [low..high] into three regions using two points mid1 and mid2, discarding two-thirds of the interval each iteration.',
    coreIntuition:
      'Testing two trisection points lets us route into the left, middle, or right third. However, paying ~2x comparisons per step outweighs reducing the base of the logarithm from 2 to 3.',
    howItWorks: [
      'Compute third = floor((high - low) / 3), mid1 = low + third, mid2 = high - third.',
      'Check if arr[mid1] == target or arr[mid2] == target.',
      'If target < arr[mid1], set high = mid1 - 1; else if target > arr[mid2], set low = mid2 + 1; else narrow to [mid1 + 1 .. mid2 - 1].',
      'Repeat while low <= high, returning -1 if exhausted.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array (exact lookup mode).',
    properties: [
      { name: 'Two Midpoints', description: 'Probes both mid1 and mid2 inside every iteration.' },
      { name: 'Higher Comparison Constant', description: '2 * log_3(n) > log_2(n) comparisons, illustrating why Binary Search beats Ternary Search on sorted lookup.' },
    ],
    invariant:
      'If target exists in arr, its index lies within [low..high].',
    pseudocode: `function ternarySearch(arr, n, target):
  low = 0, high = n - 1
  while low <= high:
    third = floor((high - low) / 3)
    mid1 = low + third
    mid2 = high - third
    if arr[mid1] == target: return mid1
    if arr[mid2] == target: return mid2
    if target < arr[mid1]: high = mid1 - 1
    else if target > arr[mid2]: low = mid2 + 1
    else: low = mid1 + 1; high = mid2 - 1
  return -1`,
    advantages: [
      'Demonstrates the mathematical trade-off between branching factor and work per node.',
    ],
    limitations: [
      'Strictly performs more comparisons in the worst case than Binary Search on sorted arrays.',
      'Should not be confused with unimodal-function Ternary Search for extrema.',
    ],
    commonMistakes: [
      'Setting low = mid1 or high = mid2 on small intervals (low + 1 >= high), causing infinite loops.',
      'Confusing sorted-array exact lookup with unimodal extremum optimization.',
    ],
    useCases: [
      'Comparing branching factors (k-ary search) in algorithm analysis.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (fewer total comparisons for sorted exact lookup)',
    ],
    comparisonWithOthers:
      'In the Comparison Laboratory, students can observe directly that Ternary Search executes more comparisons than Binary Search despite having a smaller iteration count.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
