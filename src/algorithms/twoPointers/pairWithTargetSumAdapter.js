/**
 * @file pairWithTargetSumAdapter.js
 * Pair with Target Sum (Opposite-Direction Two Pointers) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/pair_with_target_sum.c?raw';

const CPP_SOURCE = `#include <utility>
#include <vector>

std::pair<int, int> pairWithTargetSum(const std::vector<int>& arr, long long target) {
    int left = 0;
    int right = static_cast<int>(arr.size()) - 1;
    while (left < right) {
        long long sum = static_cast<long long>(arr[left]) + static_cast<long long>(arr[right]);
        if (sum == target) {
            return {left, right};
        }
        if (sum < target) {
            left++;
        } else {
            right--;
        }
    }
    return {-1, -1};
}`;

const JS_SOURCE = `function pairWithTargetSum(arr, target) {
    let left = 0;
    let right = arr.length - 1;
    while (left < right) {
        const sum = arr[left] + arr[right];
        if (sum === target) {
            return [left, right];
        }
        if (sum < target) {
            left++;
        } else {
            right--;
        }
    }
    return [-1, -1];
}`;

const PYTHON_SOURCE = `def pair_with_target_sum(arr, target):
    left, right = 0, len(arr) - 1
    while left < right:
        current_sum = arr[left] + arr[right]
        if current_sum == target:
            return (left, right)
        if current_sum < target:
            left += 1
        else:
            right -= 1
    return (-1, -1)`;

const JAVA_SOURCE = `public class PairWithTargetSum {
    public static int[] pairWithTargetSum(int[] arr, long target) {
        if (arr == null || arr.length < 2) return new int[] { -1, -1 };
        int left = 0;
        int right = arr.length - 1;
        while (left < right) {
            long sum = (long) arr[left] + (long) arr[right];
            if (sum == target) {
                return new int[] { left, right };
            }
            if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[] { -1, -1 };
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(17, 5, 2, 2, 4),
  evalSum: makeCodeLines(20, 8, 5, 4, 7),
  found: makeCodeLines(24, 10, 7, 6, 9),
  moveLeft: makeCodeLines(27, 13, 10, 8, 12),
  moveRight: makeCodeLines(29, 15, 12, 10, 14),
  notFound: makeCodeLines(32, 18, 15, 11, 17),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  supportsTarget: true,
  supportsAllPairsMode: true,
  restrictionNote:
    'Requires an ascending sorted integer array (0 to 50 elements) and finite integer target.',
};

export const pairWithTargetSumAdapter = {
  id: 'pair-with-target-sum',
  name: 'Pair with Target Sum',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.TARGET_PAIR,
  canonicalCPath: 'implementations/c/pair_with_target_sum.c',
  canonicalCNames: ['pairWithTargetSum'],
  description:
    'Converges inward pointers from both ends of a sorted array to find indices (left, right) whose sum equals target in O(n) time.',
  defaultInput: {
    array: [-4, -1, 2, 5, 7, 11, 15],
    target: 10,
    findAllPairs: false,
  },
  presets: [
    {
      label: 'Default Matching Pair',
      input: { array: [-4, -1, 2, 5, 7, 11, 15], target: 10, findAllPairs: false },
    },
    {
      label: 'Duplicates + Negatives (All Pairs)',
      input: { array: [-3, -1, 0, 2, 2, 4, 4, 7], target: 4, findAllPairs: true },
    },
    {
      label: 'Missing Target',
      input: { array: [1, 3, 6, 10, 15, 22], target: 20, findAllPairs: false },
    },
    {
      label: 'Deterministic Seed 12',
      input: {
        array: generateTwoPointerDataset('sorted', 12, 101),
        target: 8,
        findAllPairs: false,
      },
    },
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
      target: Number(input?.target),
      constraints: INPUT_CONSTRAINTS,
    });
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    const findAllPairs = Boolean(input?.findAllPairs);
    const n = arr.length;

    let comparisons = 0;
    let reads = 0;
    let pointerAdvances = 0;
    let sumEvaluations = 0;
    let duplicatesSkipped = 0;
    const foundPairs = [];

    const buildStats = (currentSum = null) => ({
      comparisons,
      swaps: 0,
      reads,
      writes: 0,
      custom: {
        pointerAdvances,
        sumEvaluations,
        duplicatesSkipped,
        matchesFound: foundPairs.length,
        currentSum,
      },
    });

    if (n < 2) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.NOT_FOUND,
          state: arr,
          pointers: [],
          explanation: `Array length ${n} cannot form a two-element pair for target ${target}.`,
          codeLine: CODE_LINES.notFound.c,
          codeLines: CODE_LINES.notFound,
          stats: buildStats(null),
          twoPointerMeta: {
            target,
            visualizerKind: 'target-pair',
            findAllPairs,
            foundPairs: [],
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'not-found',
            resultType: TwoPointerResultType.TARGET_PAIR,
            found: false,
            pairs: [],
            summary: `No pair sums to ${target} (need >= 2 elements).`,
          }),
        }),
      ];
    }

    const frames = [];
    let left = 0;
    let right = n - 1;
    const eliminated = new Set();

    const makePointers = () => [
      { name: 'L', index: left, role: 'left', color: 'indigo' },
      { name: 'R', index: right, role: 'right', color: 'amber' },
    ];

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: arr,
        activeIds: [left, right],
        pointers: makePointers(),
        explanation: `Initialize L = 0 (${arr[left]}) and R = ${right} (${arr[right]}) to search for sum ${target}.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(null),
        twoPointerMeta: {
          target,
          left,
          right,
          findAllPairs,
          foundPairs: [],
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.TARGET_PAIR,
          found: false,
          pairs: [],
        }),
      })
    );

    while (left < right) {
      reads += 2;
      sumEvaluations += 1;
      comparisons += 1;
      const sum = arr[left] + arr[right];

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.SUM_EVAL,
          state: arr,
          comparisonIds: [left, right],
          eliminatedIds: Array.from(eliminated),
          pointers: makePointers(),
          explanation: `Evaluate arr[${left}] (${arr[left]}) + arr[${right}] (${arr[right]}) = ${sum} vs target ${target}.`,
          codeLine: CODE_LINES.evalSum.c,
          codeLines: CODE_LINES.evalSum,
          stats: buildStats(sum),
          twoPointerMeta: {
            target,
            left,
            right,
            currentSum: sum,
            findAllPairs,
            foundPairs: foundPairs.map((p) => ({ ...p })),
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'running',
            resultType: TwoPointerResultType.TARGET_PAIR,
            found: foundPairs.length > 0,
            pairs: foundPairs.map((p) => ({ ...p })),
          }),
        })
      );

      if (sum === target) {
        foundPairs.push({
          leftIndex: left,
          rightIndex: right,
          values: [arr[left], arr[right]],
        });

        if (!findAllPairs) {
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.FOUND,
              state: arr,
              finalizedIds: [left, right],
              eliminatedIds: Array.from(eliminated),
              pointers: makePointers(),
              explanation: `Match found: arr[${left}] (${arr[left]}) + arr[${right}] (${arr[right]}) == ${target}.`,
              codeLine: CODE_LINES.found.c,
              codeLines: CODE_LINES.found,
              stats: buildStats(sum),
              twoPointerMeta: {
                target,
                left,
                right,
                currentSum: sum,
                findAllPairs,
                foundPairs: foundPairs.map((p) => ({ ...p })),
              },
              twoPointerResult: buildTwoPointerResult({
                status: 'found',
                resultType: TwoPointerResultType.TARGET_PAIR,
                found: true,
                pairIndices: [left, right],
                pairValues: [arr[left], arr[right]],
                pairs: foundPairs.map((p) => ({ ...p })),
                count: 1,
                summary: `Found pair (${arr[left]}, ${arr[right]}) at indices [${left}, ${right}].`,
              }),
            })
          );
          return frames;
        }

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.MATCH_RECORD,
            state: arr,
            finalizedIds: [left, right],
            eliminatedIds: Array.from(eliminated),
            pointers: makePointers(),
            explanation: `Recorded pair [${left}, ${right}] = (${arr[left]}, ${arr[right]}) summing to ${target}. Advancing inward and skipping duplicates.`,
            codeLine: CODE_LINES.found.c,
            codeLines: CODE_LINES.found,
            stats: buildStats(sum),
            twoPointerMeta: {
              target,
              left,
              right,
              currentSum: sum,
              findAllPairs,
              foundPairs: foundPairs.map((p) => ({ ...p })),
            },
          })
        );

        const matchedLeft = arr[left];
        const matchedRight = arr[right];
        eliminated.add(left);
        eliminated.add(right);
        left += 1;
        right -= 1;
        pointerAdvances += 2;

        while (left < right && arr[left] === matchedLeft) {
          eliminated.add(left);
          left += 1;
          duplicatesSkipped += 1;
          pointerAdvances += 1;
        }
        while (left < right && arr[right] === matchedRight) {
          eliminated.add(right);
          right -= 1;
          duplicatesSkipped += 1;
          pointerAdvances += 1;
        }
      } else if (sum < target) {
        eliminated.add(left);
        const prevLeft = left;
        left += 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: arr,
            activeIds: left < right ? [left, right] : [],
            eliminatedIds: Array.from(eliminated),
            pointers: left < right ? makePointers() : [{ name: 'R', index: right, role: 'right', color: 'amber' }],
            explanation: `Sum ${sum} < ${target}: incrementing L from ${prevLeft} to ${left} because pairing arr[${prevLeft}] with smaller elements cannot reach ${target}.`,
            codeLine: CODE_LINES.moveLeft.c,
            codeLines: CODE_LINES.moveLeft,
            stats: buildStats(sum),
            twoPointerMeta: {
              target,
              left,
              right,
              currentSum: sum,
              findAllPairs,
              foundPairs: foundPairs.map((p) => ({ ...p })),
            },
          })
        );
      } else {
        eliminated.add(right);
        const prevRight = right;
        right -= 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: arr,
            activeIds: left < right ? [left, right] : [],
            eliminatedIds: Array.from(eliminated),
            pointers: left < right ? makePointers() : [{ name: 'L', index: left, role: 'left', color: 'indigo' }],
            explanation: `Sum ${sum} > ${target}: decrementing R from ${prevRight} to ${right} because pairing arr[${prevRight}] with larger elements only increases the sum.`,
            codeLine: CODE_LINES.moveRight.c,
            codeLines: CODE_LINES.moveRight,
            stats: buildStats(sum),
            twoPointerMeta: {
              target,
              left,
              right,
              currentSum: sum,
              findAllPairs,
              foundPairs: foundPairs.map((p) => ({ ...p })),
            },
          })
        );
      }
    }

    const foundAny = foundPairs.length > 0;
    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: foundAny ? OperationType.COMPLETE : OperationType.NOT_FOUND,
        state: arr,
        finalizedIds: foundAny ? foundPairs.flatMap((p) => [p.leftIndex, p.rightIndex]) : [],
        eliminatedIds: Array.from(eliminated),
        pointers: [],
        explanation: foundAny
          ? `Pointers crossed (L=${left}, R=${right}). Found ${foundPairs.length} unique target pair(s).`
          : `Pointers met/crossed (L=${left}, R=${right}) without finding any pair summing to ${target}.`,
        codeLine: CODE_LINES.notFound.c,
        codeLines: CODE_LINES.notFound,
        stats: buildStats(null),
        twoPointerMeta: {
          target,
          left,
          right,
          findAllPairs,
          foundPairs: foundPairs.map((p) => ({ ...p })),
        },
        twoPointerResult: buildTwoPointerResult({
          status: foundAny ? 'found' : 'not-found',
          resultType: TwoPointerResultType.TARGET_PAIR,
          found: foundAny,
          ...(foundAny
            ? {
                pairIndices: [foundPairs[0].leftIndex, foundPairs[0].rightIndex],
                pairValues: foundPairs[0].values,
              }
            : {}),
          pairs: foundPairs.map((p) => ({ ...p })),
          count: foundPairs.length,
          summary: foundAny
            ? `Collected ${foundPairs.length} unique pair(s) summing to ${target}.`
            : `No pair sums to ${target}.`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(1)',
      average: 'O(n)',
      worst: 'O(n)',
      bestNote: 'Outer endpoints immediately equal target',
      averageNote: 'Single inward scan shrinking distance (right - left) every step',
      worstNote: 'Pointers meet after visiting n elements',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Only left and right integer cursors plus widened sum accumulator',
    },
    explanation:
      'Because the input array is sorted ascending, comparing arr[left] + arr[right] against target safely eliminates one endpoint per step without revisiting pairs.',
  },

  educationalDetails: {
    definition:
      'Opposite-direction Two Pointers solves sorted Pair Sum by narrowing a boundary interval [left, right] from both extremes simultaneously.',
    coreIntuition:
      'If arr[left] + arr[right] < target, even pairing arr[left] with the largest available element arr[right] is still too small, so arr[left] can safely be discarded.',
    inputRequirements: 'Requires a sorted ascending integer array and a finite integer target.',
    howItWorks: [
      'Initialize left = 0 and right = n - 1.',
      'Compute widened sum = arr[left] + arr[right].',
      'If sum == target, report the matching pair (or record and advance both pointers when collecting all unique pairs).',
      'If sum < target, increment left to increase the sum; otherwise decrement right to decrease it.',
    ],
    properties: [
      { name: 'Monotonic Window Shrinkage', description: 'Gap (right - left) strictly decreases by at least 1 each step.' },
      { name: 'Overflow Safe', description: 'Casts operands to 64-bit integers before addition in C/C++/Java.' },
      { name: 'Zero Extra Index Table', description: 'Avoids the O(n) hash map space needed for unsorted inputs.' },
    ],
    invariant:
      'At the start of each iteration, no discarded index outside [left..right] can form a valid target pair with any element remaining inside [left..right].',
    pseudocode: `function pairWithTargetSum(arr, n, target):
  left = 0, right = n - 1
  while left < right:
    sum = arr[left] + arr[right]
    if sum == target: return (left, right)
    if sum < target: left += 1
    else: right -= 1
  return (-1, -1)`,
    advantages: [
      'O(n) worst-case time vs O(n^2) brute force.',
      'O(1) auxiliary space when array is already sorted.',
    ],
    limitations: [
      'Requires sorted order; unsorted inputs must be sorted first in O(n log n) or solved via a hash set.',
    ],
    commonMistakes: [
      'Using left <= right instead of left < right, pairing an element with itself.',
      'Using 32-bit int addition arr[left] + arr[right] on large values causing signed overflow.',
    ],
    useCases: [
      '2Sum on sorted arrays and inner loop kernel of 3Sum / 4Sum.',
      'Sliding balance / budget pair allocation queries.',
    ],
    relatedAlgorithms: [
      'Three Sum (applies Pair Sum as inner O(n) pass per fixed anchor)',
      'Container With Most Water (same inward elimination intuition)',
    ],
    comparisonWithOthers:
      'Outperforms Binary Search per index (O(n log n)) when array is already sorted, achieving linear time.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
