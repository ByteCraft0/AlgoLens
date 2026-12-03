/**
 * @file containerWithMostWaterAdapter.js
 * Container With Most Water (Opposite-Direction Two Pointers) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/container_with_most_water.c?raw';

const CPP_SOURCE = `#include <algorithm>
#include <vector>

long long containerWithMostWater(const std::vector<int>& height) {
    if (height.size() < 2) return 0LL;
    int left = 0;
    int right = static_cast<int>(height.size()) - 1;
    long long maxArea = 0LL;
    while (left < right) {
        long long minH = std::min(static_cast<long long>(height[left]), static_cast<long long>(height[right]));
        long long area = minH * static_cast<long long>(right - left);
        maxArea = std::max(maxArea, area);
        if (height[left] <= height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxArea;
}`;

const JS_SOURCE = `function containerWithMostWater(height) {
    if (!Array.isArray(height) || height.length < 2) return 0;
    let left = 0;
    let right = height.length - 1;
    let maxArea = 0;
    while (left < right) {
        const minH = Math.min(height[left], height[right]);
        const area = minH * (right - left);
        if (area > maxArea) maxArea = area;
        if (height[left] <= height[right]) {
            left++;
        } else {
            right--;
        }
    }
    return maxArea;
}`;

const PYTHON_SOURCE = `def container_with_most_water(height):
    left, right = 0, len(height) - 1
    max_area = 0
    while left < right:
        min_h = min(height[left], height[right])
        area = min_h * (right - left)
        if area > max_area:
            max_area = area
        if height[left] <= height[right]:
            left += 1
        else:
            right -= 1
    return max_area`;

const JAVA_SOURCE = `public class ContainerWithMostWater {
    public static long containerWithMostWater(int[] height) {
        if (height == null || height.length < 2) return 0L;
        int left = 0;
        int right = height.length - 1;
        long maxArea = 0L;
        while (left < right) {
            long minH = Math.min((long) height[left], (long) height[right]);
            long area = minH * (long) (right - left);
            maxArea = Math.max(maxArea, area);
            if (height[left] <= height[right]) {
                left++;
            } else {
                right--;
            }
        }
        return maxArea;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(18, 6, 3, 2, 4),
  areaEval: makeCodeLines(25, 10, 7, 5, 8),
  bestUpdate: makeCodeLines(29, 12, 9, 7, 10),
  moveLeft: makeCodeLines(35, 14, 11, 10, 12),
  moveRight: makeCodeLines(37, 16, 13, 12, 14),
  complete: makeCodeLines(40, 19, 16, 13, 17),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  allowNegative: false,
  requiresNonNegative: true,
  restrictionNote: 'Requires non-negative integer heights (>= 0). Fewer than 2 lines yield area 0.',
};

export const containerWithMostWaterAdapter = {
  id: 'container-with-most-water',
  name: 'Container With Most Water',
  category: 'two-pointers',
  primaryCategory: 'Opposite-Direction',
  categoryTags: [TwoPointerCategoryTag.OPPOSITE_DIRECTION],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.MAX_AREA,
  canonicalCPath: 'implementations/c/container_with_most_water.c',
  canonicalCNames: ['containerWithMostWater'],
  description:
    'Finds two vertical lines maximizing enclosed water area min(h[L], h[R]) * (R - L) by discarding the limiting shorter wall each step.',
  defaultInput: { array: [1, 8, 6, 2, 5, 4, 8, 3, 7] },
  presets: [
    { label: 'Classic Peak Walls', input: { array: [1, 8, 6, 2, 5, 4, 8, 3, 7] } },
    { label: 'Wide Zeroes Plateau', input: { array: [4, 0, 2, 0, 9, 0, 5] } },
    { label: 'All Equal Heights', input: { array: [5, 5, 5, 5, 5, 5] } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('nonNegativeHeights', 12, 77) } },
  ],
  capabilities: {
    arrayView: false,
    cellViewToggle: false,
    containerView: true,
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
    let areaEvaluations = 0;
    let maxArea = 0;
    let bestLeft = -1;
    let bestRight = -1;

    const buildStats = (currentArea = null) => ({
      comparisons,
      swaps: 0,
      reads,
      writes: 0,
      custom: {
        pointerAdvances,
        areaEvaluations,
        currentArea,
        maxArea,
      },
    });

    if (n < 2) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: height,
          pointers: [],
          explanation: `With ${n} wall(s), no two-wall container can exist (maxArea = 0).`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(0),
          twoPointerMeta: {
            visualizerKind: 'container',
            left: 0,
            right: n - 1,
            maxArea: 0,
            bestPair: null,
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.MAX_AREA,
            maxArea: 0,
            bestPair: null,
            summary: 'Max container area is 0 (fewer than 2 walls).',
          }),
        }),
      ];
    }

    const frames = [];
    let left = 0;
    let right = n - 1;
    const eliminated = new Set();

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
        explanation: `Initialize container walls at L = 0 (h=${height[left]}) and R = ${right} (h=${height[right]}).`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(0),
        twoPointerMeta: {
          visualizerKind: 'container',
          left,
          right,
          currentArea: 0,
          maxArea: 0,
          bestPair: null,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.MAX_AREA,
          maxArea: 0,
          bestPair: null,
        }),
      })
    );

    while (left < right) {
      reads += 2;
      areaEvaluations += 1;
      const hLeft = height[left];
      const hRight = height[right];
      const minHeight = Math.min(hLeft, hRight);
      const width = right - left;
      const area = minHeight * width;
      comparisons += 1;
      const improved = area > maxArea || bestLeft === -1;

      if (improved && area > maxArea) {
        maxArea = area;
        bestLeft = left;
        bestRight = right;
      } else if (bestLeft === -1) {
        bestLeft = left;
        bestRight = right;
      }

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.AREA_EVAL,
          state: height,
          comparisonIds: [left, right],
          finalizedIds: bestLeft !== -1 ? [bestLeft, bestRight] : [],
          eliminatedIds: Array.from(eliminated),
          pointers: [
            { name: 'L', index: left, role: 'left', color: 'indigo' },
            { name: 'R', index: right, role: 'right', color: 'amber' },
          ],
          explanation: `Container [${left}, ${right}]: min(${hLeft}, ${hRight}) * (${right} - ${left}) = ${minHeight} * ${width} = ${area}. Best maxArea = ${maxArea}.`,
          codeLine: improved ? CODE_LINES.bestUpdate.c : CODE_LINES.areaEval.c,
          codeLines: improved ? CODE_LINES.bestUpdate : CODE_LINES.areaEval,
          stats: buildStats(area),
          twoPointerMeta: {
            visualizerKind: 'container',
            left,
            right,
            limitingHeight: minHeight,
            width,
            currentArea: area,
            maxArea,
            bestPair: [bestLeft, bestRight],
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'running',
            resultType: TwoPointerResultType.MAX_AREA,
            maxArea,
            bestPair: [bestLeft, bestRight],
          }),
        })
      );

      comparisons += 1;
      if (hLeft <= hRight) {
        eliminated.add(left);
        const prevLeft = left;
        left += 1;
        pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.POINTER_MOVE,
            state: height,
            activeIds: left < right ? [left, right] : [],
            finalizedIds: [bestLeft, bestRight],
            eliminatedIds: Array.from(eliminated),
            pointers:
              left < right
                ? [
                    { name: 'L', index: left, role: 'left', color: 'indigo' },
                    { name: 'R', index: right, role: 'right', color: 'amber' },
                  ]
                : [{ name: 'R', index: right, role: 'right', color: 'amber' }],
            explanation: `h[${prevLeft}] (${hLeft}) <= h[${right}] (${hRight}): wall at ${prevLeft} limits water height, so advance L -> ${left}.`,
            codeLine: CODE_LINES.moveLeft.c,
            codeLines: CODE_LINES.moveLeft,
            stats: buildStats(area),
            twoPointerMeta: {
              visualizerKind: 'container',
              left,
              right,
              limitingHeight: minHeight,
              width,
              currentArea: area,
              maxArea,
              bestPair: [bestLeft, bestRight],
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
            state: height,
            activeIds: left < right ? [left, right] : [],
            finalizedIds: [bestLeft, bestRight],
            eliminatedIds: Array.from(eliminated),
            pointers:
              left < right
                ? [
                    { name: 'L', index: left, role: 'left', color: 'indigo' },
                    { name: 'R', index: right, role: 'right', color: 'amber' },
                  ]
                : [{ name: 'L', index: left, role: 'left', color: 'indigo' }],
            explanation: `h[${prevRight}] (${hRight}) < h[${left}] (${hLeft}): wall at ${prevRight} limits water height, so retreat R -> ${right}.`,
            codeLine: CODE_LINES.moveRight.c,
            codeLines: CODE_LINES.moveRight,
            stats: buildStats(area),
            twoPointerMeta: {
              visualizerKind: 'container',
              left,
              right,
              limitingHeight: minHeight,
              width,
              currentArea: area,
              maxArea,
              bestPair: [bestLeft, bestRight],
            },
          })
        );
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: height,
        finalizedIds: [bestLeft, bestRight],
        eliminatedIds: Array.from(eliminated),
        pointers: [],
        explanation: `Complete! Maximum container area is ${maxArea} bounded by walls at indices [${bestLeft}, ${bestRight}] (heights ${height[bestLeft]}, ${height[bestRight]}).`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(maxArea),
        twoPointerMeta: {
          visualizerKind: 'container',
          left: bestLeft,
          right: bestRight,
          limitingHeight: Math.min(height[bestLeft], height[bestRight]),
          width: bestRight - bestLeft,
          currentArea: maxArea,
          maxArea,
          bestPair: [bestLeft, bestRight],
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.MAX_AREA,
          maxArea,
          bestPair: [bestLeft, bestRight],
          summary: `Max area = ${maxArea} between indices [${bestLeft}, ${bestRight}].`,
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
      bestNote: 'Always visits each line at most once inward',
      averageNote: 'n - 1 width-reducing steps',
      worstNote: 'n - 1 steps total',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant pointer and best-area state',
    },
    explanation:
      'Advancing the taller wall would shrink width while keeping height <= the shorter wall, so discarding the shorter boundary never misses the optimal pair.',
  },

  educationalDetails: {
    definition:
      'Given n non-negative wall heights, find two lines i < j forming a container with the x-axis that holds the maximum possible rectangular area min(h[i], h[j]) * (j - i).',
    coreIntuition:
      'Moving the taller wall strictly shrinks width while the shorter wall still caps the height. Only moving the shorter wall offers any chance to discover a taller limiting boundary.',
    inputRequirements: 'Non-negative integer wall heights (>= 0).',
    howItWorks: [
      'Place left = 0 and right = n - 1 at maximum width.',
      'Compute area = min(h[left], h[right]) * (right - left) and update maxArea if improved.',
      'Compare h[left] and h[right] and move the shorter boundary one step inward.',
      'Repeat until left == right.',
    ],
    properties: [
      { name: 'Greedy Elimination Proof', description: 'Discarding the shorter wall never eliminates a strictly better container anchored at that wall.' },
      { name: '64-Bit Safe Area', description: 'Multiplies width and height in long long / Number-safe integer space.' },
    ],
    invariant:
      'Any pair already involving an eliminated wall outside [left..right] has area <= maxArea recorded so far.',
    pseudocode: `function maxArea(height, n):
  left = 0, right = n - 1, maxArea = 0
  while left < right:
    area = min(height[left], height[right]) * (right - left)
    maxArea = max(maxArea, area)
    if height[left] <= height[right]: left += 1
    else: right -= 1
  return maxArea`,
    advantages: [
      'Solves an apparent O(n^2) pair-maximization problem in a single O(n) pass.',
      'O(1) extra memory.',
    ],
    limitations: [
      'Computes single open pair rectangle area rather than cumulative multi-bar trapped rainwater.',
    ],
    commonMistakes: [
      'Confusing Container With Most Water with Trapping Rain Water (intermediate bars do NOT displace container volume).',
      'Advancing the taller wall inward instead of the shorter one.',
    ],
    useCases: [
      'Maximum rectangle enclosure queries across discrete vertical barriers.',
    ],
    relatedAlgorithms: [
      'Trapping Rain Water (accumulates trapped water columns above every bar)',
      'Pair with Target Sum (opposite-direction pruning intuition)',
    ],
    comparisonWithOthers:
      'Beats brute-force O(n^2) inspection of all n(n-1)/2 pairs cleanly with O(n) single-pass pruning.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
