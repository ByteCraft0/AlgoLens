/**
 * @file mergeTwoSortedArraysAdapter.js
 * Merge Two Sorted Arrays (Parallel Pointers) adapter for AlgoLens Phase 02.2.
 */

import { OperationType, TwoPointerCategoryTag } from '../../engine/types.js';
import {
  TwoPointerResultType,
  buildTwoPointerResult,
  validateDualTwoPointerInput,
} from '../../engine/twoPointerContract.js';
import {
  createTwoPointerFrame,
  generateTwoPointerDataset,
  makeCodeLines,
} from './twoPointerAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/merge_two_sorted_arrays.c?raw';

const CPP_SOURCE = `#include <cstddef>
#include <vector>

std::vector<int> mergeTwoSortedArrays(const std::vector<int>& a, const std::vector<int>& b) {
    std::vector<int> out;
    out.reserve(a.size() + b.size());
    std::size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        if (a[i] <= b[j]) {
            out.push_back(a[i++]);
        } else {
            out.push_back(b[j++]);
        }
    }
    while (i < a.size()) out.push_back(a[i++]);
    while (j < b.size()) out.push_back(b[j++]);
    return out;
}`;

const JS_SOURCE = `function mergeTwoSortedArrays(a, b) {
    const out = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] <= b[j]) {
            out.push(a[i++]);
        } else {
            out.push(b[j++]);
        }
    }
    while (i < a.length) out.push(a[i++]);
    while (j < b.length) out.push(b[j++]);
    return out;
}`;

const PYTHON_SOURCE = `def merge_two_sorted_arrays(a, b):
    out = []
    i, j = 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    while i < len(a):
        out.append(a[i])
        i += 1
    while j < len(b):
        out.append(b[j])
        j += 1
    return out`;

