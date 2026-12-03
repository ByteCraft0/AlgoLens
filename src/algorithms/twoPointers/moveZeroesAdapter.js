/**
 * @file moveZeroesAdapter.js
 * Move Zeroes (Read / Write Compaction + Zero Tail Fill, plus optional Single-Pass Swap mode)
 * adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/move_zeroes.c?raw';

const CPP_SOURCE = `#include <vector>

void moveZeroes(std::vector<int>& arr) {
    int write = 0;
    for (int read = 0; read < static_cast<int>(arr.size()); read++) {
        if (arr[read] != 0) {
            arr[write] = arr[read];
            write++;
        }
    }
    while (write < static_cast<int>(arr.size())) {
        arr[write] = 0;
        write++;
    }
}`;

const JS_SOURCE = `function moveZeroes(arr) {
    let write = 0;
    for (let read = 0; read < arr.length; read++) {
        if (arr[read] !== 0) {
            arr[write] = arr[read];
            write++;
        }
    }
    while (write < arr.length) {
        arr[write] = 0;
        write++;
    }
    return arr;
}`;

const PYTHON_SOURCE = `def move_zeroes(arr):
    write = 0
    for read in range(len(arr)):
        if arr[read] != 0:
            arr[write] = arr[read]
            write += 1
    while write < len(arr):
        arr[write] = 0
        write += 1
    return arr`;

const JAVA_SOURCE = `public class MoveZeroes {
    public static void moveZeroes(int[] arr) {
        if (arr == null || arr.length <= 1) return;
        int write = 0;
        for (int read = 0; read < arr.length; read++) {
            if (arr[read] != 0) {
                arr[write] = arr[read];
                write++;
            }
        }
        while (write < arr.length) {
            arr[write] = 0;
            write++;
        }
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(14, 4, 2, 2, 4),
  compare: makeCodeLines(16, 6, 4, 4, 6),
  compact: makeCodeLines(17, 7, 5, 5, 7),
  zeroFill: makeCodeLines(22, 12, 10, 8, 12),
  complete: makeCodeLines(25, 15, 13, 10, 15),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  supportsMoveZeroesStrategy: true,
  restrictionNote:
    'Supports canonical Fill-Tail (default) or Single-Pass Swap mode; preserves relative order of non-zero elements.',
};

export const moveZeroesAdapter = {
  id: 'move-zeroes',
  name: 'Move Zeroes',
  category: 'two-pointers',
  primaryCategory: 'Slow / Fast & Read / Write',
  categoryTags: [TwoPointerCategoryTag.SLOW_FAST],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.IN_PLACE_MUTATION,
  canonicalCPath: 'implementations/c/move_zeroes.c',
  canonicalCNames: ['moveZeroes'],
  description:
    'Moves all zero elements to the tail while preserving the relative order of all non-zero values using read/write compaction.',
  defaultInput: { array: [0, 1, 0, 3, 12, 0, 5], strategy: 'fill-tail' },
  presets: [
    { label: 'Canonical Fill-Tail', input: { array: [0, 1, 0, 3, 12, 0, 5], strategy: 'fill-tail' } },
    { label: 'Single-Pass Swap Variant', input: { array: [0, 1, 0, 3, 12, 0, 5], strategy: 'single-pass-swap' } },
    { label: 'All Zeroes', input: { array: [0, 0, 0, 0, 0], strategy: 'fill-tail' } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('zerosHeavy', 12, 83), strategy: 'fill-tail' } },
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
    const strategy = input?.strategy === 'single-pass-swap' ? 'single-pass-swap' : 'fill-tail';
    const n = arr.length;

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;
    let compactionWrites = 0;
    let zeroFills = 0;

    const buildStats = (nonZeroBoundary) => ({
      comparisons,
      swaps,
      reads,
      writes,
      custom: {
        pointerAdvances,
        compactionWrites,
        zeroFills,
        logicalLength: nonZeroBoundary,
      },
    });

    if (n <= 1) {
      const k = n === 1 && arr[0] !== 0 ? 1 : 0;
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: arr,
          finalizedIds: n === 1 ? [0] : [],
          pointers: [],
          explanation: `Array of length ${n} already has all zeroes at the tail.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(k),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'move-zeroes',
            strategy,
            logicalLength: k,
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.IN_PLACE_MUTATION,
            outputArray: [...arr],
            logicalLength: k,
            summary: `Array of length ${n} requires no movement.`,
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
        explanation: `Initialize write = 0 and read = 0 using ${strategy === 'single-pass-swap' ? 'Single-Pass Swap' : 'Fill-Tail'} strategy.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(0),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'move-zeroes',
          strategy,
          logicalLength: 0,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.IN_PLACE_MUTATION,
          outputArray: [...arr],
        }),
      })
    );

    if (strategy === 'single-pass-swap') {
      for (let read = 0; read < n; read++) {
        reads += 1;
        comparisons += 1;
        const isNonZero = arr[read] !== 0;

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
            explanation: isNonZero
              ? `arr[${read}] (${arr[read]}) != 0: ${write !== read ? `swap arr[${write}] and arr[${read}]` : 'already aligned, advance write'}.`
              : `arr[${read}] == 0: keep write at ${write} and advance read.`,
            codeLine: CODE_LINES.compare.c,
            codeLines: CODE_LINES.compare,
            stats: buildStats(write),
            twoPointerMeta: {
              visualizerKind: 'compaction',
              compactionMode: 'move-zeroes',
              strategy,
              logicalLength: write,
            },
          })
        );

        if (isNonZero) {
          if (write !== read) {
            const tmp = arr[write];
            arr[write] = arr[read];
            arr[read] = tmp;
            swaps += 1;
            writes += 2;
            compactionWrites += 1;
          }
          const swappedAt = write;
          write += 1;
          pointerAdvances += 2;
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: swappedAt !== read ? OperationType.SWAP : OperationType.POINTER_MOVE,
              state: arr,
              modifiedIds: swappedAt !== read ? [swappedAt, read] : [],
              finalizedIds: Array.from({ length: write }, (_, i) => i),
              pointers: [
                { name: 'write', index: Math.min(write, n - 1), role: 'write', color: 'emerald' },
                { name: 'read', index: read, role: 'read', color: 'cyan' },
              ],
              explanation: `Non-zero value ${arr[swappedAt]} placed at index ${swappedAt}; non-zero prefix length = ${write}.`,
              codeLine: CODE_LINES.compact.c,
              codeLines: CODE_LINES.compact,
              stats: buildStats(write),
              twoPointerMeta: {
                visualizerKind: 'compaction',
                compactionMode: 'move-zeroes',
                strategy,
                logicalLength: write,
              },
            })
          );
        } else {
          pointerAdvances += 1;
        }
      }
    } else {
      for (let read = 0; read < n; read++) {
        reads += 1;
        comparisons += 1;
        const isNonZero = arr[read] !== 0;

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
            explanation: isNonZero
              ? `arr[${read}] (${arr[read]}) != 0: copy forward to arr[${write}].`
              : `arr[${read}] == 0: skip zero during compaction pass.`,
            codeLine: CODE_LINES.compare.c,
            codeLines: CODE_LINES.compare,
            stats: buildStats(write),
            twoPointerMeta: {
              visualizerKind: 'compaction',
              compactionMode: 'move-zeroes',
              strategy,
              logicalLength: write,
            },
          })
        );

        if (isNonZero) {
          arr[write] = arr[read];
          writes += 1;
          compactionWrites += 1;
          const pos = write;
          write += 1;
          pointerAdvances += 2;
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.COMPACT_WRITE,
              state: arr,
              modifiedIds: [pos],
              finalizedIds: Array.from({ length: write }, (_, i) => i),
              pointers: [
                { name: 'write', index: Math.min(write, n - 1), role: 'write', color: 'emerald' },
                { name: 'read', index: read, role: 'read', color: 'cyan' },
              ],
              explanation: `Compacted non-zero ${arr[pos]} into index ${pos}; advance write -> ${write}.`,
              codeLine: CODE_LINES.compact.c,
              codeLines: CODE_LINES.compact,
              stats: buildStats(write),
              twoPointerMeta: {
                visualizerKind: 'compaction',
                compactionMode: 'move-zeroes',
                strategy,
                logicalLength: write,
              },
            })
          );
        } else {
          pointerAdvances += 1;
        }
      }

      const boundary = write;
      while (write < n) {
        arr[write] = 0;
        writes += 1;
        zeroFills += 1;
        const pos = write;
        write += 1;
        pointerAdvances += 1;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.ZERO_FILL,
            state: arr,
            modifiedIds: [pos],
            finalizedIds: Array.from({ length: boundary }, (_, i) => i),
            pointers: [{ name: 'write', index: pos, role: 'write', color: 'slate' }],
            explanation: `Tail zero fill: set arr[${pos}] = 0.`,
            codeLine: CODE_LINES.zeroFill.c,
            codeLines: CODE_LINES.zeroFill,
            stats: buildStats(boundary),
            twoPointerMeta: {
              visualizerKind: 'compaction',
              compactionMode: 'move-zeroes',
              strategy,
              logicalLength: boundary,
            },
          })
        );
      }
      write = boundary;
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: arr,
        finalizedIds: Array.from({ length: n }, (_, i) => i),
        pointers: [],
        explanation: `Complete! Non-zero prefix length = ${write}; final array = [${arr.join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(write),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'move-zeroes',
          strategy,
          logicalLength: write,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.IN_PLACE_MUTATION,
          outputArray: [...arr],
          logicalLength: write,
          summary: `Moved zeroes to tail (${write} non-zero elements compacted in order).`,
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
      bestNote: 'Single pass over elements',
      averageNote: 'Canonical compaction + tail zero fill totals <= 2n writes',
      worstNote: 'O(n) time even when all elements are zeroes',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'In-place read/write indices',
    },
    explanation: 'Compacts non-zero items forward in stable relative order, then fills the remaining tail with zeroes.',
  },

  educationalDetails: {
    definition: 'Moves all zeroes to the right end of an array in-place while preserving relative order of non-zero elements.',
    coreIntuition: 'Treat zero as the excluded value from Remove Element, then overwrite trailing indices [write..n-1] with 0.',
    inputRequirements: 'Any integer array (0 to 50 elements).',
    howItWorks: [
      'Initialize write = 0.',
      'Scan read = 0..n-1; copy every non-zero arr[read] to arr[write++].',
      'Fill indices [write..n-1] with zeroes (or swap directly when read encounters non-zero).',
    ],
    properties: [
      { name: 'Order-Preserving', description: 'Non-zero values maintain exact original relative sequence.' },
      { name: 'Two Pedagogical Modes', description: 'Compare Fill-Tail (canonical C99) vs Single-Pass Swap.' },
    ],
    invariant: 'Elements arr[0..write-1] contain all non-zero items from arr[0..read-1] in original order.',
    pseudocode: `function moveZeroes(arr, n):
  write = 0
  for read = 0 to n - 1:
    if arr[read] != 0:
      arr[write++] = arr[read]
  while write < n:
    arr[write++] = 0`,
    advantages: ['Minimal writes when array is sparse or dense; Fill-Tail avoids useless swap writes when write == read.'],
    limitations: ['None for sequential array storage.'],
    commonMistakes: ['Swapping zeroes using opposite-direction endpoints (which scrambles non-zero relative order!).'],
    useCases: ['Memory defragmentation and sparse vector packing'],
    relatedAlgorithms: ['Remove Element', 'Partition Array'],
    comparisonWithOthers: 'Unlike Partition Array, preserves exact relative order of non-zero items.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
