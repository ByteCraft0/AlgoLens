/**
 * @file bubbleSortAdapter.js
 * Production-ready Bubble Sort Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-written C reference implementation (implementations/c/bubble_sort.c).
 * Preserves the original algorithm, variable names (i, j, swapped, temp), loop structure,
 * and early termination optimization.
 */

import { OperationType } from '../../engine/types.js';

/**
 * Raw C reference implementation matching implementations/c/bubble_sort.c verbatim.
 */
const C_SOURCE = `#include <stdio.h>
#include <stdbool.h>

void bubbleSort(int arr[], int n) {
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;

        // Last i elements are already in place
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                // Swap adjacent elements
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;
                swapped = true;
            }
        }

        // Stop early if no swaps occurred during this pass
        if (!swapped) {
            break;
        }
    }
}

int main() {
    int arr[] = {64, 34, 25, 12, 22, 11, 90};
    int n = sizeof(arr) / sizeof(arr[0]);

    bubbleSort(arr, n);

    printf("Sorted array: ");
    for (int i = 0; i < n; i++) {
        printf("%d ", arr[i]);
    }
    printf("\\n");

    return 0;
}`;

const JS_SOURCE = `function bubbleSort(arr) {
  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;

    // Last i elements are already in place
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        // Swap adjacent elements
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
        swapped = true;
      }
    }

    // Stop early if no swaps occurred during this pass
    if (!swapped) {
      break;
    }
  }
  return arr;
}`;

const PYTHON_SOURCE = `def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        swapped = False

        # Last i elements are already in place
        for j in range(n - i - 1):
            if arr[j] > arr[j + 1]:
                # Swap adjacent elements
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True

        # Stop early if no swaps occurred during this pass
        if not swapped:
            break
    return arr`;

const CPP_SOURCE = `#include <vector>
#include <utility>

void bubbleSort(std::vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false;

        // Last i elements are already in place
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                // Swap adjacent elements
                std::swap(arr[j], arr[j + 1]);
                swapped = true;
            }
        }

        // Stop early if no swaps occurred during this pass
        if (!swapped) {
            break;
        }
    }
}`;

const JAVA_SOURCE = `public class BubbleSort {
    public static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            boolean swapped = false;

            // Last i elements are already in place
            for (int j = 0; j < n - i - 1; j++) {
                if (arr[j] > arr[j + 1]) {
                    // Swap adjacent elements
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                    swapped = true;
                }
            }

            // Stop early if no swaps occurred during this pass
            if (!swapped) {
                break;
            }
        }
    }
}`;