const JAVA_SOURCE = `public class MergeTwoSortedArrays {
    public static int[] mergeTwoSortedArrays(int[] a, int[] b) {
        int nA = a == null ? 0 : a.length;
        int nB = b == null ? 0 : b.length;
        int[] out = new int[nA + nB];
        int i = 0, j = 0, k = 0;
        while (i < nA && j < nB) {
            if (a[i] <= b[j]) {
                out[k++] = a[i++];
            } else {
                out[k++] = b[j++];
            }
        }
        while (i < nA) out[k++] = a[i++];
        while (j < nB) out[k++] = b[j++];
        return out;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(15, 7, 3, 3, 6),
  compare: makeCodeLines(20, 9, 6, 5, 8),
  drainA: makeCodeLines(27, 15, 12, 11, 14),
  drainB: makeCodeLines(30, 16, 13, 14, 15),
  complete: makeCodeLines(32, 17, 14, 17, 16),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 25,
  requiresSorted: true,
  supportsDualArrays: true,
  restrictionNote: 'Both Array A and Array B must be sorted ascending (up to 25 elements each).',
};

export const mergeTwoSortedArraysAdapter = {
  id: 'merge-two-sorted-arrays',
  name: 'Merge Two Sorted Arrays',
  category: 'two-pointers',
  primaryCategory: 'Parallel Pointers',
  categoryTags: [TwoPointerCategoryTag.PARALLEL_POINTERS],
  dataStructureType: 'dual-array',
  resultType: TwoPointerResultType.MERGED_OUTPUT,
  canonicalCPath: 'implementations/c/merge_two_sorted_arrays.c',
  canonicalCNames: ['mergeTwoSortedArrays'],
  description:
    'Combines two ascending sorted arrays into a single sorted output sequence by advancing parallel cursors i and j in linear O(n + m) time.',
  defaultInput: { arrayA: [1, 4, 7, 10], arrayB: [2, 4, 8, 12, 15] },
  presets: [
    { label: 'Interleaved Equal Values', input: { arrayA: [1, 4, 7, 10], arrayB: [2, 4, 8, 12, 15] } },
    { label: 'One Empty Array', input: { arrayA: [], arrayB: [3, 6, 9, 12] } },
    { label: 'Disjoint Ranges', input: { arrayA: [-10, -5, 0], arrayB: [5, 10, 15, 20] } },
    {
      label: 'Deterministic Seed 12',
      input: {
        arrayA: generateTwoPointerDataset('sorted', 7, 12),
        arrayB: generateTwoPointerDataset('sorted', 7, 29),
      },
    },
  ],
  capabilities: {
    arrayView: false,
    cellViewToggle: false,
    dualArrayView: true,
    twoPointerResult: true,
    isTwoPointer: true,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateDualTwoPointerInput({
      arrayA: input?.arrayA,
      arrayB: input?.arrayB,
      constraints: INPUT_CONSTRAINTS,
    });
  },

  generateInitialState(input) {
    const a = Array.isArray(input?.arrayA) ? input.arrayA : [];
    const b = Array.isArray(input?.arrayB) ? input.arrayB : [];
    return [...a, ...b];
  },

  generateFrames(input) {
    const a = Array.isArray(input?.arrayA) ? [...input.arrayA] : [];
    const b = Array.isArray(input?.arrayB) ? [...input.arrayB] : [];
    const nA = a.length;
    const nB = b.length;
    const output = [];

    let comparisons = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;

    const buildStats = () => ({
      comparisons,
      swaps: 0,
      reads,
      writes,
      custom: {
        pointerAdvances,
        logicalLength: output.length,
      },
    });

    const makeDualMeta = (i, j, extra = {}) => ({
      visualizerKind: 'dual-array',
      mode: 'merge',
      arrayA: [...a],
      arrayB: [...b],
      pointerA: i,
      pointerB: j,
      exhaustedA: i >= nA,
      exhaustedB: j >= nB,
      outputArray: [...output],
      ...extra,
    });

    if (nA === 0 && nB === 0) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: [],
          pointers: [],
          explanation: 'Both Array A and Array B are empty; merged output is [].',
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(),
          twoPointerMeta: makeDualMeta(0, 0),
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.MERGED_OUTPUT,
            outputArray: [],
            count: 0,
            summary: 'Merged empty arrays -> [].',
          }),
        }),
      ];
    }

    const frames = [];
    let i = 0;
    let j = 0;

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: [],
        pointers: [],
        explanation: `Initialize parallel pointers i = 0 (Array A, len=${nA}) and j = 0 (Array B, len=${nB}).`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        twoPointerMeta: makeDualMeta(i, j),
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.MERGED_OUTPUT,
          outputArray: [],
        }),
      })
    );

    while (i < nA && j < nB) {
      reads += 2;
      comparisons += 1;
      const takeA = a[i] <= b[j];
      const val = takeA ? a[i] : b[j];
      const srcIdxA = i;
      const srcIdxB = j;

      output.push(val);
      writes += 1;
      if (takeA) {
        i += 1;
      } else {
        j += 1;
      }
      pointerAdvances += 1;

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.MERGE,
          state: [...output],
          pointers: [],
          explanation: takeA
            ? `A[${srcIdxA}] (${a[srcIdxA]}) <= B[${srcIdxB}] (${b[srcIdxB]}): emit ${val} from Array A and advance i -> ${i}.`
            : `B[${srcIdxB}] (${b[srcIdxB]}) < A[${srcIdxA}] (${a[srcIdxA]}): emit ${val} from Array B and advance j -> ${j}.`,
          codeLine: CODE_LINES.compare.c,
          codeLines: CODE_LINES.compare,
          stats: buildStats(),
          twoPointerMeta: makeDualMeta(i, j, {
            comparedA: srcIdxA,
            comparedB: srcIdxB,
            chosenSource: takeA ? 'A' : 'B',
            lastWrittenValue: val,
          }),
        })
      );
    }

    while (i < nA) {
      reads += 1;
      const srcIdxA = i;
      output.push(a[i]);
      writes += 1;
      i += 1;
      pointerAdvances += 1;
      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COPY,
          state: [...output],
          pointers: [],
          explanation: `Array B exhausted; drain remaining A[${srcIdxA}] (${a[srcIdxA]}) into output.`,
          codeLine: CODE_LINES.drainA.c,
          codeLines: CODE_LINES.drainA,
          stats: buildStats(),
          twoPointerMeta: makeDualMeta(i, j, {
            chosenSource: 'A',
            lastWrittenValue: a[srcIdxA],
          }),
        })
      );
    }

    while (j < nB) {
      reads += 1;
      const srcIdxB = j;
      output.push(b[j]);
      writes += 1;
      j += 1;
      pointerAdvances += 1;
      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COPY,
          state: [...output],
          pointers: [],
          explanation: `Array A exhausted; drain remaining B[${srcIdxB}] (${b[srcIdxB]}) into output.`,
          codeLine: CODE_LINES.drainB.c,
          codeLines: CODE_LINES.drainB,
          stats: buildStats(),
          twoPointerMeta: makeDualMeta(i, j, {
            chosenSource: 'B',
            lastWrittenValue: b[srcIdxB],
          }),
        })
      );
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: [...output],
        finalizedIds: Array.from({ length: output.length }, (_, idx) => idx),
        pointers: [],
        explanation: `Merge complete! Produced ${output.length} sorted elements: [${output.join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(),
        twoPointerMeta: makeDualMeta(i, j),
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.MERGED_OUTPUT,
          outputArray: [...output],
          count: output.length,
          summary: `Merged ${nA} + ${nB} elements into [${output.join(', ')}].`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n + m)',
      average: 'O(n + m)',
      worst: 'O(n + m)',
      bestNote: 'Drains one array completely when ranges are disjoint',
      averageNote: 'Single pass advancing i or j each comparison',
      worstNote: 'At most n + m - 1 element comparisons',
    },
    space: {
      auxiliary: 'O(n + m)',
      auxiliaryNote: 'Output array of length n + m',
    },
    explanation: 'Both sequences are already sorted, so only their smallest remaining heads a[i] and b[j] need comparison.',
  },

  educationalDetails: {
    definition: 'Merges two sorted arrays A[0..n-1] and B[0..m-1] into one non-decreasing output array.',
    coreIntuition: 'At any step, the global next smallest remaining value must be min(A[i], B[j]). Choosing A[i] on equality ensures stability.',
    inputRequirements: 'Both Array A and Array B must be sorted in ascending non-decreasing order.',
    howItWorks: [
      'Initialize parallel read cursors i = 0 and j = 0.',
      'Compare A[i] and B[j]; emit A[i++] if A[i] <= B[j], otherwise emit B[j++].',
      'Once either input finishes, copy any unconsumed tail elements from the remaining array.',
    ],
    properties: [
      { name: 'Stable Tie-Breaking', description: 'Using A[i] <= B[j] places elements from Array A ahead of equal elements in Array B.' },
      { name: 'Linear Two-Stream Merge', description: 'Building block of Merge Sort and external K-way disk merges.' },
    ],
    invariant: 'Output buffer always contains the smallest (i + j) elements from A and B combined in non-decreasing sorted order.',
    pseudocode: `function merge(A, n, B, m):
  i = 0, j = 0, out = []
  while i < n and j < m:
    if A[i] <= B[j]: out.append(A[i++])
    else: out.append(B[j++])
  drain remaining A[i..] and B[j..]
  return out`,
    advantages: ['Exact O(n + m) time instead of O((n+m) log(n+m)) concatenation sorting.'],
    limitations: ['Requires separate O(n + m) output buffer unless A has pre-allocated tail slack.'],
    commonMistakes: ['Forgetting to drain trailing elements after one pointer finishes.', 'Using < instead of <= breaks stability across arrays.'],
    useCases: ['Merge Sort combine step', 'Merging sorted query streams / logs'],
    relatedAlgorithms: ['Intersection of Sorted Arrays', 'Merge Sort'],
    comparisonWithOthers: 'Shares dual-cursor structure with Intersection of Sorted Arrays.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
