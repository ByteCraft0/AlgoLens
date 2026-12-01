/**
 * @file selectionSortAdapter.js
 * Production-ready Selection Sort Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-written C reference implementation (implementations/c/selection_sort.c).
 * Preserves the original algorithm, variable names (i, j, min_idx, temp), loop structure,
 * and conditional swap (min_idx != i).
 */

import { OperationType } from '../../engine/types.js';
import cSourceRaw from '../../../implementations/c/selection_sort.c?raw';

/**
 * Raw C reference implementation loaded directly from implementations/c/selection_sort.c
 */
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <iostream>
#include <vector>

void selectionSort(std::vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n - 1; i++) {
        // Assume the current position holds the minimum element
        int min_idx = i;

        // Find the actual minimum element in the remaining unsorted array
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[min_idx]) {
                min_idx = j;
            }
        }

        // Swap the found minimum element with the first unsorted element
        if (min_idx != i) {
            int temp = arr[min_idx];
            arr[min_idx] = arr[i];
            arr[i] = temp;
        }
    }
}

int main() {
    std::vector<int> arr = {64, 25, 12, 22, 11};
    selectionSort(arr);

    std::cout << "Sorted array: ";
    for (int val : arr) {
        std::cout << val << " ";
    }
    std::cout << "\\n";
    return 0;
}`;

const JS_SOURCE = `function selectionSort(arr) {
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
        // Assume the current position holds the minimum element
        let min_idx = i;

        // Find the actual minimum element in the remaining unsorted array
        for (let j = i + 1; j < n; j++) {
            if (arr[j] < arr[min_idx]) {
                min_idx = j;
            }
        }

        // Swap the found minimum element with the first unsorted element
        if (min_idx !== i) {
            const temp = arr[min_idx];
            arr[min_idx] = arr[i];
            arr[i] = temp;
        }
    }
    return arr;
}

const arr = [64, 25, 12, 22, 11];
selectionSort(arr);
console.log("Sorted array:", arr.join(" "));`;

const PYTHON_SOURCE = `def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        # Assume the current position holds the minimum element
        min_idx = i

        # Find the actual minimum element in the remaining unsorted array
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j

        # Swap the found minimum element with the first unsorted element
        if min_idx != i:
            temp = arr[min_idx]
            arr[min_idx] = arr[i]
            arr[i] = temp
    return arr

