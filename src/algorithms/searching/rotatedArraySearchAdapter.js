/**
 * @file rotatedArraySearchAdapter.js
 * Search in Rotated Sorted Array Adapter for AlgoLens Phase 02.1 (Batch E).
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
import cSourceRaw from '../../../implementations/c/rotated_array_search.c?raw';

const CPP_SOURCE = `#include <vector>

int rotatedArraySearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;

        if (arr[low] == arr[mid] && arr[mid] == arr[high]) {
            low++;
            high--;
        } else if (arr[low] <= arr[mid]) {
            if (target >= arr[low] && target < arr[mid]) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        } else {
            if (target > arr[mid] && target <= arr[high]) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
    }
    return -1;
}`;

const JS_SOURCE = `function rotatedArraySearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) return mid;

        if (arr[low] === arr[mid] && arr[mid] === arr[high]) {
            low++;
            high--;
        } else if (arr[low] <= arr[mid]) {
            if (target >= arr[low] && target < arr[mid]) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        } else {
            if (target > arr[mid] && target <= arr[high]) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def rotated_array_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid

        if arr[low] == arr[mid] == arr[high]:
            low += 1
            high -= 1
        elif arr[low] <= arr[mid]:
            if arr[low] <= target < arr[mid]:
                high = mid - 1
            else:
                low = mid + 1
        else:
            if arr[mid] < target <= arr[high]:
                low = mid + 1
            else:
                high = mid - 1
    return -1`;

const JAVA_SOURCE = `public class RotatedArraySearch {
    public static int rotatedArraySearch(int[] arr, int target) {
        if (arr == null) return -1;
        int low = 0;
        int high = arr.length - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;

            if (arr[low] == arr[mid] && arr[mid] == arr[high]) {
                low++;
                high--;
            } else if (arr[low] <= arr[mid]) {
                if (target >= arr[low] && target < arr[mid]) {
                    high = mid - 1;
                } else {
                    low = mid + 1;
                }
            } else {
                if (target > arr[mid] && target <= arr[high]) {
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  probe: { c: 18, cpp: 8, javascript: 6, python: 6, java: 8 },
  found: { c: 19, cpp: 9, javascript: 7, python: 8, java: 9 },
  ambiguousDupes: { c: 22, cpp: 11, javascript: 9, python: 10, java: 11 },
  leftSorted: { c: 25, cpp: 14, javascript: 12, python: 13, java: 14 },
  rightSorted: { c: 31, cpp: 20, javascript: 18, python: 18, java: 20 },
  notFound: { c: 39, cpp: 28, javascript: 26, python: 23, java: 28 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresRotatedSorted: true,
  supportsRotation: true,
  restrictionNote:
    'Requires a rotated ascending array (at most one wrap-around drop). Duplicates are supported but degrade worst case to O(n).',
};

export const rotatedArraySearchAdapter = {
  id: 'rotated-array-search',
  name: 'Search in Rotated Sorted Array',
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
    'Modified Binary Search that identifies which half [low..mid] or [mid..high] is monotonically sorted and shrinks ambiguous duplicate endpoints safely.',
  defaultInput: { array: [34, 42, 56, 68, 81, 3, 9, 14, 21, 27], target: 14 },
  presets: [
    { label: 'Default Rotated', value: { array: [34, 42, 56, 68, 81, 3, 9, 14, 21, 27], target: 14 } },
    { label: 'Pivot At Start', value: { array: [3, 9, 14, 21, 27, 34, 42], target: 27 } },
    { label: 'Rotated By 1', value: { array: [81, 3, 9, 14, 21, 27, 34, 42, 56, 68], target: 81 } },
    { label: 'With Duplicates', value: { array: [2, 5, 6, 0, 0, 1, 2], target: 0 } },
    { label: 'All Equal (O(n))', value: { array: [3, 3, 3, 3, 3, 3, 3], target: 5 } },
    { label: 'Absent', value: { array: [34, 42, 56, 68, 81, 3, 9, 14, 21, 27], target: 50 } },
    { label: 'Single', value: { array: [15], target: 15 } },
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

    const makeFormula = (curLow, curHigh, mid = null, note = '') => ({
      title: 'Sorted-Half Detection in Rotated Array',
      expression: 'If arr[low] <= arr[mid], left [low..mid] is sorted; else right [mid..high] is sorted',
      substituted: `low=${curLow}, high=${curHigh}${mid !== null ? `, mid=${mid}` : ''}`,
      note:
        note ||
        'When arr[low] == arr[mid] == arr[high], duplicate ambiguity forces low++, high-- (O(n) worst case with duplicates).',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Initialize Rotated Sorted Array Search for target ${target} on [0..${n - 1}].`,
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
      probes += 1;
      reads += 1;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Iteration ${iterations}: probe mid = ${mid} (arr[${mid}] = ${arr[mid]}) within [${low}..${high}].`,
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
          formula: makeFormula(low, high, mid),
        })
      );

      comparisons += 1;
      if (arr[mid] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(low, high),
            comparisonIds: [mid],
            explanation: `Compare arr[${mid}] (${arr[mid]}) == target (${target}): exact match!`,
            codeLines: CODE_LINES.found,
            stats: buildStats(low, high, null),
            searchMeta: {
              low,
              high,
              mid,
              probeIndex: mid,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'mid', index: mid, role: 'mid' }],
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
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [mid],
            explanation: `arr[${mid}] == ${target}: target found at index ${mid}!`,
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
            formula: makeFormula(low, high, mid),
          })
        );
        return frames;
      }

      reads += 2;
      comparisons += 1;
      let updateNote;
      let updateLine;
      if (arr[low] === arr[mid] && arr[mid] === arr[high]) {
        low += 1;
        high -= 1;
        updateLine = CODE_LINES.ambiguousDupes;
        updateNote = `Ambiguous endpoints arr[low] == arr[mid] == arr[high] (${arr[mid]}): cannot determine sorted half, shrinking bounds to [${low}..${high}].`;
      } else if (arr[low] <= arr[mid]) {
        comparisons += 1;
        updateLine = CODE_LINES.leftSorted;
        if (target >= arr[low] && target < arr[mid]) {
          updateNote = `Left half [${low}..${mid}] is sorted (${arr[low]} <= ${arr[mid]}) and contains target range [${arr[low]}..${arr[mid]}): keeping [${low}..${mid - 1}].`;
          high = mid - 1;
        } else {
          updateNote = `Left half [${low}..${mid}] is sorted, but ${target} is outside [${arr[low]}..${arr[mid]}): discarding left half to [${mid + 1}..${high}].`;
          low = mid + 1;
        }
      } else {
        comparisons += 1;
        updateLine = CODE_LINES.rightSorted;
        if (target > arr[mid] && target <= arr[high]) {
          updateNote = `Right half [${mid}..${high}] is sorted (${arr[mid]} <= ${arr[high]}) and contains target range (${arr[mid]}..${arr[high]}]: keeping [${mid + 1}..${high}].`;
          low = mid + 1;
        } else {
          updateNote = `Right half [${mid}..${high}] is sorted, but ${target} is outside (${arr[mid]}..${arr[high]}]: discarding right half to [${low}..${mid - 1}].`;
          high = mid - 1;
        }
      }
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [mid],
          explanation: updateNote,
          codeLines: updateLine,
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
          formula: makeFormula(low, high, null, updateNote),
        })
      );
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Search interval exhausted. Target ${target} is absent.`,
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
      average: 'O(log n) (distinct)',
      worst: 'O(n) with duplicates / O(log n) distinct',
      bestNote: 'Target sits at initial midpoint',
      averageNote: 'Eliminates one half per probe when endpoints are distinguishable',
      worstNote: 'All-equal or symmetric duplicates force O(n) endpoint shrinking',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds low, high, mid',
    },
    explanation:
      'On distinct elements, at least one of [low..mid] or [mid..high] is guaranteed sorted, giving O(log n) time. With duplicates, arr[low] == arr[mid] == arr[high] hides which half is sorted and degrades worst-case time to O(n).',
  },

  educationalDetails: {
    definition:
      'Search in Rotated Sorted Array locates a target in a sorted sequence that has been cyclically shifted by k positions without first finding the pivot in a separate pass.',
    coreIntuition:
      'Splitting a rotated sorted array at mid always leaves at least one half completely sorted (unless arr[low] == arr[mid] == arr[high] due to duplicates). Checking whether target lies inside the sorted half tells us which half to keep.',
    howItWorks: [
      'Initialize low = 0, high = n - 1.',
      'Compute mid and return mid if arr[mid] == target.',
      'If arr[low] == arr[mid] == arr[high] (duplicate ambiguity), increment low and decrement high.',
      'Else if arr[low] <= arr[mid], left half [low..mid] is sorted: check if arr[low] <= target < arr[mid] to narrow left or right.',
      'Otherwise right half [mid..high] is sorted: check if arr[mid] < target <= arr[high] to narrow right or left.',
    ],
    inputRequirements:
      'Requires a rotated ascending array (at most one descent arr[i] > arr[(i + 1) % n]).',
    properties: [
      { name: 'Single-Pass Sorted Half Check', description: 'Needs no separate O(log n) pivot-finding pass.' },
      { name: 'Honest Duplicate Complexity', description: 'Handles duplicates accurately while noting O(n) worst-case degradation.' },
    ],
    invariant:
      'If target exists in arr, it remains inside [low..high].',
    pseudocode: `function rotatedArraySearch(arr, n, target):
  low = 0, high = n - 1
  while low <= high:
    mid = low + floor((high - low) / 2)
    if arr[mid] == target: return mid
    if arr[low] == arr[mid] == arr[high]:
      low += 1; high -= 1
    else if arr[low] <= arr[mid]:
      if arr[low] <= target < arr[mid]: high = mid - 1
      else: low = mid + 1
    else:
      if arr[mid] < target <= arr[high]: low = mid + 1
      else: high = mid - 1
  return -1`,
    advantages: [
      'Maintains O(log n) search on distinct rotated arrays in a single binary search loop.',
    ],
    limitations: [
      'Adversarial duplicate arrays (e.g. [1, 1, ..., 2, ..., 1]) degrade worst-case time to O(n).',
    ],
    commonMistakes: [
      'Assuming O(log n) worst-case still holds when duplicates are allowed.',
      'Using strict `<` instead of `<=` in `arr[low] <= arr[mid]`, mishandling 2-element rotated subarrays.',
    ],
    useCases: [
      'Circular sorted ring buffers and rotated time-windowed logs.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search',
    ],
    comparisonWithOthers:
      'Extends standard Binary Search by replacing a single global sorted assumption with local half-monotonicity detection.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
