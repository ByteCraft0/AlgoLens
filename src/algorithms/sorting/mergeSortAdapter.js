/**
 * @file mergeSortAdapter.js
 * Production-ready Merge Sort Algorithm Adapter for AlgoLens.
 *
 * Implements the deterministic execution frame contract based directly upon
 * the human-authored C reference implementation (implementations/c/merge_sort.c).
 * Preserves top-down recursive mergeSort(), dynamic temporary L and R buffers,
 * safe midpoint calculation (left + (right - left) / 2), stable comparison
 * (L[i] <= R[j] for ascending, L[i] >= R[j] for descending), remaining-element
 * loops, explicit free(L)/free(R), and full recursive call-stack & tree telemetry.
 */

import { OperationType } from '../../engine/types.js';
import {
  cloneCallStack,
  cloneRecursionTree,
  cloneAuxiliaryState,
} from '../../engine/recursionUtils.js';
import cSourceRaw from '../../../implementations/c/merge_sort.c?raw';

/**
 * Raw C reference implementation loaded verbatim from implementations/c/merge_sort.c
 */
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <iostream>
#include <vector>

void merge(std::vector<int>& arr, int left, int mid, int right) {
    int n1 = mid - left + 1;
    int n2 = right - mid;

    std::vector<int> L(n1);
    std::vector<int> R(n2);

    for (int i = 0; i < n1; i++)
        L[i] = arr[left + i];
    for (int j = 0; j < n2; j++)
        R[j] = arr[mid + 1 + j];

    int i = 0, j = 0, k = left;
    while (i < n1 && j < n2) {
        if (L[i] <= R[j]) {
            arr[k++] = L[i++];
        } else {
            arr[k++] = R[j++];
        }
    }

    while (i < n1) {
        arr[k++] = L[i++];
    }
    while (j < n2) {
        arr[k++] = R[j++];
    }
}

void mergeSort(std::vector<int>& arr, int left, int right) {
    if (left < right) {
        int mid = left + (right - left) / 2;

        mergeSort(arr, left, mid);
        mergeSort(arr, mid + 1, right);
        merge(arr, left, mid, right);
    }
}

int main() {
    std::vector<int> arr = {38, 27, 43, 3, 9, 82, 10};
    mergeSort(arr, 0, static_cast<int>(arr.size()) - 1);
    return 0;
}`;

const JS_SOURCE = `function merge(arr, left, mid, right) {
    const n1 = mid - left + 1;
    const n2 = right - mid;

    const L = new Array(n1);
    const R = new Array(n2);

    for (let i = 0; i < n1; i++)
        L[i] = arr[left + i];
    for (let j = 0; j < n2; j++)
        R[j] = arr[mid + 1 + j];

    let i = 0, j = 0, k = left;
    while (i < n1 && j < n2) {
        if (L[i] <= R[j]) {
            arr[k++] = L[i++];
        } else {
            arr[k++] = R[j++];
        }
    }

    while (i < n1) {
        arr[k++] = L[i++];
    }
    while (j < n2) {
        arr[k++] = R[j++];
    }
}

function mergeSort(arr, left, right) {
    if (left < right) {
        const mid = left + Math.floor((right - left) / 2);

        mergeSort(arr, left, mid);
        mergeSort(arr, mid + 1, right);
        merge(arr, left, mid, right);
    }
}

const arr = [38, 27, 43, 3, 9, 82, 10];
mergeSort(arr, 0, arr.length - 1);`;

const PYTHON_SOURCE = `def merge(arr, left, mid, right):
    n1 = mid - left + 1
    n2 = right - mid

    L = [0] * n1
    R = [0] * n2

    for i in range(n1):
        L[i] = arr[left + i]
    for j in range(n2):
        R[j] = arr[mid + 1 + j]

    i = 0
    j = 0
    k = left
    while i < n1 and j < n2:
        if L[i] <= R[j]:
            arr[k] = L[i]
            i += 1
        else:
            arr[k] = R[j]
            j += 1
        k += 1

    while i < n1:
        arr[k] = L[i]
        i += 1
        k += 1
    while j < n2:
        arr[k] = R[j]
        j += 1
        k += 1

def merge_sort(arr, left, right):
    if left < right:
        mid = left + (right - left) // 2

        merge_sort(arr, left, mid)
        merge_sort(arr, mid + 1, right)
        merge(arr, left, mid, right)

