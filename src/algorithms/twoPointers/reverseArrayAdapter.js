/**
 * @file reverseArrayAdapter.js
 * Reverse Array (Opposite-Direction In-Place Swap) adapter for AlgoLens Phase 02.2.
 * Tracks element identity tags across duplicates throughout every swap.
 */

import { OperationType, TwoPointerCategoryTag } from '../../engine/types.js';
import { createTrackedElements } from '../../engine/identityUtils.js';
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
import cSourceRaw from '../../../implementations/c/reverse_array.c?raw';

const CPP_SOURCE = `#include <utility>
#include <vector>

void reverseArray(std::vector<int>& arr) {
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    while (left < right) {
        std::swap(arr[left], arr[right]);
        left++;
        right--;
    }
}`;

const JS_SOURCE = `function reverseArray(arr) {
    let left = 0;
    let right = arr.length - 1;
    while (left < right) {
        const tmp = arr[left];
        arr[left] = arr[right];
        arr[right] = tmp;
        left++;
        right--;
    }
    return arr;
}`;

const PYTHON_SOURCE = `def reverse_array(arr):
    left, right = 0, len(arr) - 1
    while left < right:
        arr[left], arr[right] = arr[right], arr[left]
        left += 1
        right -= 1
    return arr`;

const JAVA_SOURCE = `public class ReverseArray {
    public static void reverseArray(int[] arr) {
        if (arr == null || arr.length <= 1) return;
        int left = 0;
        int right = arr.length - 1;
        while (left < right) {
            int tmp = arr[left];
            arr[left] = arr[right];
            arr[right] = tmp;
            left++;
            right--;
        }
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(13, 5, 2, 2, 4),
  swap: makeCodeLines(16, 8, 5, 4, 7),
  advance: makeCodeLines(19, 9, 8, 5, 10),
  complete: makeCodeLines(21, 11, 11, 7, 13),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  restrictionNote: 'Accepts any integer array up to 50 elements; duplicate identities are preserved.',
};

export const reverseArrayAdapter = {
  id: 'reverse-array',
  name: 'Reverse Array',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.IN_PLACE_MUTATION,
  canonicalCPath: 'implementations/c/reverse_array.c',
  canonicalCNames: ['reverseArray'],
  description:
    'Reverses an integer array completely in-place by swapping symmetric boundary elements inward until left >= right.',
  defaultInput: { array: [10, 20, 30, 20, 50, 60] },
  presets: [
    { label: 'With Duplicate Identities', input: { array: [10, 20, 30, 20, 50, 60] } },
    { label: 'Odd Length Array', input: { array: [7, -3, 14, 0, 9] } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('unsorted', 12, 31) } },
  ],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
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
    const raw = Array.isArray(input?.array) ? [...input.array] : [];
    const tracked = createTrackedElements(raw, { idPrefix: 'rev' });
    const items = tracked.map((item) => ({ ...item }));
    const n = items.length;

    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;

    const getValues = () => items.map((x) => x.value);
    const getTags = () => items.map((x) => x.tag);
    const getOrigins = () => items.map((x) => x.initialIndex);

    const buildStats = () => ({
      comparisons: 0,
      swaps,
      reads,
      writes,
      custom: {
        pointerAdvances,
      },
    });

    if (n <= 1) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: getValues(),
          finalizedIds: n === 1 ? [0] : [],
          elementTags: getTags(),
          originIndices: getOrigins(),
          pointers: [],
          explanation: `Array of length ${n} is already its own reverse.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(),
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.IN_PLACE_MUTATION,
            outputArray: getValues(),
            summary: `Array of length ${n} requires 0 swaps.`,
          }),
        }),
      ];
    }

    const frames = [];
    let left = 0;
    let right = n - 1;
    const finalized = new Set();

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: getValues(),
        activeIds: [left, right],
        elementTags: getTags(),
        originIndices: getOrigins(),
        pointers: [
          { name: 'L', index: left, role: 'left', color: 'indigo' },
          { name: 'R', index: right, role: 'right', color: 'amber' },
        ],
        explanation: `Initialize L = 0 (${items[left].value}${items[left].tag}) and R = ${right} (${items[right].value}${items[right].tag}).`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        twoPointerMeta: { left, right },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.IN_PLACE_MUTATION,
          outputArray: getValues(),
        }),
      })
    );

    while (left < right) {
      reads += 2;
      const leftItem = items[left];
      const rightItem = items[right];
      items[left] = rightItem;
      items[right] = leftItem;
      swaps += 1;
      writes += 2;
      finalized.add(left);
      finalized.add(right);

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.SWAP,
          state: getValues(),
          modifiedIds: [left, right],
          finalizedIds: Array.from(finalized),
          elementTags: getTags(),
          originIndices: getOrigins(),
          pointers: [
            { name: 'L', index: left, role: 'left', color: 'indigo' },
            { name: 'R', index: right, role: 'right', color: 'amber' },
          ],
          explanation: `Swap arr[${left}] (${leftItem.value}${leftItem.tag}) with arr[${right}] (${rightItem.value}${rightItem.tag}).`,
          codeLine: CODE_LINES.swap.c,
          codeLines: CODE_LINES.swap,
          stats: buildStats(),
          twoPointerMeta: { left, right },
        })
      );

      left += 1;
      right -= 1;
      pointerAdvances += 2;

      if (left <= right) {
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: getValues(),
            activeIds: left < right ? [left, right] : [left],
            finalizedIds: Array.from(finalized),
            elementTags: getTags(),
            originIndices: getOrigins(),
            pointers:
              left === right
                ? [{ name: 'L/R', index: left, role: 'center', color: 'emerald' }]
                : [
                    { name: 'L', index: left, role: 'left', color: 'indigo' },
                    { name: 'R', index: right, role: 'right', color: 'amber' },
                  ],
            explanation:
              left === right
                ? `Middle element arr[${left}] (${items[left].value}${items[left].tag}) stays at center; pointers meet.`
                : `Advance pointers inward to L = ${left}, R = ${right}.`,
            codeLine: CODE_LINES.advance.c,
            codeLines: CODE_LINES.advance,
            stats: buildStats(),
            twoPointerMeta: { left, right },
          })
        );
      }
    }

    if (left === right) {
      finalized.add(left);
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: getValues(),
        finalizedIds: Array.from({ length: n }, (_, i) => i),
        elementTags: getTags(),
        originIndices: getOrigins(),
        pointers: [],
        explanation: `Array reversed in-place in ${swaps} swap(s): [${getValues().join(', ')}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(),
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.IN_PLACE_MUTATION,
          outputArray: getValues(),
          summary: `Reversed ${n} elements in ${swaps} swap(s).`,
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
      bestNote: 'Performs floor(n / 2) symmetric swaps',
      averageNote: 'floor(n / 2) swaps',
      worstNote: 'floor(n / 2) swaps',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Single temporary swap variable',
    },
    explanation: 'Every pair of symmetric outer elements is swapped once, requiring exactly floor(n/2) swaps.',
  },

  educationalDetails: {
    definition: 'Reverses element order completely in-place by swapping symmetric boundary pairs inward.',
    coreIntuition: 'Element i swaps solely with mirror element n - 1 - i, leaving the midpoint unchanged for odd lengths.',
    inputRequirements: 'Any integer array (0 to 50 elements).',
    howItWorks: [
      'Initialize left = 0 and right = n - 1.',
      'While left < right, swap arr[left] with arr[right].',
      'Increment left and decrement right.',
      'Halt once left >= right.',
    ],
    properties: [
      { name: 'Strictly In-Place', description: 'Zero auxiliary array allocation.' },
      { name: 'Exact Mirror Pairing', description: 'Preserves full multiset and tracks duplicate identity tags visually.' },
    ],
    invariant: 'All positions < left and > right are finalized in their reversed destinations.',
    pseudocode: `function reverseArray(arr, n):
  left = 0, right = n - 1
  while left < right:
    swap(arr[left], arr[right])
    left += 1
    right -= 1`,
    advantages: ['O(1) memory, simple, zero allocations.'],
    limitations: ['Mutates input array directly unless copied first.'],
    commonMistakes: ['Iterating all the way to n instead of stopping at left >= right (reversing twice returns original array!).'],
    useCases: ['Array rotation via three-reversal trick', 'Palindrome boundary checking'],
    relatedAlgorithms: ['Rotate Array (Three-Reversal)', 'Pancake Sort'],
    comparisonWithOthers: 'Faster and uses O(1) space instead of allocating an O(n) reversed copy.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
