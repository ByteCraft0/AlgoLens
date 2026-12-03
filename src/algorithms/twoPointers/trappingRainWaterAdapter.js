/**
 * @file trappingRainWaterAdapter.js
 * Trapping Rain Water (Opposite-Direction Two-Pointer Envelope) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/trapping_rain_water.c?raw';

const CPP_SOURCE = `#include <vector>

long long trappingRainWater(const std::vector<int>& height) {
    if (height.size() < 3) return 0LL;
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    long long leftMax = 0LL;
    long long rightMax = 0LL;
    long long totalWater = 0LL;
    while (left < right) {
        if (height[left] <= height[right]) {
            if (height[left] >= leftMax) {
                leftMax = height[left];
            } else {
                totalWater += leftMax - height[left];
            }
            left++;
        } else {
            if (height[right] >= rightMax) {
                rightMax = height[right];
            } else {
                totalWater += rightMax - height[right];
            }
            right--;
        }
    }
    return totalWater;
}`;

const JS_SOURCE = `function trappingRainWater(height) {
    if (!Array.isArray(height) || height.length < 3) return 0;
    let left = 0;
    let right = height.length - 1;
    let leftMax = 0;
    let rightMax = 0;
    let totalWater = 0;
    while (left < right) {
        if (height[left] <= height[right]) {
            if (height[left] >= leftMax) {
                leftMax = height[left];
            } else {
                totalWater += leftMax - height[left];
            }
            left++;
        } else {
            if (height[right] >= rightMax) {
                rightMax = height[right];
            } else {
                totalWater += rightMax - height[right];
            }
            right--;
        }
    }
    return totalWater;
}`;

const PYTHON_SOURCE = `def trapping_rain_water(height):
    if len(height) < 3:
        return 0
    left, right = 0, len(height) - 1
    left_max = right_max = total_water = 0
    while left < right:
        if height[left] <= height[right]:
            if height[left] >= left_max:
                left_max = height[left]
            else:
                total_water += left_max - height[left]
            left += 1
        else:
            if height[right] >= right_max:
                right_max = height[right]
            else:
                total_water += right_max - height[right]
            right -= 1
    return total_water`;

const JAVA_SOURCE = `public class TrappingRainWater {
    public static long trappingRainWater(int[] height) {
        if (height == null || height.length < 3) return 0L;
        int left = 0;
        int right = height.length - 1;
        long leftMax = 0L;
        long rightMax = 0L;
        long totalWater = 0L;
        while (left < right) {
            if (height[left] <= height[right]) {
                if (height[left] >= leftMax) {
                    leftMax = height[left];
                } else {
                    totalWater += leftMax - height[left];
                }
                left++;
            } else {
                if (height[right] >= rightMax) {
                    rightMax = height[right];
                } else {
                    totalWater += rightMax - height[right];
                }
                right--;
            }
        }
        return totalWater;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(18, 6, 4, 4, 4),
  leftBranch: makeCodeLines(24, 11, 9, 7, 10),
  rightBranch: makeCodeLines(31, 18, 16, 14, 17),
  complete: makeCodeLines(39, 27, 25, 19, 26),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  allowNegative: false,
  requiresNonNegative: true,
  restrictionNote:
    'Requires non-negative integer elevation heights (>= 0). Fewer than 3 bars traps 0 units.',
};

export const trappingRainWaterAdapter = {
  id: 'trapping-rain-water',
  name: 'Trapping Rain Water',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.TRAPPED_WATER,
  canonicalCPath: 'implementations/c/trapping_rain_water.c',
  canonicalCNames: ['trappingRainWater'],
  description:
    'Accumulates total trapped rainwater above every elevation bar in O(n) time and O(1) space using monotonic leftMax and rightMax bounds.',
  defaultInput: { array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] },
  presets: [
    { label: 'Classic Basins', input: { array: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] } },
    { label: 'Deep Central Valley', input: { array: [4, 2, 0, 3, 2, 5] } },
    { label: 'Monotonic Slope (0 Water)', input: { array: [1, 2, 3, 4, 5, 6] } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('nonNegativeHeights', 12, 55) } },
  ],
  capabilities: {
    arrayView: false,
    cellViewToggle: false,
    rainWaterView: true,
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
    const height = Array.isArray(input?.array) ? [...input.array] : [];
    const n = height.length;

    let comparisons = 0;
    let reads = 0;
    let pointerAdvances = 0;
    let waterSteps = 0;
    let totalWater = 0;

    const buildStats = () => ({
      comparisons,
      swaps: 0,
      reads,
      writes: 0,
      custom: {
        pointerAdvances,
        waterSteps,
        waterAccumulated: totalWater,
      },
    });

    const waterLevels = new Array(n).fill(0);

    if (n < 3) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: height,
          pointers: [],
          explanation: `Elevation length ${n} cannot enclose a depression (totalWater = 0).`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(),
          twoPointerMeta: {
            visualizerKind: 'rain-water',
            leftMax: 0,
            rightMax: 0,
            waterLevels,
            totalWater: 0,
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.TRAPPED_WATER,
            totalWater: 0,
            summary: 'Total trapped water = 0 units (need >= 3 bars).',
          }),
        }),
      ];
    }

    const frames = [];
    let left = 0;
    let right = n - 1;
    let leftMax = 0;
    let rightMax = 0;
    const finalized = new Set();

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: height,
        activeIds: [left, right],
        pointers: [
          { name: 'L', index: left, role: 'left', color: 'indigo' },
          { name: 'R', index: right, role: 'right', color: 'amber' },
        ],
        explanation: `Initialize L = 0, R = ${right}, leftMax = 0, rightMax = 0.`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(),
        twoPointerMeta: {
          visualizerKind: 'rain-water',
          left,
          right,
          leftMax,
          rightMax,
          waterLevels: [...waterLevels],
          totalWater: 0,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.TRAPPED_WATER,
          totalWater: 0,
        }),
      })
    );

    while (left < right) {
      reads += 2;
      comparisons += 2;
      const hLeft = height[left];
      const hRight = height[right];

      if (hLeft <= hRight) {
        let added = 0;
        if (hLeft >= leftMax) {
          leftMax = hLeft;
        } else {
          added = leftMax - hLeft;
          waterLevels[left] = added;
          totalWater += added;
        }
        waterSteps += 1;
        finalized.add(left);
        const processedIdx = left;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.WATER_CALC,
            state: height,
            activeIds: [processedIdx],
            comparisonIds: [left, right],
            finalizedIds: Array.from(finalized),
            pointers: [
              { name: 'L', index: left, role: 'left', color: 'indigo' },
              { name: 'R', index: right, role: 'right', color: 'amber' },
            ],
            explanation:
              added > 0
                ? `h[${processedIdx}] (${hLeft}) <= h[${right}] (${hRight}): right wall guarantees min(leftMax=${leftMax}, rightMax) = ${leftMax}; add ${added} water unit(s).`
                : `h[${processedIdx}] (${hLeft}) <= h[${right}] (${hRight}): update leftMax = ${leftMax} (0 water above peak bar).`,
            codeLine: CODE_LINES.leftBranch.c,
            codeLines: CODE_LINES.leftBranch,
            stats: buildStats(),
            twoPointerMeta: {
              visualizerKind: 'rain-water',
              left,
              right,
              processedIndex: processedIdx,
              addedWater: added,
              leftMax,
              rightMax,
              waterLevels: [...waterLevels],
              totalWater,
            },
            twoPointerResult: buildTwoPointerResult({
              status: 'running',
              resultType: TwoPointerResultType.TRAPPED_WATER,
              totalWater,
            }),
          })
        );

        left += 1;
        pointerAdvances += 1;
      } else {
        let added = 0;
        if (hRight >= rightMax) {
          rightMax = hRight;
        } else {
          added = rightMax - hRight;
          waterLevels[right] = added;
          totalWater += added;
        }
        waterSteps += 1;
        finalized.add(right);
        const processedIdx = right;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.WATER_CALC,
            state: height,
            activeIds: [processedIdx],
            comparisonIds: [left, right],
            finalizedIds: Array.from(finalized),
            pointers: [
              { name: 'L', index: left, role: 'left', color: 'indigo' },
              { name: 'R', index: right, role: 'right', color: 'amber' },
            ],
            explanation:
              added > 0
                ? `h[${processedIdx}] (${hRight}) < h[${left}] (${hLeft}): left wall guarantees rightMax = ${rightMax} bounds water; add ${added} unit(s).`
                : `h[${processedIdx}] (${hRight}) < h[${left}] (${hLeft}): update rightMax = ${rightMax} (0 water above peak bar).`,
            codeLine: CODE_LINES.rightBranch.c,
            codeLines: CODE_LINES.rightBranch,
            stats: buildStats(),
            twoPointerMeta: {
              visualizerKind: 'rain-water',
              left,
              right,
              processedIndex: processedIdx,
              addedWater: added,
              leftMax,
              rightMax,
              waterLevels: [...waterLevels],
              totalWater,
            },
            twoPointerResult: buildTwoPointerResult({
              status: 'running',
              resultType: TwoPointerResultType.TRAPPED_WATER,
              totalWater,
            }),
          })
        );

        right -= 1;
        pointerAdvances += 1;
      }
    }

    finalized.add(left);
    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: height,
        finalizedIds: Array.from(finalized),
        pointers: [{ name: 'L/R', index: left, role: 'done', color: 'emerald' }],
        explanation: `Complete! Total trapped rainwater across all columns = ${totalWater} units.`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(),
        twoPointerMeta: {
          visualizerKind: 'rain-water',
          left,
          right,
          leftMax,
          rightMax,
          waterLevels: [...waterLevels],
          totalWater,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.TRAPPED_WATER,
          totalWater,
          summary: `Total trapped rainwater = ${totalWater} units.`,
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
      bestNote: 'Single inward pass accumulating water bar by bar',
      averageNote: 'Each bar finalized exactly once',
      worstNote: 'n - 1 iterations',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Eliminates O(n) prefix/suffix height tables',
    },
    explanation:
      'Whenever h[left] <= h[right], leftMax is guaranteed to be <= max right wall, so left water level max(0, leftMax - h[left]) is known immediately.',
  },

  educationalDetails: {
    definition:
      'Computes total water units trapped above elevation bars after rainfall: sum_i max(0, min(prefixMax[i], suffixMax[i]) - height[i]).',
    coreIntuition:
      'At whichever pointer currently sees the shorter boundary wall, the opposite wall guarantees a retaining barrier at least as tall as the shorter running maximum.',
    inputRequirements: 'Non-negative integer heights (>= 0).',
    howItWorks: [
      'Maintain left = 0, right = n - 1, leftMax = 0, rightMax = 0.',
      'Compare h[left] and h[right] to process the side bounded by the shorter wall.',
      'If h[left] <= h[right], update leftMax or accumulate leftMax - h[left], then left++.',
      'Otherwise update rightMax or accumulate rightMax - h[right], then right--.',
    ],
    properties: [
      { name: 'Constant Auxiliary Space', description: 'Avoids allocating prefixMax[] and suffixMax[] arrays.' },
      { name: 'Column-Wise Finalization', description: 'Each column level is finalized once and never revisited.' },
    ],
    invariant:
      'At any step, leftMax = max_{k < left} h[k] and rightMax = max_{k > right} h[k]; processing the shorter side ensures min(prefixMax, suffixMax) equals that side’s running maximum.',
    pseudocode: `function trap(height, n):
  left = 0, right = n - 1, leftMax = 0, rightMax = 0, water = 0
  while left < right:
    if height[left] <= height[right]:
      leftMax = max(leftMax, height[left])
      water += leftMax - height[left]
      left += 1
    else:
      rightMax = max(rightMax, height[right])
      water += rightMax - height[right]
      right -= 1
  return water`,
    advantages: [
      'Reduces DP auxiliary memory from O(n) to O(1) while retaining O(n) single-pass speed.',
    ],
    limitations: [
      'Requires non-negative discrete bar heights.',
    ],
    commonMistakes: [
      'Forgetting to check both h[left] <= h[right] AND h[left] >= leftMax cleanly.',
      'Using global container width instead of column-by-column depth.',
    ],
    useCases: [
      'Topographical elevation water retention modeling.',
    ],
    relatedAlgorithms: [
      'Container With Most Water (two-wall open area optimization)',
    ],
    comparisonWithOthers:
      'Shares O(n) speed with prefix-suffix DP and monotonic stacks while minimizing extra storage to O(1).',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
