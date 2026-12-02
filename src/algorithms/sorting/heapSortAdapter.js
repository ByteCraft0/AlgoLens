/**
 * @file heapSortAdapter.js
 * Production-ready Heap Sort Algorithm Adapter for AlgoLens (Phase 01.5, v0.8.0).
 *
 * Implements the deterministic execution frame contract grounded verbatim upon the
 * human-authored C reference implementation (`implementations/c/heap_sort.c`):
 * - Recursive max-heap `heapify(arr, n, i)` in ascending mode (left = 2*i+1, right = 2*i+2, strict `>`)
 * - Educational min-heap variant (`<`) when explicit `order: 'desc'` is selected
 * - Stage A: Bottom-up heap construction (`i = n/2 - 1` down to `0`)
 * - Stage B: Root extraction (`i = n - 1` down to `1`) with shrinking heap boundary + recursive heapify
 * - Stage C: Final element finalization and completion
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { validateSortingInput } from '../../engine/sortingContract.js';
import cSourceRaw from '../../../implementations/c/heap_sort.c?raw';

const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <iostream>
#include <vector>

void swapValues(int& a, int& b) {
    int temp = a;
    a = b;
    b = temp;
}

void heapify(std::vector<int>& arr, int n, int i) {
    int largest = i;
    int left = 2 * i + 1;
    int right = 2 * i + 2;

    if (left < n && arr[left] > arr[largest])
        largest = left;

    if (right < n && arr[right] > arr[largest])
        largest = right;

    if (largest != i) {
        swapValues(arr[i], arr[largest]);
        heapify(arr, n, largest);
    }
}

void heapSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int i = n / 2 - 1; i >= 0; i--) {
        heapify(arr, n, i);
    }
    for (int i = n - 1; i > 0; i--) {
        swapValues(arr[0], arr[i]);
        heapify(arr, i, 0);
    }
}`;

const JS_SOURCE = `function swap(arr, a, b) {
    const temp = arr[a];
    arr[a] = arr[b];
    arr[b] = temp;
}

function heapify(arr, n, i) {
    let largest = i;
    const left = 2 * i + 1;
    const right = 2 * i + 2;

    if (left < n && arr[left] > arr[largest])
        largest = left;

    if (right < n && arr[right] > arr[largest])
        largest = right;

    if (largest !== i) {
        swap(arr, i, largest);
        heapify(arr, n, largest);
    }
}

function heapSort(arr) {
    const n = arr.length;
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
        heapify(arr, n, i);
    }
    for (let i = n - 1; i > 0; i--) {
        swap(arr, 0, i);
        heapify(arr, i, 0);
    }
    return arr;
}`;

const PYTHON_SOURCE = `def swap(arr, a, b):
    temp = arr[a]
    arr[a] = arr[b]
    arr[b] = temp

def heapify(arr, n, i):
    largest = i
    left = 2 * i + 1
    right = 2 * i + 2

    if left < n and arr[left] > arr[largest]:
        largest = left

    if right < n and arr[right] > arr[largest]:
        largest = right

    if largest != i:
        swap(arr, i, largest)
        heapify(arr, n, largest)

def heap_sort(arr):
    n = len(arr)
    for i in range(n // 2 - 1, -1, -1):
        heapify(arr, n, i)

    for i in range(n - 1, 0, -1):
        swap(arr, 0, i)
        heapify(arr, i, 0)
    return arr`;

const JAVA_SOURCE = `public class HeapSort {
    private static void swap(int[] arr, int a, int b) {
        int temp = arr[a];
        arr[a] = arr[b];
        arr[b] = temp;
    }

    public static void heapify(int[] arr, int n, int i) {
        int largest = i;
        int left = 2 * i + 1;
        int right = 2 * i + 2;

        if (left < n && arr[left] > arr[largest])
            largest = left;

        if (right < n && arr[right] > arr[largest])
            largest = right;

        if (largest != i) {
            swap(arr, i, largest);
            heapify(arr, n, largest);
        }
    }

    public static void heapSort(int[] arr) {
        int n = arr.length;
        for (int i = n / 2 - 1; i >= 0; i--) {
            heapify(arr, n, i);
        }
        for (int i = n - 1; i > 0; i--) {
            swap(arr, 0, i);
            heapify(arr, i, 0);
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 45, cpp: 30, javascript: 25, python: 21, java: 26 },
  buildLoop: { c: 34, cpp: 32, javascript: 27, python: 23, java: 28 },
  heapifyEntry: { c: 14, cpp: 10, javascript: 7, python: 6, java: 8 },
  compareLeft: { c: 19, cpp: 15, javascript: 12, python: 11, java: 13 },
  compareRight: { c: 22, cpp: 18, javascript: 15, python: 14, java: 16 },
  heapifySwap: { c: 27, cpp: 22, javascript: 19, python: 18, java: 20 },
  swapBody: { c: 8, cpp: 5, javascript: 2, python: 2, java: 3 },
  heapifyRecurse: { c: 28, cpp: 23, javascript: 20, python: 19, java: 21 },
  heapifyReturn: { c: 30, cpp: 25, javascript: 22, python: 19, java: 23 },
  extractLoop: { c: 39, cpp: 35, javascript: 30, python: 26, java: 31 },
  extractSwap: { c: 40, cpp: 36, javascript: 31, python: 27, java: 32 },
  extractHeapify: { c: 41, cpp: 37, javascript: 32, python: 28, java: 33 },
  complete: { c: 43, cpp: 39, javascript: 34, python: 29, java: 35 },
});

/**
 * Identity-aware Heap Sort helper matching the canonical C reference (`heap_sort.c`)
 * for rigorous instability & permutation checks (`[2A, 2B, 1] -> [1, 2B, 2A]`).
 *
 * @template T
 * @param {Array<{ value: number, id: T }>} items
 * @param {'asc'|'desc'} [order='asc']
 * @returns {Array<{ value: number, id: T }>}
 */