if __name__ == "__main__":
    arr = [38, 27, 43, 3, 9, 82, 10]
    merge_sort(arr, 0, len(arr) - 1)`;

const JAVA_SOURCE = `public class MergeSort {
    public static void merge(int[] arr, int left, int mid, int right) {
        int n1 = mid - left + 1;
        int n2 = right - mid;

        int[] L = new int[n1];
        int[] R = new int[n2];

        for (int i = 0; i < n1; i++)
            L[i] = arr[left + i];
        for (int j = 0; j < n2; j++)
            R[j] = arr[mid + 1 + j];

        int i = 0, j = 0, k = left;
        while (i < n1 && j < n2) {
            if (L[i] <= R[j]) {
                arr[k++] = L[i++];
            } else {
                arr[k++] = R[j++];
            }
        }

        while (i < n1) {
            arr[k++] = L[i++];
        }
        while (j < n2) {
            arr[k++] = R[j++];
        }
    }

    public static void mergeSort(int[] arr, int left, int right) {
        if (left < right) {
            int mid = left + (right - left) / 2;

            mergeSort(arr, left, mid);
            mergeSort(arr, mid + 1, right);
            merge(arr, left, mid, right);
        }
    }

    public static void main(String[] args) {
        int[] arr = {38, 27, 43, 3, 9, 82, 10};
        mergeSort(arr, 0, arr.length - 1);
    }
}`;

const CODE_LINES = {
  init: { c: 74, cpp: 45, javascript: 41, python: 44, java: 43 },
  mergeSortEntry: { c: 51, cpp: 34, javascript: 31, python: 35, java: 32 },
  mergeSortDivide: { c: 52, cpp: 35, javascript: 32, python: 36, java: 33 },
  mergeSortCallLeft: { c: 54, cpp: 37, javascript: 34, python: 38, java: 35 },
  mergeSortCallRight: { c: 55, cpp: 38, javascript: 35, python: 39, java: 36 },
  mergeSortCallMerge: { c: 56, cpp: 39, javascript: 36, python: 40, java: 37 },
  mergeSortReturn: { c: 58, cpp: 41, javascript: 38, python: 35, java: 39 },
  mergeEntry: { c: 9, cpp: 4, javascript: 1, python: 1, java: 2 },
  mergeAllocate: { c: 13, cpp: 8, javascript: 5, python: 5, java: 6 },
  mergeCopyLeft: { c: 25, cpp: 12, javascript: 9, python: 9, java: 10 },
  mergeCopyRight: { c: 27, cpp: 14, javascript: 11, python: 11, java: 12 },
  mergeCompare: { c: 31, cpp: 18, javascript: 15, python: 17, java: 16 },
  mergeWriteLeft: { c: 32, cpp: 19, javascript: 16, python: 18, java: 17 },
  mergeWriteRight: { c: 34, cpp: 21, javascript: 18, python: 21, java: 19 },
  mergeRemainLeft: { c: 39, cpp: 26, javascript: 23, python: 26, java: 24 },
  mergeRemainRight: { c: 43, cpp: 29, javascript: 26, python: 30, java: 27 },
  mergeComplete: { c: 44, cpp: 30, javascript: 27, python: 32, java: 28 },
  mergeFree: { c: 46, cpp: 31, javascript: null, python: null, java: null },
  mergeReturn: { c: 48, cpp: 31, javascript: 28, python: 32, java: 29 },
  complete: { c: 79, cpp: 46, javascript: 41, python: 44, java: 44 },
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
 * Identity-aware Merge Sort helper for rigorous stability verification.
 * Preserves top-down recursive splitting and left-preference on equality (<= asc, >= desc).
 *
 * @template T
 * @param {Array<{ value: number, id: T }>} items
 * @param {'asc'|'desc'} [order='asc']
 * @returns {Array<{ value: number, id: T }>}
 */
export function sortWithIdentityTags(items, order = 'asc') {
  const arr = items.map((item) => ({ ...item }));
  if (arr.length <= 1) return arr;

  function mergeSlice(left, mid, right) {
    const L = arr.slice(left, mid + 1);
    const R = arr.slice(mid + 1, right + 1);
    let i = 0;
    let j = 0;
    let k = left;

    while (i < L.length && j < R.length) {
      const takeLeft = order === 'desc' ? L[i].value >= R[j].value : L[i].value <= R[j].value;
      if (takeLeft) {
        arr[k++] = L[i++];
      } else {
        arr[k++] = R[j++];
      }
    }
    while (i < L.length) {
      arr[k++] = L[i++];
    }
    while (j < R.length) {
      arr[k++] = R[j++];
    }
  }

  function mergeSortRange(left, right) {
    if (left < right) {
      const mid = left + Math.floor((right - left) / 2);
      mergeSortRange(left, mid);
      mergeSortRange(mid + 1, right);
      mergeSlice(left, mid, right);
    }
  }

  mergeSortRange(0, arr.length - 1);
  return arr;
}

/**
 * Pre-build deterministic binary recursion tree skeleton for [0..n-1].
 * Nodes start in 'pending' status so coordinates remain stable throughout playback.
 */
function buildRecursionTreeSkeleton(arr, tags) {
  const nodes = [];
  const nodeById = new Map();
  let nextId = 0;

  function build(left, right, parentId, branch, depth) {
    const id = `ms-${nextId++}`;
    const isBase = left >= right;
    const node = {
      id,
      parentId,
      childIds: [],
      branch,
      functionName: 'mergeSort',
      left,
      mid: null,
      right,
      depth,
      status: 'pending',
      isBaseCase: isBase,
      values: arr.slice(left, right + 1),
      tags: tags ? tags.slice(left, right + 1) : null,
    };
    nodes.push(node);
    nodeById.set(id, node);

    if (!isBase) {
      const mid = left + Math.floor((right - left) / 2);
      const leftChildId = build(left, mid, id, 'left', depth + 1);
      const rightChildId = build(mid + 1, right, id, 'right', depth + 1);
      node.childIds = [leftChildId, rightChildId];
    }
    return id;
  }

  if (arr.length === 0) {
    return { rootId: null, nodes: [], nodeById };
  }

  const rootId = build(0, arr.length - 1, null, 'root', 0);
  return { rootId, nodes, nodeById };
}

export const mergeSortAdapter = {
  id: 'merge-sort',
  name: 'Merge Sort',
  category: 'Sorting',
  subCategory: 'Divide & Conquer Sorts',
  dataStructureType: 'array',
  isDemonstration: false,
  supportsOrder: true,
  description:
    'Merge Sort is a deterministic O(n log n) divide-and-conquer sorting algorithm. It recursively splits the array into halves down to single-element base cases, allocates temporary L and R subarrays, and merges sorted halves stably back into the main array. AlgoLens integrates the human-authored C reference implementation verbatim.',

  // Default array matching implementations/c/merge_sort.c verbatim
  defaultInput: [38, 27, 43, 3, 9, 82, 10],

  presets: [
    { label: 'C Reference (Default)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Duplicates (Stability)', values: [4, 2, 4, 1, 2] },
    { label: 'Already Sorted', values: [3, 9, 10, 27, 38, 43, 82] },
    { label: 'Reverse Sorted', values: [82, 43, 38, 27, 10, 9, 3] },
    { label: 'Mixed Values', values: [38, -27, 0, 43, -3, 9, -10] },
    { label: 'All Equal', values: [5, 5, 5, 5, 5] },
    { label: 'Two Elements', values: [27, 10] },
    { label: 'Single Element', values: [38] },
    { label: 'Random (8)', values: () => Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5) },
  ],

  /**
   * Validates and sanitizes user input for Merge Sort.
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
   * Follows implementations/c/merge_sort.c logic step-by-step and emits immutable
   * recursive call stack, recursion tree, auxiliary buffer, and metric snapshots.
   *
   * Metric conventions (documented and matched to C reference):
   * - Copy to L/R (`L[i] = arr[left + i]` / `R[j] = arr[mid + 1 + j]`): +1 main array read, +1 aux array write.
   * - Element comparison (`L[i] <= R[j]`): +1 comparison, +2 aux array reads (`L[i]` and `R[j]`).
   *   Loop bounds (`i < n1 && j < n2`, `left < right`) are control-flow checks, not element comparisons.
   * - Write-back (`arr[k++] = L[i++]` / `R[j++]`): +1 aux array read, +1 main array write.
   * - Swaps always remain 0.
   * - Temporary allocations/deallocations count each dynamic buffer (`L` and `R` = +2 per merge).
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

    // Static-coordinate recursion tree skeleton (all nodes start 'pending')
    const { rootId, nodes: treeNodes, nodeById } = buildRecursionTreeSkeleton(arr, tags);

    // Live execution state (snapshotted immutably on every frame)
    const callStack = [];
    let auxState = null;

    // Deterministic cumulative counters
    let comparisons = 0;
    const swaps = 0; // Merge Sort never swaps
    let mainArrayReads = 0;
    let mainArrayWrites = 0;
    let auxArrayReads = 0;
    let auxArrayWrites = 0;
    let mergeSortCalls = 0;
    let mergeCalls = 0;
    let baseCases = 0;
    let mergeOperations = 0;
    let maxDepthReached = 0;
    let maxActiveFrames = 0;
    let maxMergeSortFrames = 0;
    let tempAllocations = 0;
    let tempDeallocations = 0;
    let currentAuxElements = 0;
    let peakAuxElements = 0;
    let finalized = [];

    const recordFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = finalized,
      explanation,
      codeLines,
      activeBoundaries = null,
      phase = 'init',
    }) => {
      const topFrame = callStack.length > 0 ? callStack[callStack.length - 1] : null;
      const totalLogicalReads = mainArrayReads + auxArrayReads;
      const totalLogicalWrites = mainArrayWrites + auxArrayWrites;
      const fallbackLine = codeLines.c ?? codeLines.javascript ?? null;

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
        codeLine: fallbackLine,
        stats: {
          comparisons,
          swaps,
          reads: totalLogicalReads,
          writes: totalLogicalWrites,
          custom: {
            mainArrayReads,
            mainArrayWrites,
            auxArrayReads,
            auxArrayWrites,
            totalLogicalReads,
            totalLogicalWrites,
            mergeSortCalls,
            mergeCalls,
            baseCases,
            mergeOperations,
            currentRecursionDepth: topFrame ? topFrame.depth : 0,
            maxRecursionDepth: maxDepthReached,
            maxActiveMergeSortFrames: maxMergeSortFrames,
            maxCallStackFrames: maxActiveFrames,
            tempAllocations,
            tempDeallocations,
            activeTempAllocations: tempAllocations - tempDeallocations,
            currentAuxElements,
            peakAuxElements,
            currentAuxBytes: currentAuxElements * 4,
            peakAuxBytes: peakAuxElements * 4,
            sortedCount: finalizedIds.length,
            unsortedCount: n - finalizedIds.length,
          },
        },
        metadata: {
          order,
          originIndices: [...origins],
          ...(tags ? { elementTags: [...tags] } : {}),
          codeLines: { ...codeLines },
          merge: {
            phase,
            left: activeBoundaries ? activeBoundaries.left : null,
            mid: activeBoundaries ? activeBoundaries.mid : null,
            right: activeBoundaries ? activeBoundaries.right : null,
            i: auxState?.pointers?.i ?? null,
            j: auxState?.pointers?.j ?? null,
            k: auxState?.pointers?.k ?? null,
          },
          recursion: {
            algorithmType: 'divide-and-conquer',
            activeCallId: topFrame ? topFrame.callId : null,
            currentDepth: topFrame ? topFrame.depth : 0,
            maxDepthReached,
            maxActiveFrames,
            maxMergeSortFrames,
            activeBoundaries: activeBoundaries ? { ...activeBoundaries } : null,
            callStack: cloneCallStack(callStack),
            tree: cloneRecursionTree(rootId, treeNodes),
            auxiliary: cloneAuxiliaryState(auxState),
            locals: topFrame?.locals ? { ...topFrame.locals } : {},
          },
        },
      });
    };

    // Frame 0: Initialization
    recordFrame({
      opType: OperationType.INIT,
      activeIds: n >= 1 ? rangeIndices(0, n - 1) : [],
      explanation:
        n === 0
          ? 'Merge Sort initialized with empty array. No recursive calls required.'
          : `Merge Sort initialized with ${n} element${n === 1 ? '' : 's'} (${
              order === 'desc' ? 'descending' : 'ascending'
            }). Preparing top-level call mergeSort(arr, 0, ${n - 1}).`,
      codeLines: CODE_LINES.init,
      activeBoundaries: n >= 1 ? { left: 0, mid: null, right: n - 1 } : null,
      phase: 'init',
    });

    if (n === 0) {
      recordFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: [],
        explanation: 'Merge Sort Complete: Empty array requires 0 calls, 0 comparisons, and 0 auxiliary allocations.',
        codeLines: CODE_LINES.complete,
        phase: 'complete',
      });
      return frames;
    }

    const opSign = order === 'desc' ? '>=' : '<=';

    function executeMerge(parentCallId, left, mid, right, depth) {
      mergeCalls += 1;
      const mergeCallId = `merge-${mergeCalls}`;
      const n1 = mid - left + 1;
      const n2 = right - mid;

      const parentTreeNode = nodeById.get(parentCallId);
      if (parentTreeNode) {
        parentTreeNode.status = 'merging';
      }

      const mergeFrame = {
        callId: mergeCallId,
        parentCallId,
        functionName: 'merge',
        left,
        mid,
        right,
        depth,
        stage: 'entry',
        isBaseCase: false,
        locals: { left, mid, right, n1, n2 },
      };
      callStack.push(mergeFrame);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);

      // 1. Enter merge()
      recordFrame({
        opType: OperationType.CALL,
        activeIds: rangeIndices(left, right),
        explanation: `Enter merge(arr, left=${left}, mid=${mid}, right=${right}) with n1=${n1} and n2=${n2}.`,
        codeLines: CODE_LINES.mergeEntry,
        activeBoundaries: { left, mid, right },
        phase: 'merge-entry',
      });

      // 2. Allocate temporary L[n1] and R[n2]
      tempAllocations += 2;
      currentAuxElements = n1 + n2;
      peakAuxElements = Math.max(peakAuxElements, currentAuxElements);
      mergeFrame.stage = 'allocate';

      const leftBuffer = Array.from({ length: n1 }, () => ({
        value: null,
        originIndex: null,
        tag: '',
        status: 'empty',
      }));
      const rightBuffer = Array.from({ length: n2 }, () => ({
        value: null,
        originIndex: null,
        tag: '',
        status: 'empty',
      }));

      auxState = {
        callId: mergeCallId,
        leftBounds: [left, mid],
        rightBounds: [mid + 1, right],
        n1,
        n2,
        leftArray: leftBuffer,
        rightArray: rightBuffer,
        pointers: { i: null, j: null, k: null, left, mid, right },
        activeCopyTarget: null,
        activeWriteTarget: null,
        isFreed: false,
      };

      recordFrame({
        opType: OperationType.ALLOCATE,
        activeIds: rangeIndices(left, right),
        explanation: `Allocated temporary arrays L[${n1}] and R[${n2}] (${n1 + n2} element slots, ~${
          (n1 + n2) * 4
        } bytes in C).`,
        codeLines: CODE_LINES.mergeAllocate,
        activeBoundaries: { left, mid, right },
        phase: 'allocate',
      });

      // 3. Copy arr[left..mid] -> L[0..n1-1]
      mergeFrame.stage = 'copy-left';
      for (let i = 0; i < n1; i++) {
        const srcIdx = left + i;
        mainArrayReads += 1;
        auxArrayWrites += 1;
        leftBuffer[i] = {
          value: arr[srcIdx],
          originIndex: origins[srcIdx],
          tag: tags ? tags[srcIdx] : '',
          status: 'copied',
        };
        auxState.pointers = { i, j: null, k: null, left, mid, right };
        auxState.activeCopyTarget = { array: 'L', index: i, sourceIndex: srcIdx };
        mergeFrame.locals = { left, mid, right, n1, n2, i };

        recordFrame({
          opType: OperationType.COPY,
          activeIds: [srcIdx],
          explanation: `Copied arr[${srcIdx}] (${arr[srcIdx]}${tags ? tags[srcIdx] : ''}) into L[${i}].`,
          codeLines: CODE_LINES.mergeCopyLeft,
          activeBoundaries: { left, mid, right },
          phase: 'copy-left',
        });
      }

      // 4. Copy arr[mid+1..right] -> R[0..n2-1]
      mergeFrame.stage = 'copy-right';
      for (let j = 0; j < n2; j++) {
        const srcIdx = mid + 1 + j;
        mainArrayReads += 1;
        auxArrayWrites += 1;
        rightBuffer[j] = {
          value: arr[srcIdx],
          originIndex: origins[srcIdx],
          tag: tags ? tags[srcIdx] : '',
          status: 'copied',
        };
        auxState.pointers = { i: null, j, k: null, left, mid, right };
        auxState.activeCopyTarget = { array: 'R', index: j, sourceIndex: srcIdx };
        mergeFrame.locals = { left, mid, right, n1, n2, j };

        recordFrame({
          opType: OperationType.COPY,
          activeIds: [srcIdx],
          explanation: `Copied arr[${srcIdx}] (${arr[srcIdx]}${tags ? tags[srcIdx] : ''}) into R[${j}].`,
          codeLines: CODE_LINES.mergeCopyRight,
          activeBoundaries: { left, mid, right },
          phase: 'copy-right',
        });
      }

      auxState.activeCopyTarget = null;

      // 5. Two-pointer merge comparison & write-back
      let i = 0;
      let j = 0;
      let k = left;

      while (i < n1 && j < n2) {
        comparisons += 1;
        auxArrayReads += 2;
        leftBuffer[i].status = 'comparing';
        rightBuffer[j].status = 'comparing';
        auxState.pointers = { i, j, k, left, mid, right };
        auxState.activeWriteTarget = null;
        mergeFrame.stage = 'compare';
        mergeFrame.locals = { left, mid, right, n1, n2, i, j, k };

        const leftItem = leftBuffer[i];
        const rightItem = rightBuffer[j];
        const takeLeft =
          order === 'desc' ? leftItem.value >= rightItem.value : leftItem.value <= rightItem.value;
        const isEqual = leftItem.value === rightItem.value;

        recordFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [k],
          explanation: `Comparing L[${i}] (${leftItem.value}${leftItem.tag}) ${opSign} R[${j}] (${rightItem.value}${rightItem.tag}): ${
            takeLeft ? 'true' : 'false'
          }.${isEqual ? ' Equal values: choosing L[i] preserves stability.' : ''} Destination is arr[${k}].`,
          codeLines: CODE_LINES.mergeCompare,
          activeBoundaries: { left, mid, right },
          phase: 'compare',
        });

        auxArrayReads += 1;
        mainArrayWrites += 1;
        mergeFrame.stage = 'write-back';

        if (takeLeft) {
          arr[k] = leftItem.value;
          origins[k] = leftItem.originIndex;
          if (tags) tags[k] = leftItem.tag;
          leftBuffer[i].status = 'consumed';
          rightBuffer[j].status = 'copied';
          auxState.activeWriteTarget = { sourceArray: 'L', sourceIndex: i, destIndex: k };

          recordFrame({
            opType: OperationType.WRITE,
            modifiedIds: [k],
            explanation: `Wrote L[${i}] (${leftItem.value}${leftItem.tag}) back into arr[${k}]. Advanced i → ${
              i + 1
            }, k → ${k + 1}.`,
            codeLines: CODE_LINES.mergeWriteLeft,
            activeBoundaries: { left, mid, right },
            phase: 'write-back',
          });
          i += 1;
        } else {
          arr[k] = rightItem.value;
          origins[k] = rightItem.originIndex;
          if (tags) tags[k] = rightItem.tag;
          rightBuffer[j].status = 'consumed';
          leftBuffer[i].status = 'copied';
          auxState.activeWriteTarget = { sourceArray: 'R', sourceIndex: j, destIndex: k };

          recordFrame({
            opType: OperationType.WRITE,
            modifiedIds: [k],
            explanation: `Wrote R[${j}] (${rightItem.value}${rightItem.tag}) back into arr[${k}]. Advanced j → ${
              j + 1
            }, k → ${k + 1}.`,
            codeLines: CODE_LINES.mergeWriteRight,
            activeBoundaries: { left, mid, right },
            phase: 'write-back',
          });
          j += 1;
        }
        k += 1;
      }

      // 6. Remaining elements in L
      while (i < n1) {
        auxArrayReads += 1;
        mainArrayWrites += 1;
        const leftItem = leftBuffer[i];
        arr[k] = leftItem.value;
        origins[k] = leftItem.originIndex;
        if (tags) tags[k] = leftItem.tag;
        leftBuffer[i].status = 'consumed';
        auxState.pointers = { i, j, k, left, mid, right };
        auxState.activeWriteTarget = { sourceArray: 'L', sourceIndex: i, destIndex: k };
        mergeFrame.stage = 'copy-remaining-left';
        mergeFrame.locals = { left, mid, right, n1, n2, i, j, k };

        recordFrame({
          opType: OperationType.WRITE,
          modifiedIds: [k],
          explanation: `Copied remaining L[${i}] (${leftItem.value}${leftItem.tag}) into arr[${k}].`,
          codeLines: CODE_LINES.mergeRemainLeft,
          activeBoundaries: { left, mid, right },
          phase: 'write-remaining-left',
        });
        i += 1;
        k += 1;
      }

      // 7. Remaining elements in R
      while (j < n2) {
        auxArrayReads += 1;
        mainArrayWrites += 1;
        const rightItem = rightBuffer[j];
        arr[k] = rightItem.value;
        origins[k] = rightItem.originIndex;
        if (tags) tags[k] = rightItem.tag;
        rightBuffer[j].status = 'consumed';
        auxState.pointers = { i, j, k, left, mid, right };
        auxState.activeWriteTarget = { sourceArray: 'R', sourceIndex: j, destIndex: k };
        mergeFrame.stage = 'copy-remaining-right';
        mergeFrame.locals = { left, mid, right, n1, n2, i, j, k };

        recordFrame({
          opType: OperationType.WRITE,
          modifiedIds: [k],
          explanation: `Copied remaining R[${j}] (${rightItem.value}${rightItem.tag}) into arr[${k}].`,
          codeLines: CODE_LINES.mergeRemainRight,
          activeBoundaries: { left, mid, right },
          phase: 'write-remaining-right',
        });
        j += 1;
        k += 1;
      }

      // 8. Merge operation completed
      mergeOperations += 1;
      auxState.activeWriteTarget = null;
      auxState.pointers = { i, j, k, left, mid, right };
      mergeFrame.stage = 'merge-complete';
      if (parentTreeNode) {
        parentTreeNode.values = arr.slice(left, right + 1);
        parentTreeNode.tags = tags ? tags.slice(left, right + 1) : null;
      }
      if (left === 0 && right === n - 1) {
        finalized = rangeIndices(0, n - 1);
      }

      recordFrame({
        opType: OperationType.MERGE,
        activeIds: rangeIndices(left, right),
        explanation: `Merged [${left}..${mid}] and [${mid + 1}..${right}] into sorted subarray [${arr
          .slice(left, right + 1)
          .join(', ')}].`,
        codeLines: CODE_LINES.mergeComplete,
        activeBoundaries: { left, mid, right },
        phase: 'merge-complete',
      });

      // 9. Explicit temporary memory deallocation
      tempDeallocations += 2;
      currentAuxElements = 0;
      auxState.isFreed = true;
      mergeFrame.stage = 'free';

      recordFrame({
        opType: OperationType.FREE,
        activeIds: rangeIndices(left, right),
        explanation: `Released temporary arrays L and R (free(L); free(R);). Active auxiliary memory returned to 0.`,
        codeLines: CODE_LINES.mergeFree,
        activeBoundaries: { left, mid, right },
        phase: 'free',
      });

      auxState = null;

      // 10. Return from merge()
      mergeFrame.stage = 'return';
      recordFrame({
        opType: OperationType.RETURN,
        activeIds: rangeIndices(left, right),
        explanation: `Return from merge(arr, ${left}, ${mid}, ${right}).`,
        codeLines: CODE_LINES.mergeReturn,
        activeBoundaries: { left, mid, right },
        phase: 'merge-return',
      });

      callStack.pop();
    }

    function executeMergeSort(nodeId, left, right, parentCallId, depth) {
      mergeSortCalls += 1;
      const isBase = left >= right;
      const treeNode = nodeById.get(nodeId);
      if (treeNode) {
        treeNode.status = isBase ? 'base-case' : 'active';
      }

      const msFrame = {
        callId: nodeId,
        parentCallId,
        functionName: 'mergeSort',
        left,
        mid: null,
        right,
        depth,
        stage: 'entry',
        isBaseCase: isBase,
        locals: { left, right },
      };
      callStack.push(msFrame);
      maxDepthReached = Math.max(maxDepthReached, depth);
      maxActiveFrames = Math.max(maxActiveFrames, callStack.length);
      const activeMsCount = callStack.filter((f) => f.functionName === 'mergeSort').length;
      maxMergeSortFrames = Math.max(maxMergeSortFrames, activeMsCount);

      recordFrame({
        opType: OperationType.CALL,
        activeIds: rangeIndices(left, right),
        explanation: isBase
          ? `Call mergeSort(arr, ${left}, ${right}): left < right (${left} < ${right}) is false → base case (single element [${arr[left]}]).`
          : `Call mergeSort(arr, ${left}, ${right}): left < right (${left} < ${right}) is true; subarray [${arr
              .slice(left, right + 1)
              .join(', ')}].`,
        codeLines: CODE_LINES.mergeSortEntry,
        activeBoundaries: { left, mid: null, right },
        phase: isBase ? 'base-case' : 'call',
      });

      if (isBase) {
        baseCases += 1;
        msFrame.stage = 'base-case';
        recordFrame({
          opType: OperationType.RETURN,
          activeIds: rangeIndices(left, right),
          explanation: `Base case return from mergeSort(arr, ${left}, ${right}). Single-element subarray [${arr[left]}] is trivially sorted.`,
          codeLines: CODE_LINES.mergeSortReturn,
          activeBoundaries: { left, mid: null, right },
          phase: 'base-case-return',
        });
        callStack.pop();
        if (treeNode) {
          treeNode.status = 'completed';
        }
        return;
      }

      // Compute safe midpoint
      const mid = left + Math.floor((right - left) / 2);
      msFrame.mid = mid;
      msFrame.stage = 'divide';
      msFrame.locals = { left, right, mid };
      if (treeNode) {
        treeNode.mid = mid;
      }

      recordFrame({
        opType: OperationType.DIVIDE,
        activeIds: rangeIndices(left, right),
        explanation: `Divide [${left}..${right}] at mid = ${left} + (${right} - ${left}) / 2 = ${mid} → left [${left}..${mid}], right [${
          mid + 1
        }..${right}].`,
        codeLines: CODE_LINES.mergeSortDivide,
        activeBoundaries: { left, mid, right },
        phase: 'divide',
      });

      // Left recursive call
      msFrame.stage = 'left-recursion';
      const [leftChildId, rightChildId] = treeNode ? treeNode.childIds : [];
      executeMergeSort(leftChildId, left, mid, nodeId, depth + 1);

      // Right recursive call
      msFrame.stage = 'right-recursion';
      executeMergeSort(rightChildId, mid + 1, right, nodeId, depth + 1);

      // Merge sorted halves
      msFrame.stage = 'merging';
      executeMerge(nodeId, left, mid, right, depth + 1);

      // Return from mergeSort
      msFrame.stage = 'return';
      if (treeNode) {
        treeNode.status = 'completed';
        treeNode.values = arr.slice(left, right + 1);
        treeNode.tags = tags ? tags.slice(left, right + 1) : null;
      }

      recordFrame({
        opType: OperationType.RETURN,
        activeIds: rangeIndices(left, right),
        explanation: `Return from mergeSort(arr, ${left}, ${right}); subarray [${left}..${right}] is sorted.`,
        codeLines: CODE_LINES.mergeSortReturn,
        activeBoundaries: { left, mid, right },
        phase: 'return',
      });

      callStack.pop();
    }

    executeMergeSort(rootId, 0, n - 1, null, 0);

    // Final Completion Frame
    finalized = rangeIndices(0, n - 1);
    recordFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: finalized,
      explanation: `Merge Sort Complete: Sorted ${n} element${n === 1 ? '' : 's'} (${
        order === 'desc' ? 'descending' : 'ascending'
      }). Calls: ${mergeSortCalls}, Merges: ${mergeOperations}, Base cases: ${baseCases}, Comparisons: ${comparisons}, Swaps: 0.`,
      codeLines: CODE_LINES.complete,
      activeBoundaries: { left: 0, mid: null, right: n - 1 },
      phase: 'complete',
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n log n)',
      bestNote: 'Always splits & merges in Θ(n log n)',
      average: 'Θ(n log n)',
      averageNote: 'log₂ n levels × O(n) merge work',
      worst: 'O(n log n)',
      worstNote: 'Guaranteed O(n log n) regardless of input order',
    },
    space: {
      auxiliary: 'O(n)',
      worst: 'O(n)',
      auxiliaryNote: 'O(n) temporary L/R buffers + O(log n) recursion stack',
    },
    explanation:
      'Merge Sort always divides the array into two nearly equal halves and merges them linearly, yielding Θ(n log n) best, average, and worst-case time complexity (non-adaptive for this standard top-down implementation). Auxiliary space is O(n) for temporary L and R arrays plus O(log n) for the recursion call stack; AlgoLens playback history frames use separate visualization memory outside the algorithm.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Merge Sort is a classic divide-and-conquer, stable comparison sorting algorithm. It recursively divides an array into two halves until reaching single-element base cases, then merges adjacent sorted subarrays using temporary L and R buffers while preserving relative order of equal keys.',

    howItWorks: [
      'Base Case Check: If left >= right, the subarray has 0 or 1 element and is already sorted; return immediately.',
      'Divide: Compute safe midpoint mid = left + (right - left) / 2 to prevent integer overflow.',
      'Conquer Left & Right: Recursively invoke mergeSort(arr, left, mid) and mergeSort(arr, mid + 1, right).',
      'Allocate Temporary Buffers: Allocate dynamic arrays L[n1] and R[n2] where n1 = mid - left + 1 and n2 = right - mid.',
      'Copy to Buffers: Copy arr[left..mid] into L and arr[mid + 1..right] into R.',
      'Stable Two-Pointer Merge: Compare L[i] <= R[j] (or >= for descending), writing the winning element to arr[k++] and advancing pointers without swapping.',
      'Flush Remainders & Free: Copy any remaining elements from L or R, then explicitly release free(L) and free(R).',
    ],

    invariant:
      'Merge Loop Invariant: At the start of each iteration of the main merge while-loop, subarray arr[left..k-1] contains the k - left smallest (or largest for descending) elements of L[0..n1-1] and R[0..n2-1] in sorted order, and L[i] and R[j] are the smallest uncopied elements of their respective buffers.',

    stability: {
      isStable: true,
      explanation:
        'Merge Sort is STABLE because when comparing L[i] and R[j] on equal values (L[i] == R[j]), using <= (ascending) or >= (descending) always selects L[i] from the left subarray first. Since every element in L originally preceded every element in R, equal keys preserve their exact initial relative ordering.',
      counterexample:
        'Identity-tracked trace on [4A, 2A, 4B, 1, 2B]: Left half sorts to [2A, 4A, 4B] (4A <= 4B picks 4A first); right half sorts to [1, 2B]. Final merge compares 2A <= 2B (true → picks 2A before 2B!) and finishes with [1, 2A, 2B, 4A, 4B] (asc) or [4A, 4B, 2A, 2B, 1] (desc).',
    },

    pseudocode: `MERGE-SORT(A, left, right)
  if left < right then
    mid = left + floor((right - left) / 2)
    MERGE-SORT(A, left, mid)
    MERGE-SORT(A, mid + 1, right)
    MERGE(A, left, mid, right)

