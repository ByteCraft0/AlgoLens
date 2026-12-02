/**
 * @file randomizedQuickSortAdapter.js
 * Seeded Deterministic Randomized Quick Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Canonical C uses stdlib rand(); browser visualizer uses explicit seeded Mulberry32 PRNG
 * so every execution trace for identical (array, randomSeed) is 100% reproducible.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { cloneCallStack, cloneRecursionTree } from '../../engine/recursionUtils.js';
import {
  createSeededGenerator,
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/quick_sort_randomized.c?raw';

const C_SOURCE = cSourceRaw;
const CPP_SOURCE = `#include <random>
#include <utility>
#include <vector>

int partitionLomuto(std::vector<int>& arr, int low, int high) {
    int pivot = arr[high], i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] <= pivot) std::swap(arr[++i], arr[j]);
    }
    std::swap(arr[i + 1], arr[high]);
    return i + 1;
}

void randomizedQuickSort(std::vector<int>& arr, int low, int high, std::mt19937& rng) {
    if (low < high) {
        std::uniform_int_distribution<int> dist(low, high);
        std::swap(arr[dist(rng)], arr[high]);
        int pi = partitionLomuto(arr, low, high);
        randomizedQuickSort(arr, low, pi - 1, rng);
        randomizedQuickSort(arr, pi + 1, high, rng);
    }
}`;

const JS_SOURCE = `function randomizedQuickSort(arr, low = 0, high = arr.length - 1, rng = Math.random) {
    if (low < high) {
        const randIdx = low + Math.floor(rng() * (high - low + 1));
        [arr[randIdx], arr[high]] = [arr[high], arr[randIdx]];
        const pivot = arr[high];
        let i = low - 1;
        for (let j = low; j < high; j++) {
            if (arr[j] <= pivot) {
                i++;
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
        }
        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
        const pi = i + 1;
        randomizedQuickSort(arr, low, pi - 1, rng);
        randomizedQuickSort(arr, pi + 1, high, rng);
    }
    return arr;
}`;

const PYTHON_SOURCE = `import random

def randomized_quick_sort(arr, low=0, high=None):
    if high is None:
        high = len(arr) - 1
    if low < high:
        r = random.randint(low, high)
        arr[r], arr[high] = arr[high], arr[r]
        pivot, i = arr[high], low - 1
        for j in range(low, high):
            if arr[j] <= pivot:
                i += 1
                arr[i], arr[j] = arr[j], arr[i]
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        pi = i + 1
        randomized_quick_sort(arr, low, pi - 1)
        randomized_quick_sort(arr, pi + 1, high)
    return arr`;

const JAVA_SOURCE = `import java.util.Random;

public class RandomizedQuickSort {
    public static void sort(int[] arr, int low, int high, Random rng) {
        if (low < high) {
            int r = low + rng.nextInt(high - low + 1);
            int tmp = arr[r]; arr[r] = arr[high]; arr[high] = tmp;
            int pivot = arr[high], i = low - 1;
            for (int j = low; j < high; j++) {
                if (arr[j] <= pivot) {
                    i++;
                    int t = arr[i]; arr[i] = arr[j]; arr[j] = t;
                }
            }
            int t = arr[i + 1]; arr[i + 1] = arr[high]; arr[high] = t;
            int pi = i + 1;
            sort(arr, low, pi - 1, rng);
            sort(arr, pi + 1, high, rng);
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 31, cpp: 14, javascript: 1, python: 3, java: 4 },
  randPick: { c: 25, cpp: 16, javascript: 3, python: 7, java: 6 },
  randSwap: { c: 26, cpp: 17, javascript: 4, python: 8, java: 7 },
  compare: { c: 13, cpp: 7, javascript: 8, python: 11, java: 10 },
  swap: { c: 15, cpp: 8, javascript: 10, python: 13, java: 12 },
  pivotSwap: { c: 18, cpp: 10, javascript: 13, python: 14, java: 15 },
  complete: { c: 36, cpp: 22, javascript: 18, python: 18, java: 20 },
});

export const randomizedQuickSortAdapter = {
  id: 'randomized-quick-sort',
  name: 'Randomized Quick Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.RECURSIVE,
    SortingCategoryTag.IN_PLACE,
  ],
  dataStructureType: 'array',
  description:
    'Uses explicit deterministic seeded PRNG (Mulberry32 in JS; stdlib rand() in C reference) to swap a random pivot to arr[high] before Lomuto partitioning.',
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
    supportsRandomSeed: true,
    restrictionNote:
      'Visualizer runs deterministic seeded Mulberry32 PRNG (separate from C stdlib rand()) for reproducible playback.',
  },

  validateInput(input) { return validateConfiguredSortingInput(input, this.inputConstraints); },
  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order, randomSeed } = parseSortingPayload(input, options);
    const rng = createSeededGenerator(randomSeed);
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
    const rootNodeId = n > 0 ? 'rq-0' : null;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      candidateIds = [],
      explanation,
      codeLines,
      partition = null,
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
          randomSeed,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          partition: partition
            ? { ...partition, scheme: 'lomuto', order, finalizedPivotIndices: finalizedIds }
            : null,
          recursion: {
            algorithmType: 'divide-and-conquer',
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
      explanation: `Initialized Randomized Quick Sort (seed = ${randomSeed}, ${order} order) with n = ${n}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      if (n === 1) finalized.add(0);
      pushFrame({
        opType: OperationType.COMPLETE,
        explanation: `Randomized Quick Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    function runRqs(low, high, depth, parentTreeId, branch) {
      quickSortCalls += 1;
      if (depth > maxDepth) maxDepth = depth;
      const nodeId = parentTreeId === null ? 'rq-0' : `rq-${callSeq++}`;
      const callId = `call-${callSeq++}`;

      const node = {
        id: nodeId,
        label: `[${low}..${high}]`,
        functionName: 'quickSort',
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
        const p = treeNodes.find((t) => t.id === parentTreeId);
        if (p) p.childIds.push(nodeId);
      }

      if (low >= high) {
        if (low === high && low >= 0 && low < n) finalized.add(low);
        node.status = 'completed';
        node.isBaseCase = true;
        return;
      }

      callStack.push({
        callId,
        functionName: 'quickSort',
        depth,
        left: low,
        right: high,
        mid: null,
        stage: 'pivot-select',
        isBaseCase: false,
        locals: { low, high, seed: randomSeed },
      });

      partitionCalls += 1;
      const span = high - low + 1;
      const randomIndex = low + Math.floor(rng() * span);

      pushFrame({
        opType: OperationType.PIVOT,
        activeIds: makeRange(low, high),
        candidateIds: [randomIndex],
        explanation: `Seed ${randomSeed} selected random pivot index ${randomIndex} (value ${arr[randomIndex]}) in [${low}..${high}].`,
        codeLines: CODE_LINES.randPick,
        partition: { low, high, i: low - 1, pivotValue: arr[randomIndex], pivotCurrentIndex: randomIndex, stage: 'pivot-select' },
      });

      if (randomIndex !== high) {
        [arr[randomIndex], arr[high]] = [arr[high], arr[randomIndex]];
        [tags[randomIndex], tags[high]] = [tags[high], tags[randomIndex]];
        swaps += 1;
        reads += 2;
        writes += 2;
        pushFrame({
          opType: OperationType.SWAP,
          modifiedIds: [randomIndex, high],
          explanation: `Moved random pivot arr[${randomIndex}] → arr[${high}] (${arr[high]}).`,
          codeLines: CODE_LINES.randSwap,
          partition: { low, high, i: low - 1, pivotValue: arr[high], pivotCurrentIndex: high, stage: 'swap' },
        });
      }

      const pivot = arr[high];
      reads += 1;
      let i = low - 1;
      for (let j = low; j < high; j++) {
        comparisons += 1;
        reads += 1;
        const take = isDesc ? arr[j] >= pivot : arr[j] <= pivot;
        pushFrame({
          opType: OperationType.COMPARE,
          comparisonIds: [j],
          candidateIds: [high],
          explanation: `Compare arr[${j}] (${arr[j]}) ${isDesc ? '>=' : '<='} pivot (${pivot}): ${take}.`,
          codeLines: CODE_LINES.compare,
          partition: { low, high, i, j, pivotValue: pivot, pivotCurrentIndex: high, stage: 'compare' },
        });
        if (take) {
          i += 1;
          [arr[i], arr[j]] = [arr[j], arr[i]];
          [tags[i], tags[j]] = [tags[j], tags[i]];
          swaps += 1;
          reads += 2;
          writes += 2;
          pushFrame({
            opType: OperationType.SWAP,
            modifiedIds: [i, j],
            explanation: `Advance i → ${i} and swap arr[${i}] & arr[${j}].`,
            codeLines: CODE_LINES.swap,
            partition: { low, high, i, j, pivotValue: pivot, pivotCurrentIndex: high, stage: 'swap' },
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
        explanation: `Placed random pivot ${pivot} at finalized index pi = ${pi}.`,
        codeLines: CODE_LINES.pivotSwap,
        partition: { low, high, i, partitionIndex: pi, pivotValue: pivot, pivotCurrentIndex: pi, stage: 'partition-return' },
      });

      runRqs(low, pi - 1, depth + 1, nodeId, 'left');
      runRqs(pi + 1, high, depth + 1, nodeId, 'right');

      node.status = 'completed';
      callStack.pop();
    }

    runRqs(0, n - 1, 0, null, 'root');
    for (let k = 0; k < n; k++) finalized.add(k);

    pushFrame({
      opType: OperationType.COMPLETE,
      explanation: `Randomized Quick Sort Complete (seed=${randomSeed}): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      partition: { stage: 'complete', low: null, high: null },
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n log n)', average: 'O(n log n) expected', worst: 'O(n^2)' },
    space: { auxiliary: 'O(log n) expected / O(n) worst' },
    explanation: 'Random pivot selection gives expected O(log n) depth and O(n log n) time against fixed ordered/reverse adversarial inputs.',
  },
  get educational() { return this.educationalDetails; },
  educationalDetails: {
    definition: 'Quick Sort variant choosing a uniform random pivot index in [low..high] to defeat sorted/reverse worst-case traps.',
    howItWorks: ['Pick randIdx uniformly in [low..high] using deterministic seeded PRNG.', 'Swap arr[randIdx] with arr[high] and execute Lomuto partition.', 'Recurse on [low..pi-1] and [pi+1..high].'],
    invariant: 'Identical (input, seed) pairs yield identical pivot choices and recursion trees.',
    stability: { isStable: false, explanation: 'In-place random swaps + Lomuto partitioning do not preserve equal-key ordering.' },
    pseudocode: `RANDOMIZED-QS(A, low, high, seed)\n  r = seeded_random(low, high)\n  swap(A[r], A[high])\n  pi = LOMUTO-PARTITION(A, low, high)\n  recurse [low..pi-1] & [pi+1..high]`,
    useCases: ['General purpose in-place sorting resilient against pre-sorted input degeneration.'],
    advantages: ['Eliminates deterministic sorted/reverse O(n²) pathology with O(n log n) expected work.'],
    limitations: ['O(n²) remains possible on all-equal inputs under Lomuto tie handling and vanishingly rare seeds.'],
  },
  code: { c: C_SOURCE, cpp: CPP_SOURCE, javascript: JS_SOURCE, python: PYTHON_SOURCE, java: JAVA_SOURCE },
};