if __name__ == "__main__":
    arr = [64, 25, 12, 22, 11]
    selection_sort(arr)
    print("Sorted array:", " ".join(map(str, arr)))`;

const JAVA_SOURCE = `public class SelectionSort {
    public static void selectionSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            // Assume the current position holds the minimum element
            int min_idx = i;

            // Find the actual minimum element in the remaining unsorted array
            for (int j = i + 1; j < n; j++) {
                if (arr[j] < arr[min_idx]) {
                    min_idx = j;
                }
            }

            // Swap the found minimum element with the first unsorted element
            if (min_idx != i) {
                int temp = arr[min_idx];
                arr[min_idx] = arr[i];
                arr[i] = temp;
            }
        }
    }

    public static void main(String[] args) {
        int[] arr = {64, 25, 12, 22, 11};
        selectionSort(arr);

        System.out.print("Sorted array: ");
        for (int val : arr) {
            System.out.print(val + " ");
        }
        System.out.println();
    }
}`;

export const selectionSortAdapter = {
  id: 'selection-sort',
  name: 'Selection Sort',
  category: 'Sorting',
  subCategory: 'Comparison Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Selection Sort is an in-place comparison sort that divides the input into a sorted prefix and an unsorted suffix. In each pass, it scans the entire unsorted region to select the minimum (or maximum) element and swaps it into its final position at the end of the sorted prefix. AlgoLens integrates the human-written C reference implementation.',

  // Default array matching implementations/c/selection_sort.c verbatim
  defaultInput: [64, 25, 12, 22, 11],

  // Interactive input presets designed for algorithmic demonstration
  presets: [
    { label: 'C Reference (Default)', values: [64, 25, 12, 22, 11] },
    { label: 'Already Sorted', values: [1, 2, 3, 4, 5] },
    { label: 'Reverse Sorted', values: [5, 4, 3, 2, 1] },
    { label: 'Max Swaps (n-1)', values: [2, 3, 4, 5, 1] },
    { label: 'Duplicates', values: [4, 2, 4, 1, 2] },
    { label: 'All Equal', values: [5, 5, 5, 5, 5] },
    { label: 'Mixed Values', values: [64, -12, 25, -34, 0, 22, -5] },
    { label: 'Single Element', values: [5] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validates and sanitizes user input for Selection Sort.
   * Accepts number[], comma-separated string, or configuration object { array, order }.
   * @param {any} input
   * @returns {{ isValid: boolean, error?: string, sanitizedInput?: any }}
   */
  validateInput(input) {
    let numbers = [];
    let order = 'asc';

    if (input && typeof input === 'object' && !Array.isArray(input)) {
      if (Array.isArray(input.array)) {
        numbers = input.array;
      } else if (typeof input.array === 'string') {
        numbers = input.array.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
      }
      if (input.order === 'desc' || input.order === 'asc') {
        order = input.order;
      }
    } else if (Array.isArray(input)) {
      numbers = input;
    } else if (typeof input === 'string') {
      numbers = input.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
    } else {
      return { isValid: false, error: 'Input must be an array of numbers, comma-separated string, or configuration object.' };
    }

    if (!Array.isArray(numbers)) {
      return { isValid: false, error: 'Invalid input format.' };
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

    const sanitizedInput = order === 'desc' ? { array: numbers, order: 'desc' } : numbers;
    return { isValid: true, sanitizedInput };
  },

  /**
   * Generates initial state snapshot.
   * @param {any} input
   */
  generateInitialState(input) {
    if (input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.array)) {
      return [...input.array];
    }
    return Array.isArray(input) ? [...input] : [];
  },

  /**
   * Deterministic Frame Generator.
   * Follows implementations/c/selection_sort.c logic step-by-step.
   *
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

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let completedPasses = 0;
    let candidateUpdates = 0;
    const finalized = [];

    // Helper to push deterministic immutable frame snapshots
    const recordFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      candidateIds = [],
      explanation,
      codeLine = null,
      codeLines = null,
      customMetadata = {},
    }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalized],
        candidateIds: [...candidateIds],
        explanation,
        codeLine,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            passes: completedPasses,
            currentPass: Math.min(completedPasses + 1, Math.max(0, n - 1)),
            candidateUpdates,
            sortedCount: finalized.length,
            unsortedCount: n - finalized.length,
          },
        },
        metadata: {
          order,
          codeLines: codeLines || { c: codeLine, javascript: codeLine, python: codeLine, cpp: codeLine, java: codeLine },
          ...customMetadata,
        },
      });
    };

    // Frame 0: Initialization
    recordFrame({
      opType: OperationType.INIT,
      explanation: n === 0
        ? 'Selection Sort initialized with empty array. Already sorted.'
        : n === 1
        ? 'Selection Sort initialized with single-element array. Already sorted.'
        : `Selection Sort initialized with ${n} elements. Preparing ${order === 'desc' ? 'descending (maximum selection)' : 'ascending (minimum selection)'} sorting.`,
      codeLine: 5,
      codeLines: { c: 5, cpp: 6, javascript: 3, python: 3, java: 5 },
    });

    // Handle edge cases (empty or single element)
    if (n <= 1) {
      if (n === 1) {
        finalized.push(0);
      }
      recordFrame({
        opType: OperationType.COMPLETE,
        explanation: n === 0
          ? 'Selection Sort Complete: Empty array requires 0 comparisons and 0 swaps.'
          : `Selection Sort Complete: Single element ${arr[0]} is naturally in place.`,
        codeLine: 27,
        codeLines: { c: 27, cpp: 24, javascript: 20, python: 17, java: 22 },
      });
      return frames;
    }

    // Outer Loop: for (int i = 0; i < n - 1; i++)
    for (let i = 0; i < n - 1; i++) {
      // Step: Start of Pass / Candidate Initialization
      // Assume the current position i holds the candidate (min or max)
      let min_idx = i;
      reads += 1;

      recordFrame({
        opType: OperationType.READ,
        activeIds: [i],
        candidateIds: [min_idx],
        explanation: `Pass ${i + 1} of ${n - 1}: Target position index ${i}. Initialized candidate ${order === 'desc' ? 'maximum' : 'minimum'} at index ${i} with value ${arr[i]}.`,
        codeLine: 8,
        codeLines: { c: 8, cpp: 8, javascript: 5, python: 5, java: 7 },
        customMetadata: { isCandidateInit: true },
      });

      // Inner Loop: for (int j = i + 1; j < n; j++)
      for (let j = i + 1; j < n; j++) {
        comparisons += 1;
        reads += 2;

        const isCandidateBetter =
          order === 'desc' ? arr[j] > arr[min_idx] : arr[j] < arr[min_idx];

        // Frame: Candidate Comparison
        recordFrame({
          opType: OperationType.COMPARE,
          activeIds: [j],
          comparisonIds: [min_idx, j],
          candidateIds: [min_idx],
          explanation: `Pass ${i + 1}: Comparing unsorted element at index ${j} (${arr[j]}) with current ${order === 'desc' ? 'max' : 'min'} candidate at index ${min_idx} (${arr[min_idx]}). ${
            isCandidateBetter
              ? `${arr[j]} ${order === 'desc' ? '>' : '<'} ${arr[min_idx]}, candidate will be updated.`
              : `${arr[j]} is not ${order === 'desc' ? 'greater' : 'less'} than ${arr[min_idx]}, candidate remains index ${min_idx}.`
          }`,
          codeLine: 13,
          codeLines: { c: 13, cpp: 13, javascript: 9, python: 9, java: 11 },
        });

        if (isCandidateBetter) {
          min_idx = j;
          candidateUpdates += 1;

          // Frame: Candidate Update
          recordFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: [j],
            candidateIds: [min_idx],
            explanation: `Pass ${i + 1}: Updated candidate ${order === 'desc' ? 'maximum' : 'minimum'} to index ${min_idx} (value ${arr[min_idx]}).`,
            codeLine: 15,
            codeLines: { c: 15, cpp: 15, javascript: 10, python: 10, java: 12 },
            customMetadata: { isCandidateUpdate: true },
          });
        }
      }

      // After scanning unsorted region: Conditional Swap
      // if (min_idx != i)
      if (min_idx !== i) {
        swaps += 1;
        reads += 2;
        writes += 2;

        const temp = arr[min_idx];
        arr[min_idx] = arr[i];
        arr[i] = temp;

        // Frame: Swap Execution
        recordFrame({
          opType: OperationType.SWAP,
          activeIds: [i, min_idx],
          modifiedIds: [i, min_idx],
          candidateIds: [i],
          explanation: `Pass ${i + 1}: Found ${order === 'desc' ? 'maximum' : 'minimum'} element ${arr[i]} at index ${min_idx} != target position ${i}. Swapped arr[${min_idx}] and arr[${i}].`,
          codeLine: 22,
          codeLines: { c: 22, cpp: 20, javascript: 15, python: 14, java: 17 },
        });
      } else {
        // Frame: No-Swap Decision (Self-swap avoided)
        recordFrame({
          opType: OperationType.READ,
          activeIds: [i],
          candidateIds: [i],
          explanation: `Pass ${i + 1}: Candidate index ${min_idx} is already at target position ${i}. No swap needed (self-swap avoided).`,
          codeLine: 20,
          codeLines: { c: 20, cpp: 19, javascript: 14, python: 13, java: 16 },
          customMetadata: { swapAvoided: true },
        });
      }

      // Finalize the current target position i
      finalized.push(i);
      completedPasses += 1;

      // Frame: Position Finalized
      recordFrame({
        opType: OperationType.FINALIZE,
        activeIds: [i],
        finalizedIds: [...finalized],
        explanation: `Pass ${i + 1} Complete: Position ${i} (value ${arr[i]}) is now permanently sorted. Prefix [0..${i}] is sorted.`,
        codeLine: 5,
        codeLines: { c: 5, cpp: 6, javascript: 3, python: 3, java: 5 },
      });
    }

    // By mathematical invariant, the remaining last element arr[n - 1] is also sorted
    if (!finalized.includes(n - 1)) {
      finalized.push(n - 1);
    }
    finalized.sort((a, b) => a - b);

    // Final Frame: Complete
    recordFrame({
      opType: OperationType.COMPLETE,
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      candidateIds: [],
      finalizedIds: [...finalized],
      explanation: `Selection Sort Complete: Array fully sorted in ${order === 'desc' ? 'descending' : 'ascending'} order. Total passes: ${completedPasses}, comparisons: ${comparisons}, swaps: ${swaps}.`,
      codeLine: 27,
      codeLines: { c: 27, cpp: 24, javascript: 20, python: 17, java: 22 },
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'Θ(n²)',
      bestNote: 'No early exit: always scans unsorted suffix',
      average: 'Θ(n²)',
      averageNote: 'Independent of key distribution',
      worst: 'Θ(n²)',
      worstNote: 'n(n - 1) / 2 comparisons',
    },
    space: {
      auxiliary: 'O(1)',
      worst: 'O(1)',
      auxiliaryNote: 'Only min_idx and temp variables',
    },
    explanation:
      'Selection Sort consistently executes exactly n(n - 1) / 2 element comparisons regardless of whether the array is already sorted, reverse-sorted, or randomly shuffled. Because it does not adapt to pre-sorted data, best, average, and worst time complexities are all Θ(n²). However, it performs at most n - 1 swaps in the worst case (and 0 on already sorted data), which is an advantage when memory write operations are significantly more expensive than read comparisons. Note that reverse-sorted input does not maximize actual swaps (for example, [5, 4, 3, 2, 1] requires only 2 swaps because elements exchange symmetrically into place), whereas cyclic permutations like [2, 3, 4, 5, 1] achieve the theoretical maximum of n - 1 = 4 swaps.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Selection Sort is an in-place comparison-based sorting algorithm that conceptually divides the input sequence into two portions: a sorted subarray built from left to right, and an unsorted subarray occupying the remainder of the array. In each pass, the algorithm systematically scans the unsorted region to locate the extreme element (minimum for ascending, maximum for descending) and performs at most one swap to append it to the sorted prefix.',

    howItWorks: [
      'Initialize an outer pointer i starting at index 0 and running up to index n - 2.',
      'At the beginning of pass i, assume the element at index i is the extreme candidate: min_idx = i.',
      'Execute an inner loop with pointer j traversing from i + 1 to n - 1 to inspect every unsorted element.',
      'Compare each element arr[j] with arr[min_idx]. If arr[j] is smaller (for ascending), update min_idx = j.',
      'Upon exhausting the unsorted scan, check if min_idx != i. If so, swap arr[i] with arr[min_idx]. If min_idx == i, avoid self-swapping.',
      'Mark index i as permanently finalized. Increment i and repeat until the sorted prefix spans n - 1 elements. The final element is guaranteed in place.',
    ],

    invariant:
      'Sorted Prefix Invariant: At the start of iteration i, subarray arr[0..i-1] contains the i smallest elements of the entire array in sorted order, and no element in the remaining unsorted subarray arr[i..n-1] is smaller than any element in arr[0..i-1].',

    stability: {
      isStable: false,
      explanation:
        'Selection Sort is NOT stable. Long-distance swaps can displace equal elements across one another, altering their original relative order. Merely having duplicate values in a sorted result does not prove stability; stability requires that elements with equal keys maintain their initial sequential order.',
      counterexample:
        'Consider array [2A, 2B, 1]. In pass 0 (i=0), min_idx is initialized to 0 (2A). The scan finds 1 at index 2 (1 < 2A and 1 < 2B). The algorithm swaps arr[0] with arr[2], producing [1, 2B, 2A]. Element 2B now precedes 2A, inverting their original relative order.',
    },

    pseudocode: `SELECTION-SORT(A, n)
  for i = 0 to n - 2 do
    min_idx = i
    for j = i + 1 to n - 1 do
      if A[j] < A[min_idx] then
        min_idx = j
    if min_idx != i then
      swap A[i] with A[min_idx]`,

    dryRunTable: {
      title: 'Dry Run on Default C Reference: [64, 25, 12, 22, 11]',
      headers: ['Pass', 'Target (i)', 'Candidate (min_idx)', 'Comparisons', 'Swap Action', 'Array State After Pass'],
      rows: [
        ['Initial', '—', '—', '0', 'None', '[64, 25, 12, 22, 11]'],
        ['Pass 1', '0 (64)', '4 (11)', '4', 'Swap arr[0] ↔ arr[4]', '[11, 25, 12, 22, 64]'],
        ['Pass 2', '1 (25)', '2 (12)', '3', 'Swap arr[1] ↔ arr[2]', '[11, 12, 25, 22, 64]'],
        ['Pass 3', '2 (25)', '3 (22)', '2', 'Swap arr[2] ↔ arr[3]', '[11, 12, 22, 25, 64]'],
        ['Pass 4', '3 (25)', '3 (25)', '1', 'min_idx == i (No swap)', '[11, 12, 22, 25, 64]'],
      ],
    },

    properties: [
      {
        name: 'In-Place Execution',
        description:
          'Operates directly on the input array requiring only O(1) auxiliary variables (min_idx, temp). AlgoLens visualization historical frame storage is separate from the theoretical auxiliary space of the algorithm.',
      },
      {
        name: 'Deterministic Comparison Count',
        description:
          'For any array of length n >= 1, Selection Sort always performs exactly n(n - 1) / 2 comparisons, regardless of whether the array is already sorted, reverse sorted, or contains identical values. There is no faster "best case" or slower "worst case" in comparison count.',
      },
      {
        name: 'Minimal Memory Writes (Swaps)',
        description:
          'Performs at most n - 1 swaps across the entire sorting process (and 0 on already sorted data). Reverse-sorted inputs do not maximize swaps (e.g. [5, 4, 3, 2, 1] takes only 2 swaps); cyclic permutations like [2, 3, 4, 5, 1] reach the maximum n - 1 = 4 swaps. In memory architectures where write cycles are costly (e.g. Flash/EEPROM), Selection Sort minimizes memory degradation compared to Bubble Sort (O(n²) swaps).',
      },
      {
        name: 'Non-Adaptive Nature',
        description:
          'Unlike Bubble Sort or Insertion Sort, standard Selection Sort has no early termination mechanism. Even on an already sorted input [1, 2, 3, 4, 5], it performs all 10 comparisons.',
      },
    ],

    advantages: [
      'Minimal memory write operations: At most n - 1 swaps over the entire execution.',
      'O(1) auxiliary space: Strict in-place execution requiring no dynamic allocations.',
      'Simple, intuitive, and deterministic behavior with consistent operation counts.',
      'Effective on small datasets or systems with severe write-cycle constraints.',
    ],

    limitations: [
      'Quadratic time complexity: Θ(n²) in all cases (best, average, worst).',
      'Unstable: Long-distance swaps invert the relative order of duplicate elements.',
      'Non-adaptive: Does not take advantage of pre-sorted or partially sorted inputs.',
      'Significantly slower than O(n log n) divide-and-conquer sorts for large n.',
    ],

    useCases: [
      'Educational introduction to comparison invariants and selection-based paradigms.',
      'Embedded systems with write-sensitive memory (EEPROM, flash storage) where writes wear down hardware.',
      'Small datasets (n < 20) where code simplicity outweighs asymptotic overhead.',
    ],

    comparisonWithOthers:
      'While Bubble Sort repeatedly exchanges adjacent out-of-order pairs and can adapt to sorted inputs with early termination (O(n) best-case), it may trigger up to O(n²) writes. Selection Sort does not adapt (always Θ(n²) comparisons), but guarantees O(n) total writes (at most n - 1 swaps). Both are outperformed on large inputs by O(n log n) algorithms like Merge Sort and Quick Sort.',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
