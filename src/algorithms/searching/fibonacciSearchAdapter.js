/**
 * @file fibonacciSearchAdapter.js
 * Fibonacci Search Adapter for AlgoLens Phase 02.1 (Batch B).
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
import cSourceRaw from '../../../implementations/c/fibonacci_search.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <vector>

int fibonacciSearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    int fibM2 = 0;
    int fibM1 = 1;
    int fibM = fibM2 + fibM1;
    while (fibM < n) {
        fibM2 = fibM1;
        fibM1 = fibM;
        fibM = fibM2 + fibM1;
    }

    int offset = -1;
    while (fibM > 1) {
        int i = std::min(offset + fibM2, n - 1);
        if (arr[i] < target) {
            fibM = fibM1;
            fibM1 = fibM2;
            fibM2 = fibM - fibM1;
            offset = i;
        } else if (arr[i] > target) {
            fibM = fibM2;
            fibM1 = fibM1 - fibM2;
            fibM2 = fibM - fibM1;
        } else {
            return i;
        }
    }

    if (fibM1 > 0 && offset + 1 < n && arr[offset + 1] == target) {
        return offset + 1;
    }
    return -1;
}`;

const JS_SOURCE = `function fibonacciSearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;

    let fibM2 = 0;
    let fibM1 = 1;
    let fibM = fibM2 + fibM1;
    while (fibM < n) {
        fibM2 = fibM1;
        fibM1 = fibM;
        fibM = fibM2 + fibM1;
    }

    let offset = -1;
    while (fibM > 1) {
        const i = Math.min(offset + fibM2, n - 1);
        if (arr[i] < target) {
            fibM = fibM1;
            fibM1 = fibM2;
            fibM2 = fibM - fibM1;
            offset = i;
        } else if (arr[i] > target) {
            fibM = fibM2;
            fibM1 = fibM1 - fibM2;
            fibM2 = fibM - fibM1;
        } else {
            return i;
        }
    }

    if (fibM1 > 0 && offset + 1 < n && arr[offset + 1] === target) {
        return offset + 1;
    }
    return -1;
}`;

const PYTHON_SOURCE = `def fibonacci_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1

    fib_m2, fib_m1 = 0, 1
    fib_m = fib_m2 + fib_m1
    while fib_m < n:
        fib_m2, fib_m1 = fib_m1, fib_m
        fib_m = fib_m2 + fib_m1

    offset = -1
    while fib_m > 1:
        i = min(offset + fib_m2, n - 1)
        if arr[i] < target:
            fib_m = fib_m1
            fib_m1 = fib_m2
            fib_m2 = fib_m - fib_m1
            offset = i
        elif arr[i] > target:
            fib_m = fib_m2
            fib_m1 = fib_m1 - fib_m2
            fib_m2 = fib_m - fib_m1
        else:
            return i

    if fib_m1 and offset + 1 < n and arr[offset + 1] == target:
        return offset + 1
    return -1`;

const JAVA_SOURCE = `public class FibonacciSearch {
    public static int fibonacciSearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;

        int fibM2 = 0;
        int fibM1 = 1;
        int fibM = fibM2 + fibM1;
        while (fibM < n) {
            fibM2 = fibM1;
            fibM1 = fibM;
            fibM = fibM2 + fibM1;
        }

        int offset = -1;
        while (fibM > 1) {
            int i = Math.min(offset + fibM2, n - 1);
            if (arr[i] < target) {
                fibM = fibM1;
                fibM1 = fibM2;
                fibM2 = fibM - fibM1;
                offset = i;
            } else if (arr[i] > target) {
                fibM = fibM2;
                fibM1 = fibM1 - fibM2;
                fibM2 = fibM - fibM1;
            } else {
                return i;
            }
        }

        if (fibM1 > 0 && offset + 1 < n && arr[offset + 1] == target) {
            return offset + 1;
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 15, cpp: 8, javascript: 5, python: 6, java: 6 },
  probe: { c: 26, cpp: 19, javascript: 16, python: 14, java: 17 },
  shiftRight: { c: 29, cpp: 21, javascript: 18, python: 16, java: 19 },
  shiftLeft: { c: 34, cpp: 26, javascript: 23, python: 21, java: 24 },
  found: { c: 38, cpp: 30, javascript: 27, python: 25, java: 28 },
  postCheck: { c: 42, cpp: 34, javascript: 31, python: 27, java: 32 },
  notFound: { c: 45, cpp: 37, javascript: 34, python: 29, java: 35 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote: 'Requires ascending sorted integer array (0 to 50 elements).',
};

export const fibonacciSearchAdapter = {
  id: 'fibonacci-search',
  name: 'Fibonacci Search',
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
    'Divides a sorted array into unequal golden-ratio intervals governed by Fibonacci numbers (F(k-2), F(k-1), F(k)) using only addition and subtraction.',
  defaultInput: { array: [3, 9, 14, 21, 27, 34, 42, 56, 68, 81], target: 68 },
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
        extraCustomStats: { fibonacciUpdates: 0 },
      });
    }

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let fibonacciUpdates = 0;

    let fibM2 = 0;
    let fibM1 = 1;
    let fibM = fibM2 + fibM1;
    while (fibM < n) {
      fibM2 = fibM1;
      fibM1 = fibM;
      fibM = fibM2 + fibM1;
      fibonacciUpdates += 1;
    }

    let offset = -1;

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
          fibonacciUpdates,
          resultIndex,
        },
      };
    };

    const makeFormula = (fM, fM1, fM2, off, probeIdx = null) => ({
      title: 'Fibonacci Interval Decomposition',
      expression: 'i = min(offset + fibM2, n - 1), fibM = fibM1 + fibM2',
      substituted: `fibM=${fM}, fibM1=${fM1}, fibM2=${fM2}, offset=${off}${probeIdx !== null ? `, i=min(${off}+${fM2}, ${n - 1})=${probeIdx}` : ''}`,
      note: 'Shifts interval by stepping down 1 Fibonacci order (right) or 2 Fibonacci orders (left).',
    });

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(0, n - 1),
        explanation: `Initialize Fibonacci Search for target ${target}: smallest Fibonacci F >= ${n} is ${fibM} (fibM1=${fibM1}, fibM2=${fibM2}, offset=-1).`,
        codeLines: CODE_LINES.init,
        stats: buildStats(0, n - 1, null),
        searchMeta: {
          low: 0,
          high: n - 1,
          mid: null,
          target,
          eliminatedIndices: [],
          pointers: [{ name: 'offset=-1', index: 0, role: 'low' }],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(fibM, fibM1, fibM2, offset),
      })
    );

    let activeHigh = n - 1;
    while (fibM > 1) {
      iterations += 1;
      const i = Math.min(offset + fibM2, n - 1);
      const activeLow = Math.max(0, offset + 1);
      activeHigh = Math.min(n - 1, Math.max(activeLow, offset + fibM - 1));
      const eliminated = getEliminatedOutsideRange(n, activeLow, activeHigh);
      probes += 1;
      reads += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(activeLow, activeHigh),
          explanation: `Probe Fibonacci split i = min(${offset} + ${fibM2}, ${n - 1}) = ${i}: arr[${i}] = ${arr[i]}.`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(activeLow, activeHigh, null),
          searchMeta: {
            low: activeLow,
            high: activeHigh,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              ...(activeLow <= activeHigh ? [{ name: 'low', index: activeLow, role: 'low' }] : []),
              { name: 'i', index: i, role: 'mid' },
              ...(activeLow <= activeHigh ? [{ name: 'high', index: activeHigh, role: 'high' }] : []),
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
          formula: makeFormula(fibM, fibM1, fibM2, offset, i),
        })
      );

      comparisons += 1;
      if (arr[i] === target) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.TARGET_COMPARE,
            state: arr,
            activeIds: makeSearchRange(activeLow, activeHigh),
            comparisonIds: [i],
            explanation: `Compare arr[${i}] (${arr[i]}) == target (${target}): exact match!`,
            codeLines: CODE_LINES.found,
            stats: buildStats(activeLow, activeHigh, null),
            searchMeta: {
              low: activeLow,
              high: activeHigh,
              mid: i,
              probeIndex: i,
              target,
              eliminatedIndices: eliminated,
              pointers: [{ name: 'i', index: i, role: 'mid' }],
            },
            searchResult: buildSearchResult({
              status: 'pending',
              found: false,
              index: null,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: null,
            }),
            formula: makeFormula(fibM, fibM1, fibM2, offset, i),
          })
        );
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [i],
            explanation: `arr[${i}] == ${target}: target found at index ${i}!`,
            codeLines: CODE_LINES.found,
            stats: buildStats(i, i, i),
            searchMeta: {
              low: activeLow,
              high: activeHigh,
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
            formula: makeFormula(fibM, fibM1, fibM2, offset, i),
          })
        );
        return frames;
      }

      if (arr[i] < target) {
        fibM = fibM1;
        fibM1 = fibM2;
        fibM2 = fibM - fibM1;
        offset = i;
        fibonacciUpdates += 1;
        rangeReductions += 1;
        const nextLow = Math.min(n, offset + 1);
        const nextHigh = Math.min(n - 1, Math.max(nextLow - 1, offset + fibM - 1));
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.RANGE_UPDATE,
            state: arr,
            activeIds: makeSearchRange(nextLow, nextHigh),
            comparisonIds: [i],
            explanation: `arr[${i}] (${arr[i]}) < ${target}: step down 1 Fibonacci order (fibM=${fibM}, offset=${offset}). Eliminated [0..${i}].`,
            codeLines: CODE_LINES.shiftRight,
            stats: buildStats(nextLow, nextHigh, null),
            searchMeta: {
              low: nextLow,
              high: nextHigh,
              mid: null,
              target,
              eliminatedIndices: getEliminatedOutsideRange(n, nextLow, nextHigh),
              pointers:
                nextLow <= nextHigh
                  ? [
                      { name: 'low', index: nextLow, role: 'low' },
                      { name: 'high', index: nextHigh, role: 'high' },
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
            formula: makeFormula(fibM, fibM1, fibM2, offset),
          })
        );
      } else {
        fibM = fibM2;
        fibM1 = fibM1 - fibM2;
        fibM2 = fibM - fibM1;
        fibonacciUpdates += 1;
        rangeReductions += 1;
        const nextLow = Math.max(0, offset + 1);
        const nextHigh = Math.min(i - 1, n - 1);
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.RANGE_UPDATE,
            state: arr,
            activeIds: makeSearchRange(nextLow, nextHigh),
            comparisonIds: [i],
            explanation: `arr[${i}] (${arr[i]}) > ${target}: step down 2 Fibonacci orders (fibM=${fibM}, offset=${offset}). Eliminated [${i}..${n - 1}].`,
            codeLines: CODE_LINES.shiftLeft,
            stats: buildStats(nextLow, nextHigh, null),
            searchMeta: {
              low: nextLow,
              high: nextHigh,
              mid: null,
              target,
              eliminatedIndices: getEliminatedOutsideRange(n, nextLow, nextHigh),
              pointers:
                nextLow <= nextHigh
                  ? [
                      { name: 'low', index: nextLow, role: 'low' },
                      { name: 'high', index: nextHigh, role: 'high' },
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
            formula: makeFormula(fibM, fibM1, fibM2, offset),
          })
        );
      }
    }

    if (fibM1 > 0 && offset + 1 < n) {
      const idx = offset + 1;
      iterations += 1;
      probes += 1;
      reads += 1;
      comparisons += 1;
      const eq = arr[idx] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: [idx],
          comparisonIds: [idx],
          explanation: eq
            ? `Final Fibonacci check at offset + 1 = ${idx}: arr[${idx}] == ${target} (Match!).`
            : `Final Fibonacci check at offset + 1 = ${idx}: arr[${idx}] (${arr[idx]}) != ${target}.`,
          codeLines: CODE_LINES.postCheck,
          stats: buildStats(idx, idx, eq ? idx : null),
          searchMeta: {
            low: idx,
            high: idx,
            mid: idx,
            probeIndex: idx,
            target,
            eliminatedIndices: getEliminatedOutsideRange(n, idx, idx),
            pointers: [{ name: 'last', index: idx, role: 'probe' }],
          },
          searchResult: buildSearchResult({
            status: 'pending',
            found: false,
            index: null,
            resultType: SearchResultType.EXACT_MATCH,
            target,
            matchedValue: null,
          }),
          formula: makeFormula(fibM, fibM1, fibM2, offset, idx),
        })
      );

      if (eq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [idx],
            explanation: `Target ${target} found at index ${idx}.`,
            codeLines: CODE_LINES.postCheck,
            stats: buildStats(idx, idx, idx),
            searchMeta: {
              low: idx,
              high: idx,
              mid: idx,
              probeIndex: idx,
              foundIndex: idx,
              target,
              eliminatedIndices: getEliminatedOutsideRange(n, idx, idx),
              pointers: [{ name: 'FOUND', index: idx, role: 'found' }],
            },
            searchResult: buildSearchResult({
              status: 'found',
              found: true,
              index: idx,
              resultType: SearchResultType.EXACT_MATCH,
              target,
              matchedValue: arr[idx],
            }),
            formula: makeFormula(fibM, fibM1, fibM2, offset, idx),
          })
        );
        return frames;
      }
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Fibonacci interval exhausted. Target ${target} is absent.`,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(1, 0, null),
        searchMeta: {
          low: n,
          high: n - 1,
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
        formula: makeFormula(fibM, fibM1, fibM2, offset),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Target matches at initial Fibonacci probe',
      averageNote: 'Golden-ratio split ~1.44 * log2(n) probes',
      worstNote: 'Shrinks by ~1/3 or ~2/3 each step',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Three rolling Fibonacci scalars + offset',
    },
    explanation:
      'Fibonacci Search divides the search range in the golden ratio using F(k-2) and F(k-1) instead of halving, avoiding division operators.',
  },

  educationalDetails: {
    definition:
      'Fibonacci Search searches an ascending sorted array by splitting the active interval at offset + F(k-2), narrowing via Fibonacci recurrence updates without division or bit shifts.',
    coreIntuition:
      'Because F(k) = F(k-1) + F(k-2), any interval of length F(k) splits cleanly into sub-intervals of lengths F(k-2) and F(k-1) using subtraction alone.',
    howItWorks: [
      'Generate the smallest Fibonacci number fibM >= n along with predecessors fibM1 and fibM2.',
      'Initialize offset = -1. While fibM > 1, probe i = min(offset + fibM2, n - 1).',
      'If arr[i] < target, step down 1 order (fibM = fibM1, fibM1 = fibM2, fibM2 = fibM - fibM1) and set offset = i.',
      'If arr[i] > target, step down 2 orders (fibM = fibM2, fibM1 = fibM1 - fibM2, fibM2 = fibM - fibM1).',
      'After the loop, check offset + 1 if fibM1 == 1.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Division-Free Probing', description: 'Uses only integer addition and subtraction after initialization.' },
      { name: 'Asymmetric Split', description: 'Splits roughly 38% / 62% rather than 50% / 50%, helping sequential cache locality on the smaller left slice.' },
    ],
    invariant:
      'All indices <= offset have values strictly less than target, and remaining candidates lie within (offset, offset + fibM).',
    pseudocode: `function fibonacciSearch(arr, n, target):
  fibM2 = 0, fibM1 = 1, fibM = 1
  while fibM < n: (fibM2, fibM1, fibM) = (fibM1, fibM, fibM1 + fibM)
  offset = -1
  while fibM > 1:
    i = min(offset + fibM2, n - 1)
    if arr[i] < target: move 1 order down, offset = i
    else if arr[i] > target: move 2 orders down
    else: return i
  if fibM1 == 1 and offset + 1 < n and arr[offset + 1] == target:
    return offset + 1
  return -1`,
    advantages: [
      'Avoids division/multiplication instructions on minimal hardware.',
      'Closer adjacent probes when moving leftward can improve cache/tape locality.',
    ],
    limitations: [
      'More complex state updates and slightly higher worst-case comparisons (~1.44 log2 n) than Binary Search.',
    ],
    commonMistakes: [
      'Omitting the post-loop check at offset + 1 when fibM drops to 1.',
      'Not clamping offset + fibM2 to n - 1.',
    ],
    useCases: [
      'Historical/embedded systems without hardware division, and teaching asymmetric divide-and-conquer.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (symmetric 50/50 split)',
      'Golden-Section Search (continuous optimization analog)',
    ],
    comparisonWithOthers:
      'Fibonacci Search takes O(log n) like Binary Search, trading slightly more iterations for subtraction-only splits and cache-friendly leftward steps.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
