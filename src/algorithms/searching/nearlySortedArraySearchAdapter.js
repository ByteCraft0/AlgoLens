/**
 * @file nearlySortedArraySearchAdapter.js
 * Search in Nearly Sorted Array Adapter for AlgoLens Phase 02.1 (Batch E).
 */

import { OperationType, SearchingCategoryTag } from '../../engine/types.js';
import {
  buildSearchResult,
  SearchResultType,
  validateSearchingInput,
} from '../../engine/searchingContract.js';
import {
  buildEmptySearchFrames,
  createSearchFrame,
  getEliminatedOutsideRange,
  makeSearchRange,
} from './searchingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/nearly_sorted_array_search.c?raw';

const CPP_SOURCE = `#include <vector>

int nearlySortedArraySearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (mid - 1 >= low && arr[mid - 1] == target) return mid - 1;
        if (mid + 1 <= high && arr[mid + 1] == target) return mid + 1;

        if (arr[mid] > target) {
            high = mid - 2;
        } else {
            low = mid + 2;
        }
    }
    return -1;
}`;

const JS_SOURCE = `function nearlySortedArraySearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;
        if (mid - 1 >= low && arr[mid - 1] === target) return mid - 1;
        if (mid + 1 <= high && arr[mid + 1] === target) return mid + 1;

        if (arr[mid] > target) {
            high = mid - 2;
        } else {
            low = mid + 2;
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def nearly_sorted_array_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if mid - 1 >= low and arr[mid - 1] == target:
            return mid - 1
        if mid + 1 <= high and arr[mid + 1] == target:
            return mid + 1

        if arr[mid] > target:
            high = mid - 2
        else:
            low = mid + 2
    return -1`;

