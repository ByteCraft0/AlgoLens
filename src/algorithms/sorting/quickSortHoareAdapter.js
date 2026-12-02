/**
 * @file quickSortHoareAdapter.js
 * Production-ready Quick Sort (Hoare Partition) Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-led C reference implementation (implementations/c/quick_sort_hoare.c).
 * Preserves first-element pivot capture, i = low - 1, j = high + 1, bidirectional
 * do-while scans with strict comparisons (< and > for ascending; > and < for descending),
 * pointer-crossing return j when i >= j, swap only when i < j (0 self-swaps),
 * non-finalized partition boundary j, and recursive ranges [low..j] and [j + 1..high].
 */

import { OperationType } from '../../engine/types.js';
import {
  cloneCallStack,
  cloneRecursionTree,
  clonePartitionState,
} from '../../engine/recursionUtils.js';
import cSourceRaw from '../../../implementations/c/quick_sort_hoare.c?raw';

/**
 * Raw C reference implementation loaded verbatim from implementations/c/quick_sort_hoare.c
 */
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <iostream>
#include <vector>

void swap(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

int partition(std::vector<int>& arr, int low, int high) {
    int pivot = arr[low]; // Canonical ascending (< / >); descending uses (> / <)
    int i = low - 1;
    int j = high + 1;

    while (true) {
        do {
            i++;
        } while (arr[i] < pivot);

        do {
            j--;
        } while (arr[j] > pivot);

        if (i >= j) {
            return j;
        }

        swap(arr[i], arr[j]);
    }
}

void quickSort(std::vector<int>& arr, int low, int high) {
    if (low < high) {
        int pi = partition(arr, low, high);

        quickSort(arr, low, pi);
        quickSort(arr, pi + 1, high);
    }
}

int main() {
    std::vector<int> arr = {38, 27, 43, 3, 9, 82, 10};
    quickSort(arr, 0, static_cast<int>(arr.size()) - 1);
    return 0;
}`;

const JS_SOURCE = `function swap(arr, i, j) {
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
}

function partition(arr, low, high) {
    const pivot = arr[low]; // Canonical ascending (< / >); descending uses (> / <)
    let i = low - 1;
    let j = high + 1;

    while (true) {
        do {
            i++;
        } while (arr[i] < pivot);

        do {
            j--;
        } while (arr[j] > pivot);

        if (i >= j) {
            return j;
        }

        swap(arr, i, j);
    }
}

function quickSort(arr, low, high) {
    if (low < high) {
        const pi = partition(arr, low, high);

        quickSort(arr, low, pi);
        quickSort(arr, pi + 1, high);
    }
}

const arr = [38, 27, 43, 3, 9, 82, 10];
quickSort(arr, 0, arr.length - 1);`;

const PYTHON_SOURCE = `def partition(arr, low, high):
    pivot = arr[low]  # Canonical ascending (< / >); descending uses (> / <)
    i = low - 1
    j = high + 1

    while True:
        i += 1
        while arr[i] < pivot:
            i += 1

        j -= 1
        while arr[j] > pivot:
            j -= 1

        if i >= j:
            return j

        arr[i], arr[j] = arr[j], arr[i]

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)

        quick_sort(arr, low, pi)
        quick_sort(arr, pi + 1, high)

