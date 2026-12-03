/**
 * @file removeElementAdapter.js
 * Remove Element (Read / Write Boundary Compaction) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/remove_element.c?raw';

const CPP_SOURCE = `#include <vector>

int removeElement(std::vector<int>& arr, int targetVal) {
    int write = 0;
    for (int read = 0; read < static_cast<int>(arr.size()); read++) {
        if (arr[read] != targetVal) {
            arr[write] = arr[read];
            write++;
        }
    }
    return write;
}`;

const JS_SOURCE = `function removeElement(arr, targetVal) {
    let write = 0;
    for (let read = 0; read < arr.length; read++) {
        if (arr[read] !== targetVal) {
            arr[write] = arr[read];
            write++;
        }
    }
    return write;
}`;

const PYTHON_SOURCE = `def remove_element(arr, target_val):
    write = 0
    for read in range(len(arr)):
        if arr[read] != target_val:
            arr[write] = arr[read]
            write += 1
    return write`;

const JAVA_SOURCE = `public class RemoveElement {
    public static int removeElement(int[] arr, int targetVal) {
        if (arr == null) return 0;
        int write = 0;
        for (int read = 0; read < arr.length; read++) {
            if (arr[read] != targetVal) {
                arr[write] = arr[read];
                write++;
            }
        }
        return write;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(14, 4, 2, 2, 4),
  compare: makeCodeLines(16, 6, 4, 4, 6),
  write: makeCodeLines(17, 7, 5, 5, 7),
  complete: makeCodeLines(21, 11, 9, 7, 11),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  supportsTarget: true,
  restrictionNote: 'Supports unsorted or sorted arrays up to 50 elements with target value to exclude.',
};

export const removeElementAdapter = {
  id: 'remove-element',
  name: 'Remove Element',
  category: 'two-pointers',
  primaryCategory: 'Slow / Fast & Read / Write',
  categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.LOGICAL_COMPACTION,
  canonicalCPath: 'implementations/c/remove_element.c',
  canonicalCNames: ['removeElement'],
  description:
    'Uses read and write boundaries to compact every element unequal to target into [0..k-1] while preserving order.',
  defaultInput: { array: [3, 2, 2, 3, 4, 3, 7], target: 3 },
  presets: [
    { label: 'Mixed Occurrences', input: { array: [3, 2, 2, 3, 4, 3, 7], target: 3 } },
    { label: 'All Match Target (k=0)', input: { array: [5, 5, 5, 5, 5], target: 5 } },
    { label: 'No Match Target (k=n)', input: { array: [1, 4, 6, 8, 9], target: 3 } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('unsorted', 12, 61), target: 0 } },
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
      target: Number(input?.target),
      constraints: INPUT_CONSTRAINTS,
    });
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const targetVal = Number(input?.target ?? 0);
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
          explanation: `Empty array produces compacted length k = 0 after removing ${targetVal}.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(0),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'logical-prefix',
            logicalLength: 0,
            target: targetVal,
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.LOGICAL_COMPACTION,
            logicalLength: 0,
            outputArray: [],
            summary: `Logical length k = 0 (empty input).`,
          }),
        }),
      ];
    }

    const frames = [];
    let write = 0;

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: arr,
        pointers: [
          { name: 'write', index: 0, role: 'write', color: 'emerald' },
          { name: 'read', index: 0, role: 'read', color: 'cyan' },
        ],
        explanation: `Initialize write = 0 and read = 0 to remove all occurrences of target ${targetVal}.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(0),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'logical-prefix',
          logicalLength: 0,
          target: targetVal,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.LOGICAL_COMPACTION,
          logicalLength: 0,
        }),
      })
    );

    for (let read = 0; read < n; read++) {
      reads += 1;
      comparisons += 1;
      const keep = arr[read] !== targetVal;

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COMPARE,
          state: arr,
          comparisonIds: [read],
          finalizedIds: Array.from({ length: write }, (_, i) => i),
          pointers: [
            { name: 'write', index: Math.min(write, n - 1), role: 'write', color: 'emerald' },
            { name: 'read', index: read, role: 'read', color: 'cyan' },
          ],
          explanation: keep
            ? `arr[${read}] (${arr[read]}) != ${targetVal}: retain element at write position ${write}.`
            : `arr[${read}] (${arr[read]}) == ${targetVal}: skip excluded target without incrementing write.`,
          codeLine: CODE_LINES.compare.c,
          codeLines: CODE_LINES.compare,
          stats: buildStats(write),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'logical-prefix',
            logicalLength: write,
            target: targetVal,
          },
        })
      );

      if (keep) {
        arr[write] = arr[read];
        writes += 1;
        compactionWrites += 1;
        const writtenIdx = write;
        write += 1;
        pointerAdvances += 2;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.COMPACT_WRITE,
            state: arr,
            modifiedIds: [writtenIdx],
            finalizedIds: Array.from({ length: write }, (_, i) => i),
            pointers: [
              { name: 'write', index: Math.min(write, n - 1), role: 'write', color: 'emerald' },
              { name: 'read', index: read, role: 'read', color: 'cyan' },
            ],
            explanation: `Wrote ${arr[writtenIdx]} into arr[${writtenIdx}]; logical prefix is now [0..${write - 1}].`,
            codeLine: CODE_LINES.write.c,
            codeLines: CODE_LINES.write,
            stats: buildStats(write),
            twoPointerMeta: {
              visualizerKind: 'compaction',
              compactionMode: 'logical-prefix',
              logicalLength: write,
              target: targetVal,
            },
          })
        );
      } else {
        pointerAdvances += 1;
      }
    }

    const prefix = arr.slice(0, write);
    const eliminatedTail = Array.from({ length: Math.max(0, n - write) }, (_, i) => write + i);

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: arr,
        finalizedIds: Array.from({ length: write }, (_, i) => i),
        eliminatedIds: eliminatedTail,
        pointers:
          write > 0 ? [{ name: 'k', index: write - 1, role: 'boundary', color: 'emerald' }] : [],
        explanation: `Complete! Kept k = ${write} element(s): [${prefix.join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(write),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'logical-prefix',
          logicalLength: write,
          target: targetVal,
          eliminatedTail,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.LOGICAL_COMPACTION,
          logicalLength: write,
          outputArray: prefix,
          summary: `Logical length k = ${write}; retained [${prefix.join(', ')}].`,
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
      bestNote: 'Single read scan over all n elements',
      averageNote: 'Exactly n comparisons',
      worstNote: 'n writes when zero elements match target',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Only read and write integer indices',
    },
    explanation: 'Read cursor inspects every element once; retained items overwrite stale positions monotonically.',
  },

  educationalDetails: {
    definition: 'Removes all occurrences of targetVal in-place and returns the compacted logical array length k.',
    coreIntuition: 'Because read >= write at every step, overwriting arr[write] never destroys an uninspected value.',
    inputRequirements: 'Any integer array (sorted or unsorted) and target integer.',
    howItWorks: [
      'Initialize write = 0.',
      'For read = 0 to n - 1: if arr[read] != targetVal, set arr[write++] = arr[read].',
      'Return write as logical compacted count k.',
    ],
    properties: [
      { name: 'Relative Order Stable', description: 'Canonical read/write scan preserves relative ordering of kept elements.' },
      { name: 'Zero Allocation', description: 'Operates strictly inside existing buffer bounds.' },
    ],
    invariant: 'Subarray arr[0..write-1] contains all elements != targetVal seen in arr[0..read-1] in original order.',
    pseudocode: `function removeElement(arr, n, targetVal):
  write = 0
  for read = 0 to n - 1:
    if arr[read] != targetVal:
      arr[write] = arr[read]
      write += 1
  return write`,
    advantages: ['Order-preserving in-place removal in O(n) time and O(1) space.'],
    limitations: ['Elements at indices [k..n-1] remain in backing storage as logical tail garbage.'],
    commonMistakes: ['Returning arr.length instead of logical length k = write.', 'Deleting via splice inside a loop (O(n^2)).'],
    useCases: ['In-place buffer filtering and stream compaction'],
    relatedAlgorithms: ['Move Zeroes', 'Remove Duplicates from Sorted Array'],
    comparisonWithOthers: 'Move Zeroes extends this exact compaction step with trailing zero fills.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
