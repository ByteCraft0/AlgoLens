/**
 * @file oddEvenSortAdapter.js
 * Odd-Even Transposition Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Distinct from Batcher's Odd-Even Merge Sort: alternates disjoint odd (1,2) and even (0,1)
 * compare-exchange phases until zero swaps occur across both phases.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/odd_even_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <utility>
#include <vector>

void oddEvenSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    bool sorted = false;
    while (!sorted) {
        sorted = true;
        for (int i = 1; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) { std::swap(arr[i], arr[i + 1]); sorted = false; }
        }
        for (int i = 0; i <= n - 2; i += 2) {
            if (arr[i] > arr[i + 1]) { std::swap(arr[i], arr[i + 1]); sorted = false; }
        }
    }
}`;

const JS_SOURCE = `function oddEvenSort(arr) {
    let sorted = false;
    while (!sorted) {
        sorted = true;
        for (let i = 1; i <= arr.length - 2; i += 2) {
            if (arr[i] > arr[i + 1]) {
                [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                sorted = false;
            }
        }
        for (let i = 0; i <= arr.length - 2; i += 2) {
            if (arr[i] > arr[i + 1]) {
                [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                sorted = false;
            }
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def odd_even_sort(arr):
    sorted_flag = False
    while not sorted_flag:
        sorted_flag = True
        for i in range(1, len(arr) - 1, 2):
            if arr[i] > arr[i + 1]:
                arr[i], arr[i + 1] = arr[i + 1], arr[i]
                sorted_flag = False
        for i in range(0, len(arr) - 1, 2):
            if arr[i] > arr[i + 1]:
                arr[i], arr[i + 1] = arr[i + 1], arr[i]
                sorted_flag = False
    return arr`;

const JAVA_SOURCE = `public class OddEvenSort {
    public static void oddEvenSort(int[] arr) {
        boolean sorted = false;
        while (!sorted) {
            sorted = true;
            for (int i = 1; i <= arr.length - 2; i += 2) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    sorted = false;
                }
            }
            for (int i = 0; i <= arr.length - 2; i += 2) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    sorted = false;
                }
            }
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  oddPhase: { c: 20, cpp: 9, javascript: 5, python: 5, java: 6 },
  oddSwap: { c: 22, cpp: 10, javascript: 7, python: 7, java: 8 },
  evenPhase: { c: 27, cpp: 12, javascript: 11, python: 9, java: 12 },
  evenSwap: { c: 29, cpp: 13, javascript: 13, python: 11, java: 14 },
  complete: { c: 34, cpp: 16, javascript: 18, python: 13, java: 19 },
});

export const oddEvenSortAdapter = {
  id: 'odd-even-sort',
  name: 'Odd-Even Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.SORTING_NETWORK,
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.IN_PLACE,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Odd-Even Transposition Sort alternating disjoint odd-pair and even-pair adjacent compare-swap phases suitable for parallel wire topologies.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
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
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Implements Odd-Even Transposition Sort (not Batcher Odd-Even Merge Sort).',
  },

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const isDesc = order === 'desc';
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let networkStages = 0;

    const stagesHistory = [];

    const pushFrame = ({ opType, comparisonIds = [], modifiedIds = [], finalizedIds = [], explanation, codeLines, activeStage = -1 }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [],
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
          sortingNetwork: n >= 2 ? {
            wireCount: n,
            executionMode: 'grouped',
            activeStageIndex: activeStage,
            stages: stagesHistory.slice(-12).map((s) => ({
              ...s,
              pairs: s.pairs.map((p) => ({ ...p })),
            })),
          } : null,
          array: { displayMode: 'bars' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Odd-Even Transposition Sort (${order} order) with n = ${n}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Odd-Even Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    let isSorted = false;
    while (!isSorted) {
      isSorted = true;

      for (const [phaseLabel, startIdx, lineCmp, lineSwap] of [
        ['Odd Phase', 1, CODE_LINES.oddPhase, CODE_LINES.oddSwap],
        ['Even Phase', 0, CODE_LINES.evenPhase, CODE_LINES.evenSwap],
      ]) {
        const pairs = [];
        for (let i = startIdx; i <= n - 2; i += 2) {
          pairs.push({ i, j: i + 1, status: 'comparing' });
        }
        if (pairs.length === 0) continue;

        const stageObj = { stageIndex: networkStages, label: phaseLabel, pairs };
        stagesHistory.push(stageObj);
        networkStages += 1;

        pushFrame({
          opType: OperationType.STAGE_TRANSITION,
          explanation: `${phaseLabel}: evaluating disjoint pairs ${pairs.map((p) => `(${p.i},${p.j})`).join(', ')}.`,
          codeLines: lineCmp,
          activeStage: stageObj.stageIndex,
        });

        for (const p of pairs) {
          comparisons += 1;
          reads += 2;
          const needSwap = isDesc ? arr[p.i] < arr[p.j] : arr[p.i] > arr[p.j];
          if (needSwap) {
            [arr[p.i], arr[p.j]] = [arr[p.j], arr[p.i]];
            [tags[p.i], tags[p.j]] = [tags[p.j], tags[p.i]];
            swaps += 1;
            reads += 2;
            writes += 2;
            isSorted = false;
            p.status = 'swapped';
            pushFrame({
              opType: OperationType.SWAP,
              comparisonIds: [p.i, p.j],
              modifiedIds: [p.i, p.j],
              explanation: `${phaseLabel}: swapped arr[${p.i}] and arr[${p.j}].`,
              codeLines: lineSwap,
              activeStage: stageObj.stageIndex,
            });
          } else {
            p.status = 'done';
            pushFrame({
              opType: OperationType.COMPARE,
              comparisonIds: [p.i, p.j],
              explanation: `${phaseLabel}: arr[${p.i}] (${arr[p.i]}) & arr[${p.j}] (${arr[p.j]}) already ordered.`,
              codeLines: lineCmp,
              activeStage: stageObj.stageIndex,
            });
          }
        }
      }
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Odd-Even Transposition Sort Complete (${networkStages} phases): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Early termination yields O(n) on already ordered inputs and O(n) parallel step depth, with O(n²) sequential comparisons.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Odd-Even Transposition Sort alternates disjoint odd-indexed and even-indexed adjacent comparisons until sorted.',
    howItWorks: ['Execute disjoint odd pairs (1,2), (3,4)...', 'Execute disjoint even pairs (0,1), (2,3)...', 'Stop once an entire full cycle finishes with 0 swaps.'],
    invariant: 'All swaps happen between adjacent indices only, guaranteeing stability.',
    stability: { isStable: true, explanation: 'Adjacent strict > exchanges preserve duplicate key relative ordering cleanly.' },
    pseudocode: `ODD-EVEN-SORT(A, n)\n  while not sorted:\n    sorted = true\n    odd phase: for i=1 to n-2 step 2 if A[i]>A[i+1] swap\n    even phase: for i=0 to n-2 step 2 if A[i]>A[i+1] swap`,
    useCases: ['Linear systolic / SIMD neighbor-only hardware comparator arrays.'],
    advantages: ['Neighbor-only communication topology, stable, adaptive O(n) best case.'],
    limitations: ['Quadratic sequential work O(n²) vs O(n log² n) Bitonic Merge/Sort networks.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