export function sortWithIdentityTags(items, order = 'asc') {
  const arr = items.map((item) => ({ ...item }));
  const n = arr.length;
  const isDesc = order === 'desc';

  const compare = (a, b) => (isDesc ? a.value < b.value : a.value > b.value);

  const swapItems = (i, j) => {
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  };

  function heapify(heapSize, i) {
    let candidate = i;
    const left = 2 * i + 1;
    const right = 2 * i + 2;

    if (left < heapSize && compare(arr[left], arr[candidate])) {
      candidate = left;
    }
    if (right < heapSize && compare(arr[right], arr[candidate])) {
      candidate = right;
    }
    if (candidate !== i) {
      swapItems(i, candidate);
      heapify(heapSize, candidate);
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(n, i);
  }
  for (let i = n - 1; i > 0; i--) {
    swapItems(0, i);
    heapify(i, 0);
  }
  return arr;
}

/**
 * Parses either raw number[] or `{ array: number[], order: 'asc'|'desc' }` payload cleanly.
 */
function parseInputPayload(input) {
  if (Array.isArray(input)) {
    return { array: input, order: 'asc' };
  }
  if (input && typeof input === 'object' && Array.isArray(input.array)) {
    return {
      array: input.array,
      order: input.order === 'desc' ? 'desc' : 'asc',
    };
  }
  return { array: null, order: 'asc' };
}

/**
 * Verifies whether array slice `arr[0..heapSize-1]` currently satisfies the complete max-heap
 * (or min-heap for descending) property.
 *
 * @param {number[]} arr
 * @param {number} heapSize
 * @param {'asc'|'desc'} [order='asc']
 * @returns {boolean}
 */
export function isHeapPropertySatisfied(arr, heapSize, order = 'asc') {
  if (!Array.isArray(arr) || heapSize <= 1) return true;
  const isDesc = order === 'desc';
  for (let i = 0; i < Math.floor(heapSize / 2); i++) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    if (left < heapSize) {
      if (isDesc ? arr[left] < arr[i] : arr[left] > arr[i]) return false;
    }
    if (right < heapSize) {
      if (isDesc ? arr[right] < arr[i] : arr[right] > arr[i]) return false;
    }
  }
  return true;
}

/**
 * Builds synchronized complete binary tree / heap snapshot from array state `[0..n-1]`.
 */
