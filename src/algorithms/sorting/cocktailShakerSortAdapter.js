/**
 * @file cocktailShakerSortAdapter.js
 * Bidirectional Cocktail Shaker Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/cocktail_shaker_sort.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <utility>
#include <vector>

void cocktailShakerSort(std::vector<int>& arr) {
    int start = 0, end = static_cast<int>(arr.size()) - 1;
    bool swapped = true;
    while (swapped && start < end) {
        swapped = false;
        for (int i = start; i < end; i++) {
            if (arr[i] > arr[i + 1]) {
                std::swap(arr[i], arr[i + 1]);
                swapped = true;
            }
        }
        if (!swapped) break;
        end--;
        swapped = false;
        for (int i = end - 1; i >= start; i--) {
            if (arr[i] > arr[i + 1]) {
                std::swap(arr[i], arr[i + 1]);
                swapped = true;
            }
        }
        start++;
    }
}`;

const JS_SOURCE = `function cocktailShakerSort(arr) {
    let start = 0, end = arr.length - 1, swapped = true;
    while (swapped && start < end) {
        swapped = false;
        for (let i = start; i < end; i++) {
            if (arr[i] > arr[i + 1]) {
                [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                swapped = true;
            }
        }
        if (!swapped) break;
        end--;
        swapped = false;
        for (let i = end - 1; i >= start; i--) {
            if (arr[i] > arr[i + 1]) {
                [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                swapped = true;
            }
        }
        start++;
    }
    return arr;
}`;

const PYTHON_SOURCE = `def cocktail_shaker_sort(arr):
    start, end, swapped = 0, len(arr) - 1, True
    while swapped and start < end:
        swapped = False
        for i in range(start, end):
            if arr[i] > arr[i + 1]:
                arr[i], arr[i + 1] = arr[i + 1], arr[i]
                swapped = True
        if not swapped:
            break
        end -= 1
        swapped = False
        for i in range(end - 1, start - 1, -1):
            if arr[i] > arr[i + 1]:
                arr[i], arr[i + 1] = arr[i + 1], arr[i]
                swapped = True
        start += 1
    return arr`;

const JAVA_SOURCE = `public class CocktailShakerSort {
    public static void cocktailShakerSort(int[] arr) {
        int start = 0, end = arr.length - 1;
        boolean swapped = true;
        while (swapped && start < end) {
            swapped = false;
            for (int i = start; i < end; i++) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    swapped = true;
                }
            }
            if (!swapped) break;
            end--;
            swapped = false;
            for (int i = end - 1; i >= start; i--) {
                if (arr[i] > arr[i + 1]) {
                    int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t;
                    swapped = true;
                }
            }
            start++;
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  fwdCompare: { c: 22, cpp: 9, javascript: 5, python: 5, java: 7 },
  fwdSwap: { c: 23, cpp: 10, javascript: 6, python: 6, java: 8 },
  bwdCompare: { c: 34, cpp: 19, javascript: 15, python: 14, java: 17 },
  bwdSwap: { c: 35, cpp: 20, javascript: 16, python: 15, java: 18 },
  complete: { c: 42, cpp: 26, javascript: 22, python: 18, java: 25 },
});

export const cocktailShakerSortAdapter = {
  id: 'cocktail-shaker-sort',
  name: 'Cocktail Shaker Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.ADAPTIVE,
    SortingCategoryTag.IN_PLACE,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Bidirectional Bubble Sort alternating left-to-right and right-to-left adjacent sweeps to pull turtles quickly while tightening both sorted boundaries.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote: 'Supports finite integers up to 50 elements with bidirectional bounds and early termination.',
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
    const finalized = new Set();
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let passes = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      explanation,
      codeLines,
      pointers = [],
      regions = [],
    }) => {
      const finalizedIds = Array.from(finalized).sort((a, b) => a - b);
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds,
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            passes,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: {
            displayMode: 'bars',
            pointers,
            regions,
          },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Cocktail Shaker Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `Cocktail Shaker Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    let start = 0;
    let end = n - 1;
    let swapped = true;

    while (swapped && start < end) {
      swapped = false;
      passes += 1;

      // Forward sweep (start -> end)
      for (let i = start; i < end; i++) {
        comparisons += 1;
        reads += 2;
        const needSwap = isDesc ? arr[i] < arr[i + 1] : arr[i] > arr[i + 1];
        pushFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [i, i + 1],
          explanation: `Forward pass #${passes} (→): compare arr[${i}] (${arr[i]}) & arr[${i + 1}] (${arr[i + 1]}). Swap: ${needSwap}.`,
          codeLines: CODE_LINES.fwdCompare,
          pointers: [
            { name: 'start', index: start },
            { name: 'i→', index: i },
            { name: 'end', index: end },
          ],
          regions: [{ label: 'Active Span (→)', start, end }],
        });

        if (needSwap) {
          [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
          [tags[i], tags[i + 1]] = [tags[i + 1], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          swapped = true;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, i + 1],
            explanation: `Swapped arr[${i}] and arr[${i + 1}].`,
            codeLines: CODE_LINES.fwdSwap,
            pointers: [{ name: 'i→', index: i }],
            regions: [{ label: 'Active Span (→)', start, end }],
          });
        }
      }

      if (!swapped) break;
      finalized.add(end);
      end -= 1;

      swapped = false;
      passes += 1;

      // Backward sweep (end - 1 -> start)
      for (let i = end - 1; i >= start; i--) {
        comparisons += 1;
        reads += 2;
        const needSwap = isDesc ? arr[i] < arr[i + 1] : arr[i] > arr[i + 1];
        pushFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [i, i + 1],
          explanation: `Backward pass #${passes} (←): compare arr[${i}] (${arr[i]}) & arr[${i + 1}] (${arr[i + 1]}). Swap: ${needSwap}.`,
          codeLines: CODE_LINES.bwdCompare,
          pointers: [
            { name: 'start', index: start },
            { name: '←i', index: i },
            { name: 'end', index: end },
          ],
          regions: [{ label: 'Active Span (←)', start, end }],
        });

        if (needSwap) {
          [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
          [tags[i], tags[i + 1]] = [tags[i + 1], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          swapped = true;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, i + 1],
            explanation: `Swapped arr[${i}] and arr[${i + 1}].`,
            codeLines: CODE_LINES.bwdSwap,
            pointers: [{ name: '←i', index: i }],
            regions: [{ label: 'Active Span (←)', start, end }],
          });
        }
      }
      finalized.add(start);
      start += 1;
    }

    for (let k = 0; k < n; k++) finalized.add(k);
    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `Cocktail Shaker Sort Complete (${passes} passes): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n^2)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Early termination yields O(n) best case on sorted arrays; alternating sweeps keep worst/average at O(n²).',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition: 'Bidirectional refinement of Bubble Sort sweeping left-to-right then right-to-left each cycle.',
    howItWorks: [
      'Sweep left-to-right placing largest item at end boundary and tightening end--.',
      'Exit early if zero swaps occurred.',
      'Sweep right-to-left pulling smallest turtle item to start boundary and tightening start++.',
    ],
    invariant: 'Both prefix [0..start-1] and suffix [end+1..n-1] hold their final sorted extrema.',
    stability: {
      isStable: true,
      explanation: 'Strict > comparison exchanges adjacent pairs only when strictly out of order, preserving duplicate relative order.',
    },
    pseudocode: `COCKTAIL-SHAKER-SORT(A)
  while swapped and start < end:
    forward pass [start..end-1] -> end--
    if not swapped break
    backward pass [end-1..start] -> start++`,
    useCases: ['Small nearly-sorted datasets with a few out-of-place tail elements ("turtles").'],
    advantages: ['Eliminates Bubble Sort tail turtles twice as fast in practice.', 'Adaptive O(n) best case and stable.'],
    limitations: ['Still quadratic O(n²) worst and average case.'],
  },

  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
