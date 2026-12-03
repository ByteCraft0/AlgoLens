/**
 * @file intersectionSortedArraysAdapter.js
 * Intersection of Sorted Arrays (Parallel Pointers, Multiset Semantics) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/intersection_sorted_arrays.c?raw';

const CPP_SOURCE = `#include <cstddef>
#include <vector>

std::vector<int> intersectionSortedArrays(const std::vector<int>& a, const std::vector<int>& b) {
    std::vector<int> out;
    std::size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        if (a[i] < b[j]) {
            i++;
        } else if (a[i] > b[j]) {
            j++;
        } else {
            out.push_back(a[i]);
            i++;
            j++;
        }
    }
    return out;
}`;

const JS_SOURCE = `function intersectionSortedArrays(a, b) {
    const out = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] < b[j]) {
            i++;
        } else if (a[i] > b[j]) {
            j++;
        } else {
            out.push(a[i]);
            i++;
            j++;
        }
    }
    return out;
}`;

const PYTHON_SOURCE = `def intersection_sorted_arrays(a, b):
    out = []
    i, j = 0, 0
    while i < len(a) and j < len(b):
        if a[i] < b[j]:
            i += 1
        elif a[i] > b[j]:
            j += 1
        else:
            out.append(a[i])
            i += 1
            j += 1
    return out`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class IntersectionSortedArrays {
    public static int[] intersectionSortedArrays(int[] a, int[] b) {
        if (a == null || b == null) return new int[0];
        List<Integer> list = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            if (a[i] < b[j]) {
                i++;
            } else if (a[i] > b[j]) {
                j++;
            } else {
                list.add(a[i]);
                i++;
                j++;
            }
        }
        return list.stream().mapToInt(Integer::intValue).toArray();
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(15, 6, 3, 3, 8),
  advanceA: makeCodeLines(20, 9, 6, 5, 10),
  advanceB: makeCodeLines(22, 11, 8, 7, 12),
  match: makeCodeLines(24, 13, 11, 10, 15),
  complete: makeCodeLines(29, 18, 15, 13, 19),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 25,
  requiresSorted: true,
  supportsDualArrays: true,
  restrictionNote:
    'Requires two sorted arrays (up to 25 elements each). Uses multiset intersection (each paired occurrence emitted once).',
};

export const intersectionSortedArraysAdapter = {
  id: 'intersection-sorted-arrays',
  name: 'Intersection of Sorted Arrays',
  category: 'two-pointers',
  primaryCategory: 'Parallel Pointers',
  categoryTags: [TwoPointerCategoryTag.PARALLEL_POINTERS],
  dataStructureType: 'dual-array',
  resultType: TwoPointerResultType.INTERSECTION_OUTPUT,
  canonicalCPath: 'implementations/c/intersection_sorted_arrays.c',
  canonicalCNames: ['intersectionSortedArrays'],
  description:
    'Computes the sorted multiset intersection of two ascending arrays by synchronizing parallel cursors i and j in O(n + m) time and O(1) working overhead.',
  defaultInput: { arrayA: [1, 2, 2, 4, 6, 9], arrayB: [2, 2, 3, 4, 8, 9] },
  presets: [
    { label: 'Multiset Repeated Matches', input: { arrayA: [1, 2, 2, 4, 6, 9], arrayB: [2, 2, 3, 4, 8, 9] } },
    { label: 'Disjoint Arrays (Empty Intersection)', input: { arrayA: [1, 3, 5, 7], arrayB: [2, 4, 6, 8] } },
    { label: 'All Equal Duplicates', input: { arrayA: [4, 4, 4], arrayB: [4, 4] } },
    {
      label: 'Deterministic Seed 12',
      input: {
        arrayA: generateTwoPointerDataset('duplicatesSorted', 8, 12),
        arrayB: generateTwoPointerDataset('duplicatesSorted', 8, 18),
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
        matchesFound: output.length,
        matchesRecorded: output.length,
      },
    });

    const makeDualMeta = (i, j, extra = {}) => ({
      visualizerKind: 'dual-array',
      mode: 'intersection',
      arrayA: [...a],
      arrayB: [...b],
      pointerA: i,
      pointerB: j,
      exhaustedA: i >= nA,
      exhaustedB: j >= nB,
      outputArray: [...output],
      ...extra,
    });

    if (nA === 0 || nB === 0) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: [],
          pointers: [],
          explanation: 'Since one or both sorted inputs are empty, multiset intersection is [].',
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(),
          twoPointerMeta: makeDualMeta(0, 0),
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.INTERSECTION_OUTPUT,
            outputArray: [],
            count: 0,
            summary: 'Empty intersection [].',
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
        explanation: `Initialize i = 0 (Array A) and j = 0 (Array B) for multiset sorted intersection.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        twoPointerMeta: makeDualMeta(i, j),
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.INTERSECTION_OUTPUT,
          outputArray: [],
        }),
      })
    );

    while (i < nA && j < nB) {
      reads += 2;
      comparisons += 1;
      const valA = a[i];
      const valB = b[j];
      const srcIdxA = i;
      const srcIdxB = j;

      if (valA < valB) {
        i += 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: [...output],
            pointers: [],
            explanation: `A[${srcIdxA}] (${valA}) < B[${srcIdxB}] (${valB}): ${valA} cannot appear in B[j..], advance i -> ${i}.`,
            codeLine: CODE_LINES.advanceA.c,
            codeLines: CODE_LINES.advanceA,
            stats: buildStats(),
            twoPointerMeta: makeDualMeta(i, j, {
              comparedA: srcIdxA,
              comparedB: srcIdxB,
            }),
          })
        );
      } else if (valA > valB) {
        comparisons += 1;
        j += 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: [...output],
            pointers: [],
            explanation: `A[${srcIdxA}] (${valA}) > B[${srcIdxB}] (${valB}): ${valB} cannot appear in A[i..], advance j -> ${j}.`,
            codeLine: CODE_LINES.advanceB.c,
            codeLines: CODE_LINES.advanceB,
            stats: buildStats(),
            twoPointerMeta: makeDualMeta(i, j, {
              comparedA: srcIdxA,
              comparedB: srcIdxB,
            }),
          })
        );
      } else {
        comparisons += 1;
        output.push(valA);
        writes += 1;
        i += 1;
        j += 1;
        pointerAdvances += 2;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.MATCH_RECORD,
            state: [...output],
            pointers: [],
            explanation: `Match A[${srcIdxA}] == B[${srcIdxB}] == ${valA}: append ${valA} to intersection and advance both i -> ${i}, j -> ${j}.`,
            codeLine: CODE_LINES.match.c,
            codeLines: CODE_LINES.match,
            stats: buildStats(),
            twoPointerMeta: makeDualMeta(i, j, {
              comparedA: srcIdxA,
              comparedB: srcIdxB,
              matchedPair: [srcIdxA, srcIdxB],
              lastWrittenValue: valA,
            }),
          })
        );
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: [...output],
        finalizedIds: Array.from({ length: output.length }, (_, idx) => idx),
        pointers: [],
        explanation: `Intersection complete! Found ${output.length} shared occurrence(s): [${output.join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(),
        twoPointerMeta: makeDualMeta(i, j),
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.INTERSECTION_OUTPUT,
          outputArray: [...output],
          count: output.length,
          summary: `Multiset intersection (${output.length}): [${output.join(', ')}].`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(min(n, m))',
      average: 'O(n + m)',
      worst: 'O(n + m)',
      bestNote: 'One input finishes early leaving no more common values possible',
      averageNote: 'Advances i or j (or both) every iteration',
      worstNote: 'At most n + m loop steps',
    },
    space: {
      auxiliary: 'O(min(n, m))',
      auxiliaryNote: 'Output storage only; zero extra frequency map allocation',
    },
    explanation: 'Exploits ascending monotonicity to skip unmatched smaller heads without allocating a hash table.',
  },

  educationalDetails: {
    definition: 'Finds the sorted multiset intersection of two ascending arrays: each common occurrence is emitted min(countA, countB) times.',
    coreIntuition: 'If A[i] < B[j], A[i] is smaller than every unvisited value in B and can be skipped permanently.',
    inputRequirements: 'Two non-decreasing sorted arrays.',
    howItWorks: [
      'Initialize parallel cursors i = 0 and j = 0.',
      'If A[i] < B[j], advance i; if A[i] > B[j], advance j.',
      'When A[i] == B[j], record A[i] and advance both i and j.',
    ],
    properties: [
      { name: 'Multiset Semantics', description: 'Matches C++ std::set_intersection: duplicates common to both arrays appear repeatedly up to min multiplicity.' },
      { name: 'Stops on First Exhaustion', description: 'As soon as either pointer reaches the end, no further intersections exist.' },
    ],
    invariant: 'All common pairs strictly preceding A[i] and B[j] have already been recorded in sorted order.',
    pseudocode: `function intersect(A, B):
  i = 0, j = 0, out = []
  while i < len(A) and j < len(B):
    if A[i] < B[j]: i += 1
    else if A[i] > B[j]: j += 1
    else: out.append(A[i]); i += 1; j += 1
  return out`,
    advantages: ['O(1) extra working memory vs O(min(n,m)) hash table for unsorted inputs.'],
    limitations: ['Assumes sorted inputs (if one array is huge and one tiny, binary/galloping search per element is asymptotically faster).'],
    commonMistakes: ['Attempting to drain remaining tail elements like Merge Sort (breaks intersection!).'],
    useCases: ['Inverted index posting-list AND queries in search engines'],
    relatedAlgorithms: ['Merge Two Sorted Arrays', 'Galloping Search'],
    comparisonWithOthers: 'Faster in space than hash-based intersection whenever sequences arrive pre-sorted.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
