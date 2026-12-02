/**
 * @file threeWayQuickSortAdapter.js
 * Dutch National Flag Three-Way Quick Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Partitions into [< pivot], [== pivot], and [> pivot] regions, locking all equal-to-pivot keys
 * cleanly and running recursive calls strictly on the strictly smaller/larger regions.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { cloneCallStack, cloneRecursionTree } from '../../engine/recursionUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/quick_sort_three_way.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <utility>
#include <vector>

void threeWayQuickSort(std::vector<int>& arr, int low, int high) {
    if (low >= high) return;
    int pivot = arr[low], lt = low, gt = high, i = low + 1;
    while (i <= gt) {
        if (arr[i] < pivot) std::swap(arr[lt++], arr[i++]);
        else if (arr[i] > pivot) std::swap(arr[i], arr[gt--]);
        else i++;
    }
    threeWayQuickSort(arr, low, lt - 1);
    threeWayQuickSort(arr, gt + 1, high);
}`;

const JS_SOURCE = `function threeWayQuickSort(arr, low = 0, high = arr.length - 1) {
    if (low >= high) return arr;
    const pivot = arr[low];
    let lt = low, gt = high, i = low + 1;
    while (i <= gt) {
        if (arr[i] < pivot) {
            [arr[lt], arr[i]] = [arr[i], arr[lt]];
            lt++; i++;
        } else if (arr[i] > pivot) {
            [arr[i], arr[gt]] = [arr[gt], arr[i]];
            gt--;
        } else {
            i++;
        }
    }
    threeWayQuickSort(arr, low, lt - 1);
    threeWayQuickSort(arr, gt + 1, high);
    return arr;
}`;

const PYTHON_SOURCE = `def three_way_quick_sort(arr, low=0, high=None):
    if high is None:
        high = len(arr) - 1
    if low >= high:
        return arr
    pivot = arr[low]
    lt, gt, i = low, high, low + 1
    while i <= gt:
        if arr[i] < pivot:
            arr[lt], arr[i] = arr[i], arr[lt]
            lt += 1; i += 1
        elif arr[i] > pivot:
            arr[i], arr[gt] = arr[gt], arr[i]
            gt -= 1
        else:
            i += 1
    three_way_quick_sort(arr, low, lt - 1)
    three_way_quick_sort(arr, gt + 1, high)
    return arr`;

const JAVA_SOURCE = `public class ThreeWayQuickSort {
    public static void sort(int[] arr, int low, int high) {
        if (low >= high) return;
        int pivot = arr[low], lt = low, gt = high, i = low + 1;
        while (i <= gt) {
            if (arr[i] < pivot) {
                int t = arr[lt]; arr[lt] = arr[i]; arr[i] = t;
                lt++; i++;
            } else if (arr[i] > pivot) {
                int t = arr[i]; arr[i] = arr[gt]; arr[gt] = t;
                gt--;
            } else {
                i++;
            }
        }
        sort(arr, low, lt - 1);
        sort(arr, gt + 1, high);
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 11, cpp: 4, javascript: 1, python: 1, java: 2 },
  pivot: { c: 16, cpp: 6, javascript: 3, python: 6, java: 4 },
  compareLt: { c: 22, cpp: 8, javascript: 6, python: 9, java: 6 },
  swapLt: { c: 23, cpp: 8, javascript: 7, python: 10, java: 7 },
  compareGt: { c: 26, cpp: 9, javascript: 9, python: 12, java: 9 },
  swapGt: { c: 27, cpp: 9, javascript: 10, python: 13, java: 10 },
  equalAdvance: { c: 30, cpp: 10, javascript: 13, python: 16, java: 13 },
  recurse: { c: 34, cpp: 12, javascript: 16, python: 17, java: 16 },
  complete: { c: 36, cpp: 14, javascript: 18, python: 19, java: 18 },
});

export const threeWayQuickSortAdapter = {
  id: 'three-way-quick-sort',
  name: 'Three-Way Quick Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.RECURSIVE,
    SortingCategoryTag.IN_PLACE,
  ],
  dataStructureType: 'array',
  description:
    'Dutch National Flag 3-way partition separating [< pivot], [== pivot], and [> pivot] regions so inputs with heavy duplicates avoid quadratic blowup.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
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
    restrictionNote: 'Duplicate-optimal O(n) execution on all-equal arrays via contiguous == pivot band.',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'All Equal (O(n) 1-Pass)', values: [25, 25, 25, 25, 25, 25] },
    { label: 'Duplicate Heavy', values: [4, 2, 4, 1, 2, 4, 2, 1, 4] },
    { label: 'Instability [2A, 2B, 1]', values: [2, 2, 1] },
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
    let maxDepth = 0;
    let maxActive = 0;

    let callSeq = 0;
    const callStack = [];
    const treeNodes = [];
    const rootNodeId = n > 0 ? 'tw-0' : null;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      candidateIds = [],
      explanation,
      codeLines,
      partition = null,
      pointers = [],
      regions = [],
    }) => {
      const finalizedIds = Array.from(finalized).sort((a, b) => a - b);
      const topCall = callStack.length > 0 ? callStack[callStack.length - 1] : null;
      if (callStack.length > maxActive) maxActive = callStack.length;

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
            quickSortCalls,
            partitionCalls,
            maxRecursionDepth: maxDepth,
            maxActiveQuickSortFrames: maxActive,
            distinctSwaps: swaps,
            selfSwaps: 0,
            singletonBaseCases: 0,
            emptyBaseCases: 0,
            pivotPlacements: partitionCalls,
            finalizedPivotCount: finalizedIds.length,
            auxiliaryAllocations: 0,
          },
        },
        metadata: {
          order,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          array: { displayMode: 'bars', pointers, regions },
          partition: partition
            ? { ...partition, scheme: 'three-way', order, finalizedPivotIndices: finalizedIds }
            : null,
          recursion: {
            algorithmType: 'divide-and-conquer',
            activeCallId: topCall ? topCall.callId : null,
            currentDepth: topCall ? topCall.depth : 0,
            maxDepthReached: maxDepth,
            maxActiveFrames: maxActive,
            maxActiveQuickSortFrames: maxActive,
            activeBoundaries: partition ? { left: partition.low, mid: partition.lt, right: partition.high } : null,
            callStack: cloneCallStack(callStack),
            tree: cloneRecursionTree(rootNodeId, treeNodes),
          },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized 3-Way Quick Sort (${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `3-Way Quick Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    function run3Way(low, high, depth, parentTreeId, branch) {
      quickSortCalls += 1;
      if (depth > maxDepth) maxDepth = depth;
      const nodeId = parentTreeId === null ? 'tw-0' : `tw-${callSeq++}`;
      const callId = `call-${callSeq++}`;

      const node = {
        id: nodeId,
        label: `[${low}..${high}]`,
        functionName: 'threeWayQuickSort',
        left: low,
        right: high,
        mid: null,
        depth,
        branch,
        parentId: parentTreeId,
        childIds: [],
        status: 'active',
        values: low <= high ? arr.slice(low, high + 1) : [],
      };
      treeNodes.push(node);
      if (parentTreeId) {
        const parent = treeNodes.find((t) => t.id === parentTreeId);
        if (parent) parent.childIds.push(nodeId);
      }

      if (low >= high) {
        if (low === high && low >= 0 && low < n) finalized.add(low);
        node.status = 'completed';
        node.isBaseCase = true;
        return;
      }

      const frameRec = {
        callId,
        functionName: 'quickSort',
        depth,
        left: low,
        right: high,
        mid: null,
        stage: 'partition',
        isBaseCase: false,
        locals: { low, high },
      };
      callStack.push(frameRec);

      partitionCalls += 1;
      reads += 1;
      const pivot = arr[low];
      let lt = low;
      let gt = high;
      let i = low + 1;

      const makeRegions = () => {
        const regs = [];
        if (lt > low) regs.push({ label: isDesc ? '> piv' : '< piv', start: low, end: lt - 1 });
        regs.push({ label: '== piv', start: lt, end: i - 1 });
        if (i <= gt) regs.push({ label: 'unscanned', start: i, end: gt });
        if (gt < high) regs.push({ label: isDesc ? '< piv' : '> piv', start: gt + 1, end: high });
        return regs;
      };

      pushFrame({
        opType: OperationType.PIVOT,
        activeIds: makeRange(low, high),
        candidateIds: [low],
        explanation: `3-Way Partition [${low}..${high}]: pivot = ${pivot}, lt=${lt}, i=${i}, gt=${gt}.`,
        codeLines: CODE_LINES.pivot,
        partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'pivot-select' },
        pointers: [
          { name: 'lt', index: lt },
          { name: 'i', index: i },
          { name: 'gt', index: gt },
        ],
        regions: makeRegions(),
      });

      while (i <= gt) {
        comparisons += 1;
        reads += 1;
        const val = arr[i];
        const goLeft = isDesc ? val > pivot : val < pivot;
        const goRight = isDesc ? val < pivot : val > pivot;

        if (goLeft) {
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [i],
            candidateIds: [lt],
            explanation: `arr[${i}] (${val}) goes left (< pivot ${pivot}): swap arr[${lt}] & arr[${i}], lt++, i++.`,
            codeLines: CODE_LINES.compareLt,
            partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'compare' },
            regions: makeRegions(),
          });
          [arr[lt], arr[i]] = [arr[i], arr[lt]];
          [tags[lt], tags[i]] = [tags[i], tags[lt]];
          swaps += 1;
          reads += 2;
          writes += 2;
          const prevLt = lt;
          const prevI = i;
          lt += 1;
          i += 1;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [prevLt, prevI],
            explanation: `Swapped into < pivot region; now lt=${lt}, i=${i}.`,
            codeLines: CODE_LINES.swapLt,
            partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'swap' },
            pointers: [{ name: 'lt', index: lt }, { name: 'i', index: Math.min(i, high) }, { name: 'gt', index: gt }],
            regions: makeRegions(),
          });
        } else if (goRight) {
          comparisons += 1;
          pushFrame({
            opType: OperationType.COMPARE,
            comparisonIds: [i],
            candidateIds: [gt],
            explanation: `arr[${i}] (${val}) goes right (> pivot ${pivot}): swap arr[${i}] & arr[${gt}], gt--.`,
            codeLines: CODE_LINES.compareGt,
            partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'compare' },
            regions: makeRegions(),
          });
          [arr[i], arr[gt]] = [arr[gt], arr[i]];
          [tags[i], tags[gt]] = [tags[gt], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          const prevGt = gt;
          gt -= 1;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, prevGt],
            explanation: `Swapped into > pivot region; now gt=${gt}, re-inspect arr[${i}].`,
            codeLines: CODE_LINES.swapGt,
            partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'swap' },
            pointers: [{ name: 'lt', index: lt }, { name: 'i', index: i }, { name: 'gt', index: Math.max(gt, low) }],
            regions: makeRegions(),
          });
        } else {
          comparisons += 1;
          i += 1;
          pushFrame({
            opType: OperationType.TRAVERSE,
            activeIds: makeRange(lt, i - 1),
            explanation: `arr[${i - 1}] == pivot (${pivot}): stays in equal band [${lt}..${i - 1}], advance i → ${i}.`,
            codeLines: CODE_LINES.equalAdvance,
            partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'advance-i' },
            pointers: [{ name: 'lt', index: lt }, { name: 'i', index: Math.min(i, high) }, { name: 'gt', index: gt }],
            regions: makeRegions(),
          });
        }
      }

      for (let eqIdx = lt; eqIdx <= gt; eqIdx++) {
        finalized.add(eqIdx);
      }
      node.pivotValue = pivot;
      pushFrame({
        opType: OperationType.FINALIZE,
        activeIds: makeRange(lt, gt),
        explanation: `Locked entire equal-to-pivot band [${lt}..${gt}] (${gt - lt + 1} element${gt === lt ? '' : 's'} == ${pivot}). Recurse on [${low}..${lt - 1}] and [${gt + 1}..${high}].`,
        codeLines: CODE_LINES.recurse,
        partition: { low, high, lt, i, gt, pivotValue: pivot, stage: 'partition-return' },
      });

      run3Way(low, lt - 1, depth + 1, nodeId, 'left');
      run3Way(gt + 1, high, depth + 1, nodeId, 'right');

      node.status = 'completed';
      callStack.pop();
    }

    run3Way(0, n - 1, 0, null, 'root');
    for (let k = 0; k < n; k++) finalized.add(k);

    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `3-Way Quick Sort Complete: [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      partition: { stage: 'complete', low: null, high: null },
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n log n)', worst: 'O(n^2)' },
    space: { auxiliary: 'O(log n) to O(n)' },
    explanation: 'All-equal or constant-distinct-key inputs collapse to O(n) via the [lt..gt] equal band, eliminating Lomuto duplicate degradation.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Dijkstra Dutch National Flag 3-way partition grouping keys into < pivot, == pivot, and > pivot regions.',
    howItWorks: [
      'Maintain indices lt (end of < pivot), i (current scanner), gt (start of > pivot).',
      'Skip recursion entirely over the finalized middle equal-to-pivot band [lt..gt].',
    ],
    invariant: 'arr[low..lt-1] < pivot, arr[lt..i-1] == pivot, arr[gt+1..high] > pivot, arr[i..gt] unknown.',
    stability: {
      isStable: false,
      explanation: 'Not stable because long-distance swaps across partitions reorder duplicate elements against smaller/larger neighbors.',
      counterexample: '[2A, 2B, 1] swaps 2A/2B against 1 and lands [1, 2B, 2A].',
    },
    pseudocode: `THREE-WAY-QS(A, low, high)\n  if low >= high return\n  lt = low, gt = high, i = low + 1, pivot = A[low]\n  while i <= gt: 3-way compare & swap\n  recurse [low..lt-1] and [gt+1..high]`,
    useCases: ['Datasets with heavy key repetition, categorical keys, string sorting suffixes.'],
    advantages: ['Linear O(n) on all-equal arrays and immune to duplicate-induced quadratic slowdowns.'],
    limitations: ['Still O(n²) worst case on adversarial strictly monotonic unique sequences.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