function buildTreeHeapSnapshot({
  arr,
  tags,
  heapSize,
  rootIndex = null,
  candidateIndex = null,
  comparingIds = [],
  swappingIds = [],
  extractedIds = [],
  finalizedSet,
  order = 'asc',
  activeStepLabel = null,
}) {
  const n = arr.length;
  if (n === 0) return null;

  const cmpSet = new Set(comparingIds);
  const swapSet = new Set(swappingIds);
  const extSet = new Set(extractedIds);

  const nodes = [];
  const edges = [];

  for (let idx = 0; idx < n; idx++) {
    const leftIdx = 2 * idx + 1;
    const rightIdx = 2 * idx + 2;
    const parentIdx = idx > 0 ? Math.floor((idx - 1) / 2) : null;

    let status = 'idle';
    if (extSet.has(idx)) status = 'extracted';
    else if (finalizedSet.has(idx) || idx >= heapSize) status = 'finalized';
    else if (swapSet.has(idx)) status = 'swapping';
    else if (cmpSet.has(idx)) status = 'comparing';
    else if (candidateIndex === idx) status = 'candidate';
    else if (rootIndex === idx) status = 'root';

    nodes.push({
      id: `heap-${idx}`,
      value: arr[idx],
      tag: tags[idx] || '',
      arrayIndex: idx,
      leftId: leftIdx < n ? `heap-${leftIdx}` : null,
      rightId: rightIdx < n ? `heap-${rightIdx}` : null,
      parentId: parentIdx !== null ? `heap-${parentIdx}` : null,
      status,
    });

    for (const childIdx of [leftIdx, rightIdx]) {
      if (childIdx < n && childIdx < heapSize) {
        const isSwapEdge = swapSet.has(idx) && swapSet.has(childIdx);
        const isCmpEdge =
          (rootIndex === idx || candidateIndex === idx) && cmpSet.has(childIdx);
        const isCandEdge = rootIndex === idx && candidateIndex === childIdx;
        const isActiveEdge = rootIndex === idx;
        if (isSwapEdge || isCmpEdge || isCandEdge || isActiveEdge) {
          edges.push({
            fromId: `heap-${idx}`,
            toId: `heap-${childIdx}`,
            active: isActiveEdge,
            comparing: isCmpEdge,
            swapping: isSwapEdge,
            candidate: isCandEdge,
          });
        }
      }
    }
  }

  return {
    mode: 'heap',
    variant: order === 'desc' ? 'min' : 'max',
    rootId: 'heap-0',
    heapSize,
    activeStepLabel,
    nodes,
    edges,
  };
}

function cloneStack(callStack) {
  return callStack.map((frame) => ({
    ...frame,
    locals: frame.locals ? { ...frame.locals } : {},
  }));
}

