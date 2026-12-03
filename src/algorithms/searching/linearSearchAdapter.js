/**
 * @file linearSearchAdapter.js
 * Linear Search Adapter for AlgoLens Phase 02.1 (Batch A).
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
import cSourceRaw from '../../../implementations/c/linear_search.c?raw';

const CPP_SOURCE = `#include <vector>

int linearSearch(const std::vector<int>& arr, int target) {
    for (int i = 0; i < static_cast<int>(arr.size()); i++) {
        if (arr[i] == target) {
            return i;
        }
    }
    return -1;
}`;

const JS_SOURCE = `function linearSearch(arr, target) {
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] === target) {
            return i;
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def linear_search(arr, target):
    for i, val in enumerate(arr):
        if val == target:
            return i
    return -1`;

const JAVA_SOURCE = `public class LinearSearch {
    public static int linearSearch(int[] arr, int target) {
        if (arr == null) return -1;
        for (int i = 0; i < arr.length; i++) {
            if (arr[i] == target) {
                return i;
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 11, cpp: 3, javascript: 1, python: 1, java: 2 },
  probe: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  compare: { c: 15, cpp: 5, javascript: 3, python: 3, java: 5 },
  found: { c: 16, cpp: 6, javascript: 4, python: 4, java: 6 },
  notFound: { c: 19, cpp: 9, javascript: 7, python: 5, java: 9 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  restrictionNote: 'Supports both sorted and unsorted integer arrays (0 to 50 elements).',
};

export const linearSearchAdapter = {
  id: 'linear-search',
  name: 'Linear Search',
  category: 'Searching',
  subCategory: 'Sequential Search',
  categoryTags: [
    SearchingCategoryTag.UNSORTED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Sequential search scanning from index 0 rightward until an element equals target or the array ends. Works on unsorted arrays without preprocessing.',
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
      });
    }

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;

    const buildStats = (resultIndex = null) => ({
      comparisons,
      swaps: 0,
      reads,
      writes: 0,
      custom: {
        targetComparisons: comparisons,
        probes,
        iterations,
        rangeReductions,
        eliminatedElements: n - Math.max(0, n - iterations),
        candidateUpdates: 0,
        resultIndex,
      },
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Linear Search for target ${target} across ${n} elements [0..${n - 1}].`,
        codeLines: CODE_LINES.init,
        stats: buildStats(null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          probeIndex: null,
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
      })
    );

    for (let i = 0; i < n; i++) {
      iterations += 1;
      probes += 1;
      reads += 1;
      const eliminated = makeSearchRange(0, i - 1);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(i, n - 1),
          explanation: `Probe index ${i}: reading arr[${i}] = ${arr[i]} (active suffix [${i}..${n - 1}]).`,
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

      comparisons += 1;
      const isMatch = arr[i] === target;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(i, n - 1),
          comparisonIds: [i],
          explanation: isMatch
            ? `Compare arr[${i}] (${arr[i]}) == target (${target}): match found! Terminating early.`
            : `Compare arr[${i}] (${arr[i]}) != target (${target}): index ${i} eliminated; advancing to ${i + 1}.`,
          codeLines: CODE_LINES.compare,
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

      if (isMatch) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [i],
            explanation: `Target ${target} found at index ${i} after ${probes} probe(s) and ${comparisons} comparison(s).`,
            codeLines: CODE_LINES.found,
            stats: buildStats(i),
            searchMeta: {
              low: i,
              high: i,
              mid: i,
              probeIndex: i,
              foundIndex: i,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'FOUND', index: i, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: i,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[i],
            }),
          })
        );
        return frames;
      }

      rangeReductions += 1;
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Exhausted all ${n} elements. Target ${target} is not present in the array.`,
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

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(n)',
      worst: 'O(n)',
      bestNote: 'Target is at index 0',
      averageNote: 'About n/2 comparisons when present',
      worstNote: 'Target at index n - 1 or absent',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Single index variable i',
    },
    explanation:
      'Linear Search inspects elements one by one without requiring sorted order. Early termination stops immediately on the first match.',
  },

  educationalDetails: {
    definition:
      'Linear Search (Sequential Search) checks each index from 0 to n - 1 in order until it finds an element equal to the target or exhausts the array.',
    coreIntuition:
      'Without ordering information, no element can be ruled out without inspecting it. Scanning sequentially guarantees completeness and stops immediately when found.',
    howItWorks: [
      'Start cursor i at index 0 with the full array [0..n - 1] active.',
      'Read arr[i] and compare it with target.',
      'If arr[i] == target, return index i immediately (early termination).',
      'Otherwise, advance i by 1 and repeat until i reaches n, returning -1 if not found.',
    ],
    inputRequirements: 'Works on any array (sorted or unsorted, duplicates allowed, negative values allowed).',
    properties: [
      { name: 'Unsorted Compatible', description: 'Requires no preprocessing or ordering guarantees.' },
      { name: 'Early Termination', description: 'Halts immediately upon locating the first matching index.' },
      { name: 'Deterministic First Match', description: 'Left-to-right scan naturally encounters the smallest matching index first.' },
    ],
    invariant:
      'At the start of iteration i, none of the elements in arr[0..i - 1] equals target.',
    pseudocode: `function linearSearch(arr, n, target):
  for i = 0 to n - 1:
    if arr[i] == target:
      return i
  return -1`,
    advantages: [
      'Works on unsorted data and linked/sequential streams.',
      'Zero preprocessing cost and O(1) auxiliary memory.',
      'Fastest in practice for very small arrays due to sequential cache prefetching.',
    ],
    limitations: [
      'O(n) worst-case and average-case time scales poorly on large datasets.',
      'Does not exploit sorted order even when the input happens to be sorted.',
    ],
    commonMistakes: [
      'Off-by-one loop bound (i <= n instead of i < n) causing out-of-bounds reads.',
      'Forgetting to handle empty arrays (n == 0).',
      'Continuing to scan after finding the match instead of returning early.',
    ],
    useCases: [
      'Small arrays (typically n <= 16-32) or unsorted datasets.',
      'One-time lookups where sorting cost O(n log n) exceeds a single O(n) scan.',
    ],
    relatedAlgorithms: [
      'Sentinel Linear Search (eliminates inner loop bounds check via temporary sentinel write)',
      'Iterative Binary Search (reduces sorted lookup to O(log n))',
    ],
    comparisonWithOthers:
      'Linear Search trades O(n) lookup time for zero ordering assumptions, whereas Binary Search requires O(n log n) sorting upfront (if unsorted) to achieve O(log n) queries.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
