/**
 * @file sortedSquaresAdapter.js
 * Squares of a Sorted Array (Opposite-Direction Out-of-Place Build) adapter for AlgoLens Phase 02.2.
 */

import { OperationType, TwoPointerCategoryTag } from '../../engine/types.js';
import {
  TwoPointerResultType,
  SAFE_SQUARE_MIN,
  SAFE_SQUARE_MAX,
  buildTwoPointerResult,
  validateSingleTwoPointerInput,
} from '../../engine/twoPointerContract.js';
import {
  createTwoPointerFrame,
  generateTwoPointerDataset,
  makeCodeLines,
} from './twoPointerAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/sorted_squares.c?raw';

const CPP_SOURCE = `#include <vector>

std::vector<long long> sortedSquares(const std::vector<int>& arr) {
    int n = static_cast<int>(arr.size());
    std::vector<long long> out(n);
    int left = 0;
    int right = n - 1;
    int writePos = n - 1;
    while (left <= right) {
        long long lSq = static_cast<long long>(arr[left]) * arr[left];
        long long rSq = static_cast<long long>(arr[right]) * arr[right];
        if (lSq > rSq) {
            out[writePos--] = lSq;
            left++;
        } else {
            out[writePos--] = rSq;
            right--;
        }
    }
    return out;
}`;

const JS_SOURCE = `function sortedSquares(arr) {
    const n = arr.length;
    const out = new Array(n);
    let left = 0;
    let right = n - 1;
    let writePos = n - 1;
    while (left <= right) {
        const lSq = arr[left] * arr[left];
        const rSq = arr[right] * arr[right];
        if (lSq > rSq) {
            out[writePos--] = lSq;
            left++;
        } else {
            out[writePos--] = rSq;
            right--;
        }
    }
    return out;
}`;

const PYTHON_SOURCE = `def sorted_squares(arr):
    n = len(arr)
    out = [0] * n
    left, right, write_pos = 0, n - 1, n - 1
    while left <= right:
        l_sq = arr[left] * arr[left]
        r_sq = arr[right] * arr[right]
        if l_sq > r_sq:
            out[write_pos] = l_sq
            left += 1
        else:
            out[write_pos] = r_sq
            right -= 1
        write_pos -= 1
    return out`;

