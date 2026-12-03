/**
 * @file dutchNationalFlagAdapter.js
 * Dutch National Flag / Sort Colors (Three-Way In-Place Partitioning) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/dutch_national_flag.c?raw';

const CPP_SOURCE = `#include <utility>
#include <vector>

void dutchNationalFlag(std::vector<int>& arr) {
    int low = 0;
    int mid = 0;
    int high = static_cast<int>(arr.size()) - 1;
    while (mid <= high) {
        if (arr[mid] == 0) {
            std::swap(arr[low], arr[mid]);
            low++;
            mid++;
        } else if (arr[mid] == 1) {
            mid++;
        } else {
            std::swap(arr[mid], arr[high]);
            high--;
        }
    }
}`;

const JS_SOURCE = `function dutchNationalFlag(arr) {
    let low = 0;
    let mid = 0;
    let high = arr.length - 1;
    while (mid <= high) {
        if (arr[mid] === 0) {
            [arr[low], arr[mid]] = [arr[mid], arr[low]];
            low++;
            mid++;
        } else if (arr[mid] === 1) {
            mid++;
        } else {
            [arr[mid], arr[high]] = [arr[high], arr[mid]];
            high--;
        }
    }
    return arr;
}`;

const PYTHON_SOURCE = `def dutch_national_flag(arr):
    low, mid, high = 0, 0, len(arr) - 1
    while mid <= high:
        if arr[mid] == 0:
            arr[low], arr[mid] = arr[mid], arr[low]
            low += 1
            mid += 1
        elif arr[mid] == 1:
            mid += 1
        else:
            arr[mid], arr[high] = arr[high], arr[mid]
            high -= 1
    return arr`;

const JAVA_SOURCE = `public class DutchNationalFlag {
    public static void dutchNationalFlag(int[] arr) {
        if (arr == null) return;
        int low = 0, mid = 0, high = arr.length - 1;
        while (mid <= high) {
            if (arr[mid] == 0) {
                int tmp = arr[low];
                arr[low] = arr[mid];
                arr[mid] = tmp;
                low++;
                mid++;
            } else if (arr[mid] == 1) {
                mid++;
            } else {
                int tmp = arr[mid];
                arr[mid] = arr[high];
                arr[high] = tmp;
                high--;
            }
        }
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(18, 5, 2, 2, 4),
  branchZero: makeCodeLines(23, 9, 6, 4, 6),
  branchOne: makeCodeLines(29, 13, 10, 8, 12),
  branchTwo: makeCodeLines(32, 16, 13, 11, 15),
  complete: makeCodeLines(38, 19, 17, 13, 20),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  minValue: 0,
  maxValue: 2,
  allowNegative: false,
  requiresDutchFlagValues: true,
  supportsDutchFlagPreset: true,
  restrictionNote:
    'Strictly accepts only values in {0, 1, 2}. Supports both Dutch National Flag (Red/White/Blue) and Sort Colors (LeetCode 75) framing.',
};

export const dutchNationalFlagAdapter = {
  id: 'dutch-national-flag',
  name: 'Dutch National Flag / Sort Colors',
  category: 'two-pointers',
  primaryCategory: 'Partitioning',
  categoryTags: [TwoPointerCategoryTag.PARTITIONING],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.PARTITION_REGIONS,
  canonicalCPath: 'implementations/c/dutch_national_flag.c',
  canonicalCNames: ['dutchNationalFlag'],
  description:
    'Partitions values from {0, 1, 2} in a single O(n) pass using low, mid, and high boundaries maintaining four contiguous region invariants.',
  defaultInput: { array: [2, 0, 2, 1, 1, 0, 2, 1, 0], variant: 'dnf' },
  presets: [
    { label: 'Dutch National Flag (0 / 1 / 2)', input: { array: [2, 0, 2, 1, 1, 0, 2, 1, 0], variant: 'dnf' } },
    { label: 'Sort Colors (LeetCode 75)', input: { array: [2, 0, 2, 1, 1, 0], variant: 'sort-colors' } },
    { label: 'Already Partitioned', input: { array: [0, 0, 1, 1, 2, 2], variant: 'dnf' } },
    { label: 'Reverse Band Order', input: { array: [2, 2, 1, 1, 0, 0], variant: 'sort-colors' } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('dutchFlag', 12, 91), variant: 'dnf' } },
  ],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    partitionRegionView: true,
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
    const variant = input?.variant === 'sort-colors' ? 'sort-colors' : 'dnf';
    const n = arr.length;

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;
    let partitionSwaps = 0;

    const buildStats = (low) => ({
      comparisons,
      swaps,
      reads,
      writes,
      custom: {
        pointerAdvances,
        partitionSwaps,
        partitionBoundary: low,
      },
    });

    const buildMeta = (low, mid, high) => ({
      visualizerKind: 'partition-regions',
      partitionMode: 'three-way',
      variant,
      low,
      mid,
      high,
      partitionBoundary: low,
      zeroRange: low > 0 ? [0, low - 1] : null,
      oneRange: mid > low ? [low, mid - 1] : null,
      unknownRange: mid <= high ? [mid, high] : null,
      twoRange: high < n - 1 ? [high + 1, n - 1] : null,
    });

    if (n <= 1) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: arr,
          finalizedIds: n === 1 ? [0] : [],
          pointers: [],
          explanation: `Array of length ${n} is already three-way partitioned.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(n === 1 && arr[0] === 0 ? 1 : 0),
          twoPointerMeta: buildMeta(0, n, n - 1),
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.PARTITION_REGIONS,
            outputArray: [...arr],
            partitionBoundary: n === 1 && arr[0] === 0 ? 1 : 0,
            summary: `Trivial 3-way partition on length ${n}.`,
          }),
        }),
      ];
    }

    const frames = [];
    let low = 0;
    let mid = 0;
    let high = n - 1;

    const activePointers = () => {
      const list = [];
      if (low < n) list.push({ name: 'low', index: low, role: 'low', color: 'rose' });
      if (mid < n) list.push({ name: 'mid', index: mid, role: 'mid', color: 'cyan' });
      if (high >= 0) list.push({ name: 'high', index: high, role: 'high', color: 'indigo' });
      return list;
    };

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: arr,
        pointers: activePointers(),
        explanation: `Initialize low = 0, mid = 0, high = ${high} (${variant === 'sort-colors' ? 'Sort Colors' : 'Dutch National Flag'}): [0..low-1]=0, [low..mid-1]=1, [mid..high]=unknown, [high+1..n-1]=2.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(low),
        twoPointerMeta: buildMeta(low, mid, high),
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.PARTITION_REGIONS,
          partitionBoundary: low,
        }),
      })
    );

    while (mid <= high) {
      reads += 1;
      comparisons += 1;
      const val = arr[mid];

      if (val === 0) {
        const swapNeeded = low !== mid;
        if (swapNeeded) {
          const tmp = arr[low];
          arr[low] = arr[mid];
          arr[mid] = tmp;
          swaps += 1;
          writes += 2;
          partitionSwaps += 1;
        }
        const swappedLow = low;
        const swappedMid = mid;
        low += 1;
        mid += 1;
        pointerAdvances += 2;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.PARTITION_STEP,
            state: arr,
            modifiedIds: swapNeeded ? [swappedLow, swappedMid] : [swappedLow],
            pointers: activePointers(),
            explanation: swapNeeded
              ? `arr[${swappedMid}] == 0: swap with arr[${swappedLow}] and advance low -> ${low}, mid -> ${mid}.`
              : `arr[${swappedMid}] == 0: already at 0-boundary, advance low -> ${low}, mid -> ${mid}.`,
            codeLine: CODE_LINES.branchZero.c,
            codeLines: CODE_LINES.branchZero,
            stats: buildStats(low),
            twoPointerMeta: buildMeta(low, mid, high),
          })
        );
      } else if (val === 1) {
        comparisons += 1;
        const prevMid = mid;
        mid += 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: arr,
            activeIds: [prevMid],
            pointers: activePointers(),
            explanation: `arr[${prevMid}] == 1: keep inside middle white region [low..mid-1] and advance mid -> ${mid}.`,
            codeLine: CODE_LINES.branchOne.c,
            codeLines: CODE_LINES.branchOne,
            stats: buildStats(low),
            twoPointerMeta: buildMeta(low, mid, high),
          })
        );
      } else {
        comparisons += 1;
        const swapNeeded = mid !== high;
        if (swapNeeded) {
          const tmp = arr[mid];
          arr[mid] = arr[high];
          arr[high] = tmp;
          swaps += 1;
          writes += 2;
          partitionSwaps += 1;
        }
        const swappedMid = mid;
        const swappedHigh = high;
        high -= 1;
        pointerAdvances += 1;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.PARTITION_STEP,
            state: arr,
            modifiedIds: swapNeeded ? [swappedMid, swappedHigh] : [swappedHigh],
            pointers: activePointers(),
            explanation: `arr[${swappedMid}] == 2: swap with arr[${swappedHigh}] and retreat high -> ${high}. Notice mid stays at ${mid} to inspect the swapped element.`,
            codeLine: CODE_LINES.branchTwo.c,
            codeLines: CODE_LINES.branchTwo,
            stats: buildStats(low),
            twoPointerMeta: buildMeta(low, mid, high),
          })
        );
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: arr,
        finalizedIds: Array.from({ length: n }, (_, i) => i),
        pointers: [],
        explanation: `Three-way partition complete! 0s in [0..${low - 1}], 1s in [${low}..${high}], 2s in [${high + 1}..${n - 1}].`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(low),
        twoPointerMeta: buildMeta(low, mid, high),
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.PARTITION_REGIONS,
          outputArray: [...arr],
          partitionBoundary: low,
          summary: `Partitioned [${arr.join(', ')}] in ${swaps} swap(s); 0s end at ${low}, 2s begin at ${high + 1}.`,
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
      bestNote: 'Single pass advancing mid forward or high backward',
      averageNote: '(high - mid) shrinks by 1 every iteration',
      worstNote: 'Exactly n classifications in one pass',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Strictly 3 integer pointers in-place',
    },
    explanation: 'Maintains four disjoint invariant zones so each element is classified in constant work across one pass.',
  },

  educationalDetails: {
    definition: 'Dijkstra’s 3-way partitioning algorithm sorting {0, 1, 2} values in-place in one linear pass (also known as Sort Colors / LeetCode 75).',
    coreIntuition: 'Keep 0s before low, 1s between low and mid, unclassified elements inside [mid..high], and 2s past high.',
    inputRequirements: 'Integers strictly drawn from {0, 1, 2}.',
    howItWorks: [
      'Initialize low = 0, mid = 0, high = n - 1.',
      'If arr[mid] == 0: swap arr[low] and arr[mid], then increment both low and mid.',
      'If arr[mid] == 1: simply increment mid.',
      'If arr[mid] == 2: swap arr[mid] and arr[high], decrement high, and do NOT increment mid because the incoming element from high is unseen.',
    ],
    properties: [
      { name: 'Single Pass In-Place', description: 'Beats two-pass counting approaches by finishing in one traversal with zero counters.' },
      { name: 'Four-Zone Invariant', description: 'Strict boundary separation guarantees termination when mid > high.' },
    ],
    invariant: 'arr[0..low-1]==0, arr[low..mid-1]==1, arr[high+1..n-1]==2, while arr[mid..high] remains unclassified.',
    pseudocode: `function dutchNationalFlag(arr, n):
  low = 0, mid = 0, high = n - 1
  while mid <= high:
    if arr[mid] == 0: swap(arr[low++], arr[mid++])
    else if arr[mid] == 1: mid++
    else: swap(arr[mid], arr[high--])`,
    advantages: ['Exact O(n) single pass, O(1) space.'],
    limitations: ['Restricted to 3 distinct key classes {0, 1, 2} (or 3-way pivot comparison).'],
    commonMistakes: ['Incrementing mid after swapping with high, skipping inspection of the element brought in from arr[high]!'],
    useCases: ['3-way QuickSort pivot partitioning', 'Priority / ternary classification streams'],
    relatedAlgorithms: ['Partition Array', '3-Way QuickSort'],
    comparisonWithOthers: 'Extends binary Partition Array from 2 regions (< pivot, >= pivot) to 3 distinct key bands.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