if __name__ == "__main__":
    arr = [38, 27, 43, 3, 9, 82, 10]
    quick_sort(arr, 0, len(arr) - 1)`;

const JAVA_SOURCE = `public class QuickSortHoare {
    public static void swap(int[] arr, int i, int j) {
        int temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
    }

    public static int partition(int[] arr, int low, int high) {
        int pivot = arr[low]; // Canonical ascending (< / >); descending uses (> / <)
        int i = low - 1;
        int j = high + 1;

        while (true) {
            do {
                i++;
            } while (arr[i] < pivot);

            do {
                j--;
            } while (arr[j] > pivot);

            if (i >= j) {
                return j;
            }

            swap(arr, i, j);
        }
    }

    public static void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int pi = partition(arr, low, high);

            quickSort(arr, low, pi);
            quickSort(arr, pi + 1, high);
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        quickSort(arr, 0, arr.length - 1);
    }
}`;

const CODE_LINES = {
  init: { c: 46, cpp: 42, javascript: 38, python: 28, java: 40 },
  quickSortEntry: { c: 37, cpp: 33, javascript: 30, python: 21, java: 31 },
  partitionEntry: { c: 14, cpp: 10, javascript: 7, python: 1, java: 8 },
  pivotCapture: { c: 15, cpp: 11, javascript: 8, python: 2, java: 9 },
  initPointers: { c: 16, cpp: 12, javascript: 9, python: 3, java: 10 },
  advanceI: { c: 21, cpp: 17, javascript: 14, python: 7, java: 15 },
  leftCompare: { c: 22, cpp: 18, javascript: 15, python: 8, java: 16 },
  advanceJ: { c: 25, cpp: 21, javascript: 18, python: 11, java: 19 },
  rightCompare: { c: 26, cpp: 22, javascript: 19, python: 12, java: 20 },
  crossingCheck: { c: 28, cpp: 24, javascript: 21, python: 15, java: 22 },
  boundaryReturn: { c: 29, cpp: 25, javascript: 22, python: 16, java: 23 },
  swapPrep: { c: 32, cpp: 28, javascript: 25, python: 18, java: 26 },
  swapExec: { c: 9, cpp: 5, javascript: 2, python: 18, java: 3 },
  callLeft: { c: 40, cpp: 36, javascript: 33, python: 24, java: 34 },
  callRight: { c: 41, cpp: 37, javascript: 34, python: 25, java: 35 },
  baseCaseReturn: { c: 43, cpp: 39, javascript: 36, python: 21, java: 37 },
  quickSortReturn: { c: 43, cpp: 39, javascript: 36, python: 25, java: 37 },
  complete: { c: 63, cpp: 44, javascript: 39, python: 29, java: 42 },
};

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
 * Helper to create inclusive index list [left..right].
 * @param {number} left
 * @param {number} right
 * @returns {number[]}
 */
function rangeIndices(left, right) {
  if (right < left) return [];
  const res = [];
  for (let idx = left; idx <= right; idx++) {
    res.push(idx);
  }
  return res;
}

/**
 * Identity-aware Quick Sort (Hoare partition) helper for rigorous correctness and instability checks.
 * Preserves first-element pivot capture, strict < / > scans, return j when i >= j,
 * swap only when i < j, and recursive calls on [low..j] and [j + 1..high].
 *
 * @template T
 * @param {Array<{ value: number, id: T }>} items
 * @param {'asc'|'desc'} [order='asc']
 * @returns {Array<{ value: number, id: T }>}
 */
export function sortWithIdentityTags(items, order = 'asc') {
  const arr = items.map((item) => ({ ...item }));
  if (arr.length <= 1) return arr;

  function swapItems(a, b) {
    const temp = arr[a];
    arr[a] = arr[b];
    arr[b] = temp;
  }

  function partitionSlice(low, high) {
    const pivot = arr[low].value;
    let i = low - 1;
    let j = high + 1;

    for (;;) {
      do {
        i += 1;
      } while (order === 'desc' ? arr[i].value > pivot : arr[i].value < pivot);

      do {
        j -= 1;
      } while (order === 'desc' ? arr[j].value < pivot : arr[j].value > pivot);

      if (i >= j) {
        return j;
      }

      swapItems(i, j);
    }
  }

  function quickSortSlice(low, high) {
    if (low < high) {
      const pi = partitionSlice(low, high);
      quickSortSlice(low, pi);
      quickSortSlice(pi + 1, high);
    }
  }

  quickSortSlice(0, arr.length - 1);
  return arr;
}

export const quickSortHoareAdapter = {
  id: 'quick-sort-hoare',
  name: 'Quick Sort (Hoare Partition)',
  category: 'Sorting',
  subCategory: 'Divide & Conquer Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Quick Sort (Hoare Partition) is the original in-place divide-and-conquer partitioning scheme invented by C. A. R. Hoare. It captures the first element arr[low] as the stored pivot value, advances bidirectional pointers i (left-to-right) and j (right-to-left) using strict comparisons (< and > ascending; > and < descending), swaps inversions only while i < j (zero self-swaps), returns boundary j when pointers cross (i >= j), and recurses on [low..j] and [j + 1..high].',

  // Default array matching implementations/c/quick_sort_hoare.c verbatim
  defaultInput: [38, 27, 43, 3, 9, 82, 10],

  presets: [
    { label: 'C Reference (Default)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'All Equal (Balanced Hoare)', values: [5, 5, 5, 5, 5] },
    { label: 'Instability ([2, 2, 1])', values: [2, 2, 1] },
    { label: 'Already Sorted (Worst)', values: [3, 9, 10, 27, 38, 43, 82] },
    { label: 'Reverse Sorted (Worst)', values: [82, 43, 38, 27, 10, 9, 3] },
    { label: 'Mixed Values', values: [38, -27, 0, 43, -3, 9, -10] },
    { label: 'Two Elements', values: [27, 10] },
    { label: 'Single Element', values: [38] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validates and sanitizes user input for Quick Sort (Hoare Partition).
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
   * Follows implementations/c/quick_sort_hoare.c step-by-step and emits immutable
   * recursive call stack, dynamic recursion tree, Hoare partition state, and metric snapshots.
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

    // Identity tracking independently of numeric values
    const origins = arr.map((_, idx) => idx);
    const initialTags = buildDuplicateTags(arr);
    const tags = initialTags ? [...initialTags] : null;
    const formatElem = (idx) => `${arr[idx]}${tags && tags[idx] ? tags[idx] : ''}`;

    // Progressive recursion tree state (nodes appear as recursive splits are discovered)
    let treeRootId = null;
    const treeNodes = [];
    const nodeById = new Map();
    let nextTreeId = 0;

    const createTreeNode = ({ left, right, parentId, branch, depth }) => {
      const id = `qs-${nextTreeId++}`;
      const isEmpty = left > right;
      const isSingleton = left === right;
      const isBase = isEmpty || isSingleton;
      const node = {
        id,
        parentId,
        childIds: [],
        branch,
        functionName: 'quickSort',
        left,
        mid: null,
        right,
        depth,
        status: 'pending',
        isBaseCase: isBase,
        isEmptyRange: isEmpty,
        pivotValue: null,
        pivotTag: '',
        partitionIndex: null,
        partitionScheme: 'hoare',
        values: isEmpty ? [] : arr.slice(left, right + 1),
        tags: isEmpty || !tags ? null : tags.slice(left, right + 1),
      };
      treeNodes.push(node);
      nodeById.set(id, node);
      if (parentId === null) {
        treeRootId = id;
      }
      return node;
    };

    // Live execution state (snapshotted immutably on every frame)
    const callStack = [];
    const finalizedSet = new Set();
    let cachedSortedFinalized = [];
    const markFinalized = (idx) => {
      if (!finalizedSet.has(idx)) {
        finalizedSet.add(idx);
        cachedSortedFinalized = Array.from(finalizedSet).sort((a, b) => a - b);
      }
    };
    let activePartition = null;

    // Deterministic cumulative counters (Section 10)
    let leftComparisons = 0;
    let rightComparisons = 0;
    let crossingChecks = 0;
    let pivotReads = 0;
    let scanComparisonReads = 0;
    let swapReads = 0;
    let swapWrites = 0;
    let swapCalls = 0;
    let distinctSwaps = 0;
    const selfSwaps = 0; // Hoare swaps only when i < j
    let pivotSelections = 0;
    let partitionCalls = 0;
    let quickSortCalls = 0;
    let baseCases = 0;
    let singletonBaseCases = 0;
    let emptyBaseCases = 0;
    let maxDepthReached = 0;
    let maxActiveFrames = 0;
    let maxActiveQuickSortFrames = 0;
    const auxiliaryAllocations = 0;

    const leftScanOp = order === 'desc' ? '>' : '<';
    const rightScanOp = order === 'desc' ? '<' : '>';
    const leftInvariantRel = order === 'desc' ? '>=' : '<=';
    const rightInvariantRel = order === 'desc' ? '<=' : '>=';

    const createIdlePartition = (stage = 'idle', note = '') => ({
      scheme: 'hoare',
      low: null,
      high: null,
      i: null,
      j: null,
      pivotValue: null,
      pivotTag: '',
      pivotOriginIndex: null,
      pivotCurrentIndex: null,
      partitionIndex: null,
      scanDirection: null,
      leftEstablishedEnd: null,
      rightEstablishedStart: null,
      crossingCheck: null,
      stage,
      order,
      comparison: null,
      activeSwap: null,
      finalizedPivotIndices: [],
      invariantNote:
        note ||
        `Hoare invariant: [low..j] holds elements ${leftInvariantRel} pivot and [j+1..high] holds elements ${rightInvariantRel} pivot; boundary j is not a finalized pivot.`,
    });

    const recordFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      explanation,
      codeLines,
      activeBoundaries = null,
      partitionSnapshot = null,
    }) => {
      const topFrame = callStack.length > 0 ? callStack[callStack.length - 1] : null;
      const totalComparisons = leftComparisons + rightComparisons;
      const totalLogicalReads = pivotReads + scanComparisonReads + swapReads;
      const totalLogicalWrites = swapWrites;
      const fallbackLine = codeLines.c ?? codeLines.javascript ?? null;
      const sortedList = [...cachedSortedFinalized];

      const effectivePartition = partitionSnapshot || activePartition || createIdlePartition('idle');

      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds: sortedList,
        candidateIds: [],
        explanation,
        codeLine: fallbackLine,
        stats: {
          comparisons: totalComparisons,
          swaps: swapCalls,
          reads: totalLogicalReads,
          writes: totalLogicalWrites,
          custom: {
            leftComparisons,
            rightComparisons,
            crossingChecks,
            pivotReads,
            scanComparisonReads,
            swapReads,
            swapWrites,
            totalLogicalReads,
            totalLogicalWrites,
            swapCalls,
            distinctSwaps,
            selfSwaps,
            pivotSelections,
            partitionCalls,
            quickSortCalls,
            baseCases,
            singletonBaseCases,
            emptyBaseCases,
            currentRecursionDepth: topFrame ? topFrame.depth : 0,
            maxRecursionDepth: maxDepthReached,
            maxActiveQuickSortFrames,
            maxCallStackFrames: maxActiveFrames,
            auxiliaryAllocations,
            sortedCount: sortedList.length,
            unsortedCount: n - sortedList.length,
          },
        },
        metadata: {
          order,
          originIndices: [...origins],
          ...(tags ? { elementTags: [...tags] } : {}),
          codeLines: { ...codeLines },
          partition: clonePartitionState(effectivePartition),
          recursion: {
            algorithmType: 'divide-and-conquer',
            activeCallId: topFrame ? topFrame.callId : null,
            currentDepth: topFrame ? topFrame.depth : 0,
            maxDepthReached,
            maxActiveFrames,
            maxActiveQuickSortFrames,
            activeBoundaries: activeBoundaries ? { ...activeBoundaries } : null,
            callStack: cloneCallStack(callStack),
            tree: cloneRecursionTree(treeRootId, treeNodes),
            auxiliary: null,
            locals: topFrame?.locals ? { ...topFrame.locals } : {},
          },
        },
      });
    };

    if (n > 0) {
      createTreeNode({ left: 0, right: n - 1, parentId: null, branch: 'root', depth: 0 });
    }

    // Frame 0: Initialization
    recordFrame({
      opType: OperationType.INIT,
      activeIds: n >= 1 ? rangeIndices(0, n - 1) : [],
      explanation:
        n === 0
          ? 'Quick Sort (Hoare) initialized with empty array. No recursive calls required.'
          : `Quick Sort (Hoare) initialized with ${n} element${n === 1 ? '' : 's'} (${
              order === 'desc' ? 'descending' : 'ascending'
            }). Preparing top-level call quickSort(arr, 0, ${n - 1}).`,
      codeLines: CODE_LINES.init,
      activeBoundaries: n >= 1 ? { left: 0, mid: null, right: n - 1 } : null,
      partitionSnapshot: createIdlePartition('idle'),
    });

    if (n === 0) {
      recordFrame({
        opType: OperationType.COMPLETE,
        explanation:
          'Quick Sort (Hoare) Complete: Empty array requires 0 calls, 0 partitions, 0 comparisons, and 0 swaps.',
        codeLines: CODE_LINES.complete,
        partitionSnapshot: createIdlePartition('complete', 'Empty array sorted trivially in O(1) auxiliary space.'),
      });
      return frames;
    }

    function executeSwap(partCallId, a, b, depth, { partFrame, treeNode }) {
      const leftValBefore = arr[a];
      const rightValBefore = arr[b];
      const leftTagBefore = tags ? tags[a] : '';
      const rightTagBefore = tags ? tags[b] : '';
      const leftLabelBefore = formatElem(a);
      const rightLabelBefore = formatElem(b);

      // Swap preparation frame (call site inside partition)
      activePartition.stage = 'swap-prep';
      activePartition.scanDirection = 'swap';
      activePartition.comparison = null;
      activePartition.crossingCheck = null;
      activePartition.activeSwap = {
        leftIndex: a,
        rightIndex: b,
        leftValue: leftValBefore,
        rightValue: rightValBefore,
        leftTag: leftTagBefore,
        rightTag: rightTagBefore,
        isSelfSwap: false,
        isFinalPlacement: false,
      };
      activePartition.invariantNote = `Pointers have not crossed (i=${a} < j=${b}). Preparing swap(&arr[${a}], &arr[${b}]) between ${leftLabelBefore} and ${rightLabelBefore}.`;
      partFrame.stage = 'swap-prep';

      recordFrame({
        opType: OperationType.HIGHLIGHT,
        activeIds: rangeIndices(partFrame.left, partFrame.right),
        modifiedIds: [a, b],
        explanation: `Swap preparation: i (${a}) < j (${b}); ready to exchange arr[${a}] (${leftLabelBefore}) and arr[${b}] (${rightLabelBefore}).`,
        codeLines: CODE_LINES.swapPrep,
        activeBoundaries: { left: partFrame.left, mid: null, right: partFrame.right },
      });

      // Execute swap(&arr[a], &arr[b])
      swapCalls += 1;
      distinctSwaps += 1;
      swapReads += 2;
      swapWrites += 2;

      const tempVal = arr[a];
      arr[a] = arr[b];
      arr[b] = tempVal;

      const tempOrigin = origins[a];
      origins[a] = origins[b];
      origins[b] = tempOrigin;

      if (tags) {
        const tempTag = tags[a];
        tags[a] = tags[b];
        tags[b] = tempTag;
      }

      // Track original pivot element location if it participated in this swap
      if (activePartition.pivotCurrentIndex === a) {
        activePartition.pivotCurrentIndex = b;
      } else if (activePartition.pivotCurrentIndex === b) {
        activePartition.pivotCurrentIndex = a;
      }

      // Now arr[a] (<= pivot in asc) and arr[b] (>= pivot in asc) establish [low..a] and [b..high]
      activePartition.leftEstablishedEnd = Math.max(activePartition.leftEstablishedEnd, a);
      activePartition.rightEstablishedStart = Math.min(activePartition.rightEstablishedStart, b);

      if (treeNode) {
        treeNode.values = arr.slice(treeNode.left, treeNode.right + 1);
        treeNode.tags = tags ? tags.slice(treeNode.left, treeNode.right + 1) : null;
      }

      const swapCallId = `swap-${swapCalls}`;
      const swapFrame = {
        callId: swapCallId,
        parentCallId: partCallId,
        functionName: 'swap',
        left: a,
        mid: null,
        right: b,
        depth,
        stage: 'swap',
        isBaseCase: false,
        locals: {
          a: `&arr[${a}]`,
          b: `&arr[${b}]`,
          temp: tempVal,
        },
      };
      callStack.push(swapFrame);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);

      activePartition.stage = 'swap';
      partFrame.stage = 'swap';
      activePartition.invariantNote = `Swapped arr[${a}] (${leftLabelBefore}) ⇄ arr[${b}] (${rightLabelBefore}). Stored pivot value remains ${activePartition.pivotValue}${activePartition.pivotTag}; [low..${a}] ${leftInvariantRel} pivot and [${b}..high] ${rightInvariantRel} pivot.`;

      recordFrame({
        opType: OperationType.SWAP,
        activeIds: rangeIndices(partFrame.left, partFrame.right),
        modifiedIds: [a, b],
        explanation: `Swapped arr[${a}] (${leftLabelBefore}) ⇄ arr[${b}] (${rightLabelBefore}) (2 reads, 2 writes). Stored pivot remains ${activePartition.pivotValue}${activePartition.pivotTag}.`,
        codeLines: CODE_LINES.swapExec,
        activeBoundaries: { left: partFrame.left, mid: null, right: partFrame.right },
      });

      callStack.pop();
    }

    function executePartition(parentNodeId, low, high, depth) {
      partitionCalls += 1;
      const partCallId = `part-${partitionCalls}`;
      const treeNode = nodeById.get(parentNodeId);
      if (treeNode) {
        treeNode.status = 'partitioning';
      }

      const partFrame = {
        callId: partCallId,
        parentCallId: parentNodeId,
        functionName: 'partition',
        left: low,
        mid: null,
        right: high,
        depth,
        stage: 'entry',
        isBaseCase: false,
        locals: { low, high },
      };
      callStack.push(partFrame);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);

      activePartition = {
        scheme: 'hoare',
        low,
        high,
        i: null,
        j: null,
        pivotValue: null,
        pivotTag: '',
        pivotOriginIndex: low,
        pivotCurrentIndex: low,
        partitionIndex: null,
        scanDirection: null,
        leftEstablishedEnd: low - 1,
        rightEstablishedStart: high + 1,
        crossingCheck: null,
        stage: 'entry',
        order,
        comparison: null,
        activeSwap: null,
        finalizedPivotIndices: [],
        invariantNote: `Entered Hoare partition(arr, low=${low}, high=${high}). Preparing to capture first element arr[${low}] as stored pivot value.`,
      };

      // 1. Partition entry
      recordFrame({
        opType: OperationType.CALL,
        activeIds: rangeIndices(low, high),
        explanation: `Enter Hoare partition(arr, low=${low}, high=${high}) for subarray [${arr
          .slice(low, high + 1)
          .join(', ')}].`,
        codeLines: CODE_LINES.partitionEntry,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 2. Pivot value capture: int pivot = arr[low];
      pivotSelections += 1;
      pivotReads += 1;
      const pivot = arr[low];
      const pivotTag = tags ? tags[low] : '';
      const pivotLabel = `${pivot}${pivotTag}`;

      partFrame.stage = 'pivot';
      partFrame.locals = { low, high, pivot };
      activePartition.pivotValue = pivot;
      activePartition.pivotTag = pivotTag;
      activePartition.pivotOriginIndex = low;
      activePartition.pivotCurrentIndex = low;
      activePartition.stage = 'pivot-capture';
      activePartition.invariantNote = `Captured stored pivot = arr[${low}] = ${pivotLabel}. This pivot value stays constant throughout partition() even if element ${pivotLabel} moves.`;

      if (treeNode) {
        treeNode.pivotValue = pivot;
        treeNode.pivotTag = pivotTag;
      }

      recordFrame({
        opType: OperationType.PIVOT,
        activeIds: rangeIndices(low, high),
        explanation: `Captured first element as stored pivot value: pivot = arr[${low}] = ${pivotLabel}.`,
        codeLines: CODE_LINES.pivotCapture,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 3. Initialize i = low - 1 and j = high + 1 (safely outside active subarray)
      let i = low - 1;
      let j = high + 1;
      partFrame.stage = 'init-pointers';
      partFrame.locals = { low, high, pivot, i, j };
      activePartition.i = i;
      activePartition.j = j;
      activePartition.stage = 'init-pointers';
      activePartition.invariantNote = `Initialized i = low - 1 = ${i} and j = high + 1 = ${j} outside [${low}..${high}]. Both pointers will advance at least once inside do-while loops.`;

      recordFrame({
        opType: OperationType.HIGHLIGHT,
        activeIds: rangeIndices(low, high),
        explanation: `Initialized pointers outside bounds: i = ${i}, j = ${j}. All elements [${low}..${high}] are currently unclassified.`,
        codeLines: CODE_LINES.initPointers,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 4. Bidirectional Hoare scan loop
      let boundary = j;
      for (;;) {
        // Left do-while scan: do { i++; } while (arr[i] < pivot); (or > for desc)
        let leftContinues = true;
        while (leftContinues) {
          i += 1;
          partFrame.stage = 'advance-i';
          partFrame.locals = { low, high, pivot, i, j };
          activePartition.i = i;
          activePartition.j = j;
          activePartition.scanDirection = 'left';
          activePartition.activeSwap = null;
          activePartition.crossingCheck = null;
          activePartition.comparison = null;
          activePartition.stage = 'advance-i';
          activePartition.invariantNote = `Left scan: advanced i → ${i}; preparing to test strict condition arr[${i}] ${leftScanOp} ${pivotLabel}.`;

          recordFrame({
            opType: OperationType.TRAVERSE,
            activeIds: rangeIndices(low, high),
            explanation: `Left scan: incremented i to ${i} (scanning → toward right).`,
            codeLines: CODE_LINES.advanceI,
            activeBoundaries: { left: low, mid: null, right: high },
          });

          leftComparisons += 1;
          scanComparisonReads += 1;
          const iVal = arr[i];
          const iTag = tags ? tags[i] : '';
          const iLabel = `${iVal}${iTag}`;
          leftContinues = order === 'desc' ? iVal > pivot : iVal < pivot;

          if (leftContinues) {
            activePartition.leftEstablishedEnd = Math.max(activePartition.leftEstablishedEnd, i);
          }

          partFrame.stage = 'left-compare';
          activePartition.stage = 'left-compare';
          activePartition.comparison = {
            index: i,
            value: iVal,
            tag: iTag,
            satisfied: leftContinues,
            operator: leftScanOp,
            side: 'left',
          };
          activePartition.invariantNote = leftContinues
            ? `arr[${i}] (${iLabel}) ${leftScanOp} ${pivotLabel} is TRUE: left scan continues (i will advance).`
            : `arr[${i}] (${iLabel}) ${leftScanOp} ${pivotLabel} is FALSE: left scan stops at i = ${i} (value ${rightInvariantRel} pivot).`;

          recordFrame({
            opType: OperationType.COMPARE,
            activeIds: rangeIndices(low, high),
            comparisonIds: [i],
            explanation: `Left compare: arr[${i}] (${iLabel}) ${leftScanOp} pivot (${pivotLabel}) → ${
              leftContinues ? 'true (continue left scan)' : `false (stop at i=${i})`
            }.`,
            codeLines: CODE_LINES.leftCompare,
            activeBoundaries: { left: low, mid: null, right: high },
          });
        }

        // Right do-while scan: do { j--; } while (arr[j] > pivot); (or < for desc)
        let rightContinues = true;
        while (rightContinues) {
          j -= 1;
          partFrame.stage = 'advance-j';
          partFrame.locals = { low, high, pivot, i, j };
          activePartition.i = i;
          activePartition.j = j;
          activePartition.scanDirection = 'right';
          activePartition.comparison = null;
          activePartition.stage = 'advance-j';
          activePartition.invariantNote = `Right scan: decremented j → ${j}; preparing to test strict condition arr[${j}] ${rightScanOp} ${pivotLabel}.`;

          recordFrame({
            opType: OperationType.TRAVERSE,
            activeIds: rangeIndices(low, high),
            explanation: `Right scan: decremented j to ${j} (scanning ← toward left).`,
            codeLines: CODE_LINES.advanceJ,
            activeBoundaries: { left: low, mid: null, right: high },
          });

          rightComparisons += 1;
          scanComparisonReads += 1;
          const jVal = arr[j];
          const jTag = tags ? tags[j] : '';
          const jLabel = `${jVal}${jTag}`;
          rightContinues = order === 'desc' ? jVal < pivot : jVal > pivot;

          if (rightContinues) {
            activePartition.rightEstablishedStart = Math.min(activePartition.rightEstablishedStart, j);
          }

          partFrame.stage = 'right-compare';
          activePartition.stage = 'right-compare';
          activePartition.comparison = {
            index: j,
            value: jVal,
            tag: jTag,
            satisfied: rightContinues,
            operator: rightScanOp,
            side: 'right',
          };
          activePartition.invariantNote = rightContinues
            ? `arr[${j}] (${jLabel}) ${rightScanOp} ${pivotLabel} is TRUE: right scan continues (j will decrement).`
            : `arr[${j}] (${jLabel}) ${rightScanOp} ${pivotLabel} is FALSE: right scan stops at j = ${j} (value ${leftInvariantRel} pivot).`;

          recordFrame({
            opType: OperationType.COMPARE,
            activeIds: rangeIndices(low, high),
            comparisonIds: [j],
            explanation: `Right compare: arr[${j}] (${jLabel}) ${rightScanOp} pivot (${pivotLabel}) → ${
              rightContinues ? 'true (continue right scan)' : `false (stop at j=${j})`
            }.`,
            codeLines: CODE_LINES.rightCompare,
            activeBoundaries: { left: low, mid: null, right: high },
          });
        }

        // Pointer-crossing check: if (i >= j) return j;
        crossingChecks += 1;
        const crossed = i >= j;
        partFrame.stage = 'crossing-check';
        activePartition.stage = 'crossing-check';
        activePartition.scanDirection = 'crossing';
        activePartition.comparison = null;
        activePartition.crossingCheck = { i, j, crossed };

        if (crossed) {
          activePartition.leftEstablishedEnd = j;
          activePartition.rightEstablishedStart = j + 1;
          activePartition.invariantNote = `Pointers crossed/met (i=${i} >= j=${j}): partition established across [${low}..${j}] (${leftInvariantRel} ${pivotLabel}) and [${
            j + 1
          }..${high}] (${rightInvariantRel} ${pivotLabel}).`;

          recordFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: rangeIndices(low, high),
            explanation: `Pointer-crossing check: i (${i}) >= j (${j}) is TRUE → pointers met/crossed; returning boundary j = ${j}.`,
            codeLines: CODE_LINES.crossingCheck,
            activeBoundaries: { left: low, mid: j, right: high },
          });

          boundary = j;
          break;
        } else {
          activePartition.invariantNote = `Pointer-crossing check: i (${i}) >= j (${j}) is FALSE → proceed to swap arr[${i}] and arr[${j}].`;

          recordFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: rangeIndices(low, high),
            explanation: `Pointer-crossing check: i (${i}) >= j (${j}) is FALSE → inversions found at [${i}] and [${j}].`,
            codeLines: CODE_LINES.crossingCheck,
            activeBoundaries: { left: low, mid: null, right: high },
          });

          executeSwap(partCallId, i, j, depth + 1, { partFrame, treeNode });
        }
      }

      // 5. Return partition boundary j (NEVER marked as a finalized pivot!)
      activePartition.activeSwap = null;
      activePartition.partitionIndex = boundary;
      activePartition.stage = 'partition-return';
      activePartition.leftEstablishedEnd = boundary;
      activePartition.rightEstablishedStart = boundary + 1;
      activePartition.invariantNote = `Returning Hoare boundary j = ${boundary}. Subrange [${low}..${boundary}] (${leftInvariantRel} ${pivotLabel}) and [${
        boundary + 1
      }..${high}] (${rightInvariantRel} ${pivotLabel}) both shrink strictly, and index ${boundary} is NOT a finalized pivot.`;

      partFrame.stage = 'return';
      partFrame.locals = { low, high, pivot, i, j, pi: boundary };

      if (treeNode) {
        treeNode.partitionIndex = boundary;
        treeNode.mid = boundary;
        treeNode.values = arr.slice(low, high + 1);
        treeNode.tags = tags ? tags.slice(low, high + 1) : null;
        const leftChild = createTreeNode({
          left: low,
          right: boundary,
          parentId: parentNodeId,
          branch: 'left',
          depth: treeNode.depth + 1,
        });
        const rightChild = createTreeNode({
          left: boundary + 1,
          right: high,
          parentId: parentNodeId,
          branch: 'right',
          depth: treeNode.depth + 1,
        });
        treeNode.childIds = [leftChild.id, rightChild.id];
      }

      recordFrame({
        opType: OperationType.RETURN,
        activeIds: rangeIndices(low, high),
        explanation: `partition(arr, ${low}, ${high}) returns boundary j = ${boundary}. Left recursion [${low}..${boundary}] includes boundary; neither side is finalized yet.`,
        codeLines: CODE_LINES.boundaryReturn,
        activeBoundaries: { left: low, mid: boundary, right: high },
      });

      callStack.pop();
      activePartition = null;
      return boundary;
    }

    function executeQuickSort(nodeId, low, high, parentCallId, depth) {
      quickSortCalls += 1;
      const isEmpty = low > high;
      const isSingleton = low === high;
      const isBase = isEmpty || isSingleton;
      const treeNode = nodeById.get(nodeId);
      if (treeNode) {
        treeNode.status = isBase ? 'base-case' : 'active';
        if (!isEmpty) {
          treeNode.values = arr.slice(low, high + 1);
          treeNode.tags = tags ? tags.slice(low, high + 1) : null;
        }
      }

      const qsFrame = {
        callId: nodeId,
        parentCallId,
        functionName: 'quickSort',
        left: low,
        mid: null,
        right: high,
        depth,
        stage: 'entry',
        isBaseCase: isBase,
        locals: { low, high },
      };
      callStack.push(qsFrame);
      maxDepthReached = Math.max(maxDepthReached, depth);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);
      const activeQsCount = callStack.filter((f) => f.functionName === 'quickSort').length;
      maxActiveQuickSortFrames = Math.max(maxActiveQuickSortFrames, activeQsCount);

      recordFrame({
        opType: OperationType.CALL,
        activeIds: isEmpty ? [] : rangeIndices(low, high),
        explanation: isEmpty
          ? `Call quickSort(arr, ${low}, ${high}): low < high (${low} < ${high}) is false → empty base case.`
          : isSingleton
            ? `Call quickSort(arr, ${low}, ${high}): low < high (${low} < ${high}) is false → singleton base case [${formatElem(
                low
              )}].`
            : `Call quickSort(arr, ${low}, ${high}): low < high (${low} < ${high}) is true for subarray [${arr
                .slice(low, high + 1)
                .join(', ')}].`,
        codeLines: CODE_LINES.quickSortEntry,
        activeBoundaries: { left: low, mid: null, right: high },
        partitionSnapshot: createIdlePartition(
          isBase ? 'base-case' : 'entry',
          isBase
            ? `Base case for range [${low}..${high}]: no partitioning required.`
            : `Entering quickSort(arr, ${low}, ${high}); preparing Hoare partition on [${low}..${high}].`
        ),
      });

      if (isBase) {
        baseCases += 1;
        if (isEmpty) {
          emptyBaseCases += 1;
        } else {
          singletonBaseCases += 1;
          markFinalized(low);
        }
        qsFrame.stage = 'base-case';

        recordFrame({
          opType: OperationType.RETURN,
          activeIds: isEmpty ? [] : [low],
          explanation: isEmpty
            ? `Empty base case return from quickSort(arr, ${low}, ${high}).`
            : `Singleton base case return from quickSort(arr, ${low}, ${high}); element ${formatElem(
                low
              )} at [${low}] is in final position.`,
          codeLines: CODE_LINES.baseCaseReturn,
          activeBoundaries: { left: low, mid: null, right: high },
          partitionSnapshot: createIdlePartition(
            'base-case',
            isEmpty
              ? `Empty range [${low}..${high}] resolved with 0 work.`
              : `Single element arr[${low}] = ${formatElem(low)} is sorted.`
          ),
        });

        callStack.pop();
        if (treeNode) {
          treeNode.status = 'completed';
        }
        return;
      }

      // Partition subarray [low..high] -> returns Hoare boundary pi
      qsFrame.stage = 'partition';
      const pi = executePartition(nodeId, low, high, depth + 1);
      qsFrame.mid = pi;
      qsFrame.locals = { low, high, pi };

      const [leftChildId, rightChildId] = treeNode ? treeNode.childIds : [];

      // Left recursive branch: quickSort(arr, low, pi) — inclusive of boundary pi!
      qsFrame.stage = 'left-recursion';
      if (treeNode) {
        treeNode.status = 'active';
      }
      recordFrame({
        opType: OperationType.DIVIDE,
        activeIds: rangeIndices(low, pi),
        explanation: `Recurse left: quickSort(arr, ${low}, ${pi}) (includes Hoare boundary [${pi}]).`,
        codeLines: CODE_LINES.callLeft,
        activeBoundaries: { left: low, mid: pi, right: high },
        partitionSnapshot: createIdlePartition(
          'left-branch',
          `Preparing left recursive branch [${low}..${pi}] (boundary [${pi}] included because it is not a finalized pivot).`
        ),
      });
      executeQuickSort(leftChildId, low, pi, nodeId, depth + 1);

      // Right recursive branch: quickSort(arr, pi + 1, high)
      qsFrame.stage = 'right-recursion';
      recordFrame({
        opType: OperationType.DIVIDE,
        activeIds: rangeIndices(pi + 1, high),
        explanation: `Recurse right: quickSort(arr, ${pi + 1}, ${high}).`,
        codeLines: CODE_LINES.callRight,
        activeBoundaries: { left: low, mid: pi, right: high },
        partitionSnapshot: createIdlePartition(
          'right-branch',
          `Preparing right recursive branch [${pi + 1}..${high}].`
        ),
      });
      executeQuickSort(rightChildId, pi + 1, high, nodeId, depth + 1);

      // Return from quickSort
      qsFrame.stage = 'return';
      if (treeNode) {
        treeNode.status = 'completed';
        treeNode.values = arr.slice(low, high + 1);
        treeNode.tags = tags ? tags.slice(low, high + 1) : null;
      }

      recordFrame({
        opType: OperationType.RETURN,
        activeIds: rangeIndices(low, high),
        explanation: `Return from quickSort(arr, ${low}, ${high}); subarray [${low}..${high}] is sorted.`,
        codeLines: CODE_LINES.quickSortReturn,
        activeBoundaries: { left: low, mid: pi, right: high },
        partitionSnapshot: createIdlePartition(
          'return',
          `Subarray [${low}..${high}] resolved.`
        ),
      });

      callStack.pop();
    }

    executeQuickSort(treeRootId, 0, n - 1, null, 0);

    // Final Completion Frame
    for (let idx = 0; idx < n; idx++) {
      markFinalized(idx);
    }

    recordFrame({
      opType: OperationType.COMPLETE,
      explanation: `Quick Sort (Hoare) Complete: Sorted ${n} element${n === 1 ? '' : 's'} (${
        order === 'desc' ? 'descending' : 'ascending'
      }). Calls: ${quickSortCalls}, Partitions: ${partitionCalls}, Comparisons: ${
        leftComparisons + rightComparisons
      } (${leftComparisons}L / ${rightComparisons}R), Swaps: ${swapCalls} (0 self-swaps).`,
      codeLines: CODE_LINES.complete,
      activeBoundaries: { left: 0, mid: null, right: n - 1 },
      partitionSnapshot: createIdlePartition(
        'complete',
        `All ${n} elements sorted in-place across ${partitionCalls} Hoare partitions with 0 self-swaps and 0 auxiliary array allocations.`
      ),
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n log n)',
      bestNote: 'Balanced Hoare splits (also balanced on all-equal inputs)',
      average: 'Θ(n log n)',
      averageNote: 'Average O(log n) recursion depth',
      worst: 'O(n²)',
      worstNote: 'Already sorted / reverse-sorted with first-element pivot',
    },
    space: {
      auxiliary: 'O(log n) – O(n)',
      worst: 'O(n)',
      auxiliaryNote: 'O(1) partition space + O(log n) avg / O(n) worst recursion stack',
    },
    explanation:
      'Quick Sort (Hoare) partitions in-place using O(1) auxiliary variables (pivot, i, j, temp) and bidirectional pointer scans, while recursive call stack space is O(log n) on average/balanced inputs and O(n) in the worst case (already sorted or reverse-sorted inputs under first-element pivot selection). Time complexity is O(n log n) best/average and O(n²) worst-case.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Quick Sort (Hoare Partition) is the original bidirectional partitioning algorithm designed by Tony Hoare. It stores the first element arr[low] as the pivot value, initializes i = low - 1 and j = high + 1, advances i rightward while arr[i] < pivot and j leftward while arr[j] > pivot, swaps elements only when i < j, and returns boundary j (not a finalized pivot slot) so recursion runs on [low..j] and [j + 1..high].',

    howItWorks: [
      'Base Case Check: If low >= high, the subarray has at most 1 element (singleton base cases for valid nonempty inputs) and returns immediately.',
      'Capture Stored Pivot Value: Copy pivot = arr[low]. This scalar value stays fixed during the partition even if the element originally at arr[low] is swapped to another index.',
      'Out-of-Range Pointer Initialization: Initialize i = low - 1 and j = high + 1. Both do-while loops increment/decrement before indexing so i and j always land inside [low..high] on the first read.',
      'Strict Bidirectional Scans: Increment i while arr[i] < pivot (> for descending) and decrement j while arr[j] > pivot (< for descending). Strict inequalities prevent infinite loops on duplicate values because both pointers always advance at least once per iteration.',
      'Crossing Check & Swap: If i >= j, return j immediately without swapping. Otherwise (i < j), execute swap(&arr[i], &arr[j]) (never a self-swap).',
      'Boundary-Inclusive Left Recursion: Recurse on quickSort(arr, low, j) and quickSort(arr, j + 1, high). Because j is only a partition boundary—not necessarily the pivot’s final index—the left branch must include j.',
    ],

    invariant:
      'Hoare Partition Invariant: When partition(arr, low, high) terminates with i >= j and returns j: (1) low <= j < high for every non-singleton partition (both [low..j] and [j+1..high] strictly shrink); (2) every element in arr[low..j] is <= pivot (ascending) or >= pivot (descending); (3) every element in arr[j+1..high] is >= pivot (ascending) or <= pivot (descending). Elements equal to the pivot may appear on either side.',

    stability: {
      isStable: false,
      explanation:
        'Quick Sort (Hoare) is NOT STABLE because bidirectional swaps exchange elements across long distances (for example, swapping an element near the front with an element near the back), which can invert the relative order of equal-valued keys.',
      counterexample:
        'Ascending trace on [2A, 2B, 1]: pivot = 2A. Left scan stops at i = 0 (2A < 2A is false); right scan stops at j = 2 (1 > 2A is false). Swap(0, 2) yields [1, 2B, 2A]. Next iteration meets at i = j = 1, returning boundary j = 1. Both subarrays [0..1] = [1, 2B] and [2..2] = [2A] resolve to [1, 2B, 2A]—equal elements 2A and 2B inverted order!',
    },

    pseudocode: `QUICKSORT(A, low, high)
  if low < high then
    pi = HOARE-PARTITION(A, low, high)
    QUICKSORT(A, low, pi)
    QUICKSORT(A, pi + 1, high)

