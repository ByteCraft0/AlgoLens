/**
 * @file quickSortLomutoAdapter.js
 * Production-ready Quick Sort (Lomuto Partition) Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-authored C reference implementation (implementations/c/quick_sort_lomuto.c).
 * Preserves pointer-based swap(int *p, int *q), last-element pivot selection,
 * i = low - 1, j = low..high - 1, arr[j] <= pivot (or >= for descending),
 * unconditional swap calls including self-swaps, final pivot placement at i + 1,
 * exclusion of finalized pivots from recursive branches, and full recursive telemetry.
 */

import { OperationType } from '../../engine/types.js';
import {
  cloneCallStack,
  cloneRecursionTree,
  clonePartitionState,
} from '../../engine/recursionUtils.js';
import cSourceRaw from '../../../implementations/c/quick_sort_lomuto.c?raw';

/**
 * Raw C reference implementation loaded verbatim from implementations/c/quick_sort_lomuto.c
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
    int pivot = arr[high]; // Canonical ascending (<=); descending uses >=
    int i = low - 1;

    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) {
            i++;
            swap(arr[i], arr[j]);
        }
    }
    swap(arr[i + 1], arr[high]);
    return i + 1;
}

void quickSort(std::vector<int>& arr, int low, int high) {
    if (low < high) {
        int pi = partition(arr, low, high);

        quickSort(arr, low, pi - 1);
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
    const pivot = arr[high]; // Canonical ascending (<=); descending uses >=
    let i = low - 1;

    for (let j = low; j < high; j++) {
        if (arr[j] <= pivot) {
            i++;
            swap(arr, i, j);
        }
    }
    swap(arr, i + 1, high);
    return i + 1;
}

function quickSort(arr, low, high) {
    if (low < high) {
        const pi = partition(arr, low, high);

        quickSort(arr, low, pi - 1);
        quickSort(arr, pi + 1, high);
    }
}

const arr = [38, 27, 43, 3, 9, 82, 10];
quickSort(arr, 0, arr.length - 1);`;

const PYTHON_SOURCE = `def partition(arr, low, high):
    pivot = arr[high]  # Canonical ascending (<=); descending uses >=
    i = low - 1

    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]

    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)

        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

if __name__ == "__main__":
    arr = [38, 27, 43, 3, 9, 82, 10]
    quick_sort(arr, 0, len(arr) - 1)`;

const JAVA_SOURCE = `public class QuickSortLomuto {
    public static void swap(int[] arr, int i, int j) {
        int temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
    }

    public static int partition(int[] arr, int low, int high) {
        int pivot = arr[high]; // Canonical ascending (<=); descending uses >=
        int i = low - 1;

        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                swap(arr, i, j);
            }
        }
        swap(arr, i + 1, high);
        return i + 1;
    }

    public static void quickSort(int[] arr, int low, int high) {
        if (low < high) {
            int pi = partition(arr, low, high);

            quickSort(arr, low, pi - 1);
            quickSort(arr, pi + 1, high);
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        quickSort(arr, 0, arr.length - 1);
    }
}`;

const CODE_LINES = {
  init: { c: 46, cpp: 34, javascript: 30, python: 21, java: 32 },
  quickSortEntry: { c: 30, cpp: 25, javascript: 22, python: 14, java: 23 },
  callPartition: { c: 31, cpp: 26, javascript: 23, python: 15, java: 24 },
  partitionEntry: { c: 15, cpp: 10, javascript: 7, python: 1, java: 8 },
  pivotSelect: { c: 16, cpp: 11, javascript: 8, python: 2, java: 9 },
  initPointers: { c: 17, cpp: 12, javascript: 9, python: 3, java: 10 },
  loopCompare: { c: 20, cpp: 15, javascript: 12, python: 6, java: 13 },
  advanceI: { c: 21, cpp: 16, javascript: 13, python: 7, java: 14 },
  innerSwap: { c: 22, cpp: 17, javascript: 14, python: 8, java: 15 },
  finalSwap: { c: 25, cpp: 20, javascript: 17, python: 10, java: 18 },
  partitionReturn: { c: 26, cpp: 21, javascript: 18, python: 11, java: 19 },
  callLeft: { c: 33, cpp: 28, javascript: 25, python: 17, java: 26 },
  callRight: { c: 34, cpp: 29, javascript: 26, python: 18, java: 27 },
  baseCaseReturn: { c: 36, cpp: 31, javascript: 28, python: 14, java: 29 },
  quickSortReturn: { c: 36, cpp: 31, javascript: 28, python: 18, java: 29 },
  complete: { c: 57, cpp: 36, javascript: 31, python: 22, java: 34 },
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
 * Identity-aware Quick Sort (Lomuto partition) helper for rigorous stability/instability verification.
 * Follows the exact C reference behavior: last-element pivot, <= (asc) or >= (desc),
 * unconditional swap calls, final pivot swap at i + 1, and recursive branches excluding pi.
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
    const pivot = arr[high].value;
    let i = low - 1;
    for (let j = low; j < high; j++) {
      const satisfied = order === 'desc' ? arr[j].value >= pivot : arr[j].value <= pivot;
      if (satisfied) {
        i += 1;
        swapItems(i, j);
      }
    }
    swapItems(i + 1, high);
    return i + 1;
  }

  function quickSortSlice(low, high) {
    if (low < high) {
      const pi = partitionSlice(low, high);
      quickSortSlice(low, pi - 1);
      quickSortSlice(pi + 1, high);
    }
  }

  quickSortSlice(0, arr.length - 1);
  return arr;
}

export const quickSortLomutoAdapter = {
  id: 'quick-sort-lomuto',
  name: 'Quick Sort (Lomuto Partition)',
  category: 'Sorting',
  subCategory: 'Divide & Conquer Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Quick Sort (Lomuto Partition) is an in-place O(n log n) average-case divide-and-conquer sorting algorithm. It selects the last element arr[high] as the pivot, partitions [low..high] into elements satisfying the comparison (<= pivot ascending, >= pivot descending) and those that do not, swaps the pivot into its final position at i + 1, and recursively sorts the subarrays excluding the finalized pivot. AlgoLens integrates the human-authored C reference verbatim.',

  // Default array matching implementations/c/quick_sort_lomuto.c verbatim
  defaultInput: [38, 27, 43, 3, 9, 82, 10],

  presets: [
    { label: 'C Reference (Default)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Balanced (7)', values: [1, 3, 2, 6, 5, 7, 4] },
    { label: 'Instability ([2, 2, 1])', values: [2, 2, 1] },
    { label: 'Already Sorted (Worst)', values: [3, 9, 10, 27, 38, 43, 82] },
    { label: 'Reverse Sorted (Worst)', values: [82, 43, 38, 27, 10, 9, 3] },
    { label: 'All Equal (Worst)', values: [5, 5, 5, 5, 5] },
    { label: 'Mixed Values', values: [38, -27, 0, 43, -3, 9, -10] },
    { label: 'Two Elements', values: [27, 10] },
    { label: 'Single Element', values: [38] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validates and sanitizes user input for Quick Sort (Lomuto Partition).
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
   * Follows implementations/c/quick_sort_lomuto.c step-by-step and emits immutable
   * recursive call stack, dynamic recursion tree, Lomuto partition state, and metric snapshots.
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

    // Identity tracking for stability/instability & equal-value exchange verification
    const origins = arr.map((_, idx) => idx);
    const initialTags = buildDuplicateTags(arr);
    const tags = initialTags ? [...initialTags] : null;
    const formatElem = (idx) => `${arr[idx]}${tags && tags[idx] ? tags[idx] : ''}`;

    // Progressive recursion tree state (nodes appear as recursive calls are reached/planned)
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
    const finalizedPivots = [];
    let activePartition = null;

    // Deterministic cumulative counters
    let comparisons = 0;
    let pivotReads = 0;
    let comparisonReads = 0;
    let swapReads = 0;
    let swapWrites = 0;
    let swapCalls = 0;
    let distinctSwaps = 0;
    let selfSwaps = 0;
    let pivotSelections = 0;
    let pivotPlacements = 0;
    let partitionCalls = 0;
    let quickSortCalls = 0;
    let baseCases = 0;
    let singletonBaseCases = 0;
    let emptyBaseCases = 0;
    let maxDepthReached = 0;
    let maxActiveFrames = 0;
    let maxActiveQuickSortFrames = 0;
    const auxiliaryAllocations = 0;

    const opSign = order === 'desc' ? '>=' : '<=';
    const satisfiedLabel = order === 'desc' ? '>= pivot' : '<= pivot';
    const unsatisfiedLabel = order === 'desc' ? '< pivot' : '> pivot';

    const createIdlePartition = (stage = 'idle', note = '') => ({
      scheme: 'lomuto',
      low: null,
      high: null,
      i: null,
      j: null,
      pivotValue: null,
      pivotTag: '',
      pivotOriginIndex: null,
      pivotCurrentIndex: null,
      partitionIndex: null,
      stage,
      order,
      comparison: null,
      activeSwap: null,
      finalizedPivotIndices: [...finalizedPivots],
      invariantNote:
        note ||
        `Lomuto invariant: [low..i] holds elements ${satisfiedLabel}; [i+1..j-1] holds elements ${unsatisfiedLabel}; [j..high-1] is unprocessed; arr[high] is pivot.`,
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
      const totalLogicalReads = pivotReads + comparisonReads + swapReads;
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
          comparisons,
          swaps: swapCalls,
          reads: totalLogicalReads,
          writes: totalLogicalWrites,
          custom: {
            pivotReads,
            comparisonReads,
            swapReads,
            totalLogicalReads,
            totalLogicalWrites,
            swapCalls,
            distinctSwaps,
            selfSwaps,
            pivotSelections,
            pivotPlacements,
            partitionCalls,
            quickSortCalls,
            baseCases,
            singletonBaseCases,
            emptyBaseCases,
            currentRecursionDepth: topFrame ? topFrame.depth : 0,
            maxRecursionDepth: maxDepthReached,
            maxActiveQuickSortFrames,
            maxCallStackFrames: maxActiveFrames,
            finalizedPivotCount: finalizedPivots.length,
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
          ? 'Quick Sort (Lomuto) initialized with empty array. No recursive calls required.'
          : `Quick Sort (Lomuto) initialized with ${n} element${n === 1 ? '' : 's'} (${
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
          'Quick Sort Complete: Empty array requires 0 calls, 0 partitions, 0 comparisons, and 0 swaps.',
        codeLines: CODE_LINES.complete,
        partitionSnapshot: createIdlePartition('complete', 'Empty array sorted trivially in O(1) auxiliary space.'),
      });
      return frames;
    }

    function executeSwap(parentCallId, a, b, depth, { isFinalPlacement, partFrame, treeNode }) {
      swapCalls += 1;
      swapReads += 2;
      swapWrites += 2;
      const isSelfSwap = a === b;
      if (isSelfSwap) {
        selfSwaps += 1;
      } else {
        distinctSwaps += 1;
      }

      const leftValBefore = arr[a];
      const rightValBefore = arr[b];
      const leftLabelBefore = formatElem(a);
      const rightLabelBefore = formatElem(b);

      // Authoritative swap(int *p, int *q): temp = *p; *p = *q; *q = temp;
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

      if (isFinalPlacement) {
        activePartition.pivotCurrentIndex = a;
        pivotPlacements += 1;
      }

      if (treeNode) {
        treeNode.values = arr.slice(treeNode.left, treeNode.right + 1);
        treeNode.tags = tags ? tags.slice(treeNode.left, treeNode.right + 1) : null;
      }

      const swapCallId = `swap-${swapCalls}`;
      const swapFrame = {
        callId: swapCallId,
        parentCallId,
        functionName: 'swap',
        left: a,
        mid: null,
        right: b,
        depth,
        stage: isFinalPlacement ? 'final-pivot-swap' : isSelfSwap ? 'self-swap' : 'swap',
        isBaseCase: false,
        locals: {
          p: `&arr[${a}]`,
          q: `&arr[${b}]`,
          temp: tempVal,
          isSelfSwap,
        },
      };
      callStack.push(swapFrame);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);

      activePartition.stage = isFinalPlacement ? 'final-pivot-swap' : 'swap';
      activePartition.activeSwap = {
        leftIndex: a,
        rightIndex: b,
        leftValue: leftValBefore,
        rightValue: rightValBefore,
        isSelfSwap,
        isFinalPlacement,
      };
      activePartition.finalizedPivotIndices = [...finalizedPivots];

      if (isFinalPlacement) {
        activePartition.invariantNote = isSelfSwap
          ? `Final pivot placement: swap(&arr[${a}], &arr[${b}]) is a self-swap; pivot ${leftLabelBefore} is already at index ${a}.`
          : `Final pivot placement: swapped arr[${a}] (${leftLabelBefore}) with pivot arr[${b}] (${rightLabelBefore}) so pivot moves to index ${a}.`;
      } else if (isSelfSwap) {
        activePartition.invariantNote = `Self-swap: i == j == ${a}; swap(&arr[${a}], &arr[${b}]) executes unconditionally (2 reads, 2 writes) while element ${leftLabelBefore} remains in place.`;
      } else {
        activePartition.invariantNote = `Exchanged arr[${a}] (${leftLabelBefore}) and arr[${b}] (${rightLabelBefore}); [low..${a}] now satisfies ${satisfiedLabel}.`;
      }

      partFrame.stage = activePartition.stage;

      const explanation = isFinalPlacement
        ? isSelfSwap
          ? `Final pivot placement: swap(&arr[${a}], &arr[${b}]) self-swap (pivot ${leftLabelBefore} already at index ${a}; 2 reads, 2 writes).`
          : `Final pivot placement: swap(&arr[${a}], &arr[${b}]) exchanges ${leftLabelBefore} and pivot ${rightLabelBefore} into index ${a}.`
        : isSelfSwap
          ? `Self-swap at index ${a}: swap(&arr[${a}], &arr[${b}]) called unconditionally for ${leftLabelBefore} (2 reads, 2 writes; element stays at [${a}]).`
          : `Swap arr[${a}] (${leftLabelBefore}) ⇄ arr[${b}] (${rightLabelBefore}) so ${rightLabelBefore} enters [${partFrame.left}..${a}].`;

      recordFrame({
        opType: OperationType.SWAP,
        activeIds: rangeIndices(partFrame.left, partFrame.right),
        modifiedIds: isSelfSwap ? [a] : [a, b],
        explanation,
        codeLines: isFinalPlacement ? CODE_LINES.finalSwap : CODE_LINES.innerSwap,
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
        scheme: 'lomuto',
        low,
        high,
        i: null,
        j: null,
        pivotValue: null,
        pivotTag: '',
        pivotOriginIndex: high,
        pivotCurrentIndex: high,
        partitionIndex: null,
        stage: 'entry',
        order,
        comparison: null,
        activeSwap: null,
        finalizedPivotIndices: [...finalizedPivots],
        invariantNote: `Entered partition(arr, low=${low}, high=${high}). Selecting last element arr[${high}] as Lomuto pivot.`,
      };

      // 1. Partition function entry
      recordFrame({
        opType: OperationType.CALL,
        activeIds: rangeIndices(low, high),
        explanation: `Enter partition(arr, low=${low}, high=${high}) for subarray [${arr
          .slice(low, high + 1)
          .join(', ')}].`,
        codeLines: CODE_LINES.partitionEntry,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 2. Pivot selection: int pivot = arr[high];
      pivotSelections += 1;
      pivotReads += 1;
      const pivot = arr[high];
      const pivotTag = tags ? tags[high] : '';
      const pivotLabel = `${pivot}${pivotTag}`;

      partFrame.stage = 'pivot';
      partFrame.locals = { low, high, pivot };
      activePartition.pivotValue = pivot;
      activePartition.pivotTag = pivotTag;
      activePartition.pivotOriginIndex = high;
      activePartition.pivotCurrentIndex = high;
      activePartition.stage = 'pivot-select';
      activePartition.invariantNote = `Selected Last-Element pivot = arr[${high}] = ${pivotLabel}.`;

      if (treeNode) {
        treeNode.pivotValue = pivot;
        treeNode.pivotTag = pivotTag;
      }

      recordFrame({
        opType: OperationType.PIVOT,
        activeIds: rangeIndices(low, high),
        explanation: `Selected last element as pivot: pivot = arr[${high}] = ${pivotLabel}.`,
        codeLines: CODE_LINES.pivotSelect,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 3. Initialize i = low - 1 and j = low
      let i = low - 1;
      partFrame.stage = 'init-pointers';
      partFrame.locals = { low, high, pivot, i, j: low };
      activePartition.i = i;
      activePartition.j = low;
      activePartition.stage = 'init-pointers';
      activePartition.invariantNote = `Initialized i = ${i} (left partition [${low}..${i}] empty) and j = ${low}; [${low}..${
        high - 1
      }] is unprocessed.`;

      recordFrame({
        opType: OperationType.HIGHLIGHT,
        activeIds: rangeIndices(low, high),
        explanation: `Initialized i = low - 1 = ${i} and scan pointer j = ${low}. Partition [${low}..${i}] is initially empty.`,
        codeLines: CODE_LINES.initPointers,
        activeBoundaries: { left: low, mid: null, right: high },
      });

      // 4. Scan j from low to high - 1
      for (let j = low; j < high; j++) {
        comparisons += 1;
        comparisonReads += 1;
        const jVal = arr[j];
        const jTag = tags ? tags[j] : '';
        const jLabel = `${jVal}${jTag}`;
        const satisfied = order === 'desc' ? jVal >= pivot : jVal <= pivot;

        partFrame.stage = 'compare';
        partFrame.locals = { low, high, pivot, i, j };
        activePartition.i = i;
        activePartition.j = j;
        activePartition.stage = 'compare';
        activePartition.activeSwap = null;
        activePartition.comparison = {
          index: j,
          value: jVal,
          tag: jTag,
          satisfied,
          operator: opSign,
        };
        activePartition.invariantNote = satisfied
          ? `arr[${j}] (${jLabel}) ${opSign} pivot (${pivotLabel}) is TRUE: will increment i and swap arr[i] with arr[${j}].`
          : `arr[${j}] (${jLabel}) ${opSign} pivot (${pivotLabel}) is FALSE: arr[${j}] joins processed ${unsatisfiedLabel} region [${
              i + 1
            }..${j}].`;

        recordFrame({
          opType: OperationType.COMPARE,
          activeIds: rangeIndices(low, high),
          comparisonIds: [j],
          explanation: `Compare arr[${j}] (${jLabel}) ${opSign} pivot (${pivotLabel}) → ${
            satisfied ? 'true (increment i and swap)' : `false (remains in ${unsatisfiedLabel} region)`
          }.`,
          codeLines: CODE_LINES.loopCompare,
          activeBoundaries: { left: low, mid: null, right: high },
        });

        if (satisfied) {
          i += 1;
          partFrame.stage = 'advance-i';
          partFrame.locals = { low, high, pivot, i, j };
          activePartition.i = i;
          activePartition.stage = 'advance-i';
          activePartition.invariantNote = `Incremented i to ${i}; preparing swap(&arr[${i}], &arr[${j}])${
            i === j ? ' (self-swap since i == j)' : ''
          }.`;

          recordFrame({
            opType: OperationType.HIGHLIGHT,
            activeIds: rangeIndices(low, high),
            modifiedIds: i === j ? [i] : [i, j],
            explanation: `Condition satisfied: incremented i to ${i}. Next: swap(&arr[${i}], &arr[${j}]).`,
            codeLines: CODE_LINES.advanceI,
            activeBoundaries: { left: low, mid: null, right: high },
          });

          executeSwap(partCallId, i, j, depth + 1, {
            isFinalPlacement: false,
            partFrame,
            treeNode,
          });
        }
      }

      // 5. Final pivot placement: swap(&arr[i + 1], &arr[high]);
      const pi = i + 1;
      activePartition.comparison = null;
      activePartition.j = high;
      executeSwap(partCallId, pi, high, depth + 1, {
        isFinalPlacement: true,
        partFrame,
        treeNode,
      });

      // 6. Mark finalized pivot and spawn recursive child nodes in tree
      finalizedPivots.push(pi);
      markFinalized(pi);
      activePartition.activeSwap = null;
      activePartition.partitionIndex = pi;
      activePartition.pivotCurrentIndex = pi;
      activePartition.stage = 'partition-return';
      activePartition.finalizedPivotIndices = [...finalizedPivots];
      activePartition.invariantNote = `Partition complete: pivot ${pivotLabel} finalized at index pi = ${pi}. Recursive calls will sort [${low}..${
        pi - 1
      }] and [${pi + 1}..${high}], excluding [${pi}].`;

      partFrame.stage = 'return';
      partFrame.locals = { low, high, pivot, i, pi };

      if (treeNode) {
        treeNode.partitionIndex = pi;
        treeNode.mid = pi;
        treeNode.values = arr.slice(low, high + 1);
        treeNode.tags = tags ? tags.slice(low, high + 1) : null;
        const leftChild = createTreeNode({
          left: low,
          right: pi - 1,
          parentId: parentNodeId,
          branch: 'left',
          depth: treeNode.depth + 1,
        });
        const rightChild = createTreeNode({
          left: pi + 1,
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
        explanation: `partition(arr, ${low}, ${high}) returns pi = ${pi}. Pivot ${pivotLabel} is now finalized at index [${pi}].`,
        codeLines: CODE_LINES.partitionReturn,
        activeBoundaries: { left: low, mid: pi, right: high },
      });

      callStack.pop();
      activePartition = null;
      return pi;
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
          ? `Call quickSort(arr, ${low}, ${high}): low < high (${low} < ${high}) is false → empty-range base case.`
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
            : `Entering quickSort(arr, ${low}, ${high}); preparing to partition [${low}..${high}].`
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
            ? `Empty-range base case return from quickSort(arr, ${low}, ${high}).`
            : `Singleton base case return from quickSort(arr, ${low}, ${high}); element ${formatElem(
                low
              )} at [${low}] is in final position.`,
          codeLines: CODE_LINES.baseCaseReturn,
          activeBoundaries: { left: low, mid: null, right: high },
          partitionSnapshot: createIdlePartition(
            'base-case',
            isEmpty
              ? `Empty range [${low}..${high}] resolved with 0 work.`
              : `Single element arr[${low}] = ${formatElem(low)} is finalized.`
          ),
        });

        callStack.pop();
        if (treeNode) {
          treeNode.status = 'completed';
        }
        return;
      }

      // Partition subarray [low..high]
      qsFrame.stage = 'partition';
      const pi = executePartition(nodeId, low, high, depth + 1);
      qsFrame.mid = pi;
      qsFrame.locals = { low, high, pi };

      const [leftChildId, rightChildId] = treeNode ? treeNode.childIds : [];

      // Left recursive branch: quickSort(arr, low, pi - 1)
      qsFrame.stage = 'left-recursion';
      if (treeNode) {
        treeNode.status = 'active';
      }
      recordFrame({
        opType: OperationType.DIVIDE,
        activeIds: low <= pi - 1 ? rangeIndices(low, pi - 1) : [],
        explanation: `Recurse left: quickSort(arr, ${low}, ${pi - 1}) (excluding finalized pivot at [${pi}]).`,
        codeLines: CODE_LINES.callLeft,
        activeBoundaries: { left: low, mid: pi, right: high },
        partitionSnapshot: createIdlePartition(
          'left-branch',
          `Preparing left recursive branch [${low}..${pi - 1}]; pivot at [${pi}] remains fixed.`
        ),
      });
      executeQuickSort(leftChildId, low, pi - 1, nodeId, depth + 1);

      // Right recursive branch: quickSort(arr, pi + 1, high)
      qsFrame.stage = 'right-recursion';
      recordFrame({
        opType: OperationType.DIVIDE,
        activeIds: pi + 1 <= high ? rangeIndices(pi + 1, high) : [],
        explanation: `Recurse right: quickSort(arr, ${pi + 1}, ${high}) (excluding finalized pivot at [${pi}]).`,
        codeLines: CODE_LINES.callRight,
        activeBoundaries: { left: low, mid: pi, right: high },
        partitionSnapshot: createIdlePartition(
          'right-branch',
          `Preparing right recursive branch [${pi + 1}..${high}]; pivot at [${pi}] remains fixed.`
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
          `Subarray [${low}..${high}] fully resolved.`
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
      explanation: `Quick Sort (Lomuto) Complete: Sorted ${n} element${n === 1 ? '' : 's'} (${
        order === 'desc' ? 'descending' : 'ascending'
      }). Calls: ${quickSortCalls}, Partitions: ${partitionCalls}, Comparisons: ${comparisons}, Swaps: ${swapCalls} (${distinctSwaps} distinct, ${selfSwaps} self-swaps).`,
      codeLines: CODE_LINES.complete,
      activeBoundaries: { left: 0, mid: null, right: n - 1 },
      partitionSnapshot: createIdlePartition(
        'complete',
        `All ${n} elements sorted in-place with ${finalizedPivots.length} finalized pivots and 0 auxiliary array allocations.`
      ),
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n log n)',
      bestNote: 'Balanced partitions split near median',
      average: 'Θ(n log n)',
      averageNote: 'Random inputs average O(log n) depth',
      worst: 'O(n²)',
      worstNote: 'Sorted/reverse/all-equal with last-element pivot',
    },
    space: {
      auxiliary: 'O(log n) – O(n)',
      worst: 'O(n)',
      auxiliaryNote: 'O(1) partition space + O(log n) avg / O(n) worst recursion stack',
    },
    explanation:
      'Quick Sort (Lomuto) partitions in-place using O(1) auxiliary partition variables (pivot, i, j, temp), while recursive call stack space is O(log n) on balanced partitions and O(n) in the worst case (already sorted, reverse-sorted, or all-equal inputs with last-element pivot). Time complexity is O(n log n) best/average and O(n²) worst-case (non-adaptive for this implementation). AlgoLens visualization frames use separate history memory outside the algorithm.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Quick Sort (Lomuto Partition) is an in-place divide-and-conquer comparison sorting algorithm. It chooses the last element arr[high] as the pivot, scans [low..high-1] to group elements satisfying the order predicate into [low..i], places the pivot at its final sorted index i + 1, and recursively sorts the two subarrays excluding the finalized pivot.',

    howItWorks: [
      'Base Case Check: If low >= high, the subarray has 0 (empty range) or 1 (singleton) element and is already sorted; return immediately.',
      'Pivot Selection: Choose the rightmost element pivot = arr[high] (Last Element strategy).',
      'Pointer Initialization: Set boundary pointer i = low - 1 (initially empty left partition) and scan pointer j = low.',
      'Lomuto Scan & Invariant: For j = low through high - 1, compare arr[j] <= pivot (or >= for descending). When true, increment i and call swap(&arr[i], &arr[j]) unconditionally—even when i == j (a self-swap).',
      'Final Pivot Placement: After the loop finishes, call swap(&arr[i + 1], &arr[high]) and return pi = i + 1. The pivot is now in its final sorted position.',
      'Exclude Finalized Pivot & Recurse: Recursively invoke quickSort(arr, low, pi - 1) and quickSort(arr, pi + 1, high). Never include index pi in subsequent partitions.',
    ],

    invariant:
      'Lomuto Partition Invariant: At the start of each loop iteration for j in [low..high-1]: (1) arr[low..i] contains processed elements <= pivot (ascending) or >= pivot (descending); (2) arr[i+1..j-1] contains processed elements > pivot (or < pivot); (3) arr[j..high-1] contains unprocessed elements; (4) arr[high] holds the active pivot.',

    stability: {
      isStable: false,
      explanation:
        'Quick Sort with Lomuto partitioning is NOT STABLE in general because long-distance swaps—especially final pivot placement swap(&arr[i + 1], &arr[high])—can move an equal element past another copy with the same key. Note that not every input containing duplicates happens to invert equal elements; instability means relative order is not guaranteed across all inputs.',
      counterexample:
        'Ascending trace on [2A, 2B, 1]: pivot = arr[2] = 1, i = -1. Neither 2A <= 1 nor 2B <= 1 holds, so final pivot placement executes swap(&arr[0], &arr[2]), yielding [1, 2B, 2A]. Equal elements 2A and 2B inverted order!',
    },

    pseudocode: `QUICKSORT(A, low, high)
  if low < high then
    pi = PARTITION(A, low, high)
    QUICKSORT(A, low, pi - 1)
    QUICKSORT(A, pi + 1, high)

PARTITION(A, low, high)
  pivot = A[high]
  i = low - 1
  for j = low to high - 1 do
    if A[j] <= pivot then
      i = i + 1
      SWAP(A[i], A[j])
  SWAP(A[i + 1], A[high])
  return i + 1`,

    dryRunTable: {
      title: 'Partition Sequence on C Reference: [38, 27, 43, 3, 9, 82, 10]',
      headers: ['Partition', 'Range [low..high]', 'Pivot', 'Final Index (pi)', 'Comparisons', 'Swap Calls', 'Resulting Subarray'],
      rows: [
        ['Part 1', '[0..6]', '10', '2', '6', '3', '[3, 9, 10, 38, 27, 82, 43]'],
        ['Part 2', '[0..1]', '9', '1', '1', '2 (2 self)', '[3, 9]'],
        ['Part 3', '[3..6]', '43', '5', '3', '3 (2 self)', '[38, 27, 43, 82]'],
        ['Part 4', '[3..4]', '27', '3', '1', '1', '[27, 38]'],
      ],
    },

    properties: [
      {
        name: 'In-Place Partitioning & Stack Space',
        description:
          'Partitioning uses O(1) auxiliary variables (0 dynamic array allocations), unlike Merge Sort’s O(n) L/R buffers. Total auxiliary space is determined by the recursion call stack: O(log n) average, O(n) worst-case.',
      },
      {
        name: 'Unconditional Self-Swaps (i == j)',
        description:
          'The human-authored C implementation calls swap(&arr[i], &arr[j]) whenever arr[j] <= pivot, even when i == j. Each call performs 2 logical array reads and 2 logical array writes.',
      },
      {
        name: 'Finalized Pivot Exclusion',
        description:
          'Once partition() returns pi, arr[pi] is permanently in its final sorted slot. Recursive calls operate strictly on [low..pi-1] and [pi+1..high].',
      },
      {
        name: 'Worst-Case Skewed Recursion (O(n²))',
        description:
          'With last-element pivot selection, already-sorted, reverse-sorted, and all-equal arrays produce maximally unbalanced partitions: n(n-1)/2 comparisons, (n-1)(n+2)/2 swap calls, and O(n) stack depth.',
      },
    ],

    advantages: [
      'In-place partitioning with O(1) extra array memory (no L/R buffer allocations).',
      'Strong cache locality and fast inner loop on average-case inputs.',
      'Excellent average-case O(n log n) performance in practice.',
    ],

    limitations: [
      'O(n²) worst-case time and O(n) stack depth on sorted, reverse-sorted, or all-equal inputs with last-element pivot.',
      'Not stable: relative order of equal keys can be inverted by swaps.',
      'Non-adaptive in this fixed last-element Lomuto form (already-sorted input triggers worst case).',
    ],

    useCases: [
      'Teaching partition invariants, pointer partitioning, and best vs. worst-case recursion trees.',
      'Memory-constrained in-place sorting when stability is not required (typically paired with randomized or median-of-three pivot in production).',
      'Foundation for Quickselect (k-th order statistics via Lomuto partition).',
    ],

    comparisonWithOthers:
      'Unlike Merge Sort (which guarantees O(n log n) worst-case time and stability using O(n) auxiliary L/R arrays), Quick Sort (Lomuto) partitions in-place with O(1) partition buffer space (0 heap allocations) and O(log n) average / O(n) worst recursion stack, trading stability and worst-case guarantees for in-place execution. Compared to Bubble, Selection, and Insertion Sort, Quick Sort achieves O(n log n) average time instead of O(n²).',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
