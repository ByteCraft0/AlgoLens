/**
 * @file bitonicSortAdapter.js
 * Bitonic Sorting Network Adapter for AlgoLens (Phase 01.COMPLETE).
 * Enforces explicit power-of-two lengths (2, 4, 8, 16) matching `implementations/c/bitonic_sort.c`
 * without exposing fake sentinel padding elements.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/bitonic_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <algorithm>
#include <vector>

void compareAndSwap(std::vector<int>& arr, int i, int j, bool dir) {
    if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
        std::swap(arr[i], arr[j]);
    }
}

void bitonicMerge(std::vector<int>& arr, int low, int cnt, bool dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        for (int i = low; i < low + k; i++) compareAndSwap(arr, i, i + k, dir);
        bitonicMerge(arr, low, k, dir);
        bitonicMerge(arr, low + k, k, dir);
    }
}

void bitonicSortRange(std::vector<int>& arr, int low, int cnt, bool dir) {
    if (cnt > 1) {
        int k = cnt / 2;
        bitonicSortRange(arr, low, k, true);
        bitonicSortRange(arr, low + k, k, false);
        bitonicMerge(arr, low, cnt, dir);
    }
}`;

const JS_SOURCE = `function bitonicSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    function cas(i, j, dir) {
        if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }
    function merge(low, cnt, dir) {
        if (cnt > 1) {
            const k = cnt >> 1;
            for (let i = low; i < low + k; i++) cas(i, i + k, dir);
            merge(low, k, dir);
            merge(low + k, k, dir);
        }
    }
    function sortRange(low, cnt, dir) {
        if (cnt > 1) {
            const k = cnt >> 1;
            sortRange(low, k, true);
            sortRange(low + k, k, false);
            merge(low, cnt, dir);
        }
    }
    sortRange(0, n, true);
    return arr;
}`;

const PYTHON_SOURCE = `def bitonic_sort(arr):
    def cas(i, j, direction):
        if (direction and arr[i] > arr[j]) or (not direction and arr[i] < arr[j]):
            arr[i], arr[j] = arr[j], arr[i]
    def merge(low, cnt, direction):
        if cnt > 1:
            k = cnt // 2
            for i in range(low, low + k):
                cas(i, i + k, direction)
            merge(low, k, direction)
            merge(low + k, k, direction)
    def sort_range(low, cnt, direction):
        if cnt > 1:
            k = cnt // 2
            sort_range(low, k, True)
            sort_range(low + k, k, False)
            merge(low, cnt, direction)
    sort_range(0, len(arr), True)
    return arr`;

const JAVA_SOURCE = `public class BitonicSort {
    private static void cas(int[] arr, int i, int j, boolean dir) {
        if ((dir && arr[i] > arr[j]) || (!dir && arr[i] < arr[j])) {
            int t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
    }
    private static void merge(int[] arr, int low, int cnt, boolean dir) {
        if (cnt > 1) {
            int k = cnt / 2;
            for (int i = low; i < low + k; i++) cas(arr, i, i + k, dir);
            merge(arr, low, k, dir);
            merge(arr, low + k, k, dir);
        }
    }
    public static void bitonicSort(int[] arr, int low, int cnt, boolean dir) {
        if (cnt > 1) {
            int k = cnt / 2;
            bitonicSort(arr, low, k, true);
            bitonicSort(arr, low + k, k, false);
            merge(arr, low, cnt, dir);
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 34, cpp: 19, javascript: 1, python: 1, java: 15 },
  stage: { c: 12, cpp: 11, javascript: 9, python: 5, java: 7 },
  compareSwap: { c: 4, cpp: 4, javascript: 4, python: 2, java: 2 },
  complete: { c: 41, cpp: 25, javascript: 25, python: 18, java: 21 },
});

export const bitonicSortAdapter = {
  id: 'bitonic-sort',
  name: 'Bitonic Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.SORTING_NETWORK,
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.RECURSIVE,
  ],
  dataStructureType: 'array',
  description:
    'Data-oblivious parallel sorting network building monotonic bitonic sequences recursively and merging them across log²(n) fixed comparator layers.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10, 19],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    sortingNetwork: true,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 16,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    requirePowerOfTwo: true,
    restrictionNote: 'Canonical Bitonic Network requires exact power-of-two lengths (2, 4, 8, or 16 elements).',
  },

  presets: [
    { label: 'Default n=8', values: [38, 27, 43, 3, 9, 82, 10, 19] },
    { label: 'Small n=4', values: [30, 10, 40, 20] },
    { label: 'Reverse n=8', values: [8, 7, 6, 5, 4, 3, 2, 1] },
    { label: 'Sorted n=8', values: [1, 2, 3, 4, 5, 6, 7, 8] },
  ],

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const targetAsc = order !== 'desc';
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let networkStages = 0;

    // Build iterative schedule of parallel bitonic comparator layers (strictly equivalent to recursive network)
    const stagePlan = [];
    if (n > 1) {
      for (let k = 2; k <= n; k <<= 1) {
        for (let j = k >> 1; j > 0; j >>= 1) {
          const pairs = [];
          for (let i = 0; i < n; i++) {
            const partner = i ^ j;
            if (partner > i) {
              const ascBlock = (i & k) === 0;
              const compAsc = targetAsc ? ascBlock : !ascBlock;
              pairs.push({ i, j: partner, direction: compAsc ? 'asc' : 'desc', status: 'pending' });
            }
          }
          stagePlan.push({
            stageIndex: stagePlan.length,
            label: `k=${k}, step=${j}`,
            pairs,
          });
        }
      }
    }

    const cloneNetwork = (activeStageIndex) => ({
      wireCount: Math.max(2, n),
      executionMode: 'grouped',
      activeStageIndex,
      stages: stagePlan.map((s) => ({
        stageIndex: s.stageIndex,
        label: s.label,
        pairs: s.pairs.map((p) => ({ ...p })),
      })),
    });

    const pushFrame = ({ opType, activeIds = [], comparisonIds = [], modifiedIds = [], finalizedIds = [], explanation, codeLines, activeStage = -1 }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            networkStages,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          sortingNetwork: n >= 2 ? cloneNetwork(activeStage) : null,
          array: { displayMode: 'cells' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Bitonic Sorting Network (n = ${n}, ${stagePlan.length} stages, ${order} output).`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Bitonic Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    for (const stage of stagePlan) {
      networkStages += 1;
      stage.pairs.forEach((p) => { p.status = 'comparing'; });

      pushFrame({
        opType: OperationType.STAGE_TRANSITION,
        activeIds: makeRange(0, n - 1),
        explanation: `Network Stage ${stage.stageIndex + 1}/${stagePlan.length} (${stage.label}): ${stage.pairs.length} independent comparators.`,
        codeLines: CODE_LINES.stage,
        activeStage: stage.stageIndex,
      });

      for (const pair of stage.pairs) {
        comparisons += 1;
        reads += 2;
        const ascDir = pair.direction === 'asc';
        const needSwap = ascDir ? arr[pair.i] > arr[pair.j] : arr[pair.i] < arr[pair.j];
        if (needSwap) {
          [arr[pair.i], arr[pair.j]] = [arr[pair.j], arr[pair.i]];
          [tags[pair.i], tags[pair.j]] = [tags[pair.j], tags[pair.i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          pair.status = 'swapped';
          pushFrame({
            opType: OperationType.SWAP,
            comparisonIds: [pair.i, pair.j],
            modifiedIds: [pair.i, pair.j],
            explanation: `Comparator (${pair.i}, ${pair.j}) [${pair.direction.toUpperCase()}]: swapped → [${arr[pair.i]}, ${arr[pair.j]}].`,
            codeLines: CODE_LINES.compareSwap,
            activeStage: stage.stageIndex,
          });
        } else {
          pair.status = 'done';
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [pair.i, pair.j],
            explanation: `Comparator (${pair.i}, ${pair.j}) [${pair.direction.toUpperCase()}]: ${arr[pair.i]} & ${arr[pair.j]} already satisfy ${pair.direction} direction (no swap).`,
            codeLines: CODE_LINES.compareSwap,
            activeStage: stage.stageIndex,
          });
        }
      }
      stage.pairs.forEach((p) => { if (p.status === 'comparing') p.status = 'done'; });
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Bitonic Network Complete (${networkStages} stages): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      activeStage: -1,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n log^2 n)', average: 'O(n log^2 n)', worst: 'O(n log^2 n)' },
    space: { auxiliary: 'O(log^2 n) recursion / O(1) iterative' },
    explanation: 'Data-oblivious comparator sequence runs in O(log² n) parallel depth and O(n log² n) total compare-exchange gates regardless of input.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Data-oblivious sorting network requiring power-of-two array length, building bitonic sequences then merging across fixed comparator layers.',
    howItWorks: ['Recursively build alternating ascending/descending halves (creating bitonic sequence).', 'Run bitonic merge halves with fixed stride XOR pairs.', 'Stages execute identical comparisons independent of key values.'],
    invariant: 'All parallel comparators in a stage touch disjoint pairs of horizontal wires.',
    stability: { isStable: false, explanation: 'Non-adjacent comparator exchanges reorder equal elements.' },
    pseudocode: `BITONIC-SORT(A, n)\n  for k = 2, 4, ..., n:\n    for j = k/2 downto 1 (j /= 2):\n      parallel compare-swap (i, i ^ j) by direction bit (i & k)`,
    useCases: ['GPU compute shaders, FPGA hardware pipelines, constant-control-flow side-channel-resistant sorts.'],
    advantages: ['Data-oblivious memory access pattern and parallelizable O(log² n) stage depth.'],
    limitations: ['Strictly requires power-of-two size (or padded sentinels) and performs O(n log² n) comparisons even on sorted inputs.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
