/**
 * @file uniformBinarySearchAdapter.js
 * Uniform Binary Search (Knuth Algorithm U) Adapter for AlgoLens Phase 02.1 (Batch C).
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
import cSourceRaw from '../../../implementations/c/uniform_binary_search.c?raw';

const CPP_SOURCE = `#include <vector>

int uniformBinarySearch(const std::vector<int>& arr, int target) {
    int n = static_cast<int>(arr.size());
    if (n <= 0) return -1;

    std::vector<int> delta;
    long long power = 1;
    while (true) {
        int d = static_cast<int>((static_cast<long long>(n) + power) / (power * 2));
        delta.push_back(d);
        if (d == 0) break;
        power *= 2;
    }

    int i = delta[0] - 1;
    int k = 1;
    while (k < static_cast<int>(delta.size())) {
        if (i < 0) {
            if (delta[k] == 0) return -1;
            i += delta[k++];
        } else if (i >= n) {
            if (delta[k] == 0) return -1;
            i -= delta[k++];
        } else if (arr[i] == target) {
            return i;
        } else if (delta[k] == 0) {
            return -1;
        } else if (arr[i] < target) {
            i += delta[k++];
        } else {
            i -= delta[k++];
        }
    }
    return -1;
}`;

const JS_SOURCE = `function uniformBinarySearch(arr, target) {
    const n = arr.length;
    if (n === 0) return -1;

    const delta = [];
    let power = 1;
    while (true) {
        const d = Math.floor((n + power) / (power * 2));
        delta.push(d);
        if (d === 0) break;
        power *= 2;
    }

    let i = delta[0] - 1;
    let k = 1;
    while (k < delta.length) {
        if (i < 0) {
            if (delta[k] === 0) return -1;
            i += delta[k++];
        } else if (i >= n) {
            if (delta[k] === 0) return -1;
            i -= delta[k++];
        } else if (arr[i] === target) {
            return i;
        } else if (delta[k] === 0) {
            return -1;
        } else if (arr[i] < target) {
            i += delta[k++];
        } else {
            i -= delta[k++];
        }
    }
    return -1;
}`;

const PYTHON_SOURCE = `def uniform_binary_search(arr, target):
    n = len(arr)
    if n == 0:
        return -1

    delta = []
    power = 1
    while True:
        d = (n + power) // (power * 2)
        delta.append(d)
        if d == 0:
            break
        power *= 2

    i = delta[0] - 1
    k = 1
    while k < len(delta):
        if i < 0:
            if delta[k] == 0:
                return -1
            i += delta[k]
            k += 1
        elif i >= n:
            if delta[k] == 0:
                return -1
            i -= delta[k]
            k += 1
        elif arr[i] == target:
            return i
        elif delta[k] == 0:
            return -1
        elif arr[i] < target:
            i += delta[k]
            k += 1
        else:
            i -= delta[k]
            k += 1
    return -1`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class UniformBinarySearch {
    public static int uniformBinarySearch(int[] arr, int target) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;

        List<Integer> delta = new ArrayList<>();
        long power = 1;
        while (true) {
            int d = (int) ((n + power) / (power * 2));
            delta.add(d);
            if (d == 0) break;
            power *= 2;
        }

        int i = delta.get(0) - 1;
        int k = 1;
        while (k < delta.size()) {
            if (i < 0) {
                if (delta.get(k) == 0) return -1;
                i += delta.get(k++);
            } else if (i >= n) {
                if (delta.get(k) == 0) return -1;
                i -= delta.get(k++);
            } else if (arr[i] == target) {
                return i;
            } else if (delta.get(k) == 0) {
                return -1;
            } else if (arr[i] < target) {
                i += delta.get(k++);
            } else {
                i -= delta.get(k++);
            }
        }
        return -1;
    }
}`;

const CODE_LINES = {
  init: { c: 22, cpp: 8, javascript: 5, python: 6, java: 9 },
  probe: { c: 45, cpp: 25, javascript: 23, python: 28, java: 27 },
  found: { c: 46, cpp: 26, javascript: 24, python: 29, java: 28 },
  stepRight: { c: 51, cpp: 30, javascript: 28, python: 33, java: 32 },
  stepLeft: { c: 53, cpp: 32, javascript: 30, python: 36, java: 34 },
  notFound: { c: 58, cpp: 35, javascript: 33, python: 38, java: 37 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Variant of Binary Search using a precomputed delta offset table; requires ascending sorted input.',
};

export const uniformBinarySearchAdapter = {
  id: 'uniform-binary-search',
  name: 'Uniform Binary Search',
  category: 'Searching',
  subCategory: 'Specialized Binary Search (Variant of Binary Search)',
  isVariant: true,
  variantOf: 'binary-search-iterative',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.EXACT_MATCH,
    SearchingCategoryTag.SPECIALIZED_BINARY,
    SearchingCategoryTag.PREPROCESSING,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.EXACT_MATCH,
  description:
    'Knuth’s Algorithm U precomputes a uniform offset schedule delta[k] = floor((n + 2^k) / 2^(k+1)) and steps the probe index purely by adding or subtracting delta[k].',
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

    const delta = [];
    let power = 1;
    while (power <= n * 4 + 2) {
      const d = Math.floor((n + power) / (power * 2));
      delta.push(d);
      if (d === 0) break;
      power *= 2;
    }

    const frames = [];
    let comparisons = 0;
    let reads = 0;
    let probes = 0;
    let iterations = 0;
    let rangeReductions = 0;
    let low = 0;
    let high = n - 1;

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

    const makeFormula = (idx, k) => ({
      title: 'Uniform Delta Offset Schedule',
      expression: 'delta[k] = floor((n + 2^k) / 2^(k+1)), i_{next} = i ± delta[k]',
      substituted: `delta = [${delta.join(', ')}] | current i = ${idx}, next offset delta[${k}] = ${delta[k] ?? 0}`,
      note: 'Replaces repeated (low + high) / 2 arithmetic with a static offset table reusable across fixed-size arrays.',
    });

    let i = delta[0] - 1;
    let k = 1;

    frames.push(
      createSearchFrame({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: arr,
        activeIds: makeSearchRange(low, high),
        explanation: `Precomputed uniform offset schedule delta = [${delta.join(', ')}]. Starting probe i = delta[0] - 1 = ${i}.`,
        codeLines: CODE_LINES.init,
        stats: buildStats(low, high, null),
        searchMeta: {
          low,
          high,
          mid: i >= 0 && i < n ? i : null,
          target,
          eliminatedIndices: [],
          pointers: i >= 0 && i < n ? [{ name: 'i', index: i, role: 'mid' }] : [],
        },
        searchResult: buildSearchResult({
          status: 'pending',
          found: false,
          index: null,
          resultType: SearchResultType.EXACT_MATCH,
          target,
          matchedValue: null,
        }),
        formula: makeFormula(i, k),
      })
    );

    while (k < delta.length) {
      if (i < 0) {
        if (delta[k] === 0) break;
        i += delta[k];
        k += 1;
        continue;
      }
      if (i >= n) {
        if (delta[k] === 0) break;
        i -= delta[k];
        k += 1;
        continue;
      }

      iterations += 1;
      probes += 1;
      reads += 1;
      const eliminated = getEliminatedOutsideRange(n, low, high);

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.PROBE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Step ${iterations}: probe index i = ${i} (arr[${i}] = ${arr[i]}), next schedule offset delta[${k}] = ${delta[k]}.`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: i,
            probeIndex: i,
            target,
            eliminatedIndices: eliminated,
            pointers: [
              { name: 'low', index: low, role: 'low' },
              { name: 'i', index: i, role: 'mid' },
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
          formula: makeFormula(i, k),
        })
      );

      comparisons += 1;
      const isEq = arr[i] === target;
      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.TARGET_COMPARE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          comparisonIds: [i],
          explanation: isEq
            ? `arr[${i}] (${arr[i]}) == ${target}: match confirmed!`
            : delta[k] === 0
              ? `arr[${i}] (${arr[i]}) != ${target} and delta[${k}] == 0: search complete (not found).`
              : arr[i] < target
                ? `arr[${i}] (${arr[i]}) < ${target}: step right i += delta[${k}] (${delta[k]}).`
                : `arr[${i}] (${arr[i]}) > ${target}: step left i -= delta[${k}] (${delta[k]}).`,
          codeLines: isEq ? CODE_LINES.found : arr[i] < target ? CODE_LINES.stepRight : CODE_LINES.stepLeft,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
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
          formula: makeFormula(i, k),
        })
      );

      if (isEq) {
        frames.push(
          createSearchFrame({
            stepIndex: frames.length,
            operationType: OperationType.FOUND,
            state: arr,
            finalizedIds: [i],
            explanation: `Target ${target} found at index ${i} using uniform offset table.`,
            codeLines: CODE_LINES.found,
            stats: buildStats(i, i, i),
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
            formula: makeFormula(i, k),
          })
        );
        return frames;
      }

      if (delta[k] === 0) break;

      if (arr[i] < target) {
        low = Math.min(n, i + 1);
        i += delta[k];
      } else {
        high = Math.max(-1, i - 1);
        i -= delta[k];
      }
      k += 1;
      rangeReductions += 1;

      frames.push(
        createSearchFrame({
          stepIndex: frames.length,
          operationType: OperationType.RANGE_UPDATE,
          state: arr,
          activeIds: makeSearchRange(low, high),
          explanation: `Offset applied: next probe index i = ${i}, remaining bounds [${low}..${high}].`,
          codeLines: CODE_LINES.probe,
          stats: buildStats(low, high, null),
          searchMeta: {
            low,
            high,
            mid: i >= 0 && i < n ? i : null,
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
          formula: makeFormula(i, k),
        })
      );
    }

    frames.push(
      createSearchFrame({
        stepIndex: frames.length,
        operationType: OperationType.NOT_FOUND,
        state: arr,
        explanation: `Offset schedule terminated (delta[${k}] == 0). Target ${target} is absent.`,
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
        formula: makeFormula(i, k),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Target sits at initial index delta[0] - 1',
      averageNote: 'Steps through O(log n) precomputed delta offsets',
      worstNote: 'At most floor(log2 n) + 1 table steps',
    },
    space: {
      auxiliary: 'O(log n)',
      auxiliaryNote: 'Stores the delta offset table of length ~log2(n)',
    },
    explanation:
      'Uniform Binary Search replaces per-step midpoint arithmetic (low + high) / 2 with a precomputed delta table of O(log n) offsets, useful when searching many times across fixed-size tables.',
  },

  educationalDetails: {
    definition:
      'Uniform Binary Search (Knuth’s Algorithm U) is a Binary Search variant that precomputes an offset schedule delta[k] = floor((n + 2^k) / 2^(k+1)) and navigates by adding or subtracting delta[k] rather than maintaining low and high.',
    coreIntuition:
      'In conventional Binary Search, midpoint step sizes depend only on n! Precomputing those step sizes into a tiny O(log n) table reduces each probe step to a single add/subtract.',
    howItWorks: [
      'Build delta[k] = floor((n + 2^k) / 2^(k+1)) for k = 0, 1, ... until delta[k] == 0.',
      'Start at i = delta[0] - 1 and k = 1.',
      'Compare arr[i] with target; return i if equal.',
      'If delta[k] == 0, terminate with -1; otherwise move i += delta[k] (if arr[i] < target) or i -= delta[k] (if arr[i] > target) and increment k.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Precomputed Offset Schedule', description: 'Table depends solely on n and can be reused across queries on arrays of size n.' },
      { name: 'No Runtime Division', description: 'Inner loop uses only addition/subtraction and table indexing.' },
    ],
    invariant:
      'At step k, the target (if present) lies within distance <= sum_{j>=k} delta[j] of the current probe index i.',
    pseudocode: `function uniformBinarySearch(arr, n, target):
  delta = [floor((n + 2^k) / 2^(k+1)) until 0]
  i = delta[0] - 1, k = 1
  while k < len(delta):
    if arr[i] == target: return i
    if delta[k] == 0: return -1
    if arr[i] < target: i = i + delta[k]
    else: i = i - delta[k]
    k = k + 1
  return -1`,
    advantages: [
      'Inner loop performs only one index addition/subtraction without recomputing (low + high) / 2.',
      'Offset table can be shared across many searches on arrays of the same length n.',
    ],
    limitations: [
      'Specialized historical/educational variant; modern CPUs execute bit-shift midpoints just as fast without the O(log n) lookup table.',
    ],
    commonMistakes: [
      'Neglecting boundary guards when i steps to -1 on even-length arrays near target < arr[0].',
      'Failing to terminate when delta[k] == 0.',
    ],
    useCases: [
      'Studying Knuth’s Algorithm U and table-driven binary search optimizations.',
    ],
    relatedAlgorithms: [
      'Iterative Binary Search (O(1) space without lookup table)',
      'Meta Binary Search (constructs index bit-by-bit)',
    ],
    comparisonWithOthers:
      'Unlike conventional Binary Search which recalculates mid from low and high every step, Uniform Binary Search tracks only one index i and steps along a fixed delta schedule.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
