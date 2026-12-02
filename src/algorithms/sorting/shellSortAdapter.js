/**
 * @file shellSortAdapter.js
 * Shell Sort Algorithm Adapter for AlgoLens (Phase 01.COMPLETE).
 * Grounded on canonical C implementation (`implementations/c/shell_sort.c`, Shell n/2 sequence)
 * with optional educational Knuth and Ciura gap schedules.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  buildGapSchedule,
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/shell_sort.c?raw';

const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <vector>

void shellSort(std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    for (int gap = n / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < n; i++) {
            int key = arr[i];
            int j = i;
            while (j >= gap && arr[j - gap] > key) {
                arr[j] = arr[j - gap];
                j -= gap;
            }
            arr[j] = key;
        }
    }
}`;

const JS_SOURCE = `function shellSort(arr) {
    const n = arr.length;
    for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
        for (let i = gap; i < n; i++) {
            const key = arr[i];
            let j = i;
            while (j >= gap && arr[j - gap] > key) {
                arr[j] = arr[j - gap];
                j -= gap;
            }
            arr[j] = key;
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def shell_sort(arr):
    n = len(arr)
    gap = n // 2
    while gap > 0:
        for i in range(gap, n):
            key = arr[i]
            j = i
            while j >= gap and arr[j - gap] > key:
                arr[j] = arr[j - gap]
                j -= gap
            arr[j] = key
        gap //= 2
    return arr`;

const JAVA_SOURCE = `public class ShellSort {
    public static void shellSort(int[] arr) {
        int n = arr.length;
        for (int gap = n / 2; gap > 0; gap /= 2) {
            for (int i = gap; i < n; i++) {
                int key = arr[i];
                int j = i;
                while (j >= gap && arr[j - gap] > key) {
                    arr[j] = arr[j - gap];
                    j -= gap;
                }
                arr[j] = key;
            }
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 5, cpp: 3, javascript: 1, python: 1, java: 2 },
  gapChange: { c: 6, cpp: 5, javascript: 3, python: 4, java: 4 },
  extractKey: { c: 8, cpp: 7, javascript: 5, python: 6, java: 6 },
  compare: { c: 10, cpp: 9, javascript: 7, python: 8, java: 8 },
  shift: { c: 11, cpp: 10, javascript: 8, python: 9, java: 9 },
  insert: { c: 14, cpp: 13, javascript: 11, python: 11, java: 12 },
  complete: { c: 16, cpp: 15, javascript: 14, python: 13, java: 14 },
});

function buildGapGroupsForIndex(n, gap, targetIdx) {
  if (gap <= 1) {
    return [{ groupId: 0, indices: makeRange(0, n - 1), label: 'h=1' }];
  }
  const residue = targetIdx % gap;
  const groupIndices = [];
  for (let idx = residue; idx < n; idx += gap) {
    groupIndices.push(idx);
  }
  return [{ groupId: residue, indices: groupIndices, label: `mod ${gap} == ${residue}` }];
}

export const shellSortAdapter = {
  id: 'shell-sort',
  name: 'Shell Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.COMPARISON_BASED,
    SortingCategoryTag.ADAPTIVE,
    SortingCategoryTag.IN_PLACE,
  ],
  dataStructureType: 'array',
  description:
    'In-place gapped Insertion Sort that pre-sorts h-interleaved subsequences using decreasing gaps until finishing with a fast gap = 1 pass.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: false,
    auxiliaryArrays: false,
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
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    supportsGapSequence: true,
    gapSequences: ['shell', 'knuth', 'ciura'],
    restrictionNote:
      'Canonical C source uses Shell n/2 gaps; Knuth and Ciura gap schedules are available as educational options.',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Reverse', values: [95, 80, 65, 50, 35, 20, 10] },
    { label: 'Presorted', values: [10, 20, 35, 50, 65, 80, 95] },
    { label: 'Duplicates', values: [4, 2, 4, 1, 2, 4, 1] },
    { label: 'With Negatives', values: [35, -20, 75, -50, 0, 42, -15] },
  ],

  validateInput(input) {
    return validateConfiguredSortingInput(input, this.inputConstraints);
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const parsed = parseSortingPayload(input, options);
    const arr = parsed.array ? [...parsed.array] : [];
    const n = arr.length;
    const isDesc = parsed.order === 'desc';
    const gapSchedule = buildGapSchedule(n, parsed.gapSequence);
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let shifts = 0;
    let keyInsertions = 0;
    let gapPasses = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      comparisonIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      insertion = null,
      gap = null,
      gapGroups = [],
      pointers = [],
    }) => {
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
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            gapPasses,
            shifts,
            keyInsertions,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order: parsed.order,
          gapSequence: parsed.gapSequence,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          insertion,
          array: {
            displayMode: 'bars',
            gap,
            gapGroups,
            pointers,
          },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Shell Sort (${parsed.gapSequence} schedule, ${parsed.order} order) with n = ${n} element${n === 1 ? '' : 's'}.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Shell Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} is already sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    for (const gap of gapSchedule) {
      gapPasses += 1;
      pushFrame({
        opType: OperationType.GAP_CHANGE,
        activeIds: makeRange(0, n - 1),
        explanation: `Gap Stage #${gapPasses}: Active stride gap = ${gap} (${parsed.gapSequence} schedule).`,
        codeLines: CODE_LINES.gapChange,
        gap,
      });

      for (let i = gap; i < n; i++) {
        reads += 1;
        const key = arr[i];
        const keyTag = tags[i];
        let j = i;
        const groups = buildGapGroupsForIndex(n, gap, i);

        pushFrame({
          opType: OperationType.READ,
          activeIds: [i],
          explanation: `Extract key = arr[${i}] (${key}${keyTag}) in h=${gap} subsequence; hole opened at [${j}].`,
          codeLines: CODE_LINES.extractKey,
          gap,
          gapGroups: groups,
          pointers: [
            { name: 'i', index: i },
            { name: 'j', index: j },
          ],
          insertion: {
            keyValue: key,
            keyTag,
            keyOriginIndex: i,
            compareIndex: j >= gap ? j - gap : null,
            insertionIndex: j,
            holeIndex: j,
            sortedPrefixEnd: gap === 1 ? i - 1 : -1,
            phase: 'extract',
          },
        });

        while (j >= gap) {
          comparisons += 1;
          reads += 1;
          const leftVal = arr[j - gap];
          const shouldShift = isDesc ? leftVal < key : leftVal > key;

          pushFrame({
            opType: OperationType.COMPARE,
            activeIds: [j],
            comparisonIds: [j - gap],
            explanation: `Gapped compare: arr[${j - gap}] (${leftVal}) ${isDesc ? '<' : '>'} key (${key}) is ${shouldShift ? 'TRUE' : 'FALSE'}.`,
            codeLines: CODE_LINES.compare,
            gap,
            gapGroups: groups,
            pointers: [
              { name: 'j-h', index: j - gap },
              { name: 'j', index: j },
            ],
            insertion: {
              keyValue: key,
              keyTag,
              keyOriginIndex: i,
              compareIndex: j - gap,
              insertionIndex: j,
              holeIndex: j,
              sortedPrefixEnd: gap === 1 ? i - 1 : -1,
              phase: 'compare',
            },
          });

          if (!shouldShift) {
            break;
          }

          arr[j] = arr[j - gap];
          tags[j] = tags[j - gap];
          writes += 1;
          shifts += 1;
          const prevJ = j;
          j -= gap;

          pushFrame({
            opType: OperationType.SHIFT,
            modifiedIds: [prevJ],
            activeIds: [j],
            explanation: `Shift arr[${j}] (${arr[prevJ]}) rightward by gap ${gap} into [${prevJ}]; hole moves to [${j}].`,
            codeLines: CODE_LINES.shift,
            gap,
            gapGroups: groups,
            pointers: [{ name: 'j', index: j }],
            insertion: {
              keyValue: key,
              keyTag,
              keyOriginIndex: i,
              compareIndex: null,
              insertionIndex: j,
              holeIndex: j,
              shiftedFromIndex: j,
              shiftedToIndex: prevJ,
              sortedPrefixEnd: gap === 1 ? i - 1 : -1,
              phase: 'shift',
            },
          });
        }

        arr[j] = key;
        tags[j] = keyTag;
        writes += 1;
        keyInsertions += 1;

        pushFrame({
          opType: OperationType.INSERT,
          modifiedIds: [j],
          explanation: `Place key (${key}${keyTag}) at arr[${j}].`,
          codeLines: CODE_LINES.insert,
          gap,
          gapGroups: groups,
          pointers: [{ name: 'j', index: j }],
          insertion: {
            keyValue: key,
            keyTag,
            keyOriginIndex: i,
            insertedIndex: j,
            holeIndex: null,
            sortedPrefixEnd: gap === 1 ? i : -1,
            phase: 'insert',
          },
        });
      }
    }

    const allFinalized = makeRange(0, n - 1);
    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: allFinalized,
      explanation: `Shell Sort Complete: Sorted [${arr.join(', ')}]. Comparisons: ${comparisons}, Shifts: ${shifts}, Writes: ${writes}, Gap Passes: ${gapPasses}.`,
      codeLines: CODE_LINES.complete,
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n log n)',
      bestNote: 'Already sorted arrays require only O(n) comparisons per gap stage',
      average: 'Sequence-dependent',
      averageNote: 'O(n^(3/2)) for Knuth gaps; sub-quadratic empiric behavior for Ciura gaps; depends strictly on gap sequence',
      worst: 'O(n^2) (Shell) / O(n^(3/2)) (Knuth)',
      worstNote: 'Shell halving worst-case is Θ(n²); Hibbard/Knuth improve worst case to O(n^(3/2))',
    },
    space: {
      auxiliary: 'O(1)',
      worst: 'O(1)',
      auxiliaryNote: 'Strict in-place execution requiring only scalar gap, key, i, and j variables',
    },
    explanation:
      'Shell Sort runtime depends heavily on its chosen gap schedule rather than sharing a single universal bound: halving gaps (n/2) have O(n²) worst case, whereas Knuth (3k+1) guarantees O(n^(3/2)) and Ciura achieves fast practical average bounds. All passes execute strictly in-place.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Shell Sort improves Insertion Sort by comparing and shifting elements separated by an initial stride gap h > 1 before converging on gap = 1, quickly eliminating long-distance inversions.',
    howItWorks: [
      'Select descending gap schedule ending at h = 1 (canonical C uses n/2, n/4, ..., 1).',
      'For each gap h, sort every h-interleaved residue class arr[r], arr[r+h], arr[r+2h]... via gapped Insertion Sort.',
      'By the final h = 1 pass, remaining inversions are short-range and Insertion Sort finishes in near-linear time.',
    ],
    invariant:
      'h-Sorted Invariant: After completing pass h, every element satisfies arr[i - h] <= arr[i] for ascending order.',
    stability: {
      isStable: false,
      explanation:
        'Shell Sort is NOT stable because h-gapped insertions can move smaller keys across equal keys sitting in adjacent residue classes.',
      counterexample:
        'With [2A, 2B, 1] and initial gap = 1 vs 4-element gaps like [3A, 2, 3B, 1] (gap=2 compares index 0 and 2, gap=2 swaps/shifts index 1 and 3): on [3, 2A, 2B, 1], gap=2 compares 2A > 1 -> swaps to [3, 1, 2B, 2A], inverting 2B and 2A.',
    },
    pseudocode: `SHELL-SORT(A, n)
  for gap = floor(n / 2) downto 1 (gap /= 2)
    for i = gap to n - 1
      key = A[i], j = i
      while j >= gap and A[j - gap] > key
        A[j] = A[j - gap]; j -= gap
      A[j] = key`,
    useCases: [
      'Embedded or memory-constrained environments requiring in-place O(1) space and sub-quadratic average speed without recursion.',
    ],
    advantages: [
      'In-place O(1) auxiliary space with simple iterative loops and no recursion stack.',
      'Significantly faster than standard Insertion Sort on medium arrays due to early elimination of distant inversions.',
    ],
    limitations: [
      'Not stable; relative order of equal keys is not guaranteed across gapped passes.',
      'Exact average complexity remains sequence-dependent and non-trivial to analyze mathematically.',
    ],
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
