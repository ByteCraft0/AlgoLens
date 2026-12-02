/**
 * @file introSortAdapter.js
 * Genuine Introspective Sort (IntroSort) Adapter for AlgoLens (Phase 01.COMPLETE).
 * Combines Lomuto Quick Sort partitioning, recursion depth budget `2 * floor(log2(n))`,
 * Heap Sort fallback when depth budget reaches 0, and Insertion Sort cleanup on tiny partitions (<= 4).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { cloneCallStack, cloneRecursionTree } from '../../engine/recursionUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/intro_sort.c?raw';

const INTRO_SIZE_THRESHOLD = 4;
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <utility>
#include <vector>

void insertionSortRange(std::vector<int>& arr, int low, int high) {
    for (int i = low + 1; i <= high; i++) {
        int key = arr[i], j = i - 1;
        while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

void heapifyRange(std::vector<int>& arr, int offset, int heapSize, int i) {
    int largest = i, l = 2 * i + 1, r = 2 * i + 2;
    if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
    if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
    if (largest != i) {
        std::swap(arr[offset + i], arr[offset + largest]);
        heapifyRange(arr, offset, heapSize, largest);
    }
}

void heapSortRange(std::vector<int>& arr, int low, int high) {
    int len = high - low + 1;
    for (int i = len / 2 - 1; i >= 0; i--) heapifyRange(arr, low, len, i);
    for (int i = len - 1; i > 0; i--) {
        std::swap(arr[low], arr[low + i]);
        heapifyRange(arr, low, i, 0);
    }
}

void introSortUtil(std::vector<int>& arr, int low, int high, int depthLimit) {
    if (low >= high) return;
    if (high - low + 1 <= 4) { insertionSortRange(arr, low, high); return; }
    if (depthLimit == 0) { heapSortRange(arr, low, high); return; }
    int pivot = arr[high], i = low - 1;
    for (int j = low; j < high; j++) if (arr[j] <= pivot) std::swap(arr[++i], arr[j]);
    std::swap(arr[i + 1], arr[high]);
    int pi = i + 1;
    introSortUtil(arr, low, pi - 1, depthLimit - 1);
    introSortUtil(arr, pi + 1, high, depthLimit - 1);
}

void introSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int depthLimit = 0;
    for (int m = n; m > 1; m >>= 1) depthLimit += 2;
    introSortUtil(arr, 0, n - 1, depthLimit);
}`;

const JS_SOURCE = `function introSort(arr) {
    const n = arr.length;
    if (n <= 1) return arr;
    const depthLimit = 2 * Math.floor(Math.log2(n));

    function insertionSortRange(low, high) {
        for (let i = low + 1; i <= high; i++) {
            const key = arr[i]; let j = i - 1;
            while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    function heapify(offset, heapSize, i) {
        let largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
        if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
        if (largest !== i) {
            [arr[offset + i], arr[offset + largest]] = [arr[offset + largest], arr[offset + i]];
            heapify(offset, heapSize, largest);
        }
    }

    function heapSortRange(low, high) {
        const len = high - low + 1;
        for (let i = Math.floor(len / 2) - 1; i >= 0; i--) heapify(low, len, i);
        for (let i = len - 1; i > 0; i--) {
            [arr[low], arr[low + i]] = [arr[low + i], arr[low]];
            heapify(low, i, 0);
        }
    }

    function util(low, high, limit) {
        if (low >= high) return;
        if (high - low + 1 <= 4) { insertionSortRange(low, high); return; }
        if (limit === 0) { heapSortRange(low, high); return; }
        const pivot = arr[high]; let i = low - 1;
        for (let j = low; j < high; j++) if (arr[j] <= pivot) { i++; [arr[i], arr[j]] = [arr[j], arr[i]]; }
        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
        const pi = i + 1;
        util(low, pi - 1, limit - 1);
        util(pi + 1, high, limit - 1);
    }
    util(0, n - 1, depthLimit);
    return arr;
}`;

const PYTHON_SOURCE = `def intro_sort(arr):
    n = len(arr)
    if n <= 1:
        return arr
    depth_limit = 2 * (n.bit_length() - 1)

    def insertion_sort_range(low, high):
        for i in range(low + 1, high + 1):
            key = arr[i]; j = i - 1
            while j >= low and arr[j] > key:
                arr[j + 1] = arr[j]; j -= 1
            arr[j + 1] = key

    def heapify(offset, heap_size, i):
        largest = i; l = 2 * i + 1; r = 2 * i + 2
        if l < heap_size and arr[offset + l] > arr[offset + largest]: largest = l
        if r < heap_size and arr[offset + r] > arr[offset + largest]: largest = r
        if largest != i:
            arr[offset + i], arr[offset + largest] = arr[offset + largest], arr[offset + i]
            heapify(offset, heap_size, largest)

    def heap_sort_range(low, high):
        length = high - low + 1
        for i in range(length // 2 - 1, -1, -1): heapify(low, length, i)
        for i in range(length - 1, 0, -1):
            arr[low], arr[low + i] = arr[low + i], arr[low]
            heapify(low, i, 0)

    def util(low, high, limit):
        if low >= high: return
        if high - low + 1 <= 4: insertion_sort_range(low, high); return
        if limit == 0: heap_sort_range(low, high); return
        pivot = arr[high]; i = low - 1
        for j in range(low, high):
            if arr[j] <= pivot:
                i += 1; arr[i], arr[j] = arr[j], arr[i]
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        pi = i + 1
        util(low, pi - 1, limit - 1)
        util(pi + 1, high, limit - 1)

    util(0, n - 1, depth_limit)
    return arr`;

const JAVA_SOURCE = `public class IntroSort {
    static void insertionSortRange(int[] arr, int low, int high) {
        for (int i = low + 1; i <= high; i++) {
            int key = arr[i], j = i - 1;
            while (j >= low && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    static void heapify(int[] arr, int offset, int heapSize, int i) {
        int largest = i, l = 2 * i + 1, r = 2 * i + 2;
        if (l < heapSize && arr[offset + l] > arr[offset + largest]) largest = l;
        if (r < heapSize && arr[offset + r] > arr[offset + largest]) largest = r;
        if (largest != i) {
            int tmp = arr[offset + i]; arr[offset + i] = arr[offset + largest]; arr[offset + largest] = tmp;
            heapify(arr, offset, heapSize, largest);
        }
    }

    static void heapSortRange(int[] arr, int low, int high) {
        int len = high - low + 1;
        for (int i = len / 2 - 1; i >= 0; i--) heapify(arr, low, len, i);
        for (int i = len - 1; i > 0; i--) {
            int tmp = arr[low]; arr[low] = arr[low + i]; arr[low + i] = tmp;
            heapify(arr, low, i, 0);
        }
    }

    static void util(int[] arr, int low, int high, int limit) {
        if (low >= high) return;
        if (high - low + 1 <= 4) { insertionSortRange(arr, low, high); return; }
        if (limit == 0) { heapSortRange(arr, low, high); return; }
        int pivot = arr[high], i = low - 1;
        for (int j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++; int tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            }
        }
        int tmp = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = tmp;
        int pi = i + 1;
        util(arr, low, pi - 1, limit - 1);
        util(arr, pi + 1, high, limit - 1);
    }

    public static void introSort(int[] arr) {
        int n = arr.length;
        if (n <= 1) return;
        int depthLimit = 2 * (31 - Integer.numberOfLeadingZeros(n));
        util(arr, 0, n - 1, depthLimit);
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 76, cpp: 40, javascript: 1, python: 1, java: 43 },
  insertion: { c: 64, cpp: 30, javascript: 7, python: 7, java: 28 },
  fallback: { c: 68, cpp: 31, javascript: 22, python: 22, java: 29 },
  partition: { c: 71, cpp: 32, javascript: 33, python: 32, java: 31 },
  complete: { c: 85, cpp: 44, javascript: 40, python: 39, java: 47 },
});

export const introSortAdapter = {
  id: 'intro-sort',
  name: 'IntroSort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.HYBRID,
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.RECURSIVE,
    SortingCategoryTag.IN_PLACE,
  ],
  dataStructureType: 'array',
  description:
    'Introspective hybrid using Quick Sort partitioning, depth budget 2·floor(log2 n), Insertion Sort for small subarrays (size ≤ 4), and Heap Sort fallback on depth exhaustion.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: true,
    recursionTree: true,
    callStack: true,
    partitionInfo: true,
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
      'Educational small-partition threshold ≤ 4 lets both Quick Sort, Insertion Sort, and depth-0 Heap Sort fallback trigger visibly within n ≤ 50.',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Triggers Heap Fallback (n=16)', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] },
    { label: 'Small Insertion Cutoff', values: [4, 2, 3, 1] },
  ],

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
    const finalized = new Set();
    const frames = [];

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let quickSortCalls = 0;
    let partitionCalls = 0;
    let fallbackActivations = 0;
    let insertionRanges = 0;
    let maxDepth = 0;
    let maxActive = 0;

    let log2n = 0;
    for (let m = n; m > 1; m >>= 1) log2n += 1;
    const defaultBudget = n > 1 ? 2 * log2n : 0;
    const initialDepthBudget =
      Number.isInteger(options?.depthBudgetOverride) && options.depthBudgetOverride >= 0
        ? options.depthBudgetOverride
        : defaultBudget;

    let callSeq = 0;
    const callStack = [];
    const treeNodes = [];
    const rootNodeId = n > 0 ? 'in-0' : null;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      explanation,
      codeLines,
      partition = null,
      treeHeap = null,
      heapMeta = null,
    }) => {
      const finalizedIds = Array.from(finalized).sort((a, b) => a - b);
      const top = callStack.length > 0 ? callStack[callStack.length - 1] : null;
      if (callStack.length > maxActive) maxActive = callStack.length;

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
            quickSortCalls,
            partitionCalls,
            fallbackActivations,
            insertionRanges,
            maxRecursionDepth: maxDepth,
            maxActiveQuickSortFrames: maxActive,
            distinctSwaps: swaps,
            selfSwaps: 0,
            singletonBaseCases: 0,
            emptyBaseCases: 0,
            auxiliaryAllocations: 0,
          },
        },
        metadata: {
          order,
          depthBudget: initialDepthBudget,
          remainingDepthBudget: top?.locals?.depthLimit ?? initialDepthBudget,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          partition,
          treeHeap,
          heap: heapMeta,
          recursion: {
            algorithmType: 'introspective-hybrid',
            activeCallId: top ? top.callId : null,
            currentDepth: top ? top.depth : 0,
            maxDepthReached: maxDepth,
            maxActiveFrames: maxActive,
            maxActiveQuickSortFrames: maxActive,
            activeBoundaries: partition ? { left: partition.low, mid: partition.partitionIndex ?? null, right: partition.high } : null,
            callStack: cloneCallStack(callStack),
            tree: cloneRecursionTree(rootNodeId, treeNodes),
          },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized IntroSort (${order}, initial depth budget = ${initialDepthBudget}, small-cutoff <= ${INTRO_SIZE_THRESHOLD}).`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `IntroSort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const runInsertionRange = (low, high) => {
      insertionRanges += 1;
      pushFrame({
        opType: OperationType.STAGE_TRANSITION,
        activeIds: makeRange(low, high),
        explanation: `Small subarray [${low}..${high}] (len=${high - low + 1} <= ${INTRO_SIZE_THRESHOLD}): delegating to Insertion Sort.`,
        codeLines: CODE_LINES.insertion,
      });
      for (let i = low + 1; i <= high; i++) {
        const key = arr[i];
        const keyTag = tags[i];
        reads += 1;
        pushFrame({
          opType: OperationType.READ,
          activeIds: [i],
          explanation: `Insertion [${low}..${high}]: extract key arr[${i}] = ${key}${keyTag}.`,
          codeLines: CODE_LINES.insertion,
        });
        let j = i - 1;
        while (j >= low) {
          comparisons += 1;
          reads += 1;
          const shift = isDesc ? arr[j] < key : arr[j] > key;
          if (!shift) {
            pushFrame({
              opType: OperationType.COMPARE,
              comparisonIds: [j],
              explanation: `Compare arr[${j}] (${arr[j]}${tags[j]}) vs key ${key}${keyTag}: in order, stop shift.`,
              codeLines: CODE_LINES.insertion,
            });
            break;
          }
          arr[j + 1] = arr[j];
          tags[j + 1] = tags[j];
          writes += 1;
          pushFrame({
            opType: OperationType.SHIFT,
            comparisonIds: [j],
            modifiedIds: [j + 1],
            explanation: `Shift arr[${j}] (${arr[j + 1]}${tags[j + 1]}) rightward to [${j + 1}].`,
            codeLines: CODE_LINES.insertion,
          });
          j -= 1;
        }
        arr[j + 1] = key;
        tags[j + 1] = keyTag;
        writes += 1;
        pushFrame({
          opType: OperationType.INSERT,
          modifiedIds: [j + 1],
          explanation: `Insert key ${key}${keyTag} at [${j + 1}].`,
          codeLines: CODE_LINES.insertion,
        });
      }
      for (let idx = low; idx <= high; idx++) finalized.add(idx);
      pushFrame({
        opType: OperationType.FINALIZE,
        modifiedIds: makeRange(low, high),
        explanation: `Insertion Sort completed small subarray [${low}..${high}].`,
        codeLines: CODE_LINES.insertion,
      });
    };

    const runHeapFallback = (low, high) => {
      fallbackActivations += 1;
      const len = high - low + 1;

      const buildFallbackTree = (heapSize, rootRel = null, comparingRel = [], swappingRel = []) => ({
        mode: 'heap',
        variant: isDesc ? 'min' : 'max',
        rootId: 'fb-0',
        heapSize,
        activeStepLabel: `Heap Fallback [${low}..${high}]`,
        nodes: Array.from({ length: len }, (_, k) => ({
          id: `fb-${k}`,
          value: arr[low + k],
          tag: tags[low + k] || '',
          arrayIndex: low + k,
          leftId: 2 * k + 1 < len ? `fb-${2 * k + 1}` : null,
          rightId: 2 * k + 2 < len ? `fb-${2 * k + 2}` : null,
          status:
            k >= heapSize
              ? 'finalized'
              : swappingRel.includes(k)
                ? 'swapping'
                : comparingRel.includes(k)
                  ? 'comparing'
                  : k === rootRel
                    ? 'root'
                    : 'idle',
        })),
      });

      pushFrame({
        opType: OperationType.STAGE_TRANSITION,
        activeIds: makeRange(low, high),
        explanation: `Depth budget reached 0 on [${low}..${high}] (len=${len}): triggering Heap Sort fallback to guarantee O(n log n)!`,
        codeLines: CODE_LINES.fallback,
        treeHeap: buildFallbackTree(len, 0),
        heapMeta: { stage: 'fallback', stageLabel: `Fallback Heap [${low}..${high}]`, heapSize: len, order },
      });

      const heapifyRel = (heapSize, i) => {
        let cand = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < heapSize) {
          comparisons += 1;
          reads += 2;
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [low + l, low + cand],
            explanation: `Fallback heapify compare [${low + l}] (${arr[low + l]}) vs [${low + cand}] (${arr[low + cand]}).`,
            codeLines: CODE_LINES.fallback,
            treeHeap: buildFallbackTree(heapSize, i, [l, cand]),
            heapMeta: { stage: 'fallback', stageLabel: 'Heapify Fallback', heapSize, order },
          });
          if (isDesc ? arr[low + l] < arr[low + cand] : arr[low + l] > arr[low + cand]) cand = l;
        }
        if (r < heapSize) {
          comparisons += 1;
          reads += 2;
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [low + r, low + cand],
            explanation: `Fallback heapify compare [${low + r}] (${arr[low + r]}) vs [${low + cand}] (${arr[low + cand]}).`,
            codeLines: CODE_LINES.fallback,
            treeHeap: buildFallbackTree(heapSize, i, [r, cand]),
            heapMeta: { stage: 'fallback', stageLabel: 'Heapify Fallback', heapSize, order },
          });
          if (isDesc ? arr[low + r] < arr[low + cand] : arr[low + r] > arr[low + cand]) cand = r;
        }
        if (cand !== i) {
          [arr[low + i], arr[low + cand]] = [arr[low + cand], arr[low + i]];
          [tags[low + i], tags[low + cand]] = [tags[low + cand], tags[low + i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [low + i, low + cand],
            explanation: `Fallback heapify swap [${low + i}] ⇄ [${low + cand}].`,
            codeLines: CODE_LINES.fallback,
            treeHeap: buildFallbackTree(heapSize, i, [], [i, cand]),
            heapMeta: { stage: 'fallback', stageLabel: 'Heapify Swap', heapSize, order },
          });
          heapifyRel(heapSize, cand);
        }
      };

      for (let i = Math.floor(len / 2) - 1; i >= 0; i--) heapifyRel(len, i);
      for (let i = len - 1; i > 0; i--) {
        [arr[low], arr[low + i]] = [arr[low + i], arr[low]];
        [tags[low], tags[low + i]] = [tags[low + i], tags[low]];
        swaps += 1;
        reads += 2;
        writes += 2;
        finalized.add(low + i);
        pushFrame({
          opType: OperationType.SWAP,
          modifiedIds: [low, low + i],
          explanation: `Fallback extract root arr[${low}] → finalized position [${low + i}].`,
          codeLines: CODE_LINES.fallback,
          treeHeap: buildFallbackTree(i, 0, [], [0, i]),
          heapMeta: { stage: 'extract', stageLabel: `Fallback Extract (size=${i})`, heapSize: i, order },
        });
        heapifyRel(i, 0);
      }
      finalized.add(low);

      pushFrame({
        opType: OperationType.FINALIZE,
        modifiedIds: makeRange(low, high),
        explanation: `Heap Sort fallback resolved [${low}..${high}] in O(n log n): [${arr.slice(low, high + 1).join(', ')}].`,
        codeLines: CODE_LINES.fallback,
        treeHeap: buildFallbackTree(0, null),
        heapMeta: { stage: 'complete', stageLabel: 'Fallback Complete', heapSize: 0, order },
      });
    };

    function introUtil(low, high, depthLimit, depth, parentId, branch) {
      quickSortCalls += 1;
      if (depth > maxDepth) maxDepth = depth;
      const nodeId = parentId === null ? 'in-0' : `in-${callSeq++}`;
      const callId = `ic-${callSeq++}`;

      const node = {
        id: nodeId,
        label: `[${low}..${high}]`,
        functionName: 'introSort',
        left: low,
        right: high,
        mid: null,
        depth,
        branch,
        parentId,
        childIds: [],
        status: 'active',
        values: low <= high ? arr.slice(low, high + 1) : [],
      };
      treeNodes.push(node);
      if (parentId) {
        const p = treeNodes.find((t) => t.id === parentId);
        if (p) p.childIds.push(nodeId);
      }

      if (low >= high) {
        if (low === high && low >= 0 && low < n) finalized.add(low);
        node.status = 'completed';
        return;
      }

      callStack.push({
        callId,
        functionName: 'quickSort',
        depth,
        left: low,
        right: high,
        mid: null,
        stage: `limit=${depthLimit}`,
        isBaseCase: false,
        locals: { low, high, depthLimit },
      });

      const size = high - low + 1;
      pushFrame({
        opType: OperationType.CALL,
        activeIds: makeRange(low, high),
        explanation: `Call introUtil([${low}..${high}], size=${size}, depth=${depth}, budget=${depthLimit}).`,
        codeLines: CODE_LINES.partition,
      });

      if (size <= INTRO_SIZE_THRESHOLD) {
        runInsertionRange(low, high);
        node.status = 'completed';
        callStack.pop();
        return;
      }

      if (depthLimit === 0) {
        runHeapFallback(low, high);
        node.status = 'completed';
        callStack.pop();
        return;
      }

      partitionCalls += 1;
      reads += 1;
      const pivot = arr[high];
      const pivotTag = tags[high];
      let i = low - 1;
      pushFrame({
        opType: OperationType.PIVOT,
        activeIds: [high],
        explanation: `Partition [${low}..${high}] (budget=${depthLimit}): selected pivot arr[${high}] = ${pivot}${pivotTag}.`,
        codeLines: CODE_LINES.partition,
        partition: {
          scheme: 'lomuto',
          low,
          high,
          i,
          j: low,
          pivotValue: pivot,
          pivotTag,
          pivotOriginIndex: high,
          pivotCurrentIndex: high,
          stage: 'pivot-select',
          order,
          finalizedPivotIndices: Array.from(finalized),
        },
      });

      for (let j = low; j < high; j++) {
        comparisons += 1;
        reads += 1;
        const cond = isDesc ? arr[j] >= pivot : arr[j] <= pivot;
        pushFrame({
          opType: OperationType.COMPARE,
          activeIds: [high],
          comparisonIds: [j, high],
          explanation: `Partition scan: arr[${j}] (${arr[j]}${tags[j]}) ${isDesc ? '>=' : '<='} pivot ${pivot}${pivotTag} → ${cond ? 'TRUE' : 'FALSE'}.`,
          codeLines: CODE_LINES.partition,
          partition: {
            scheme: 'lomuto',
            low,
            high,
            i,
            j,
            pivotValue: pivot,
            pivotTag,
            pivotCurrentIndex: high,
            stage: 'compare',
            order,
            finalizedPivotIndices: Array.from(finalized),
          },
        });
        if (cond) {
          i += 1;
          [arr[i], arr[j]] = [arr[j], arr[i]];
          [tags[i], tags[j]] = [tags[j], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, j],
            explanation: `Swap arr[${i}] ⇄ arr[${j}]${i === j ? ' (self-swap boundary increment)' : ''}.`,
            codeLines: CODE_LINES.partition,
            partition: {
              scheme: 'lomuto',
              low,
              high,
              i,
              j,
              pivotValue: pivot,
              pivotTag,
              pivotCurrentIndex: high,
              stage: 'swap-prep',
              order,
              finalizedPivotIndices: Array.from(finalized),
            },
          });
        }
      }
      [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
      [tags[i + 1], tags[high]] = [tags[high], tags[i + 1]];
      swaps += 1;
      reads += 2;
      writes += 2;
      const pi = i + 1;
      finalized.add(pi);
      node.pivotValue = pivot;

      pushFrame({
        opType: OperationType.FINALIZE,
        modifiedIds: [pi, high],
        explanation: `Final pivot swap → ${pivot}${pivotTag} locked at pi=${pi} (next budget=${depthLimit - 1}).`,
        codeLines: CODE_LINES.partition,
        partition: {
          scheme: 'lomuto',
          low,
          high,
          i,
          j: high,
          partitionIndex: pi,
          pivotValue: pivot,
          pivotTag,
          pivotCurrentIndex: pi,
          stage: 'partition-return',
          order,
          finalizedPivotIndices: Array.from(finalized),
        },
      });

      introUtil(low, pi - 1, depthLimit - 1, depth + 1, nodeId, 'left');
      introUtil(pi + 1, high, depthLimit - 1, depth + 1, nodeId, 'right');

      node.status = 'completed';
      callStack.pop();
    }

    introUtil(0, n - 1, initialDepthBudget, 0, null, 'root');
    for (let k = 0; k < n; k++) finalized.add(k);

    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `IntroSort Complete (Fallbacks: ${fallbackActivations}, Insertion cutoffs: ${insertionRanges}): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)' },
    space: { auxiliary: 'O(log n)' },
    explanation: 'Depth-bounded QuickSort + Heap Sort fallback guarantees O(n log n) worst-case time while bounding recursion stack height to O(log n).',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Introspective hybrid sorting algorithm combining Quick Sort speed, Heap Sort O(n log n) safety net, and Insertion Sort cache efficiency.',
    howItWorks: [
      'Compute initial depth limit 2 * floor(log2(n)).',
      'Delegate small subarrays (<= threshold) directly to Insertion Sort.',
      'Trigger Heap Sort fallback immediately when depthLimit reaches 0.',
      'Otherwise partition via Quick Sort and decrement depthLimit - 1.',
    ],
    invariant: 'Quick Sort recursion never exceeds 2 * floor(log2(n)) frames before switching to worst-case-safe Heap Sort.',
    stability: { isStable: false, explanation: 'Unstable because QuickSort partitioning and HeapSort fallback swap distant elements.' },
    pseudocode: `INTROSORT(A, low, high, limit)\n  if high - low + 1 <= THRESHOLD: INSERTION-SORT(A, low, high); return\n  if limit == 0: HEAP-SORT(A, low, high); return\n  pi = PARTITION(A, low, high)\n  INTROSORT(A, low, pi-1, limit-1); INTROSORT(A, pi+1, high, limit-1)`,
    useCases: ['C++ std::sort backbone where average speed + strict O(n log n) worst-case SLA are both required.'],
    advantages: ['Eliminates QuickSort O(n²) worst case while keeping QuickSort fast average constant factors.'],
    limitations: ['Unstable ordering among duplicate keys.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