export const bubbleSortAdapter = {
  id: 'bubble-sort',
  name: 'Bubble Sort',
  category: 'Sorting',
  subCategory: 'Comparison Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Bubble Sort is an elementary comparison-based sorting algorithm that repeatedly steps through an array, compares adjacent elements, and swaps them if they are in the wrong order. Pass by pass, larger elements bubble up to the end of the array. AlgoLens integrates the human-written C reference with early termination optimization.',

  // Default array identical to the C implementation reference array
  defaultInput: [64, 34, 25, 12, 22, 11, 90],

  // Interactive input presets designed for algorithmic demonstration
  presets: [
    { label: 'C Reference (Default)', values: [64, 34, 25, 12, 22, 11, 90] },
    { label: 'Already Sorted (Best Case)', values: [1, 2, 3, 4, 5] },
    { label: 'Reverse Sorted (Worst Case)', values: [5, 4, 3, 2, 1] },
    { label: 'With Duplicates', values: [25, 12, 25, 34, 12, 22, 11] },
    { label: 'With Negatives', values: [64, -12, 25, -34, 0, 22, -5] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validate and sanitize array input.
   * Supports array of numbers, comma-separated string, or object with array & order.
   * @param {any} input
   * @returns {{ isValid: boolean, error?: string, sanitizedInput?: any }}
   */
  validateInput(input) {
    let numbers = [];
    let order = 'asc';

    if (input && typeof input === 'object' && !Array.isArray(input)) {
      if (input.order && (input.order === 'desc' || input.order === 'asc')) {
        order = input.order;
      }
      const raw = input.array || input.input || [];
      if (typeof raw === 'string') {
        numbers = raw.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
      } else if (Array.isArray(raw)) {
        numbers = raw.map(Number);
      }
    } else if (typeof input === 'string') {
      const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
      numbers = parts.map(Number);
    } else if (Array.isArray(input)) {
      numbers = input.map(Number);
    } else {
      return { isValid: false, error: 'Input must be an array of numbers, comma-separated string, or configuration object.' };
    }

    if (numbers.length > 50) {
      return { isValid: false, error: 'Input size is capped at 50 elements for optimal visualization.' };
    }

    for (let i = 0; i < numbers.length; i++) {
      if (Number.isNaN(numbers[i])) {
        return { isValid: false, error: `Invalid number detected at element position ${i + 1}.` };
      }
      if (numbers[i] < -999 || numbers[i] > 999) {
        return { isValid: false, error: 'Values must be between -999 and 999.' };
      }
    }

    // Return plain numbers array if no order specified, or object if order specified
    const sanitizedInput = order === 'desc' ? { array: numbers, order: 'desc' } : numbers;
    return { isValid: true, sanitizedInput };
  },

  /**
   * Generate initial state snapshot for visualizer.
   * @param {any} input
   * @returns {number[]}
   */
  generateInitialState(input) {
    if (input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.array)) {
      return [...input.array];
    }
    return Array.isArray(input) ? [...input] : [];
  },

  /**
   * Generate deterministic execution frames.
   * Follows implementations/c/bubble_sort.c loop structure and early termination logic.
   * @param {any} input
   * @param {Object} [options]
   * @param {'asc'|'desc'} [options.order='asc']
   * @returns {import('../../engine/types.js').ExecutionFrame[]}
   */
  generateFrames(input, options = {}) {
    let rawArray = [];
    let order = 'asc';

    if (input && typeof input === 'object' && !Array.isArray(input)) {
      rawArray = Array.isArray(input.array) ? input.array : [];
      if (input.order === 'desc' || input.order === 'asc') {
        order = input.order;
      }
    } else if (Array.isArray(input)) {
      rawArray = input;
    }

    if (options && (options.order === 'desc' || options.order === 'asc')) {
      order = options.order;
    }

    const arr = [...rawArray];
    const n = arr.length;
    const frames = [];
    const finalized = [];
    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let completedPasses = 0;

    // Handle empty array safely
    if (n === 0) {
      frames.push({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: [],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [],
        explanation: 'Empty array provided. No sorting operations required.',
        codeLine: 4,
        stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: { passes: 0, currentPass: 0, sortedCount: 0 } },
        metadata: {
          codeLines: { c: 4, javascript: 1, python: 1, cpp: 4, java: 2 },
          order,
        },
      });
      frames.push({
        stepIndex: 1,
        operationType: OperationType.COMPLETE,
        state: [],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [],
        explanation: 'Sorting complete: empty array is trivially sorted.',
        codeLine: 4,
        stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: { passes: 0, currentPass: 0, sortedCount: 0 } },
        metadata: {
          codeLines: { c: 4, javascript: 1, python: 1, cpp: 4, java: 2 },
          order,
        },
      });
      return frames;
    }

    // Handle single-element array safely
    if (n === 1) {
      frames.push({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: [...arr],
        activeIds: [0],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [0],
        explanation: `Single element array [${arr[0]}] loaded. A single element is already sorted.`,
        codeLine: 4,
        stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: { passes: 0, currentPass: 0, sortedCount: 1 } },
        metadata: {
          codeLines: { c: 4, javascript: 1, python: 1, cpp: 4, java: 2 },
          order,
        },
      });
      frames.push({
        stepIndex: 1,
        operationType: OperationType.COMPLETE,
        state: [...arr],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [0],
        explanation: `Sorting complete: single element [${arr[0]}] is trivially sorted.`,
        codeLine: 4,
        stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0, custom: { passes: 0, currentPass: 0, sortedCount: 1 } },
        metadata: {
          codeLines: { c: 4, javascript: 1, python: 1, cpp: 4, java: 2 },
          order,
        },
      });
      return frames;
    }

    // Frame 0: Initialization
    frames.push({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [],
      explanation: `Bubble Sort initialized with ${n} elements. Sorting order: ${order === 'desc' ? 'Descending' : 'Ascending'}. Ready for step-by-step execution.`,
      codeLine: 4,
      stats: { comparisons, swaps, reads, writes, custom: { passes: 0, currentPass: 0, sortedCount: 0 } },
      metadata: {
        codeLines: { c: 4, javascript: 1, python: 1, cpp: 4, java: 2 },
        order,
      },
    });

    // Outer Loop: for (int i = 0; i < n - 1; i++)
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      const currentPassNum = i + 1;

      // Inner Loop: for (int j = 0; j < n - i - 1; j++)
      for (let j = 0; j < n - i - 1; j++) {
        comparisons += 1;
        reads += 2;

        const valA = arr[j];
        const valB = arr[j + 1];
        const condition = order === 'desc' ? valA < valB : valA > valB;
        const opSign = order === 'desc' ? '<' : '>';

        // Comparison frame
        frames.push({
          stepIndex: frames.length,
          operationType: OperationType.COMPARE,
          state: [...arr],
          activeIds: [],
          comparisonIds: [j, j + 1],
          modifiedIds: [],
          finalizedIds: [...finalized],
          explanation: `Pass ${currentPassNum}: Comparing arr[${j}] (${valA}) and arr[${j + 1}] (${valB}). Condition (${valA} ${opSign} ${valB}): ${condition ? 'True (swap required)' : 'False (in order)'}.`,
          codeLine: 10,
          stats: {
            comparisons,
            swaps,
            reads,
            writes,
            custom: { passes: completedPasses, currentPass: currentPassNum, sortedCount: finalized.length },
          },
          metadata: {
            pass: currentPassNum,
            outerIndex: i,
            innerIndex: j,
            swappedInPass: swapped,
            conditionMet: condition,
            codeLines: { c: 10, javascript: 8, python: 8, cpp: 11, java: 9 },
            order,
          },
        });

        // Swap operation if condition met
        if (condition) {
          swaps += 1;
          reads += 2;
          writes += 2;

          const temp = arr[j];
          arr[j] = arr[j + 1];
          arr[j + 1] = temp;
          swapped = true;

          frames.push({
            stepIndex: frames.length,
            operationType: OperationType.SWAP,
            state: [...arr],
            activeIds: [],
            comparisonIds: [],
            modifiedIds: [j, j + 1],
            finalizedIds: [...finalized],
            explanation: `Pass ${currentPassNum}: Swapped adjacent elements arr[${j}] (${temp}) and arr[${j + 1}] (${arr[j]}). swapped set to true.`,
            codeLine: 12,
            stats: {
              comparisons,
              swaps,
              reads,
              writes,
              custom: { passes: completedPasses, currentPass: currentPassNum, sortedCount: finalized.length },
            },
            metadata: {
              pass: currentPassNum,
              outerIndex: i,
              innerIndex: j,
              swappedInPass: true,
              codeLines: { c: 12, javascript: 10, python: 10, cpp: 13, java: 11 },
              order,
            },
          });
        }
      }

      completedPasses += 1;

      // Mark the bubbled element in its finalized sorted position
      const finalizedIndex = n - i - 1;
      if (!finalized.includes(finalizedIndex)) {
        finalized.push(finalizedIndex);
      }

      // Early termination check: if (!swapped) break;
      if (!swapped) {
        // If no swaps occurred, all remaining elements from 0 to finalizedIndex - 1 are already in sorted position
        for (let k = 0; k < n; k++) {
          if (!finalized.includes(k)) {
            finalized.push(k);
          }
        }
        finalized.sort((a, b) => a - b);

        frames.push({
          stepIndex: frames.length,
          operationType: OperationType.FINALIZE,
          state: [...arr],
          activeIds: [],
          comparisonIds: [],
          modifiedIds: [],
          finalizedIds: [...finalized],
          explanation: `Pass ${currentPassNum} completed with 0 swaps! Early termination optimization triggered (if (!swapped) break). Remaining elements are already sorted.`,
          codeLine: 21,
          stats: {
            comparisons,
            swaps,
            reads,
            writes,
            custom: { passes: completedPasses, currentPass: completedPasses, sortedCount: finalized.length },
          },
          metadata: {
            pass: currentPassNum,
            earlyTermination: true,
            codeLines: { c: 21, javascript: 19, python: 15, cpp: 19, java: 19 },
            order,
          },
        });

        break;
      } else {
        // If this was the second to last pass (i === n - 2), index 0 is also finalized
        if (i === n - 2) {
          if (!finalized.includes(0)) {
            finalized.push(0);
          }
          finalized.sort((a, b) => a - b);
        }

        frames.push({
          stepIndex: frames.length,
          operationType: OperationType.FINALIZE,
          state: [...arr],
          activeIds: [],
          comparisonIds: [],
          modifiedIds: [],
          finalizedIds: [...finalized],
          explanation: `Pass ${currentPassNum} complete. Element ${arr[finalizedIndex]} at index ${finalizedIndex} has bubbled to its final sorted position.`,
          codeLine: 8,
          stats: {
            comparisons,
            swaps,
            reads,
            writes,
            custom: { passes: completedPasses, currentPass: completedPasses, sortedCount: finalized.length },
          },
          metadata: {
            pass: currentPassNum,
            finalizedIndex,
            codeLines: { c: 8, javascript: 6, python: 6, cpp: 9, java: 7 },
            order,
          },
        });
      }
    }

    // Ensure all indices are marked finalized in the final completion frame
    for (let k = 0; k < n; k++) {
      if (!finalized.includes(k)) {
        finalized.push(k);
      }
    }
    finalized.sort((a, b) => a - b);

    // Final Frame: Algorithm Complete
    frames.push({
      stepIndex: frames.length,
      operationType: OperationType.COMPLETE,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [...finalized],
      explanation: `Bubble Sort Complete: Array fully sorted in ${order === 'desc' ? 'descending' : 'ascending'} order. Total passes: ${completedPasses}, comparisons: ${comparisons}, swaps: ${swaps}.`,
      codeLine: 24,
      stats: {
        comparisons,
        swaps,
        reads,
        writes,
        custom: { passes: completedPasses, currentPass: completedPasses, sortedCount: n },
      },
      metadata: {
        completed: true,
        passes: completedPasses,
        order,
        codeLines: { c: 24, javascript: 22, python: 16, cpp: 22, java: 20 },
      },
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
    },
    space: {
      auxiliary: 'O(1)',
    },
    explanation:
      'Best-case time complexity is O(n) when the array is already sorted, terminating after a single linear pass (n - 1 comparisons, 0 swaps) due to the swapped flag. Average and worst-case time complexities are O(n²), occurring when elements are in reverse or arbitrary order, requiring n*(n-1)/2 comparisons. Auxiliary space is strictly O(1) as swapping is performed in-place with a single temporary variable.',
  },

  educationalDetails: {
    definition:
      'Bubble Sort is an elementary comparison-based sorting algorithm. It works by repeatedly iterating through the array, comparing adjacent elements, and swapping them if they are in the wrong order. With each complete pass, the largest remaining unsorted element "bubbles up" to its correct position at the end of the array.',
    howItWorks: [
      'Begin at index 0 and compare the element with its right neighbor (index 1).',
      'If arr[j] > arr[j + 1], swap their values in memory and set the swapped flag to true.',
      'Advance to the next adjacent pair (j + 1 and j + 2) and repeat the comparison across the unsorted partition.',
      'At the conclusion of pass i, the element at index n - i - 1 is guaranteed to be in its final sorted position.',
      'Check the early termination flag: if no swaps occurred during the pass, the array is already completely sorted, and the algorithm breaks immediately.',
    ],
    properties: [
      {
        name: 'Stable Sort',
        description:
          'Bubble Sort is stable because adjacent elements are swapped only when arr[j] is strictly greater than arr[j + 1]. In the current numeric visualizer canvas, array elements are rendered as numbers without unique identity tags; however, algorithmically, equal keys never exchange positions because equal values evaluate to false in the strict comparison. Relative input order of equal elements is strictly preserved.',
      },
      {
        name: 'In-Place Sorting',
        description:
          'Bubble Sort operates directly on the input array using only a single temporary variable (temp) for element swapping, requiring O(1) auxiliary space.',
      },
      {
        name: 'Adaptive (Early Termination)',
        description:
          'With the swapped boolean flag check after each pass, Bubble Sort adapts to nearly sorted or pre-sorted inputs, reducing the execution time to a single linear pass of O(n) comparisons and 0 swaps.',
      },
      {
        name: 'Inversion Reduction',
        description:
          'Each swap reduces the total number of inversions in the array by exactly 1. Thus, the total number of swaps executed equals the exact inversion count of the input array.',
      },
    ],
    comparisonWithOthers:
      'While Bubble Sort provides an intuitive introduction to comparison-based sorting and invariants, its O(n²) worst-case time complexity makes it inefficient for large datasets compared to divide-and-conquer algorithms like Merge Sort (O(n log n)) and Quick Sort (O(n log n) average). However, its O(n) best-case performance and minimal code footprint make it an essential foundational benchmark.',
  },

  code: {
    c: C_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    cpp: CPP_SOURCE,
    java: JAVA_SOURCE,
  },
};
