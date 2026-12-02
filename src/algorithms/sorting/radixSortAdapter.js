/**
 * @file radixSortAdapter.js
 * LSD Radix Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Visualizes positional digit extraction, configurable radix base (2, 8, 10, 16),
 * stable counting sub-passes (`AuxiliaryArraysPanel`), and digit-bucket views (`BucketVisualizer`).
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/radix_sort.c?raw';

const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <algorithm>
#include <vector>

void countingPassByDigit(std::vector<int>& arr, long long exp, int base) {
    int n = static_cast<int>(arr.size());
    std::vector<int> count(base, 0);
    std::vector<int> output(n, 0);

    for (int i = 0; i < n; i++) count[(arr[i] / exp) % base]++;
    for (int d = 1; d < base; d++) count[d] += count[d - 1];
    for (int i = n - 1; i >= 0; i--) {
        int digit = static_cast<int>((arr[i] / exp) % base);
        output[count[digit] - 1] = arr[i];
        count[digit]--;
    }
    arr = std::move(output);
}

void radixSort(std::vector<int>& arr) {
    if (arr.size() <= 1) return;
    int maxVal = *std::max_element(arr.begin(), arr.end());
    const int base = 10;
    for (long long exp = 1; maxVal / exp > 0; exp *= base) {
        countingPassByDigit(arr, exp, base);
    }
}`;

const JS_SOURCE = `function radixSort(arr, base = 10) {
    if (arr.length <= 1) return arr;
    const maxVal = Math.max(...arr);
    for (let exp = 1; Math.floor(maxVal / exp) > 0; exp *= base) {
        const count = new Array(base).fill(0);
        const output = new Array(arr.length).fill(0);
        for (let i = 0; i < arr.length; i++) {
            count[Math.floor(arr[i] / exp) % base]++;
        }
        for (let d = 1; d < base; d++) count[d] += count[d - 1];
        for (let i = arr.length - 1; i >= 0; i--) {
            const digit = Math.floor(arr[i] / exp) % base;
            output[count[digit] - 1] = arr[i];
            count[digit]--;
        }
        for (let i = 0; i < arr.length; i++) arr[i] = output[i];
    }
    return arr;
}`;

const PYTHON_SOURCE = `def radix_sort(arr, base=10):
    if len(arr) <= 1:
        return arr
    max_val = max(arr)
    exp = 1
    while max_val // exp > 0:
        count = [0] * base
        output = [0] * len(arr)
        for num in arr:
            count[(num // exp) % base] += 1
        for d in range(1, base):
            count[d] += count[d - 1]
        for i in range(len(arr) - 1, -1, -1):
            digit = (arr[i] // exp) % base
            output[count[digit] - 1] = arr[i]
            count[digit] -= 1
        for i in range(len(arr)):
            arr[i] = output[i]
        exp *= base
    return arr`;

const JAVA_SOURCE = `public class RadixSort {
    public static void radixSort(int[] arr) {
        if (arr.length <= 1) return;
        int maxVal = arr[0];
        for (int v : arr) if (v > maxVal) maxVal = v;
        final int base = 10;
        for (long exp = 1; maxVal / exp > 0; exp *= base) {
            int[] count = new int[base];
            int[] output = new int[arr.length];
            for (int v : arr) count[(int)((v / exp) % base)]++;
            for (int d = 1; d < base; d++) count[d] += count[d - 1];
            for (int i = arr.length - 1; i >= 0; i--) {
                int digit = (int)((arr[i] / exp) % base);
                output[count[digit] - 1] = arr[i];
                count[digit]--;
            }
            System.arraycopy(output, 0, arr, 0, arr.length);
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 39, cpp: 19, javascript: 1, python: 1, java: 2 },
  passLoop: { c: 54, cpp: 23, javascript: 4, python: 6, java: 7 },
  countDigit: { c: 15, cpp: 9, javascript: 7, python: 9, java: 10 },
  prefixSum: { c: 20, cpp: 10, javascript: 10, python: 11, java: 11 },
  placeOutput: { c: 24, cpp: 11, javascript: 12, python: 14, java: 13 },
  copyBack: { c: 30, cpp: 15, javascript: 16, python: 18, java: 17 },
  complete: { c: 63, cpp: 25, javascript: 18, python: 20, java: 19 },
});

function formatDigitLabel(d, base) {
  return base === 16 ? d.toString(16).toUpperCase() : String(d);
}

export const radixSortAdapter = {
  id: 'radix-sort',
  name: 'Radix Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.NON_COMPARISON_BASED,
    SortingCategoryTag.DISTRIBUTION_BASED,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Least-Significant-Digit (LSD) Radix Sort processing integers digit-by-digit across configurable radix bases using stable counting sub-passes.',
  defaultInput: [170, 45, 75, 90, 802, 24, 2, 66],
  supportsOrder: false,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: false,
    treeHeap: false,
    auxiliaryArrays: true,
    buckets: true,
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
    minValue: 0,
    maxValue: 99999,
    allowNegative: false,
    integersOnly: true,
    supportsRadixBase: true,
    radixBases: [10, 2, 8, 16],
    restrictionNote:
      'Requires non-negative finite integers [0..99999]. Canonical C runs base 10; base 2, 8, 10, 16 are selectable.',
  },

  presets: [
    { label: 'Default LSD Base 10', values: [170, 45, 75, 90, 802, 24, 2, 66] },
    { label: 'C Reference Demo', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Duplicate Suffixes', values: [42, 12, 42, 2, 22, 12] },
    { label: 'Single Digit', values: [9, 1, 5, 3, 7, 2] },
  ],

  validateInput(input) {
    return validateConfiguredSortingInput(input, this.inputConstraints);
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, radixBase } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const tags = buildDuplicateTags(arr);
    const frames = [];

    const comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let digitPasses = 0;
    let bucketDistributions = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      auxiliary = null,
      buckets = null,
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
            digitPasses,
            bucketDistributions,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          radixBase,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          auxiliary,
          buckets,
          array: { displayMode: 'cells' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized LSD Radix Sort (base b = ${radixBase}) with ${n} non-negative integer${n === 1 ? '' : 's'}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Radix Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} sorted trivially.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const maxVal = Math.max(...arr);
    reads += n;
    let exp = 1;

    while (Math.floor(maxVal / exp) > 0) {
      digitPasses += 1;
      const count = new Array(radixBase).fill(0);
      const output = new Array(n).fill(null);
      const outputTags = new Array(n).fill('');
      const bucketItems = Array.from({ length: radixBase }, () => []);

      const makeAux = (phaseLabel, countOpts = {}, outOpts = {}) => ({
        title: `Digit Pass #${digitPasses} (exp=${exp}, base=${radixBase})`,
        phaseLabel,
        buffers: [
          {
            id: 'count',
            label: `Digit Count[${radixBase}]`,
            role: countOpts.isPrefix ? 'cumulative' : 'frequency',
            pointers: countOpts.ptr !== undefined ? { d: countOpts.ptr } : {},
            readIndices: countOpts.reads || [],
            writeIndices: countOpts.writes || [],
            items: count.map((v, d) => ({
              index: d,
              key: formatDigitLabel(d, radixBase),
              value: v,
            })),
          },
          {
            id: 'output',
            label: `Pass Output[${n}]`,
            role: 'output',
            pointers: outOpts.ptr !== undefined ? { dest: outOpts.ptr } : {},
            writeIndices: outOpts.writes || [],
            items: output.map((v, idx) => ({
              index: idx,
              value: v,
              tag: outputTags[idx],
              status: v === null ? 'empty' : outOpts.writes?.includes(idx) ? 'write' : 'idle',
            })),
          },
        ],
      });

      const makeBuckets = (phase, activeBucketId = null) => ({
        phase,
        phaseLabel: `Pass #${digitPasses} (exp=${exp}, base=${radixBase})`,
        activeBucketId,
        activePass: digitPasses,
        buckets: bucketItems.map((items, d) => ({
          id: `d-${d}`,
          label: `Digit ${formatDigitLabel(d, radixBase)}`,
          items: items.map((it) => ({ ...it })),
        })),
      });

      pushFrame({
        opType: OperationType.STAGE_TRANSITION,
        activeIds: makeRange(0, n - 1),
        explanation: `Digit Pass #${digitPasses}: Grouping by digit (val / ${exp}) % ${radixBase}.`,
        codeLines: CODE_LINES.passLoop,
        auxiliary: makeAux(`Digit exp=${exp} Start`),
        buckets: makeBuckets('distribute'),
      });

      // Tally digit occurrences & populate visual digit bins
      for (let i = 0; i < n; i++) {
        reads += 1;
        const digit = Math.floor(arr[i] / exp) % radixBase;
        count[digit] += 1;
        bucketDistributions += 1;
        bucketItems[digit].push({
          id: `p${digitPasses}-i${i}`,
          value: arr[i],
          tag: tags[i],
          status: 'active',
        });

        pushFrame({
          opType: OperationType.DISTRIBUTE,
          activeIds: [i],
          explanation: `Element ${arr[i]}${tags[i]} has digit ${formatDigitLabel(digit, radixBase)} at exp=${exp} → Digit Bin ${formatDigitLabel(digit, radixBase)}.`,
          codeLines: CODE_LINES.countDigit,
          auxiliary: makeAux('Counting Digits', { ptr: digit, writes: [digit] }),
          buckets: makeBuckets('distribute', `d-${digit}`),
        });
      }

      // Prefix sums across base-r digit counts
      for (let d = 1; d < radixBase; d++) {
        count[d] += count[d - 1];
      }
      pushFrame({
        opType: OperationType.COUNT,
        explanation: `Computed cumulative digit offsets for exp=${exp}.`,
        codeLines: CODE_LINES.prefixSum,
        auxiliary: makeAux('Prefix Offsets Ready', { isPrefix: true }),
        buckets: makeBuckets('collect'),
      });

      // Reverse scan into output[] preserving lower-digit order
      for (let i = n - 1; i >= 0; i--) {
        reads += 1;
        const digit = Math.floor(arr[i] / exp) % radixBase;
        const dest = count[digit] - 1;
        output[dest] = arr[i];
        outputTags[dest] = tags[i];
        count[digit] -= 1;
      }

      // Copy output back into arr
      for (let i = 0; i < n; i++) {
        arr[i] = output[i];
        tags[i] = outputTags[i];
        writes += 1;
      }

      pushFrame({
        opType: OperationType.COLLECT,
        modifiedIds: makeRange(0, n - 1),
        explanation: `Collected pass #${digitPasses} (exp=${exp}) stably: [${arr.join(', ')}].`,
        codeLines: CODE_LINES.copyBack,
        auxiliary: makeAux(`Pass #${digitPasses} Collected`, { isPrefix: true }, { writes: makeRange(0, n - 1) }),
        buckets: makeBuckets('collect'),
      });

      if (exp > Math.floor(maxVal / radixBase)) {
        break;
      }
      exp *= radixBase;
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `LSD Radix Sort Complete (${digitPasses} passes, base=${radixBase}): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(d(n + b))',
      average: 'O(d(n + b))',
      worst: 'O(d(n + b))',
      bestNote: 'd = floor(log_b(maxVal)) + 1 digit passes; b = radix base',
    },
    space: {
      auxiliary: 'O(n + b)',
      worst: 'O(n + b)',
      auxiliaryNote: 'Temporary output[n] array + digit count[b] array',
    },
    explanation:
      'LSD Radix Sort executes d counting passes (one per base-b digit from least significant to most significant), yielding deterministic O(d(n + b)) runtime and O(n + b) space without pairwise key comparisons.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Radix Sort orders integers positionally from least significant digit (LSD) to most significant digit by applying a stable base-b counting sort on each digit place.',
    howItWorks: [
      'Determine maxVal and iterate exponent exp = 1, b, b^2, ... while maxVal / exp > 0 (overflow-guarded).',
      'Group items stably by digit (val / exp) % b using count[b] and cumulative offsets.',
      'Reverse placement guarantees tie-breaking respects sorting established in earlier lower-digit passes.',
    ],
    invariant:
      'LSD Prefix Invariant: After d passes, elements are stably ordered lexicographically by their d least significant base-b digits.',
    stability: {
      isStable: true,
      explanation:
        'LSD Radix Sort MUST use a stable counting/bucket subroutine at each pass; doing so makes Radix Sort itself strictly stable.',
    },
    pseudocode: `RADIX-SORT(A, n, b)
  max = max(A); exp = 1
  while floor(max / exp) > 0:
    STABLE-COUNT-PASS(A, n, exp, b)
    exp *= b`,
    useCases: ['Fixed-width integer keys, 32/64-bit timestamps, multi-key sorting.'],
    advantages: ['Linear O(n) scaling when key digit count d is bounded constant.', 'Strictly stable.'],
    limitations: ['Canonical integer LSD form rejects negatives unless signed bit/offset transformation is applied.'],
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