const JAVA_SOURCE = `public class SortedSquares {
    public static long[] sortedSquares(int[] arr) {
        if (arr == null) return new long[0];
        int n = arr.length;
        long[] out = new long[n];
        int left = 0;
        int right = n - 1;
        int writePos = n - 1;
        while (left <= right) {
            long lSq = (long) arr[left] * (long) arr[left];
            long rSq = (long) arr[right] * (long) arr[right];
            if (lSq > rSq) {
                out[writePos--] = lSq;
                left++;
            } else {
                out[writePos--] = rSq;
                right--;
            }
        }
        return out;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(16, 6, 4, 4, 6),
  compare: makeCodeLines(26, 12, 10, 8, 12),
  pickLeft: makeCodeLines(27, 13, 11, 9, 13),
  pickRight: makeCodeLines(30, 16, 14, 12, 16),
  complete: makeCodeLines(33, 20, 18, 15, 20),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  minValue: SAFE_SQUARE_MIN,
  maxValue: SAFE_SQUARE_MAX,
  requiresSorted: true,
  restrictionNote:
    'Requires ascending sorted integers bounded within [-10,000,000, 10,000,000] so squared values stay exact in JS Number (<= 9.007e15).',
};

export const sortedSquaresAdapter = {
  id: 'sorted-squares',
  name: 'Squares of a Sorted Array',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.MERGED_OUTPUT,
  canonicalCPath: 'implementations/c/sorted_squares.c',
  canonicalCNames: ['sortedSquares'],
  description:
    'Compares squared values at the left and right ends of a sorted array and fills output right-to-left in O(n) without re-sorting.',
  defaultInput: { array: [-7, -3, 0, 2, 5, 11] },
  presets: [
    { label: 'Mixed Negatives & Positives', input: { array: [-7, -3, 0, 2, 5, 11] } },
    { label: 'All Negative Values', input: { array: [-9, -6, -4, -2, -1] } },
    { label: 'Symmetric Extremes', input: { array: [-5, -5, -1, 1, 5, 5] } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('sorted', 12, 19) } },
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
    const outputArray = new Array(n).fill(null);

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
      },
    });

    if (n === 0) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: [],
          pointers: [],
          explanation: 'Empty sorted array yields empty squared output [].',
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'output-build',
            outputArray: [],
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.MERGED_OUTPUT,
            outputArray: [],
            summary: 'Empty output [].',
          }),
        }),
      ];
    }

    const frames = [];
    let left = 0;
    let right = n - 1;
    let writePos = n - 1;
    const finalizedInput = new Set();

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: arr,
        activeIds: [left, right],
        pointers: [
          { name: 'L', index: left, role: 'left', color: 'indigo' },
          { name: 'R', index: right, role: 'right', color: 'amber' },
        ],
        explanation: `Initialize L = 0 (${arr[left]}), R = ${right} (${arr[right]}), writePos = ${writePos} (filling output from largest square downward).`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'output-build',
          left,
          right,
          writePos,
          outputArray: [...outputArray],
          outputWriteIndex: writePos,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.MERGED_OUTPUT,
          outputArray: [],
        }),
      })
    );

    while (left <= right) {
      reads += 2;
      const leftSq = arr[left] * arr[left];
      const rightSq = arr[right] * arr[right];
      comparisons += 1;

      const pickLeft = leftSq > rightSq;
      const chosenIdx = pickLeft ? left : right;
      const chosenVal = arr[chosenIdx];
      const chosenSq = pickLeft ? leftSq : rightSq;
      const targetSlot = writePos;

      outputArray[targetSlot] = chosenSq;
      writes += 1;
      finalizedInput.add(chosenIdx);

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COMPACT_WRITE,
          state: arr,
          comparisonIds: left === right ? [left] : [left, right],
          modifiedIds: [chosenIdx],
          finalizedIds: Array.from(finalizedInput),
          pointers:
            left === right
              ? [{ name: 'L/R', index: left, role: 'center', color: 'emerald' }]
              : [
                  { name: 'L', index: left, role: 'left', color: 'indigo' },
                  { name: 'R', index: right, role: 'right', color: 'amber' },
                ],
          explanation: pickLeft
            ? `|arr[${left}]|^2 = ${leftSq} > |arr[${right}]|^2 = ${rightSq}: place ${chosenSq} at out[${targetSlot}] and advance L.`
            : `|arr[${right}]|^2 = ${rightSq} >= |arr[${left}]|^2 = ${leftSq}: place ${chosenSq} (from ${chosenVal}^2) at out[${targetSlot}] and retreat R.`,
          codeLine: pickLeft ? CODE_LINES.pickLeft.c : CODE_LINES.pickRight.c,
          codeLines: pickLeft ? CODE_LINES.pickLeft : CODE_LINES.pickRight,
          stats: buildStats(),
          twoPointerMeta: {
            visualizerKind: 'compaction',
            compactionMode: 'output-build',
            left,
            right,
            writePos: targetSlot,
            outputArray: [...outputArray],
            outputWriteIndex: targetSlot,
          },
        })
      );

      if (pickLeft) {
        left += 1;
      } else {
        right -= 1;
      }
      writePos -= 1;
      pointerAdvances += 1;
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: outputArray,
        finalizedIds: Array.from({ length: n }, (_, i) => i),
        pointers: [],
        explanation: `Complete! Sorted squares built in O(n): [${outputArray.join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(),
        twoPointerMeta: {
          visualizerKind: 'compaction',
          compactionMode: 'output-build',
          outputArray: [...outputArray],
          outputWriteIndex: null,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.MERGED_OUTPUT,
          outputArray: [...outputArray],
          count: n,
          summary: `Built sorted squares [${outputArray.join(', ')}] in ${comparisons} comparisons.`,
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
      bestNote: 'Single pass comparing endpoints',
      averageNote: 'n writes right-to-left',
      worstNote: 'n comparisons total',
    },
    space: {
      auxiliary: 'O(n)',
      auxiliaryNote: 'Output buffer of size n (canonical non-in-place contract)',
    },
    explanation:
      'Squaring reverses the ordering of negative values, forming a V-shape; largest squares always appear at endpoints left and right.',
  },

  educationalDetails: {
    definition:
      'Given an ascending sorted integer array (possibly negative), return a new ascending sorted array containing the square of every element.',
    coreIntuition:
      'Squaring turns negative numbers positive, so the largest squared magnitudes must reside at the extreme left or extreme right of the sorted array.',
    inputRequirements:
      'Ascending sorted integers within [-10,000,000, 10,000,000] to prevent overflow in 53-bit JS numbers.',
    howItWorks: [
      'Allocate output array of length n and initialize writePos = n - 1.',
      'Compare arr[left]^2 vs arr[right]^2.',
      'Write the larger square into out[writePos--] and shift that pointer inward.',
      'Continue while left <= right.',
    ],
    properties: [
      { name: 'Avoids Post-Sort', description: 'Improves O(n log n) naive square-then-sort to O(n).' },
      { name: 'Overflow Guarded', description: 'Bounds input domain within [-1e7, 1e7] so squares <= 1e14.' },
    ],
    invariant: 'All squares already placed in out[writePos + 1 .. n - 1] are the largest elements and sorted non-decreasingly.',
    pseudocode: `function sortedSquares(arr, n):
  out = array(n)
  left = 0, right = n - 1, writePos = n - 1
  while left <= right:
    if arr[left]^2 > arr[right]^2:
      out[writePos--] = arr[left++]^2
    else:
      out[writePos--] = arr[right--]^2
  return out`,
    advantages: ['Eliminates the O(n log n) sort step cleanly.'],
    limitations: ['Requires O(n) output buffer because left/right elements would overwrite unread tails if done naively.'],
    commonMistakes: ['Filling output from left to right (0 -> n-1) instead of right to left (largest first).'],
    useCases: ['Bitonic / V-shaped quadratic transformation merging'],
    relatedAlgorithms: ['Merge Two Sorted Arrays', 'Reverse Array'],
    comparisonWithOthers: 'Equivalent to merging reversed negative squares and non-negative squares in one pass.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
