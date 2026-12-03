/**
 * @file removeDuplicatesSortedArrayAdapter.js
 * Remove Duplicates from Sorted Array (Slow / Fast Compaction) adapter for AlgoLens Phase 02.2.
 */

import { OperationType, TwoPointerCategoryTag } from '../../engine/types.js';
import {
  TwoPointerResultType,
  buildTwoPointerResult,
  validateSingleTwoPointerInput,
} from '../../engine/twoPointerContract.js';
import {
  createTwoPointerFrame,
  generateTwoPointerDataset,
  makeCodeLines,
} from './twoPointerAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/remove_duplicates_sorted_array.c?raw';

const CPP_SOURCE = `#include <vector>

int removeDuplicatesSortedArray(std::vector<int>& arr) {
    if (arr.empty()) return 0;
    int slow = 0;
    for (int fast = 1; fast < static_cast<int>(arr.size()); fast++) {
        if (arr[fast] != arr[slow]) {
            slow++;
            arr[slow] = arr[fast];
        }
    }
    return slow + 1;
}`;

const JS_SOURCE = `function removeDuplicatesSortedArray(arr) {
    if (arr.length === 0) return 0;
    let slow = 0;
    for (let fast = 1; fast < arr.length; fast++) {
        if (arr[fast] !== arr[slow]) {
            slow++;
            arr[slow] = arr[fast];
        }
    }
    return slow + 1;
}`;

const PYTHON_SOURCE = `def remove_duplicates_sorted_array(arr):
    if not arr:
        return 0
    slow = 0
    for fast in range(1, len(arr)):
        if arr[fast] != arr[slow]:
            slow += 1
            arr[slow] = arr[fast]
    return slow + 1`;

