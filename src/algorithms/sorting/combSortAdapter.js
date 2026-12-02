/**
 * @file combSortAdapter.js
 * Comb Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/comb_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <utility>
#include <vector>

void combSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    int gap = n;
    bool swapped = true;
    while (gap != 1 || swapped) {
        gap = (gap * 10) / 13;
        if (gap < 1) gap = 1;
        swapped = false;
        for (int i = 0; i + gap < n; i++) {
            if (arr[i] > arr[i + gap]) {
                std::swap(arr[i], arr[i + gap]);
                swapped = true;
            }
        }
    }
}`;

const JS_SOURCE = `function combSort(arr) {
    const n = arr.length;
    let gap = n;
    let swapped = true;
    while (gap !== 1 || swapped) {
        gap = Math.floor((gap * 10) / 13);
        if (gap < 1) gap = 1;
        swapped = false;
        for (let i = 0; i + gap < n; i++) {
            if (arr[i] > arr[i + gap]) {
                [arr[i], arr[i + gap]] = [arr[i + gap], arr[i]];
                swapped = true;
            }
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def comb_sort(arr):
    n = len(arr)
    gap = n
    swapped = True
    while gap != 1 or swapped:
        gap = (gap * 10) // 13
        if gap < 1:
            gap = 1
        swapped = False
        for i in range(0, n - gap):
            if arr[i] > arr[i + gap]:
                arr[i], arr[i + gap] = arr[i + gap], arr[i]
                swapped = True
    return arr`;

const JAVA_SOURCE = `public class CombSort {
    public static void combSort(int[] arr) {
        int n = arr.length, gap = n;
        boolean swapped = true;
        while (gap != 1 || swapped) {
            gap = (gap * 10) / 13;
            if (gap < 1) gap = 1;
            swapped = false;
            for (int i = 0; i + gap < n; i++) {
                if (arr[i] > arr[i + gap]) {
                    int t = arr[i]; arr[i] = arr[i + gap]; arr[i + gap] = t;
                    swapped = true;
                }
            }
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  gapChange: { c: 19, cpp: 9, javascript: 6, python: 6, java: 6 },
  compare: { c: 25, cpp: 13, javascript: 10, python: 11, java: 10 },
  swap: { c: 26, cpp: 14, javascript: 11, python: 12, java: 11 },
  complete: { c: 31, cpp: 18, javascript: 16, python: 14, java: 16 },
});

export const combSortAdapter = {
  id: 'comb-sort',
  name: 'Comb Sort',
  category: 'Sorting',
  categoryTags: [SortingCategoryTag.COMPARISON_BASED, SortingCategoryTag.IN_PLACE],
  dataStructureType: 'array',
  description:
    'Shrinks comparison stride using standard factor 1.3 (10/13 integer scale) to clear small tail turtles quickly before converging on gap = 1.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: { arrayView: true, cellViewToggle: true, orderToggle: true },
  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Uses canonical integer shrink factor 10/13 (~1.3) up to 50 elements.',
  },

  validateInput(input) {
    return validateConfiguredSortingInput(input, this.inputConstraints);
  },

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
    let gapPasses = 0;

    const pushFrame = ({
      opType,
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      gap = null,
      gapGroups = [],
      pointers = [],
    }) => {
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
            gapPasses,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: { displayMode: 'bars', gap, gapGroups, pointers },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Comb Sort (shrink factor 1.3 = 10/13, ${order} order) with n = ${n}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Comb Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    let gap = n;
    let swapped = true;

    while (gap !== 1 || swapped) {
      gap = Math.floor((gap * 10) / 13);
      if (gap < 1) gap = 1;
      gapPasses += 1;
      swapped = false;

      pushFrame({
        opType: OperationType.GAP_CHANGE,
        explanation: `Gap Pass #${gapPasses}: shrink gap to ${gap}.`,
        codeLines: CODE_LINES.gapChange,
        gap,
      });

      for (let i = 0; i + gap < n; i++) {
        comparisons += 1;
        reads += 2;
        const needSwap = isDesc ? arr[i] < arr[i + gap] : arr[i] > arr[i + gap];
        pushFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [i, i + gap],
          explanation: `Compare gap=${gap} pair arr[${i}] (${arr[i]}) & arr[${i + gap}] (${arr[i + gap]}). Swap: ${needSwap}.`,
          codeLines: CODE_LINES.compare,
          gap,
          gapGroups: [{ groupId: 0, indices: [i, i + gap] }],
          pointers: [{ name: 'i', index: i }, { name: 'i+g', index: i + gap }],
        });

        if (needSwap) {
          [arr[i], arr[i + gap]] = [arr[i + gap], arr[i]];
          [tags[i], tags[i + gap]] = [tags[i + gap], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          swapped = true;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, i + gap],
            explanation: `Swapped arr[${i}] and arr[${i + gap}] across gap ${gap}.`,
            codeLines: CODE_LINES.swap,
            gap,
            gapGroups: [{ groupId: 0, indices: [i, i + gap] }],
          });
        }
      }
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Comb Sort Complete (${gapPasses} gap passes): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n log n)', average: 'O(n^2 / 2^p)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Shrinking gap by ~1.3 clears tail inversions in O(n log n) typical work before finishing at gap = 1.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Gap-based Bubble Sort generalization reducing comparison stride by factor 1.3 until gap = 1 converges with zero swaps.',
    howItWorks: ['Shrink gap = max(1, floor(gap * 10 / 13)).', 'Compare and exchange arr[i] and arr[i + gap].', 'Terminate only once gap == 1 AND zero swaps occur.'],
    invariant: 'Terminates cleanly only when the gap = 1 adjacent pass completes with swapped = false.',
    stability: { isStable: false, explanation: 'Unstable: long-distance gap exchanges can reorder equal keys.' },
    pseudocode: `COMB-SORT(A, n)\n  gap = n; swapped = true\n  while gap != 1 or swapped:\n    gap = max(1, floor(gap * 10 / 13)); swapped = false\n    for i = 0 to n - gap - 1: if A[i] > A[i + gap] swap`,
    useCases: ['In-place upgrades over Bubble Sort with near-Shell average performance.'],
    advantages: ['Eliminates turtles simply with O(1) space.'],
    limitations: ['Unstable and O(n²) theoretical worst case.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