HOARE-PARTITION(A, low, high)
  pivot = A[low]
  i = low - 1
  j = high + 1
  while true do
    repeat i = i + 1 until A[i] >= pivot
    repeat j = j - 1 until A[j] <= pivot
    if i >= j then return j
    SWAP(A[i], A[j])`,

    dryRunTable: {
      title: 'Depth-First Hoare Partition Trace on C Reference: [38, 27, 43, 3, 9, 82, 10]',
      headers: ['Range [low..high]', 'Pivot Value', 'Boundary (j)', 'Left Cmps', 'Right Cmps', 'Swaps', 'Subarray After Partition'],
      rows: [
        ['[0..6]', '38', '3', '5', '4', '2', '[10, 27, 9, 3, 43, 82, 38]'],
        ['[0..3]', '10', '1', '3', '3', '2', '[3, 9, 27, 10]'],
        ['[0..1]', '3', '0', '1', '2', '0', '[3, 9]'],
        ['[2..3]', '27', '2', '2', '2', '1', '[10, 27]'],
        ['[4..6]', '43', '4', '2', '3', '1', '[38, 82, 43]'],
        ['[5..6]', '82', '5', '2', '2', '1', '[43, 82]'],
      ],
    },

    properties: [
      {
        name: 'Stored Pivot vs. Original Pivot Element',
        description:
          'Hoare captures pivot = arr[low] into a local variable, and swaps may move the original arr[low] element anywhere (e.g., 38 moves from [0] to [6] on the first swap of the default input). Boundary j = 3 is NOT the pivot’s final index.',
      },
      {
        name: 'Strict Comparisons & Duplicate Balance',
        description:
          'Strict < and > in the do-while loops guarantee both pointers advance at least once per iteration and stop on equal keys—preventing infinite loops and splitting all-equal arrays evenly at the midpoint (O(n log n)) rather than degrading to O(n²).',
      },
      {
        name: 'Zero Self-Swaps (i < j Guard)',
        description:
          'Because swap(&arr[i], &arr[j]) executes only after verifying !(i >= j), Hoare never calls swap on identical indices (selfSwaps == 0).',
      },
      {
        name: 'Input-Dependent Performance vs. Lomuto',
        description:
          'Hoare often performs fewer swaps than Lomuto, though neither scheme is universally faster on every metric or input. On [38, 27, 43, 3, 9, 82, 10], Hoare performs fewer swaps (7 vs. 9) and writes (14 vs. 18) but more element comparisons (31 vs. 11) and partitions (6 vs. 4) because boundary j is included in the left recursion.',
      },
    ],

    advantages: [
      'In-place partitioning using O(1) auxiliary variables (0 heap array allocations).',
      'Zero self-swaps and typically fewer element swaps than Lomuto partitioning.',
      'Handles all-equal arrays in O(n log n) balanced splits instead of O(n²) degeneration.',
    ],

    limitations: [
      'O(n²) worst-case time and O(n) stack depth on already-sorted or reverse-sorted inputs with first-element pivot.',
      'Not stable: long-distance swaps can invert equal elements.',
      'Boundary index j does not finalize the pivot, making recursive bounds [low..j] and [j+1..high] subtler to reason about than Lomuto.',
    ],

    useCases: [
      'Comparative study of divide-and-conquer partitioning invariants (Hoare vs. Lomuto).',
      'In-place sorting where minimizing swaps/writes is valued and stability is not required (paired with median-of-three or randomized pivot in production).',
      'Understanding bidirectional two-pointer scanning and duplicate-safe termination conditions.',
    ],

    comparisonWithOthers:
      'Compared to Lomuto Quick Sort, Hoare partitioning scans bidirectionally from both ends around a stored first-element pivot, avoids self-swaps (0 vs. 4 on the default input), splits all-equal arrays evenly in O(n log n) time, and returns a split boundary j that must be included in the left recursive call [low..j] rather than a finalized pivot index. Neither Hoare nor Lomuto is universally faster across all inputs; both are unstable O(n log n) average / O(n²) worst-case in-place algorithms.',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