const JAVA_SOURCE = `public class RemoveDuplicatesSortedArray {
    public static int removeDuplicatesSortedArray(int[] arr) {
        if (arr == null || arr.length == 0) return 0;
        int slow = 0;
        for (int fast = 1; fast < arr.length; fast++) {
            if (arr[fast] != arr[slow]) {
                slow++;
                arr[slow] = arr[fast];
            }
        }
        return slow + 1;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(14, 5, 3, 4, 4),
  compare: makeCodeLines(16, 7, 5, 6, 6),
  write: makeCodeLines(18, 9, 7, 8, 8),
  complete: makeCodeLines(21, 12, 10, 9, 11),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Requires an ascending sorted array (0 to 50 elements). Compacts unique prefix into indices [0..k-1].',
};

export const removeDuplicatesSortedArrayAdapter = {
  id: 'remove-duplicates-sorted-array',
  name: 'Remove Duplicates from Sorted Array',
  category: 'two-pointers',
  primaryCategory: 'Slow / Fast & Read / Write',
  categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.LOGICAL_COMPACTION,
  canonicalCPath: 'implementations/c/remove_duplicates_sorted_array.c',
  canonicalCNames: ['removeDuplicatesSortedArray'],
  description:
    'Compacts distinct sorted values into the front prefix [0..k-1] using slow/fast pointers while marking discarded tail cells.',
  defaultInput: { array: [1, 1, 2, 2, 2, 5, 8, 8, 9] },
  presets: [
    { label: 'Repeated Runs', input: { array: [1, 1, 2, 2, 2, 5, 8, 8, 9] } },
    { label: 'All Equal Values', input: { array: [4, 4, 4, 4, 4, 4] } },
    { label: 'Already Strictly Unique', input: { array: [1, 2, 3, 4, 5, 6] } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('duplicatesSorted', 12, 27) } },
  ],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    compactionView: true,
    twoPointerResult: true,
    isTwoPointer: true,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateSingleTwoPointerInput({
      array: input?.array,
      constraints: INPUT_CONSTRAINTS,
    });
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const n = arr.length;

    let comparisons = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;
    let compactionWrites = 0;

    const buildStats = (k) => ({
      comparisons,
      swaps: 0,
      reads,
      writes,
      custom: {
        pointerAdvances,
        compactionWrites,
        logicalLength: k,
      },
    });

    if (n === 0) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: [],
          pointers: [],
          explanation: 'Empty array yields compacted logical length k = 0.',
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(0),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'logical-prefix',
            logicalLength: 0,
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.LOGICAL_COMPACTION,
            logicalLength: 0,
            outputArray: [],
            summary: 'Compacted length k = 0 (empty array).',
          }),
        }),
      ];
    }

    const frames = [];
    let slow = 0;

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: arr,
        finalizedIds: [0],
        pointers: [
          { name: 'slow', index: 0, role: 'write', color: 'emerald' },
          ...(n > 1 ? [{ name: 'fast', index: 1, role: 'read', color: 'cyan' }] : []),
        ],
        explanation: `Initialize slow = 0 (first distinct element ${arr[0]})${n > 1 ? ' and fast = 1' : ''}.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(1),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'logical-prefix',
          logicalLength: 1,
          slow: 0,
          fast: n > 1 ? 1 : 0,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.LOGICAL_COMPACTION,
          logicalLength: 1,
        }),
      })
    );

    for (let fast = 1; fast < n; fast++) {
      reads += 2;
      comparisons += 1;
      const isUnique = arr[fast] !== arr[slow];

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COMPARE,
          state: arr,
          comparisonIds: [slow, fast],
          finalizedIds: Array.from({ length: slow + 1 }, (_, i) => i),
          pointers: [
            { name: 'slow', index: slow, role: 'write', color: 'emerald' },
            { name: 'fast', index: fast, role: 'read', color: 'cyan' },
          ],
          explanation: isUnique
            ? `arr[${fast}] (${arr[fast]}) != arr[${slow}] (${arr[slow]}): new unique value discovered.`
            : `arr[${fast}] (${arr[fast]}) == arr[${slow}] (${arr[slow]}): duplicate ignored; advancing fast.`,
          codeLine: CODE_LINES.compare.c,
          codeLines: CODE_LINES.compare,
          stats: buildStats(slow + 1),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'logical-prefix',
            logicalLength: slow + 1,
            slow,
            fast,
          },
        })
      );

      if (isUnique) {
        slow += 1;
        pointerAdvances += 2;
        if (slow !== fast || arr[slow] !== arr[fast]) {
          arr[slow] = arr[fast];
          writes += 1;
          compactionWrites += 1;
        }
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.COMPACT_WRITE,
            state: arr,
            modifiedIds: [slow],
            finalizedIds: Array.from({ length: slow + 1 }, (_, i) => i),
            pointers: [
              { name: 'slow', index: slow, role: 'write', color: 'emerald' },
              { name: 'fast', index: fast, role: 'read', color: 'cyan' },
            ],
            explanation: `Advance slow -> ${slow} and retain unique value ${arr[slow]} inside logical prefix [0..${slow}].`,
            codeLine: CODE_LINES.write.c,
            codeLines: CODE_LINES.write,
            stats: buildStats(slow + 1),
            twoPointerMeta: {
              visualizerKind: 'compaction',
              compactionMode: 'logical-prefix',
              logicalLength: slow + 1,
              slow,
              fast,
            },
          })
        );
      } else {
        pointerAdvances += 1;
      }
    }

    const k = slow + 1;
    const prefix = arr.slice(0, k);
    const eliminatedTail = Array.from({ length: Math.max(0, n - k) }, (_, i) => k + i);

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: arr,
        finalizedIds: Array.from({ length: k }, (_, i) => i),
        eliminatedIds: eliminatedTail,
        pointers: [{ name: 'k', index: slow, role: 'boundary', color: 'emerald' }],
        explanation: `Complete! Logical length k = ${k}; compacted unique prefix = [${prefix.join(', ')}] (tail indices [${k}..${n - 1}] discarded).`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(k),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'logical-prefix',
          logicalLength: k,
          eliminatedTail,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.LOGICAL_COMPACTION,
          logicalLength: k,
          outputArray: prefix,
          summary: `Logical length k = ${k}; unique prefix = [${prefix.join(', ')}].`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n)',
      average: 'O(n)',
      worst: 'O(n)',
      bestNote: 'Single pass over fast = 1..n-1',
      averageNote: 'O(n) reads and at most n - 1 writes',
      worstNote: 'n - 1 comparisons',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'In-place prefix compaction without hash set',
    },
    explanation: 'Sorted order guarantees all duplicates are contiguous, so comparing arr[fast] against arr[slow] suffices.',
  },

  educationalDetails: {
    definition:
      'Compacts a sorted array in-place so the first k elements hold every distinct element in ascending order and returns logical length k.',
    coreIntuition:
      'Because duplicates sit contiguously in a sorted array, any arr[fast] != arr[slow] is guaranteed to be a fresh unseen value.',
    inputRequirements: 'Ascending sorted integer array (0 to 50 elements).',
    howItWorks: [
      'Return 0 immediately for empty arrays.',
      'Anchor slow = 0 on the first element and iterate fast from 1 to n - 1.',
      'Whenever arr[fast] != arr[slow], increment slow and copy arr[fast] into arr[slow].',
      'Return slow + 1 as logical compacted length k.',
    ],
    properties: [
      { name: 'Logical Prefix Contract', description: 'Tail elements past index k-1 are stale/ignored rather than resized away.' },
      { name: 'Order Preserved', description: 'Unique elements remain in strictly increasing order.' },
    ],
    invariant: 'Subarray arr[0..slow] always stores strictly increasing unique values encountered inside arr[0..fast].',
    pseudocode: `function removeDuplicates(arr, n):
  if n == 0: return 0
  slow = 0
  for fast = 1 to n - 1:
    if arr[fast] != arr[slow]:
      slow += 1
      arr[slow] = arr[fast]
  return slow + 1`,
    advantages: ['O(1) extra space instead of building a new vector or set.'],
    limitations: ['Only works cleanly when equal elements are already grouped (sorted).'],
    commonMistakes: ['Returning slow instead of slow + 1 (off-by-one logical length).', 'Running on unsorted arrays without sorting first.'],
    useCases: ['Deduplicating sorted database keys, time-series timestamps, or stream compaction'],
    relatedAlgorithms: ['Remove Element', 'Move Zeroes'],
    comparisonWithOthers: 'Shares the exact slow/fast compaction boundary pattern with Remove Element.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