export const heapSortAdapter = {
  id: 'heap-sort',
  name: 'Heap Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.RECURSIVE,
    SortingCategoryTag.IN_PLACE,
  ],
  dataStructureType: 'array',
  description:
    'In-place O(n log n) comparison sort that constructs a complete binary max-heap bottom-up and repeatedly extracts the root element while restoring heap order recursively.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: true,
    auxiliaryArrays: false,
    buckets: false,
    sortingNetwork: false,
    recursionTree: false,
    callStack: true,
    partitionInfo: false,
    comparisonLab: false,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    restrictionNote:
      'Supports finite integers up to 50 elements. Ascending uses canonical max-heap; Descending uses min-heap variant.',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Instability [2A, 2B, 1]', values: [2, 2, 1] },
    { label: 'All Equal (Best Θ(n))', values: [7, 7, 7, 7, 7, 7] },
    { label: 'Sorted', values: [3, 9, 10, 27, 38, 43, 82] },
    { label: 'Reverse', values: [82, 43, 38, 27, 10, 9, 3] },
    { label: 'With Negatives', values: [35, -20, 75, -50, 0, 42, -15] },
  ],

  validateInput(input) {
    const { array, order } = parseInputPayload(input);
    const check = validateSortingInput(array, this.inputConstraints);
    if (!check.isValid) {
      return check;
    }
    if (order === 'desc') {
      return {
        isValid: true,
        sanitizedInput: { array: check.sanitizedInput, order: 'desc' },
      };
    }
    return { isValid: true, sanitizedInput: check.sanitizedInput };
  },

  generateInitialState(input) {
    const { array } = parseInputPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const parsed = parseInputPayload(input);
    const rawArray = parsed.array || [];
    const order =
      options?.order === 'desc' || parsed.order === 'desc' ? 'desc' : 'asc';
    const isDesc = order === 'desc';
    const candName = isDesc ? 'smallest' : 'largest';
    const cmpSymbol = isDesc ? '<' : '>';

    const arr = [...rawArray];
    const n = arr.length;
    const tags = buildDuplicateTags(arr);
    const finalizedSet = new Set();
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;

    let heapifyCalls = 0;
    let topLevelHeapifyCalls = 0;
    let recursiveHeapifyCalls = 0;
    let buildIterations = 0;
    let extractions = 0;
    let heapifySwaps = 0;
    let extractionSwaps = 0;
    let distinctSwaps = 0;
    const selfSwaps = 0;
    let maxActiveHeapifyFrames = 0;
    let maxHeapifyRecursionDepth = 0;
    let maxTotalStackFrames = 0;

    let callSeq = 0;
    const callStack = [];

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      candidateIds = [],
      extractedIds = [],
      explanation,
      codeLines,
      stage = 'build',
      stageLabel = 'Stage A: Heap Construction',
      heapSize = n,
      rootIndex = null,
      leftIndex = null,
      rightIndex = null,
      candidateIndex = null,
      activeStepLabel = null,
      checkpoint = null,
    }) => {
      const finalizedIds = Array.from(finalizedSet).sort((a, b) => a - b);
      const activeCall = callStack.length > 0 ? callStack[callStack.length - 1] : null;
      const heapifyCountNow = callStack.filter((f) => f.functionName === 'heapify').length;
      if (heapifyCountNow > maxActiveHeapifyFrames) {
        maxActiveHeapifyFrames = heapifyCountNow;
      }
      if (callStack.length > maxTotalStackFrames) {
        maxTotalStackFrames = callStack.length;
      }

      const treeHeap = buildTreeHeapSnapshot({
        arr,
        tags,
        heapSize,
        rootIndex,
        candidateIndex,
        comparingIds: comparisonIds,
        swappingIds: modifiedIds,
        extractedIds,
        finalizedSet,
        order,
        activeStepLabel,
      });

      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [...comparisonIds],
        modifiedIds: [...modifiedIds],
        finalizedIds,
        candidateIds: [...candidateIds],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            heapifyCalls,
            topLevelHeapifyCalls,
            recursiveHeapifyCalls,
            buildIterations,
            extractions,
            heapifySwaps,
            extractionSwaps,
            distinctSwaps,
            selfSwaps,
            maxActiveHeapifyFrames,
            maxHeapifyRecursionDepth,
            maxTotalStackFrames,
            auxiliaryAllocations: 0,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          heap: {
            stage,
            stageLabel,
            heapSize,
            rootIndex,
            leftIndex,
            rightIndex,
            candidateIndex,
            order,
            checkpoint,
          },
          treeHeap,
          recursion: {
            algorithmType: 'heapify-recursion',
            activeCallId: activeCall ? activeCall.callId : null,
            currentDepth: activeCall ? activeCall.depth : 0,
            maxDepthReached: maxHeapifyRecursionDepth,
            maxActiveFrames: maxTotalStackFrames,
            maxActiveHeapifyFrames,
            callStack: cloneStack(callStack),
          },
        },
      });
    };

    const swapElements = (idxA, idxB, source) => {
      swaps += 1;
      distinctSwaps += 1;
      reads += 2;
      writes += 2;
      if (source === 'extract') {
        extractionSwaps += 1;
      } else {
        heapifySwaps += 1;
      }

      const tmpVal = arr[idxA];
      arr[idxA] = arr[idxB];
      arr[idxB] = tmpVal;

      const tmpTag = tags[idxA];
      tags[idxA] = tags[idxB];
      tags[idxB] = tmpTag;
    };

    // Frame 0: Initial idle state
    pushFrame({
      opType: OperationType.INIT,
      explanation:
        n === 0
          ? 'Empty array provided; Heap Sort completes trivially.'
          : `Initialized Heap Sort (${
              isDesc ? 'min-heap descending educational variant' : 'canonical C max-heap ascending'
            }) with n = ${n} element${n === 1 ? '' : 's'}.`,
      codeLines: CODE_LINES.init,
      stage: n <= 1 ? 'complete' : 'init',
      stageLabel: n <= 1 ? 'Trivial Base Input' : 'Stage A: Ready for Heap Construction',
      heapSize: n,
      activeStepLabel: 'init',
    });

    if (n <= 1) {
      if (n === 1) finalizedSet.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation:
          n === 0
            ? 'Heap Sort Complete: empty array requires 0 operations.'
            : `Heap Sort Complete: single element [${arr[0]}] is trivially sorted.`,
        codeLines: CODE_LINES.complete,
        stage: 'complete',
        stageLabel: 'Stage C: Complete',
        heapSize: 0,
        activeStepLabel: 'complete',
      });
      return frames;
    }

    // Enter heapSort(arr, n) stack frame
    callStack.push({
      callId: `hs-${callSeq++}`,
      functionName: 'heapSort',
      depth: 0,
      left: 0,
      right: n - 1,
      stage: 'build-heap',
      isBaseCase: false,
      locals: { n },
    });

    function runHeapify(heapSize, rootIdx, heapifyDepth, stagePhase) {
      heapifyCalls += 1;
      const isRecursiveCall = heapifyDepth > 0;
      if (isRecursiveCall) {
        recursiveHeapifyCalls += 1;
      } else {
        topLevelHeapifyCalls += 1;
      }
      if (heapifyDepth > maxHeapifyRecursionDepth) {
        maxHeapifyRecursionDepth = heapifyDepth;
      }

      const stageLabel =
        stagePhase === 'build'
          ? 'Stage A: Heap Construction'
          : 'Stage B: Extract & Restore Heap';
      const callId = `hf-${callSeq++}`;
      let candidateIdx = rootIdx;
      const leftIdx = 2 * rootIdx + 1;
      const rightIdx = 2 * rootIdx + 2;

      const heapifyFrame = {
        callId,
        functionName: 'heapify',
        depth: heapifyDepth,
        left: rootIdx,
        right: heapSize - 1,
        stage: isRecursiveCall ? 'recursive-call' : 'top-level-call',
        isBaseCase: leftIdx >= heapSize && rightIdx >= heapSize,
        locals: {
          n: heapSize,
          i: rootIdx,
          left: leftIdx,
          right: rightIdx,
          [candName]: candidateIdx,
          heapifyDepth,
        },
      };
      callStack.push(heapifyFrame);

      pushFrame({
        opType: OperationType.CALL,
        activeIds: [rootIdx],
        candidateIds: [candidateIdx],
        explanation: `${isRecursiveCall ? 'Recursive' : 'Top-level'} heapify(n=${heapSize}, i=${rootIdx}): root=${arr[rootIdx]}${tags[rootIdx]}, left=${
          leftIdx < heapSize ? `[${leftIdx}]=${arr[leftIdx]}` : `${leftIdx} (>= ${heapSize})`
        }, right=${
          rightIdx < heapSize ? `[${rightIdx}]=${arr[rightIdx]}` : `${rightIdx} (>= ${heapSize})`
        }.`,
        codeLines: isRecursiveCall ? CODE_LINES.heapifyRecurse : CODE_LINES.heapifyEntry,
        stage: stagePhase,
        stageLabel,
        heapSize,
        rootIndex: rootIdx,
        leftIndex: leftIdx < heapSize ? leftIdx : null,
        rightIndex: rightIdx < heapSize ? rightIdx : null,
        candidateIndex: candidateIdx,
        activeStepLabel: `heapify(n=${heapSize}, i=${rootIdx})`,
      });

      // Left child comparison (only when left < n; boundary check is NOT counted as element comparison)
      if (leftIdx < heapSize) {
        comparisons += 1;
        reads += 2;
        const leftWins = isDesc
          ? arr[leftIdx] < arr[candidateIdx]
          : arr[leftIdx] > arr[candidateIdx];
        if (leftWins) {
          candidateIdx = leftIdx;
          heapifyFrame.locals[candName] = candidateIdx;
        }
        heapifyFrame.stage = 'compare-left';

        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: [rootIdx],
          comparisonIds: [leftIdx, leftWins ? rootIdx : candidateIdx],
          candidateIds: [candidateIdx],
          explanation: `Left check: arr[${leftIdx}] (${arr[leftIdx]}${tags[leftIdx]}) ${cmpSymbol} arr[${
            leftWins ? rootIdx : candidateIdx
          }] (${arr[leftWins ? rootIdx : candidateIdx]}) is ${leftWins ? 'TRUE' : 'FALSE'}${
            leftWins ? ` → ${candName} = ${leftIdx}` : ''
          }.`,
          codeLines: CODE_LINES.compareLeft,
          stage: stagePhase,
          stageLabel,
          heapSize,
          rootIndex: rootIdx,
          leftIndex: leftIdx,
          rightIndex: rightIdx < heapSize ? rightIdx : null,
          candidateIndex: candidateIdx,
          activeStepLabel: `compare left[${leftIdx}]`,
        });
      }

      // Right child comparison (only when right < n)
      if (rightIdx < heapSize) {
        comparisons += 1;
        reads += 2;
        const prevCandidate = candidateIdx;
        const rightWins = isDesc
          ? arr[rightIdx] < arr[candidateIdx]
          : arr[rightIdx] > arr[candidateIdx];
        if (rightWins) {
          candidateIdx = rightIdx;
          heapifyFrame.locals[candName] = candidateIdx;
        }
        heapifyFrame.stage = 'compare-right';

        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: [rootIdx],
          comparisonIds: [rightIdx, prevCandidate],
          candidateIds: [candidateIdx],
          explanation: `Right check: arr[${rightIdx}] (${arr[rightIdx]}${tags[rightIdx]}) ${cmpSymbol} arr[${prevCandidate}] (${arr[prevCandidate]}${tags[prevCandidate]}) is ${
            rightWins ? 'TRUE' : 'FALSE'
          }${rightWins ? ` → ${candName} = ${rightIdx}` : ''}.`,
          codeLines: CODE_LINES.compareRight,
          stage: stagePhase,
          stageLabel,
          heapSize,
          rootIndex: rootIdx,
          leftIndex: leftIdx < heapSize ? leftIdx : null,
          rightIndex: rightIdx,
          candidateIndex: candidateIdx,
          activeStepLabel: `compare right[${rightIdx}]`,
        });
      }

      // If extremum candidate is not root, swap and recurse
      if (candidateIdx !== rootIdx) {
        heapifyFrame.stage = 'swap';
        const swapFrameId = `sw-${callSeq++}`;
        const swapValA = arr[rootIdx];
        const swapValB = arr[candidateIdx];

        callStack.push({
          callId: swapFrameId,
          functionName: 'swap',
          depth: heapifyDepth + 1,
          left: rootIdx,
          right: candidateIdx,
          stage: 'swap',
          isBaseCase: true,
          locals: { a: rootIdx, b: candidateIdx, temp: swapValA },
        });

        swapElements(rootIdx, candidateIdx, 'heapify');

        pushFrame({
          opType: OperationType.SWAP,
          activeIds: [rootIdx],
          modifiedIds: [rootIdx, candidateIdx],
          candidateIds: [rootIdx],
          explanation: `Swap root arr[${rootIdx}] (${swapValA}) with ${candName} arr[${candidateIdx}] (${swapValB}); sift down to [${candidateIdx}].`,
          codeLines: CODE_LINES.heapifySwap,
          stage: stagePhase,
          stageLabel,
          heapSize,
          rootIndex: rootIdx,
          leftIndex: leftIdx < heapSize ? leftIdx : null,
          rightIndex: rightIdx < heapSize ? rightIdx : null,
          candidateIndex: candidateIdx,
          activeStepLabel: `swap(${rootIdx}, ${candidateIdx})`,
        });

        callStack.pop(); // return from swap

        heapifyFrame.stage = 'recurse';
        runHeapify(heapSize, candidateIdx, heapifyDepth + 1, stagePhase);
      }

      heapifyFrame.stage = 'return';
      pushFrame({
        opType: OperationType.RETURN,
        activeIds: [rootIdx],
        explanation: `Return from heapify(n=${heapSize}, i=${rootIdx})${
          candidateIdx === rootIdx ? ' (subtree satisfied)' : ''
        }.`,
        codeLines: CODE_LINES.heapifyReturn,
        stage: stagePhase,
        stageLabel,
        heapSize,
        rootIndex: rootIdx,
        activeStepLabel: `return heapify(${rootIdx})`,
      });

      callStack.pop();
    }

    // Stage A: Build heap from floor(n / 2) - 1 down to 0
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      buildIterations += 1;
      callStack[0].stage = `build i=${i}`;
      runHeapify(n, i, 0, 'build');
    }

    // Stage A -> Stage B Transition Checkpoint
    pushFrame({
      opType: OperationType.BOUNDARY_UPDATE,
      activeIds: Array.from({ length: n }, (_, k) => k),
      explanation: `Stage A Complete: ${
        isDesc ? 'Min-heap' : 'Max-heap'
      } constructed cleanly across all ${n} elements: [${arr.join(', ')}].`,
      codeLines: CODE_LINES.extractLoop,
      stage: 'build-complete',
      stageLabel: 'Stage A Complete: Valid Heap Built',
      heapSize: n,
      rootIndex: 0,
      activeStepLabel: 'Heap Built',
      checkpoint: 'build-complete',
    });

    // Stage B: Extract extrema one by one
    for (let i = n - 1; i > 0; i--) {
      extractions += 1;
      callStack[0].stage = `extract heapSize=${i}`;

      const extractedVal = arr[0];
      const movedUpVal = arr[i];

      const swapFrameId = `sw-${callSeq++}`;
      callStack.push({
        callId: swapFrameId,
        functionName: 'swap',
        depth: 0,
        left: 0,
        right: i,
        stage: 'swap',
        isBaseCase: true,
        locals: { a: 0, b: i, temp: extractedVal },
      });

      swapElements(0, i, 'extract');

      pushFrame({
        opType: OperationType.SWAP,
        activeIds: [0],
        modifiedIds: [0, i],
        extractedIds: [i],
        explanation: `Extract #${extractions}: swap heap root arr[0] (${extractedVal}) with last active element arr[${i}] (${movedUpVal}).`,
        codeLines: CODE_LINES.extractSwap,
        stage: 'extract',
        stageLabel: `Stage B: Extraction #${extractions}`,
        heapSize: i,
        rootIndex: 0,
        activeStepLabel: `extract [0] ↔ [${i}]`,
      });

      callStack.pop(); // return from swap

      finalizedSet.add(i);

      pushFrame({
        opType: OperationType.FINALIZE,
        activeIds: [0],
        explanation: `Element ${arr[i]}${tags[i]} finalized at arr[${i}]; active heap shrinks to size ${i}.`,
        codeLines: CODE_LINES.extractHeapify,
        stage: 'extract',
        stageLabel: `Stage B: Heap Size Reduced to ${i}`,
        heapSize: i,
        rootIndex: 0,
        activeStepLabel: `heapSize = ${i}`,
      });

      runHeapify(i, 0, 0, 'extract');

      pushFrame({
        opType: OperationType.BOUNDARY_UPDATE,
        activeIds: [0],
        explanation: `Heap property restored for size ${i}: [${arr.slice(0, i).join(', ')}].`,
        codeLines: CODE_LINES.extractLoop,
        stage: 'extract-heapified',
        stageLabel: `Stage B: Heapified Size ${i}`,
        heapSize: i,
        rootIndex: 0,
        activeStepLabel: `heapSize=${i} valid`,
        checkpoint: `extract-${i}`,
      });
    }

    // Pop heapSort activation record cleanly at completion
    callStack.pop();

    // Stage C: Finalize remaining root index 0 & complete
    finalizedSet.add(0);
    pushFrame({
      opType: OperationType.FINALIZE,
      explanation: `Final element arr[0] (${arr[0]}${tags[0]}) finalized; all ${n} elements occupy their sorted positions.`,
      codeLines: CODE_LINES.complete,
      stage: 'complete',
      stageLabel: 'Stage C: Finalize Root',
      heapSize: 0,
      activeStepLabel: 'finalized [0]',
    });

    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `Heap Sort Complete (${
        isDesc ? 'descending min-heap variant' : 'ascending canonical C'
      }): Sorted [${arr.join(', ')}]. Comparisons: ${comparisons}, Swaps: ${swaps}, Reads: ${reads}, Writes: ${writes}, heapify() calls: ${heapifyCalls}.`,
      codeLines: CODE_LINES.complete,
      stage: 'complete',
      stageLabel: 'Stage C: Sorting Complete',
      heapSize: 0,
      activeStepLabel: 'Sorted Complete',
      checkpoint: 'complete',
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'Θ(n)',
      bestNote:
        'Achievable on all-equal inputs in this canonical C implementation because strict > skips all swaps and recursive descents',
      average: 'O(n log n)',
      averageNote: 'O(n) bottom-up build + (n - 1) extractions costing O(log n) each',
      worst: 'O(n log n)',
      worstNote: 'Guaranteed O(n log n) upper bound without Quick Sort O(n²) degradation',
    },
    space: {
      auxiliary: 'O(log n)',
      worst: 'O(log n)',
      auxiliaryNote:
        'In-place array rearrangement (0 heap buffers) + O(log n) recursion call stack for recursive heapify()',
    },
    explanation:
      'Bottom-up heap construction runs in tight O(n) time via weighted node heights. The extraction loop executes n - 1 swaps and calls recursive heapify(), requiring O(n log n) average and worst-case time. Because heap_sort.c calls heapify recursively, call stack depth reaches O(log n) even though array mutations are strictly in-place (zero dynamic auxiliary arrays allocated). On all-equal inputs, strict > prevents swaps and recursive calls, reducing execution to Θ(n).',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Heap Sort transforms the input array in-place into a complete binary max-heap (in canonical ascending C), extracts the maximum root to the sorted suffix boundary, shrinks the logical heap size, and recursively restores the heap property via heapify(arr, n, i).',
    howItWorks: [
      'Stage A — Bottom-Up Heap Construction: Iterate i from floor(n / 2) - 1 down to 0, invoking heapify(arr, n, i) so subtrees become valid heaps bottom-up in O(n) total work.',
      'Child Mapping & Comparison: Inspect left = 2*i + 1 and right = 2*i + 2 against largest candidate using strict > (only counting valid within-bounds child checks as element comparisons).',
      'Recursive Sift-Down: Whenever largest != i, swap arr[i] and arr[largest] and recurse heapify(arr, n, largest).',
      'Stage B — Root Extraction: For i from n - 1 down to 1, swap the heap root arr[0] with arr[i], lock arr[i] into the finalized sorted suffix, reduce heap size to i, and invoke heapify(arr, i, 0).',
      'Stage C — Finalization: Lock the last remaining element arr[0] so the entire array is verified sorted.',
    ],
    invariant:
      'Extraction Loop Invariant: At the start of each iteration i (n - 1 down to 1), arr[0..i] forms a valid max-heap containing the i + 1 smallest elements, while arr[i + 1..n - 1] contains the finalized largest elements in sorted ascending order.',
    stability: {
      isStable: false,
      explanation:
        'Heap Sort is NOT stable. Both heap construction and root-to-suffix extraction perform long-distance swaps across non-adjacent positions, inverting relative ordering among equal keys.',
      counterexample:
        'On [2A, 2B, 1]: Build completes as [2A, 2B, 1]. First extraction swaps arr[0] (2A) with arr[2] (1) → [1, 2B, 2A]. Next heapify moves 2B to root and final extraction locks [1, 2B, 2A] — 2B precedes 2A.',
    },
    pseudocode: `HEAP-SORT(A, n)
  for i = floor(n/2) - 1 downto 0
    HEAPIFY(A, n, i)
  for i = n - 1 downto 1
    swap A[0], A[i]
    HEAPIFY(A, i, 0)`,
    dryRunTable: {
      title: 'Canonical Checkpoints on [38, 27, 43, 3, 9, 82, 10]',
      headers: ['Checkpoint', 'Heap Size', 'Array Snapshot', 'Verified Property'],
      rows: [
        ['Initial Input', '7', '[38, 27, 43, 3, 9, 82, 10]', 'Unsorted array'],
        ['Stage A Built', '7', '[82, 27, 43, 3, 9, 38, 10]', 'Valid Max-Heap'],
        ['After Extract 1', '6', '[43, 27, 38, 3, 9, 10 | 82]', 'Valid Max-Heap [0..5], Locked [6]'],
        ['After Extract 2', '5', '[38, 27, 10, 3, 9 | 43, 82]', 'Valid Max-Heap [0..4], Locked [5..6]'],
        ['After Extract 3', '4', '[27, 9, 10, 3 | 38, 43, 82]', 'Valid Max-Heap [0..3], Locked [4..6]'],
        ['After Extract 4', '3', '[10, 9, 3 | 27, 38, 43, 82]', 'Valid Max-Heap [0..2], Locked [3..6]'],
        ['After Extract 5', '2', '[9, 3 | 10, 27, 38, 43, 82]', 'Valid Max-Heap [0..1], Locked [2..6]'],
        ['After Extract 6', '1', '[3 | 9, 10, 27, 38, 43, 82]', 'Remaining root finalized → Sorted'],
      ],
    },
    properties: [
      {
        name: 'In-Place Array Operations vs. Recursive Stack Space',
        description:
          'Heap Sort performs all element swaps inside the input array with zero temporary array allocations, while recursive heapify(arr, n, i) consumes O(log n) call stack depth.',
      },
      {
        name: 'Θ(n log n) Worst-Case Guarantee',
        description:
          'Unlike deterministic Quick Sort (Lomuto/Hoare), sorted or reverse-sorted inputs cannot trigger O(n²) quadratic degradation in Heap Sort.',
      },
      {
        name: 'Strict Greater-Than All-Equal Fast Path',
        description:
          'Because arr[left] > arr[largest] and arr[right] > arr[largest] evaluate false on identical values, all-equal arrays avoid recursive calls and execute in Θ(n) time.',
      },
    ],
    advantages: [
      'Guaranteed O(n log n) worst-case time complexity regardless of input order.',
      'In-place array rearrangement requiring zero auxiliary buffers (0 heap/merge allocations).',
      'Synchronized correspondence between contiguous array indices [0..n-1] and complete binary tree structure.',
    ],
    limitations: [
      'Unstable sorting due to long-distance swaps between root and shrinking boundary.',
      'Poorer spatial locality of reference than Quick Sort on large inputs because 2i+1 / 2i+2 jumps skip cache lines.',
      'Recursive heapify() uses O(log n) stack frames (unlike an iterative sift-down loop).',
    ],
    useCases: [
      'Systems requiring strict O(n log n) worst-case bounds without O(n) merge buffers (e.g. IntroSort fallback).',
      'Priority queue and top-k extremum extraction structures built atop binary heaps.',
    ],
    comparisonWithOthers:
      'Merge Sort guarantees O(n log n) and stability at the cost of O(n) auxiliary buffers; Quick Sort is typically faster in cache for average inputs but risks O(n²) worst-case time; Heap Sort eliminates quadratic worst cases without O(n) buffers, sacrificing stability and cache sequentiality.',
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