const JAVA_SOURCE = `public class NearlySortedArraySearch {
    public static int nearlySortedArraySearch(int[] arr, int target) {
        if (arr == null) return -1;
        int low = 0;
        int high = arr.length - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (mid - 1 >= low && arr[mid - 1] == target) return mid - 1;
            if (mid + 1 <= high && arr[mid + 1] == target) return mid + 1;

            if (arr[mid] > target) {
                high = mid - 2;
            } else {
                low = mid + 2;
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 13, cpp: 4, javascript: 2, python: 2, java: 4 },
  probeMid: { c: 18, cpp: 8, javascript: 6, python: 6, java: 8 },
  probeLeft: { c: 21, cpp: 10, javascript: 8, python: 9, java: 10 },
  probeRight: { c: 24, cpp: 11, javascript: 9, python: 11, java: 11 },
  goLeft: { c: 29, cpp: 14, javascript: 12, python: 15, java: 14 },
  goRight: { c: 31, cpp: 16, javascript: 14, python: 17, java: 16 },
  notFound: { c: 34, cpp: 19, javascript: 17, python: 18, java: 19 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresNearlySorted: true,
  restrictionNote:
    'Requires a 1-nearly sorted array: every element is displaced by at most 1 index from its sorted position.',
};

export const nearlySortedArraySearchAdapter = {
  id: 'nearly-sorted-array-search',
  name: 'Search in Nearly Sorted Array',
  category: 'Searching',
  subCategory: 'Modified-Array Search (Variant of Binary Search)',
  isVariant: true,
  variantOf: 'binary-search-iterative',
  categoryTags: [
    SearchingCategoryTag.MODIFIED_ARRAY,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Binary Search variant for 1-nearly sorted arrays (where any element may sit at i - 1, i, or i + 1 relative to sorted order) that checks mid, mid - 1, and mid + 1 before stepping by 2.',
  defaultInput: { array: [10, 3, 40, 20, 50, 80, 70], target: 40 },
  presets: [
    { label: 'Default Nearly Sorted', value: { array: [10, 3, 40, 20, 50, 80, 70], target: 40 } },
    { label: 'Displaced Match', value: { array: [10, 3, 40, 20, 50, 80, 70], target: 20 } },
    { label: 'Boundary Index 0', value: { array: [10, 3, 40, 20, 50, 80, 70], target: 10 } },
    { label: 'Boundary Index n-1', value: { array: [10, 3, 40, 20, 50, 80, 70], target: 70 } },
    { label: 'Absent', value: { array: [10, 3, 40, 20, 50, 80, 70], target: 35 } },
    { label: 'Already Sorted', value: { array: [3, 10, 20, 40, 50, 70, 80], target: 50 } },
    { label: 'Single', value: { array: [42], target: 42 } },
    { label: 'Empty', value: { array: [], target: 10 } },
  ],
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

    const makeFormula = (curLow, curHigh, mid = null) => ({
      title: '1-Displaced Neighborhood Probe',
      expression: 'Check mid, mid - 1 (>= low), mid + 1 (<= high); then high = mid - 2 or low = mid + 2',
      substituted: `low=${curLow}, high=${curHigh}${mid !== null ? `, neighborhood=[${Math.max(curLow, mid - 1)}..${Math.min(curHigh, mid + 1)}]` : ''}`,
      note: 'Because displacement <= 1, every index >= mid + 2 is >= arr[mid] and every index <= mid - 2 is <= arr[mid].',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Initialize Nearly Sorted Array Search for target ${target} on [0..${n - 1}].`,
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
        formula: makeFormula(low, high),
      })
    );

    while (low <= high) {
      iterations += 1;
      const mid = low + Math.floor((high - low) / 2);
      const eliminated = getEliminatedOutsideRange(n, low, high);

      // Probe mid
      probes += 1;
      reads += 1;
      comparisons += 1;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid],
          explanation: `Iteration ${iterations}: probe mid = ${mid} (arr[${mid}] = ${arr[mid]}).`,
          codeLines: CODE_LINES.probeMid,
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
          formula: makeFormula(low, high, mid),
        })
      );

      if (arr[mid] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid],
            explanation: `arr[${mid}] == ${target}: target found at mid!`,
            codeLines: CODE_LINES.probeMid,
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
            formula: makeFormula(low, high, mid),
          })
        );
        return frames;
      }

      // Probe mid - 1 if in bounds
      if (mid - 1 >= low) {
        probes += 1;
        reads += 1;
        comparisons += 1;
        const hitLeft = arr[mid - 1] === target;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [mid - 1],
            explanation: hitLeft
              ? `Adjacent left probe mid - 1 = ${mid - 1}: arr[${mid - 1}] == ${target} (Match!).`
              : `Adjacent left probe mid - 1 = ${mid - 1}: arr[${mid - 1}] (${arr[mid - 1]}) != ${target}.`,
            codeLines: CODE_LINES.probeLeft,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid,
              probeIndex: mid - 1,
              target,
              eliminatedIndices: eliminated,
              pointers: [
                { name: 'low', index: low, role: 'low' },
                { name: 'm-1', index: mid - 1, role: 'probe' },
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
            formula: makeFormula(low, high, mid),
          })
        );
        if (hitLeft) {
          frames.push(
            createSearchFrame({
              stepIndex: frames.length,
              operationType: OperationType.FOUND,
              state: arr,
              finalizedIds: [mid - 1],
              explanation: `Target ${target} found at displaced index ${mid - 1}.`,
              codeLines: CODE_LINES.probeLeft,
              stats: buildStats(mid - 1, mid - 1, mid - 1),
              searchMeta: {
                low,
                high,
                mid: mid - 1,
                probeIndex: mid - 1,
                foundIndex: mid - 1,
                target,
                eliminatedIndices: eliminated,
                pointers: [{ name: 'FOUND', index: mid - 1, role: 'found' }],
              },
              searchResult: buildSearchResult({
                status: 'found',
                found: true,
                index: mid - 1,
                resultType: SearchResultType.EXACT_MATCH,
                target,
                matchedValue: arr[mid - 1],
              }),
              formula: makeFormula(low, high, mid),
            })
          );
          return frames;
        }
      }

      // Probe mid + 1 if in bounds
      if (mid + 1 <= high) {
        probes += 1;
        reads += 1;
        comparisons += 1;
        const hitRight = arr[mid + 1] === target;
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [mid + 1],
            explanation: hitRight
              ? `Adjacent right probe mid + 1 = ${mid + 1}: arr[${mid + 1}] == ${target} (Match!).`
              : `Adjacent right probe mid + 1 = ${mid + 1}: arr[${mid + 1}] (${arr[mid + 1]}) != ${target}.`,
            codeLines: CODE_LINES.probeRight,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid,
              probeIndex: mid + 1,
              target,
              eliminatedIndices: eliminated,
              pointers: [
                { name: 'low', index: low, role: 'low' },
                { name: 'mid', index: mid, role: 'mid' },
                { name: 'm+1', index: mid + 1, role: 'probe' },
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
            formula: makeFormula(low, high, mid),
          })
        );
        if (hitRight) {
          frames.push(
            createSearchFrame({
              stepIndex: frames.length,
              operationType: OperationType.FOUND,
              state: arr,
              finalizedIds: [mid + 1],
              explanation: `Target ${target} found at displaced index ${mid + 1}.`,
              codeLines: CODE_LINES.probeRight,
              stats: buildStats(mid + 1, mid + 1, mid + 1),
              searchMeta: {
                low,
                high,
                mid: mid + 1,
                probeIndex: mid + 1,
                foundIndex: mid + 1,
                target,
                eliminatedIndices: eliminated,
                pointers: [{ name: 'FOUND', index: mid + 1, role: 'found' }],
              },
              searchResult: buildSearchResult({
                status: 'found',
                found: true,
                index: mid + 1,
                resultType: SearchResultType.EXACT_MATCH,
                target,
                matchedValue: arr[mid + 1],
              }),
              formula: makeFormula(low, high, mid),
            })
          );
          return frames;
        }
      }

      comparisons += 1;
      const goLeft = arr[mid] > target;
      if (goLeft) {
        high = mid - 2;
      } else {
        low = mid + 2;
      }
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: goLeft
            ? `arr[${mid}] (${arr[mid]}) > ${target} and [mid-1..mid+1] checked: narrowing to [${low}..${high}] (high = mid - 2).`
            : `arr[${mid}] (${arr[mid]}) < ${target} and [mid-1..mid+1] checked: narrowing to [${low}..${high}] (low = mid + 2).`,
          codeLines: goLeft ? CODE_LINES.goLeft : CODE_LINES.goRight,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: null,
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
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Target matches at initial mid or mid ± 1',
      averageNote: 'Steps by mid ± 2 after checking a 3-element window',
      worstNote: 'At most ~3 * log2(n) probes',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds',
    },
    explanation:
      'Checking mid, mid - 1, and mid + 1 guarantees any 1-displaced element crossing mid is caught before advancing by 2, preserving O(log n) time and O(1) space.',
  },

  educationalDetails: {
    definition:
      'Search in Nearly Sorted Array finds a target in an array where every element is displaced by at most 1 index from its sorted position.',
    coreIntuition:
      'Because any element’s true sorted position differs by at most 1 from its current index, the element that belongs at mid must live in {mid - 1, mid, mid + 1}, and every index >= mid + 2 is strictly >= arr[mid].',
    howItWorks: [
      'Validate that the array is 1-nearly sorted (arr[i] >= max(arr[0..i-2]) for all i >= 2).',
      'In each iteration, probe arr[mid], arr[mid - 1] (if >= low), and arr[mid + 1] (if <= high).',
      'If none match, set high = mid - 2 when arr[mid] > target, or low = mid + 2 when arr[mid] < target.',
    ],
    inputRequirements:
      'Requires a 1-nearly sorted array (disjoint adjacent swaps from sorted order). Arbitrary unsorted arrays are rejected.',
    properties: [
      { name: '3-Cell Window Check', description: 'Safely handles boundary indices mid == low and mid == high.' },
      { name: 'O(log n) Preserved', description: 'Maintains logarithmic runtime despite local adjacent inversions.' },
    ],
    invariant:
      'If target exists in arr, its index lies within [low..high].',
    pseudocode: `function nearlySortedArraySearch(arr, n, target):
  low = 0, high = n - 1
  while low <= high:
    mid = low + floor((high - low) / 2)
    if arr[mid] == target: return mid
    if mid - 1 >= low and arr[mid - 1] == target: return mid - 1
    if mid + 1 <= high and arr[mid + 1] == target: return mid + 1
    if arr[mid] > target: high = mid - 2
    else: low = mid + 2
  return -1`,
    advantages: [
      'Avoids O(n) linear scan or O(n) re-sorting when data has only 1-step adjacent swaps.',
    ],
    limitations: [
      'Breaks if any element is displaced by 2 or more positions from its sorted index.',
    ],
    commonMistakes: [
      'Reading arr[mid - 1] or arr[mid + 1] without checking mid - 1 >= low and mid + 1 <= high.',
      'Stepping high = mid - 1 instead of mid - 2 (redundant re-check) or failing to check mid ± 1.',
    ],
    useCases: [
      'Sensor streams or nearly ordered records with single-slot adjacent jitter.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search',
      'Search in Rotated Sorted Array',
    ],
    comparisonWithOthers:
      'Standard Binary Search fails when adjacent pairs are swapped (e.g. [10, 3, 40, 20]), whereas checking mid ± 1 restores O(log n) correctness.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
