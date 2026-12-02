/**
 * @file gnomeSortAdapter.js
 * Gnome Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/gnome_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <utility>
#include <vector>

void gnomeSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    int index = 0;
    while (index < n) {
        if (index == 0 || arr[index] >= arr[index - 1]) {
            index++;
        } else {
            std::swap(arr[index], arr[index - 1]);
            index--;
        }
    }
}`;

const JS_SOURCE = `function gnomeSort(arr) {
    let index = 0;
    while (index < arr.length) {
        if (index === 0 || arr[index] >= arr[index - 1]) {
            index++;
        } else {
            [arr[index], arr[index - 1]] = [arr[index - 1], arr[index]];
            index--;
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def gnome_sort(arr):
    index = 0
    while index < len(arr):
        if index == 0 or arr[index] >= arr[index - 1]:
            index += 1
        else:
            arr[index], arr[index - 1] = arr[index - 1], arr[index]
            index -= 1
    return arr`;

const JAVA_SOURCE = `public class GnomeSort {
    public static void gnomeSort(int[] arr) {
        int index = 0;
        while (index < arr.length) {
            if (index == 0 || arr[index] >= arr[index - 1]) {
                index++;
            } else {
                int t = arr[index]; arr[index] = arr[index - 1]; arr[index - 1] = t;
                index--;
            }
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  advance: { c: 15, cpp: 8, javascript: 4, python: 4, java: 5 },
  compare: { c: 17, cpp: 8, javascript: 4, python: 4, java: 5 },
  backtrackSwap: { c: 20, cpp: 11, javascript: 7, python: 7, java: 8 },
  complete: { c: 24, cpp: 15, javascript: 11, python: 9, java: 12 },
});

export const gnomeSortAdapter = {
  id: 'gnome-sort',
  name: 'Gnome Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.ADAPTIVE,
    SortingCategoryTag.IN_PLACE,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Single-loop adaptive sort advancing forward whenever adjacent elements are ordered and backtracking via adjacent swaps when an inversion appears.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,
  capabilities: { arrayView: true, cellViewToggle: true, orderToggle: true },
  inputConstraints: { minSize: 0, uiMinSize: 2, maxSize: 50, minValue: -999, maxValue: 999, allowNegative: true, integersOnly: true },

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
    let maxReached = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      pointers = [],
    }) => {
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
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: { displayMode: 'bars', pointers },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Gnome Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Gnome Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    let index = 0;
    while (index < n) {
      if (index > maxReached) maxReached = index;
      if (index === 0) {
        index += 1;
        pushFrame({
          opType: OperationType.TRAVERSE,
          activeIds: [0],
          explanation: `At index 0 boundary: step forward to index 1.`,
          codeLines: CODE_LINES.advance,
          pointers: [{ name: 'pos→', index: Math.min(index, n - 1) }],
        });
      } else {
        comparisons += 1;
        reads += 2;
        const ordered = isDesc ? arr[index] <= arr[index - 1] : arr[index] >= arr[index - 1];
        if (ordered) {
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [index - 1, index],
            explanation: `arr[${index - 1}] (${arr[index - 1]}) and arr[${index}] (${arr[index]}) are ordered → advance.`,
            codeLines: CODE_LINES.compare,
            pointers: [{ name: 'pos→', index }],
          });
          index += 1;
        } else {
          [arr[index], arr[index - 1]] = [arr[index - 1], arr[index]];
          [tags[index], tags[index - 1]] = [tags[index - 1], tags[index]];
          swaps += 1;
          reads += 2;
          writes += 2;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [index - 1, index],
            explanation: `Inversion at [${index - 1}, ${index}]: swap and backtrack to index ${index - 1}.`,
            codeLines: CODE_LINES.backtrackSwap,
            pointers: [{ name: '←pos', index: index - 1 }],
          });
          index -= 1;
        }
      }
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Gnome Sort Complete: [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Walks straight across ordered data in O(n) comparisons and backtracks quadratically on inversions.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Simple single-loop sort advancing right on local order and swapping backward when out of order.',
    howItWorks: ['Start index = 0.', 'If index == 0 or pair is ordered, increment index.', 'Otherwise swap arr[index] and arr[index-1] and decrement index.'],
    invariant: 'Prefix arr[0..index-1] is always sorted prior to checking index.',
    stability: { isStable: true, explanation: 'Uses >= (<= in desc), avoiding swaps between equal adjacent values.' },
    pseudocode: `GNOME-SORT(A, n)\n  index = 0\n  while index < n:\n    if index == 0 or A[index] >= A[index - 1]: index++\n    else: swap(A[index], A[index - 1]); index--`,
    useCases: ['Pedagogical state-machine demonstration; minimal code footprint.'],
    advantages: ['Ultra-compact single loop, adaptive O(n) best case, stable.'],
    limitations: ['Quadratic swaps on reversed arrays.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