MERGE(A, left, mid, right)
  copy A[left..mid] to L[0..n1-1]
  copy A[mid+1..right] to R[0..n2-1]
  i = 0, j = 0, k = left
  while i < n1 and j < n2 do
    if L[i] <= R[j] then A[k++] = L[i++]
    else A[k++] = R[j++]
  copy remaining elements of L and R into A
  free(L); free(R)`,

    dryRunTable: {
      title: 'Divide & Merge Trace on C Reference: [38, 27, 43, 3, 9, 82, 10]',
      headers: ['Merge Call', 'Range [L..R]', 'Left Buffer L', 'Right Buffer R', 'Comparisons', 'Writes', 'Merged Result'],
      rows: [
        ['Merge 1', '[0..1]', '[38]', '[27]', '1', '2', '[27, 38]'],
        ['Merge 2', '[2..3]', '[43]', '[3]', '1', '2', '[3, 43]'],
        ['Merge 3', '[0..3]', '[27, 38]', '[3, 43]', '3', '4', '[3, 27, 38, 43]'],
        ['Merge 4', '[4..5]', '[9]', '[82]', '1', '2', '[9, 82]'],
        ['Merge 5', '[4..6]', '[9, 82]', '[10]', '2', '3', '[9, 10, 82]'],
        ['Merge 6', '[0..6]', '[3, 27, 38, 43]', '[9, 10, 82]', '6', '7', '[3, 9, 10, 27, 38, 43, 82]'],
      ],
    },

    properties: [
      {
        name: 'Deterministic O(n log n) Guarantee',
        description:
          'Unlike Quick Sort (O(n²) worst case), Merge Sort always divides at the exact midpoint, guaranteeing Θ(n log n) runtime across all input distributions.',
      },
      {
        name: 'Auxiliary Memory vs. Recursion Stack',
        description:
          'Requires O(n) temporary array space for L and R buffers plus O(log n) call stack frames (max 4 active mergeSort frames for n = 7). In C, buffers are freed after each merge, keeping peak temporary capacity at n elements.',
      },
      {
        name: 'Zero Swaps (Copy & Write-Back)',
        description:
          'Merge Sort never exchanges elements via swaps. Every movement is a read from arr into L/R followed by a write-back from L/R into arr.',
      },
      {
        name: 'Non-Adaptive Standard Top-Down Form',
        description:
          'This C reference always executes all recursive splits and merges even on already-sorted inputs (same 13 calls, 6 merges, 7 base cases for n = 7).',
      },
    ],

    advantages: [
      'Guaranteed O(n log n) best, average, and worst-case time complexity.',
      'Strictly stable sorting via left-preference comparison (L[i] <= R[j]).',
      'Well-suited for linked lists (O(1) auxiliary space) and external disk sorting.',
      'Highly predictable recursive structure with no quadratic worst-case inputs.',
    ],

    limitations: [
      'Not in-place: requires O(n) auxiliary array memory in addition to O(log n) call stack space.',
      'Standard top-down form is non-adaptive (performs full divide-and-merge work on sorted arrays).',
      'Higher memory allocation overhead on tiny arrays compared to Insertion Sort.',
    ],

    useCases: [
      'Sorting large datasets where worst-case O(n log n) guarantees and stability are required.',
      'Standard library stable sorts (e.g., Timsort derives from Merge Sort + Insertion Sort).',
      'External sorting of data too large to fit in RAM and sorting linked lists.',
    ],

    comparisonWithOthers:
      'Unlike Bubble Sort, Selection Sort, and Insertion Sort (which run in O(n²) average/worst time and O(1) space), Merge Sort achieves guaranteed O(n log n) time across all inputs at the cost of O(n) auxiliary buffer space and O(log n) recursion stack depth. Like Bubble and Insertion Sort, Merge Sort is stable (unlike Selection Sort), while performing 0 swaps.',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
