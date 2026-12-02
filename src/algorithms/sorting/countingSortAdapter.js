/**
 * @file countingSortAdapter.js
 * Stable Counting Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Visualizes min/max offset normalization, frequency histogram, cumulative prefix sums,
 * reverse-scan stable output placement, and final array copy-back using generic AuxiliaryArraysPanel.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import { validateSortingInput } from '../../engine/sortingContract.js';
import { makeRange, parseSortingPayload } from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/counting_sort.c?raw';

const MAX_COUNTING_VISUAL_RANGE = 250;
const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <algorithm>
#include <vector>

void countingSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    int range = maxVal - minVal + 1;

    std::vector<int> count(range, 0);
    std::vector<int> output(n, 0);

    for (int i = 0; i < n; i++) count[arr[i] - minVal]++;
    for (int i = 1; i < range; i++) count[i] += count[i - 1];
    for (int i = n - 1; i >= 0; i--) {
        int key = arr[i] - minVal;
        output[count[key] - 1] = arr[i];
        count[key]--;
    }
    for (int i = 0; i < n; i++) arr[i] = output[i];
}`;

const JS_SOURCE = `function countingSort(arr) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    const count = new Array(range).fill(0);
    const output = new Array(arr.length).fill(0);

    for (let i = 0; i < arr.length; i++) count[arr[i] - minVal]++;
    for (let i = 1; i < range; i++) count[i] += count[i - 1];
    for (let i = arr.length - 1; i >= 0; i--) {
        const key = arr[i] - minVal;
        output[count[key] - 1] = arr[i];
        count[key]--;
    }
    for (let i = 0; i < arr.length; i++) arr[i] = output[i];
    return arr;
}`;

const PYTHON_SOURCE = `def counting_sort(arr):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    rng = max_val - min_val + 1
    count = [0] * rng
    output = [0] * len(arr)

    for x in arr:
        count[x - min_val] += 1
    for i in range(1, rng):
        count[i] += count[i - 1]
    for i in range(len(arr) - 1, -1, -1):
        key = arr[i] - min_val
        output[count[key] - 1] = arr[i]
        count[key] -= 1
    for i in range(len(arr)):
        arr[i] = output[i]
    return arr`;

const JAVA_SOURCE = `public class CountingSort {
    public static void countingSort(int[] arr) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        int range = maxVal - minVal + 1;
        int[] count = new int[range];
        int[] output = new int[arr.length];

        for (int v : arr) count[v - minVal]++;
        for (int i = 1; i < range; i++) count[i] += count[i - 1];
        for (int i = arr.length - 1; i >= 0; i--) {
            int key = arr[i] - minVal;
            output[count[key] - 1] = arr[i];
            count[key]--;
        }
        System.arraycopy(output, 0, arr, 0, arr.length);
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 8, cpp: 4, javascript: 1, python: 1, java: 2 },
  rangeScan: { c: 13, cpp: 7, javascript: 3, python: 4, java: 5 },
  allocate: { c: 25, cpp: 11, javascript: 6, python: 6, java: 10 },
  countFreq: { c: 34, cpp: 14, javascript: 9, python: 10, java: 13 },
  prefixSum: { c: 38, cpp: 15, javascript: 10, python: 12, java: 14 },
  placeOutput: { c: 44, cpp: 18, javascript: 13, python: 15, java: 17 },
  copyBack: { c: 49, cpp: 21, javascript: 16, python: 18, java: 20 },
  complete: { c: 54, cpp: 22, javascript: 17, python: 19, java: 21 },
});

export const countingSortAdapter = {
  id: 'counting-sort',
  name: 'Counting Sort',
  category: 'Sorting',
  categoryTags: [SortingCategoryTag.NON_COMPARISON_BASED, SortingCategoryTag.STABLE],
  dataStructureType: 'array',
  description:
    'Linear-time O(n + k) non-comparison integer sort using frequency histograms, cumulative prefix sums, and reverse traversal for stability across offset-normalized integer ranges.',
  defaultInput: [4, 2, 2, 8, 3, 3, 1],
  supportsOrder: false,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: false,
    treeHeap: false,
    auxiliaryArrays: true,
    buckets: false,
    sortingNetwork: false,
    recursionTree: false,
    callStack: false,
    partitionInfo: false,
    comparisonLab: false,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -125,
    maxValue: 125,
    allowNegative: true,
    integersOnly: true,
    restrictionNote:
      'Integers only with total range (max - min + 1 <= 250) to keep auxiliary frequency tables readable.',
  },

  presets: [
    { label: 'Default Small Range', values: [4, 2, 2, 8, 3, 3, 1] },
    { label: 'Stability Trace', values: [4, 2, 4, 1, 2] },
    { label: 'With Negatives', values: [-3, 2, -3, 0, 4, -1, 2] },
    { label: 'Zero Range', values: [5, 5, 5, 5, 5] },
  ],

  validateInput(input) {
    const { array } = parseSortingPayload(input);
    const check = validateSortingInput(array, this.inputConstraints);
    if (!check.isValid) return check;
    const vals = check.sanitizedInput;
    if (vals.length > 1) {
      const minVal = Math.min(...vals);
      const maxVal = Math.max(...vals);
      const range = maxVal - minVal + 1;
      if (range > MAX_COUNTING_VISUAL_RANGE) {
        return {
          isValid: false,
          error: `Value range k = ${range} exceeds safe visualization bound (${MAX_COUNTING_VISUAL_RANGE}).`,
        };
      }
    }
    return { isValid: true, sanitizedInput: vals };
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input) {
    const { array } = parseSortingPayload(input);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const tags = buildDuplicateTags(arr);
    const frames = [];

    const comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let frequencyUpdates = 0;
    let prefixSumUpdates = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      auxiliary = null,
    }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            frequencyUpdates,
            prefixSumUpdates,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          auxiliary,
          array: { displayMode: 'cells' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Counting Sort (0 comparisons) for ${n} integer${n === 1 ? '' : 's'}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Counting Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    const range = maxVal - minVal + 1;
    reads += n;

    const count = new Array(range).fill(0);
    const output = new Array(n).fill(null);
    const outputTags = new Array(n).fill('');

    const buildAux = (phaseLabel, opts = {}) => ({
      title: `Counting Sort Buffers (min=${minVal}, max=${maxVal}, offset=${-minVal >= 0 ? `+${-minVal}` : -minVal}, k=${range})`,
      phaseLabel,
      buffers: [
        {
          id: 'count',
          label: `count[${range}] (${opts.isPrefix ? 'Cumulative' : 'Frequency'})`,
          role: opts.isPrefix ? 'cumulative' : 'frequency',
          pointers: opts.countPointer !== undefined ? { key: opts.countPointer } : {},
          readIndices: opts.countReads || [],
          writeIndices: opts.countWrites || [],
          items: count.map((v, idx) => ({
            index: idx,
            key: idx + minVal,
            value: v,
          })),
        },
        {
          id: 'output',
          label: `output[${n}]`,
          role: 'output',
          pointers: opts.outPointer !== undefined ? { dest: opts.outPointer } : {},
          readIndices: opts.outReads || [],
          writeIndices: opts.outWrites || [],
          items: output.map((v, idx) => ({
            index: idx,
            value: v,
            tag: outputTags[idx],
            status: v === null ? 'empty' : opts.outWrites?.includes(idx) ? 'write' : 'idle',
          })),
        },
      ],
    });

    pushFrame({
      opType: OperationType.ALLOCATE,
      activeIds: makeRange(0, n - 1),
      explanation: `Normalized range [${minVal}..${maxVal}] (k = ${range}) and allocated count[${range}] + output[${n}].`,
      codeLines: CODE_LINES.allocate,
      auxiliary: buildAux('Buffers Allocated'),
    });

    // Step 1: Frequency Count
    for (let i = 0; i < n; i++) {
      reads += 1;
      const shiftedKey = arr[i] - minVal;
      count[shiftedKey] += 1;
      frequencyUpdates += 1;
      pushFrame({
        opType: OperationType.COUNT,
        activeIds: [i],
        explanation: `Count arr[${i}] (${arr[i]}${tags[i]}) → count[${shiftedKey}] (value ${arr[i]}) incremented to ${count[shiftedKey]}.`,
        codeLines: CODE_LINES.countFreq,
        auxiliary: buildAux('Phase 1: Frequency Count', {
          countPointer: shiftedKey,
          countWrites: [shiftedKey],
        }),
      });
    }

    // Step 2: Cumulative Prefix Sums
    for (let cIdx = 1; cIdx < range; cIdx++) {
      count[cIdx] += count[cIdx - 1];
      prefixSumUpdates += 1;
      pushFrame({
        opType: OperationType.COUNT,
        explanation: `Prefix sum: count[${cIdx}] = count[${cIdx}] + count[${cIdx - 1}] = ${count[cIdx]} (ending slot for key ${cIdx + minVal}).`,
        codeLines: CODE_LINES.prefixSum,
        auxiliary: buildAux('Phase 2: Prefix Sums', {
          isPrefix: true,
          countPointer: cIdx,
          countReads: [cIdx - 1],
          countWrites: [cIdx],
        }),
      });
    }

    // Step 3: Reverse-scan stable placement into output[]
    for (let i = n - 1; i >= 0; i--) {
      reads += 1;
      const shiftedKey = arr[i] - minVal;
      const destIndex = count[shiftedKey] - 1;
      output[destIndex] = arr[i];
      outputTags[destIndex] = tags[i];
      count[shiftedKey] -= 1;

      pushFrame({
        opType: OperationType.DISTRIBUTE,
        activeIds: [i],
        explanation: `Reverse scan arr[${i}] (${arr[i]}${tags[i]}): place stably into output[${destIndex}] and decrement count[${shiftedKey}] → ${count[shiftedKey]}.`,
        codeLines: CODE_LINES.placeOutput,
        auxiliary: buildAux('Phase 3: Reverse-Scan Stable Placement', {
          isPrefix: true,
          countPointer: shiftedKey,
          countWrites: [shiftedKey],
          outPointer: destIndex,
          outWrites: [destIndex],
        }),
      });
    }

    // Step 4: Copy sorted output back into main array
    for (let i = 0; i < n; i++) {
      arr[i] = output[i];
      tags[i] = outputTags[i];
      writes += 1;
      pushFrame({
        opType: OperationType.COPY,
        modifiedIds: [i],
        finalizedIds: makeRange(0, i),
        explanation: `Copy output[${i}] (${arr[i]}${tags[i]}) back to arr[${i}].`,
        codeLines: CODE_LINES.copyBack,
        auxiliary: buildAux('Phase 4: Copy Output to Array', {
          outReads: [i],
        }),
      });
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Counting Sort Complete (0 comparisons, k=${range}): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      auxiliary: buildAux('Complete (0 active swaps)'),
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n + k)',
      average: 'O(n + k)',
      worst: 'O(n + k)',
      bestNote: 'Linear when value range k = max - min + 1 is O(n)',
    },
    space: {
      auxiliary: 'O(n + k)',
      worst: 'O(n + k)',
      auxiliaryNote: 'Frequency count[k] histogram + output[n] stable buffer',
    },
    explanation:
      'Counting Sort avoids pairwise element comparisons completely by indexing n items directly into k = (max - min + 1) frequency slots and computing cumulative prefix positions.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Counting Sort sorts finite integers in O(n + k) linear time by tallying frequency counts in an offset-normalized histogram count[val - min] and writing elements backward into their prefix-sum positions.',
    howItWorks: [
      'Scan minVal and maxVal so negative values map safely via key = val - minVal.',
      'Count element occurrences into count[k] without comparing array items against each other.',
      'Compute inclusive prefix sums so count[key] holds the 1-based ending slot of key.',
      'Traverse input right-to-left (i = n - 1 downto 0) so duplicate keys land in rightmost available positions first, preserving stability.',
    ],
    invariant:
      'Reverse Stability Invariant: Right-to-left traversal places later equal keys into higher indices before decrementing count[key], preserving initial relative order.',
    stability: {
      isStable: true,
      explanation:
        'Counting Sort is STABLE specifically because Phase 3 traverses the original input array from n - 1 down to 0.',
    },
    pseudocode: `COUNTING-SORT(A, n)
  min, max = extrema(A); k = max - min + 1
  for x in A: count[x - min]++
  for i = 1 to k - 1: count[i] += count[i - 1]
  for i = n - 1 downto 0:
    output[--count[A[i] - min]] = A[i]
  copy output -> A`,
    useCases: ['Small-range integers, Radix Sort subroutine passes, frequency histograms.'],
    advantages: ['Beats the Ω(n log n) comparison lower bound when k = O(n).', 'Strictly stable.'],
    limitations: ['Memory and runtime degrade to O(k) when max - min is large (sparse keys).'],
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
