/**
 * @file insertionSortAdapter.js
 * Production-ready Insertion Sort Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-authored C reference implementation (implementations/c/insertion_sort.c).
 * Preserves the original algorithm, variable names (i, key, j), loop structure,
 * strict comparison (arr[j] > key), rightward shifting (arr[j + 1] = arr[j]),
 * and final key insertion write on every outer-loop pass (arr[j + 1] = key).
 */

import { OperationType } from '../../engine/types.js';
import cSourceRaw from '../../../implementations/c/insertion_sort.c?raw';

/**
 * Raw C reference implementation loaded directly from implementations/c/insertion_sort.c
 */
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <iostream>
#include <vector>

void insertionSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = 1; i < n; i++) {
        int key = arr[i];
        int j = i - 1;

        // Shift elements of arr[0..i-1] that are greater than key
        // one position ahead of their current position
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

int main() {
    std::vector<int> arr = {12, 11, 13, 5, 6};
    insertionSort(arr);

    std::cout << "Sorted array: ";
    for (int val : arr) {
        std::cout << val << " ";
    }
    std::cout << "\\n";
    return 0;
}`;

const JS_SOURCE = `function insertionSort(arr) {
    const n = arr.length;
    for (let i = 1; i < n; i++) {
        const key = arr[i];
        let j = i - 1;

        // Shift elements of arr[0..i-1] that are greater than key
        // one position ahead of their current position
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
    return arr;
}

const arr = [12, 11, 13, 5, 6];
insertionSort(arr);
console.log("Sorted array:", arr.join(" "));`;

const PYTHON_SOURCE = `def insertion_sort(arr):
    n = len(arr)
    for i in range(1, n):
        key = arr[i]
        j = i - 1

        # Shift elements of arr[0..i-1] that are greater than key
        # one position ahead of their current position
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
    return arr

if __name__ == "__main__":
    arr = [12, 11, 13, 5, 6]
    insertion_sort(arr)
    print("Sorted array:", " ".join(map(str, arr)))`;

const JAVA_SOURCE = `public class InsertionSort {
    public static void insertionSort(int[] arr) {
        int n = arr.length;
        for (int i = 1; i < n; i++) {
            int key = arr[i];
            int j = i - 1;

            // Shift elements of arr[0..i-1] that are greater than key
            // one position ahead of their current position
            while (j >= 0 && arr[j] > key) {
                arr[j + 1] = arr[j];
                j--;
            }
            arr[j + 1] = key;
        }
    }

    public static void main(String[] args) {
        int[] arr = {12, 11, 13, 5, 6};
        insertionSort(arr);

        System.out.print("Sorted array: ");
        for (int val : arr) {
            System.out.print(val + " ");
        }
        System.out.println();
    }
}`;

/**
 * Computes duplicate identity labels (e.g., 'A', 'B') for values occurring more than once.
 * Returns null if all elements are distinct.
 * @param {number[]} values
 * @returns {string[]|null}
 */
function buildDuplicateTags(values) {
  const counts = new Map();
  for (const v of values) {
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  const hasDuplicates = Array.from(counts.values()).some((c) => c > 1);
  if (!hasDuplicates) return null;

  const seen = new Map();
  return values.map((v) => {
    if (counts.get(v) <= 1) return '';
    const idx = seen.get(v) || 0;
    seen.set(v, idx + 1);
    return String.fromCharCode(65 + (idx % 26));
  });
}

/**
 * Identity-aware Insertion Sort helper for rigorous stability verification.
 * Preserves the exact key extraction, strict comparison (> for asc, < for desc),
 * rightward shifting, and key insertion semantics over tagged records { value, id }.
 *
 * @template T
 * @param {Array<{ value: number, id: T }>} items
 * @param {'asc'|'desc'} [order='asc']
 * @returns {Array<{ value: number, id: T }>}
 */
export function sortWithIdentityTags(items, order = 'asc') {
  const arr = items.map((item) => ({ ...item }));
  const n = arr.length;
  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;
    while (j >= 0 && (order === 'desc' ? arr[j].value < key.value : arr[j].value > key.value)) {
      arr[j + 1] = arr[j];
      j -= 1;
    }
    arr[j + 1] = key;
  }
  return arr;
}

export const insertionSortAdapter = {
  id: 'insertion-sort',
  name: 'Insertion Sort',
  category: 'Sorting',
  subCategory: 'Comparison Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Insertion Sort is a stable, adaptive, in-place comparison sort that builds a sorted prefix from left to right. On each pass, it extracts the next element as a temporary key, shifts larger sorted elements one position rightward without swapping, and inserts the key into the resulting logical hole. AlgoLens integrates the human-authored C reference implementation verbatim.',

  // Default array matching implementations/c/insertion_sort.c verbatim
  defaultInput: [12, 11, 13, 5, 6],

  // Interactive input presets designed for algorithmic and stability demonstration
  presets: [
    { label: 'C Reference (Default)', values: [12, 11, 13, 5, 6] },
    { label: 'Already Sorted (Best Case)', values: [1, 2, 3, 4, 5] },
    { label: 'Reverse Sorted (Worst Case)', values: [5, 4, 3, 2, 1] },
    { label: 'Nearly Sorted', values: [1, 2, 4, 3, 5, 6] },
    { label: 'Duplicates (Stability)', values: [4, 2, 4, 1, 2] },
    { label: 'All Equal', values: [5, 5, 5, 5, 5] },
    { label: 'Mixed Values', values: [12, -11, 13, 0, -5, 6, -2] },
    { label: 'Single Element', values: [5] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validates and sanitizes user input for Insertion Sort.
   * Accepts number[], comma-separated string, or configuration object { array, order }.
   * @param {any} input
   * @returns {{ isValid: boolean, error?: string, sanitizedInput?: any }}
   */
  validateInput(input) {
    let numbers = [];
    let order = 'asc';

    if (input && typeof input === 'object' && !Array.isArray(input)) {
      if (Array.isArray(input.array)) {
        numbers = input.array.map(Number);
      } else if (typeof input.array === 'string') {
        numbers = input.array.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
      }
      if (input.order === 'desc' || input.order === 'asc') {
        order = input.order;
      }
    } else if (Array.isArray(input)) {
      numbers = input.map(Number);
    } else if (typeof input === 'string') {
      numbers = input.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
    } else {
      return {
        isValid: false,
        error: 'Input must be an array of numbers, comma-separated string, or configuration object.',
      };
    }

    if (!Array.isArray(numbers)) {
      return { isValid: false, error: 'Invalid input format.' };
    }

    if (numbers.length > 50) {
      return { isValid: false, error: 'Input size is capped at 50 elements for optimal visualization.' };
    }

    for (let i = 0; i < numbers.length; i++) {
      if (!Number.isFinite(numbers[i])) {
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
   * @returns {number[]}
   */
  generateInitialState(input) {
    if (input && typeof input === 'object' && !Array.isArray(input) && Array.isArray(input.array)) {
      return [...input.array];
    }
    return Array.isArray(input) ? [...input] : [];
  },

  /**
   * Deterministic Frame Generator.
   * Follows implementations/c/insertion_sort.c logic step-by-step.
   *
   * Read-counting convention (matching existing AlgoLens adapters):
   * - Key extraction `int key = arr[i]`: +1 array read, 0 array writes (`key` is a local register).
   * - Element comparison `arr[j] > key` (when `j >= 0`): +1 array read (`arr[j]`), +1 comparison.
   *   Index bound checks (`j >= 0`) are never counted as element comparisons.
   * - Rightward shift `arr[j + 1] = arr[j]`: +1 array read (`arr[j]`), +1 array write (`arr[j + 1]`), +1 shift.
   * - Key insertion `arr[j + 1] = key`: 0 array reads, +1 array write (`arr[j + 1]`), +1 keyInsertion.
   * - Swaps always remain 0.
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

    // Identity tracking for rigorous stability verification
    const origins = arr.map((_, idx) => idx);
    const initialTags = buildDuplicateTags(arr);
    const tags = initialTags ? [...initialTags] : null;

    let comparisons = 0;
    const swaps = 0; // Insertion Sort never swaps
    let shifts = 0;
    let reads = 0;
    let writes = 0;
    let completedPasses = 0;
    let keyInsertions = 0;
    let finalized = n >= 1 ? [0] : [];

    const totalPossiblePasses = Math.max(0, n - 1);

    const recordFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = finalized,
      explanation,
      codeLine = null,
      codeLines = null,
      insertion = {},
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
        codeLine,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            passes: completedPasses,
            currentPass: Math.min(completedPasses + 1, totalPossiblePasses),
            shifts,
            keyInsertions,
            sortedCount: finalizedIds.length,
            unsortedCount: n - finalizedIds.length,
          },
        },
        metadata: {
          order,
          originIndices: [...origins],
          ...(tags ? { elementTags: [...tags] } : {}),
          codeLines: codeLines || {
            c: codeLine,
            cpp: codeLine,
            javascript: codeLine,
            python: codeLine,
            java: codeLine,
          },
          insertion: {
            keyValue: null,
            keyTag: '',
            keyOriginIndex: null,
            compareIndex: null,
            insertionIndex: null,
            holeIndex: null,
            sortedPrefixEnd: n >= 1 ? Math.max(0, finalizedIds.length - 1) : -1,
            shiftedFromIndex: null,
            shiftedToIndex: null,
            insertedIndex: null,
            phase: 'init',
            ...insertion,
          },
        },
      });
    };

    // Frame 0: Initialization
    recordFrame({
      opType: OperationType.INIT,
      activeIds: n >= 1 ? [0] : [],
      finalizedIds: finalized,
      explanation:
        n === 0
          ? 'Insertion Sort initialized with empty array. Already sorted with 0 operations.'
          : n === 1
          ? `Insertion Sort initialized with single element [${arr[0]}]. Naturally sorted.`
          : `Insertion Sort initialized with ${n} elements (${
              order === 'desc' ? 'descending' : 'ascending'
            }). Initial sorted prefix is [0..0] (${arr[0]}).`,
      codeLine: 4,
      codeLines: { c: 4, cpp: 6, javascript: 3, python: 3, java: 4 },
      insertion: {
        sortedPrefixEnd: n >= 1 ? 0 : -1,
        phase: 'init',
      },
    });

    // Edge cases: empty or single-element array
    if (n <= 1) {
      recordFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: finalized,
        explanation:
          n === 0
            ? 'Insertion Sort Complete: Empty array requires 0 comparisons, 0 shifts, and 0 writes.'
            : `Insertion Sort Complete: Single element ${arr[0]} is already sorted with 0 comparisons and 0 shifts.`,
        codeLine: 16,
        codeLines: { c: 16, cpp: 18, javascript: 15, python: 13, java: 16 },
        insertion: {
          sortedPrefixEnd: n === 1 ? 0 : -1,
          phase: 'complete',
        },
      });
      return frames;
    }

    const opSign = order === 'desc' ? '<' : '>';

    // Outer loop: for (int i = 1; i < n; i++)
    for (let i = 1; i < n; i++) {
      const key = arr[i];
      const keyOriginTag = origins[i];
      const keyLabelTag = tags ? tags[i] : '';
      let j = i - 1;
      reads += 1; // Read arr[i] into local key

      // 1. Key Extraction Frame
      recordFrame({
        opType: OperationType.READ,
        activeIds: [i],
        finalizedIds: finalized,
        explanation: `Pass ${i} of ${totalPossiblePasses}: Extracted key = arr[${i}] (${key}${keyLabelTag}) into temporary storage. Sorted prefix is [0..${
          i - 1
        }]; logical hole opened at index ${i}.`,
        codeLine: 5,
        codeLines: { c: 5, cpp: 7, javascript: 4, python: 4, java: 5 },
        insertion: {
          keyValue: key,
          keyTag: keyLabelTag,
          keyOriginIndex: i,
          compareIndex: null,
          insertionIndex: i,
          holeIndex: i,
          sortedPrefixEnd: i - 1,
          phase: 'extract',
        },
      });

      let shiftsInPass = 0;

      // Inner loop: while (j >= 0 && arr[j] > key)
      while (j >= 0) {
        comparisons += 1;
        reads += 1; // Read arr[j] for comparison against local key
        const shouldShift = order === 'desc' ? arr[j] < key : arr[j] > key;
        const holePos = j + 1;

        // 2. Element Comparison Frame
        recordFrame({
          opType: OperationType.COMPARE,
          activeIds: [],
          comparisonIds: [j],
          finalizedIds: finalized,
          explanation: shouldShift
            ? `Pass ${i}: Comparing arr[${j}] (${arr[j]}${tags ? tags[j] : ''}) with key (${key}${keyLabelTag}). Since ${arr[j]} ${opSign} ${key} is true, shift arr[${j}] right to index ${holePos}.`
            : `Pass ${i}: Comparing arr[${j}] (${arr[j]}${tags ? tags[j] : ''}) with key (${key}${keyLabelTag}). Since ${arr[j]} ${opSign} ${key} is false, stop shifting; insertion position is index ${holePos}.`,
          codeLine: 10,
          codeLines: { c: 10, cpp: 12, javascript: 9, python: 9, java: 10 },
          insertion: {
            keyValue: key,
            keyTag: keyLabelTag,
            keyOriginIndex: i,
            compareIndex: j,
            insertionIndex: holePos,
            holeIndex: holePos,
            sortedPrefixEnd: i - 1,
            phase: 'compare',
          },
        });

        if (!shouldShift) {
          break;
        }

        // 3. Rightward Element Shift: arr[j + 1] = arr[j]; j--;
        arr[j + 1] = arr[j];
        origins[j + 1] = origins[j];
        if (tags) {
          tags[j + 1] = tags[j];
        }

        const shiftedFrom = j;
        const shiftedTo = j + 1;
        shifts += 1;
        shiftsInPass += 1;
        reads += 1; // Read arr[j]
        writes += 1; // Write arr[j + 1]
        j -= 1;

        recordFrame({
          opType: OperationType.SHIFT,
          activeIds: [],
          modifiedIds: [shiftedTo],
          finalizedIds: finalized,
          explanation: `Pass ${i}: Shifted arr[${shiftedFrom}] (${arr[shiftedTo]}${
            tags ? tags[shiftedTo] : ''
          }) rightward into arr[${shiftedTo}]. Logical hole moved to index ${shiftedFrom}.`,
          codeLine: 11,
          codeLines: { c: 11, cpp: 13, javascript: 10, python: 10, java: 11 },
          insertion: {
            keyValue: key,
            keyTag: keyLabelTag,
            keyOriginIndex: i,
            compareIndex: null,
            insertionIndex: shiftedFrom,
            holeIndex: shiftedFrom,
            sortedPrefixEnd: i - 1,
            shiftedFromIndex: shiftedFrom,
            shiftedToIndex: shiftedTo,
            phase: 'shift',
          },
        });
      }

      // 4. Key Insertion: arr[j + 1] = key;
      const insertPos = j + 1;
      arr[insertPos] = key;
      origins[insertPos] = keyOriginTag;
      if (tags) {
        tags[insertPos] = keyLabelTag;
      }
      writes += 1;
      keyInsertions += 1;

      recordFrame({
        opType: OperationType.INSERT,
        activeIds: [insertPos],
        modifiedIds: [insertPos],
        finalizedIds: finalized,
        explanation:
          shiftsInPass === 0
            ? `Pass ${i}: Key (${key}${keyLabelTag}) remains at index ${insertPos} (arr[${insertPos}] = key write completed with 0 shifts).`
            : `Pass ${i}: Inserted key (${key}${keyLabelTag}) into logical insertion position arr[${insertPos}].`,
        codeLine: 14,
        codeLines: { c: 14, cpp: 16, javascript: 13, python: 12, java: 14 },
        insertion: {
          keyValue: key,
          keyTag: keyLabelTag,
          keyOriginIndex: i,
          compareIndex: null,
          insertionIndex: insertPos,
          holeIndex: null,
          sortedPrefixEnd: i - 1,
          insertedIndex: insertPos,
          phase: 'insert',
        },
      });

      // 5. Sorted-Prefix Expansion & Pass Completion
      completedPasses += 1;
      finalized = Array.from({ length: i + 1 }, (_, idx) => idx);

      recordFrame({
        opType: OperationType.FINALIZE,
        activeIds: [insertPos],
        finalizedIds: finalized,
        explanation: `Pass ${i} of ${totalPossiblePasses} Complete: Sorted prefix expanded to [0..${i}] (${arr
          .slice(0, i + 1)
          .join(', ')}).`,
        codeLine: 4,
        codeLines: { c: 4, cpp: 6, javascript: 3, python: 3, java: 4 },
        insertion: {
          keyValue: null,
          keyTag: '',
          keyOriginIndex: null,
          compareIndex: null,
          insertionIndex: null,
          holeIndex: null,
          sortedPrefixEnd: i,
          phase: 'pass-complete',
        },
      });
    }

    // 6. Algorithm Completion
    finalized = Array.from({ length: n }, (_, idx) => idx);
    recordFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: finalized,
      explanation: `Insertion Sort Complete: Array sorted in ${
        order === 'desc' ? 'descending' : 'ascending'
      } order. Passes: ${completedPasses}, Comparisons: ${comparisons}, Shifts: ${shifts}, Writes: ${writes}, Swaps: 0.`,
      codeLine: 16,
      codeLines: { c: 16, cpp: 18, javascript: 15, python: 13, java: 16 },
      insertion: {
        sortedPrefixEnd: n - 1,
        phase: 'complete',
      },
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n)',
      bestNote: 'Already sorted: n - 1 comparisons, 0 shifts',
      average: 'Θ(n²)',
      averageNote: 'Roughly n² / 4 comparisons and shifts',
      worst: 'O(n²)',
      worstNote: 'Reverse sorted: n(n - 1) / 2 comparisons & shifts',
    },
    space: {
      auxiliary: 'O(1)',
      worst: 'O(1)',
      auxiliaryNote: 'Only key, i, and j scalar variables (history frames are visualizer-only)',
    },
    explanation:
      'Insertion Sort is adaptive: when the input is already sorted, each pass performs exactly 1 comparison and 0 shifts, achieving O(n) time (n - 1 comparisons). On random or reverse-sorted inputs, shifting larger elements yields Θ(n²) average and O(n²) worst-case time, with exact shift count equal to the original array inversion count I(A). Algorithm auxiliary space is strictly O(1) for the key, i, and j scalar variables; AlgoLens execution history frames consume separate visualization memory outside the algorithm itself.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Insertion Sort is a stable, adaptive, in-place comparison sorting algorithm that builds the final sorted sequence one element at a time. At each iteration i, it removes arr[i] into a temporary key variable, shifts sorted elements greater than key one position to the right, and inserts key into the opened logical hole.',

    howItWorks: [
      'Begin with index 0 as a trivially sorted 1-element prefix arr[0..0], and iterate i from 1 to n - 1.',
      'Extract key = arr[i] into temporary storage and initialize j = i - 1, opening a logical hole at index i.',
      'While j >= 0 and arr[j] > key (or arr[j] < key for descending), shift arr[j] rightward to arr[j + 1] and decrement j, moving the logical hole leftward.',
      'Notice that shifting is a single-element assignment (arr[j + 1] = arr[j]), NOT a swap—swaps always remain 0.',
      'When j < 0 or arr[j] no longer violates order, insert key into arr[j + 1] (performed on every pass, even when 0 shifts occurred).',
      'Expand the sorted prefix boundary to arr[0..i] and repeat until all n - 1 passes complete.',
    ],

    invariant:
      'Sorted Prefix Loop Invariant: At the start of each iteration i of the outer loop, the subarray arr[0..i-1] consists of the elements originally in arr[0..i-1], but in sorted order. After extracting key = arr[i], shifting elements > key rightward, and writing arr[j + 1] = key, the invariant is preserved for arr[0..i].',

    stability: {
      isStable: true,
      explanation:
        'Insertion Sort is STABLE. Because the inner loop uses strict inequality (arr[j] > key for ascending, arr[j] < key for descending), equal elements stop shifting immediately rather than moving past an identical key already in the sorted prefix. Preserving original identities through shifts and insertion ensures equal keys maintain their initial relative order—merely seeing matching numeric values in sorted order is not sufficient proof without identity tracking.',
      counterexample:
        'Identity-tracked trace on [4A, 2A, 4B, 1, 2B]: Pass 1 inserts 2A before 4A → [2A, 4A, 4B, 1, 2B]. Pass 2 compares 4A > 4B (false, stops!) → [2A, 4A, 4B, 1, 2B]. Pass 3 inserts 1 at front → [1, 2A, 4A, 4B, 2B]. Pass 4 shifts 4B, 4A, stops at 2A > 2B (false!) → [1, 2A, 2B, 4A, 4B]. Both (2A before 2B) and (4A before 4B) are strictly preserved.',
    },

    pseudocode: `INSERTION-SORT(A, n)
  for i = 1 to n - 1 do
    key = A[i]
    j = i - 1
    while j >= 0 and A[j] > key do
      A[j + 1] = A[j]
      j = j - 1
    A[j + 1] = key`,

    dryRunTable: {
      title: 'Dry Run on Default C Reference: [12, 11, 13, 5, 6]',
      headers: ['Pass', 'Key (i)', 'Comparisons', 'Shifts', 'Array Writes', 'Insert Pos', 'Array State After Pass'],
      rows: [
        ['Initial', '—', '0', '0', '0', '—', '[12, 11, 13, 5, 6]'],
        ['Pass 1', '11 (i=1)', '1', '1', '2', '0', '[11, 12, 13, 5, 6]'],
        ['Pass 2', '13 (i=2)', '1', '0', '1', '2', '[11, 12, 13, 5, 6]'],
        ['Pass 3', '5 (i=3)', '3', '3', '4', '0', '[5, 11, 12, 13, 6]'],
        ['Pass 4', '6 (i=4)', '4', '3', '4', '1', '[5, 6, 11, 12, 13]'],
      ],
    },

    properties: [
      {
        name: 'Adaptive Execution & Inversion Bound',
        description:
          'For ascending sort, total element shifts equal the exact inversion count I(A) of the input array. Nearly-sorted arrays (few inversions) run in O(n + I(A)) ≈ O(n) time.',
      },
      {
        name: 'Zero Swaps (Shift + Key Write)',
        description:
          'Rather than exchanging adjacent pairs with 3-assignment swaps, Insertion Sort shifts elements rightward (1 write per shift) and writes key once per pass, giving total array writes = shifts + passes (for n ≥ 1).',
      },
      {
        name: 'In-Place & O(1) Auxiliary Space',
        description:
          'The algorithm itself allocates only O(1) scalar variables (i, j, key). Note that AlgoLens execution history frames store snapshots for backward playback and scrubbing, which is separate from the algorithm’s O(1) auxiliary space.',
      },
      {
        name: 'Exact Best & Worst Case Formulas (n ≥ 1)',
        description:
          'Passes = n - 1. Best case (sorted): n - 1 comparisons, 0 shifts, n - 1 writes. Worst case (reverse sorted): n(n - 1)/2 comparisons, n(n - 1)/2 shifts, n(n - 1)/2 + (n - 1) writes.',
      },
    ],

    advantages: [
      'Adaptive O(n) best-case performance on sorted or nearly-sorted inputs.',
      'Stable sorting preserving relative order of duplicate keys via strict comparison.',
      'In-place O(1) auxiliary memory and online capability (sorts elements as they arrive).',
      'Fewer writes than Bubble Sort because shifts avoid full 3-step element swaps (often fastest in practice for tiny subarrays, e.g., Timsort/Introsort base cases).',
    ],

    limitations: [
      'Quadratic O(n²) worst-case and Θ(n²) average-case time for large unsorted arrays.',
      'Shifting elements in contiguous arrays costs O(n) data movement per insertion.',
      'Outperformed on large general inputs by O(n log n) algorithms such as Merge Sort and Quick Sort.',
    ],

    useCases: [
      'Small arrays (typically n ≤ 16–32) and base-case subarrays inside hybrid sorts like Timsort and Introsort.',
      'Nearly-sorted streams where each new item is close to its final position (bounded inversions).',
      'Online sorting scenarios where elements arrive sequentially and the prefix must remain sorted.',
    ],

    comparisonWithOthers:
      'Compared to Bubble Sort and Selection Sort, Insertion Sort is generally the strongest elementary O(n²) sort in practice: unlike Selection Sort (always Θ(n²) comparisons and unstable), Insertion Sort is both stable and adaptive (O(n) best case). Unlike Bubble Sort (which performs full swaps and ~2x more writes per inversion), Insertion Sort shifts elements with 1 write each and places the key once per pass. For large datasets, all three are superseded by O(n log n) algorithms like Merge Sort and Quick Sort.',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
