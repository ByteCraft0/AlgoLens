/**
 * @file threeSumAdapter.js
 * Three Sum (Stage 1 Explicit Sort Preprocessing + Stage 2 Fixed Anchor & Opposite Pointers)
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
  runSortPreprocessingWithFrames,
} from './twoPointerAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/three_sum.c?raw';

const CPP_SOURCE = `#include <vector>

static void insertionSort(std::vector<int>& arr) {
    for (int i = 1; i < static_cast<int>(arr.size()); i++) {
        int key = arr[i], j = i - 1;
        while (j >= 0 && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

std::vector<std::vector<int>> threeSum(std::vector<int> arr, long long target) {
    insertionSort(arr);
    std::vector<std::vector<int>> res;
    int n = static_cast<int>(arr.size());
    for (int i = 0; i < n - 2; i++) {
        if (i > 0 && arr[i] == arr[i - 1]) continue;
        int left = i + 1, right = n - 1;
        while (left < right) {
            long long sum = static_cast<long long>(arr[i]) + arr[left] + arr[right];
            if (sum == target) {
                res.push_back({arr[i], arr[left], arr[right]});
                while (left < right && arr[left] == arr[left + 1]) left++;
                while (left < right && arr[right] == arr[right - 1]) right--;
                left++; right--;
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
    }
    return res;
}`;

const JS_SOURCE = `function insertionSortAscending(arr) {
    for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

function threeSum(nums, target = 0) {
    const arr = [...nums];
    insertionSortAscending(arr);
    const res = [];
    for (let i = 0; i < arr.length - 2; i++) {
        if (i > 0 && arr[i] === arr[i - 1]) continue;
        let left = i + 1;
        let right = arr.length - 1;
        while (left < right) {
            const sum = arr[i] + arr[left] + arr[right];
            if (sum === target) {
                res.push([arr[i], arr[left], arr[right]]);
                while (left < right && arr[left] === arr[left + 1]) left++;
                while (left < right && arr[right] === arr[right - 1]) right--;
                left++;
                right--;
            } else if (sum < target) {
                left++;
            } else {
                right--;
            }
        }
    }
    return res;
}`;

const PYTHON_SOURCE = `def _insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key

def three_sum(nums, target=0):
    arr = list(nums)
    _insertion_sort(arr)
    res = []
    for i in range(len(arr) - 2):
        if i > 0 and arr[i] == arr[i - 1]:
            continue
        left, right = i + 1, len(arr) - 1
        while left < right:
            s = arr[i] + arr[left] + arr[right]
            if s == target:
                res.append([arr[i], arr[left], arr[right]])
                while left < right and arr[left] == arr[left + 1]:
                    left += 1
                while left < right and arr[right] == arr[right - 1]:
                    right -= 1
                left += 1
                right -= 1
            elif s < target:
                left += 1
            else:
                right -= 1
    return res`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class ThreeSum {
    private static void insertionSort(int[] arr) {
        for (int i = 1; i < arr.length; i++) {
            int key = arr[i], j = i - 1;
            while (j >= 0 && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    public static List<int[]> threeSum(int[] nums, long target) {
        List<int[]> res = new ArrayList<>();
        if (nums == null || nums.length < 3) return res;
        int[] arr = nums.clone();
        insertionSort(arr);
        for (int i = 0; i < arr.length - 2; i++) {
            if (i > 0 && arr[i] == arr[i - 1]) continue;
            int left = i + 1, right = arr.length - 1;
            while (left < right) {
                long sum = (long) arr[i] + arr[left] + arr[right];
                if (sum == target) {
                    res.add(new int[] { arr[i], arr[left], arr[right] });
                    while (left < right && arr[left] == arr[left + 1]) left++;
                    while (left < right && arr[right] == arr[right - 1]) right--;
                    left++; right--;
                } else if (sum < target) {
                    left++;
                } else {
                    right--;
                }
            }
        }
        return res;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(35, 13, 15, 12, 16),
  anchorSkip: makeCodeLines(39, 16, 18, 15, 19),
  evalSum: makeCodeLines(45, 19, 22, 19, 22),
  record: makeCodeLines(47, 21, 24, 21, 24),
  moveLeft: makeCodeLines(58, 26, 30, 29, 29),
  moveRight: makeCodeLines(60, 28, 32, 31, 31),
  complete: makeCodeLines(66, 32, 36, 32, 35),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 20,
  requiresSorted: false,
  supportsTarget: true,
  restrictionNote:
    'Unsorted input allowed (capped at 20 elements so explicit sort preprocessing + O(n^2) search fit comfortably in frames).',
};

export const threeSumAdapter = {
  id: 'three-sum',
  name: 'Three Sum',
  category: 'two-pointers',
  primaryCategory: 'Multi-Pointer Sum',
  categoryTags: [TwoPointerCategoryTag.MULTI_POINTER],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.UNIQUE_TRIPLETS,
  canonicalCPath: 'implementations/c/three_sum.c',
  canonicalCNames: ['threeSum'],
  description:
    'Combines explicit Insertion Sort preprocessing with fixed anchor i and opposite-direction (L, R) pointers to discover all unique triplets summing to target.',
  defaultInput: { array: [-1, 0, 1, 2, -1, -4], target: 0 },
  presets: [
    { label: 'Classic Zero Sum', input: { array: [-1, 0, 1, 2, -1, -4], target: 0 } },
    { label: 'All Equal Triplet [-3, -3, -3]', input: { array: [-3, -3, -3, -3, -3], target: -9 } },
    { label: 'No Matching Triplets', input: { array: [1, 2, 4, 8, 16], target: 0 } },
    { label: 'Deterministic Seed 10', input: { array: generateTwoPointerDataset('unsorted', 10, 44), target: 0 } },
  ],
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    combinationResultsView: true,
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
    const raw = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    const n = raw.length;

    const stats = {
      comparisons: 0,
      swaps: 0,
      reads: 0,
      writes: 0,
      custom: {
        pointerAdvances: 0,
        sumEvaluations: 0,
        duplicatesSkipped: 0,
        matchesFound: 0,
        matchesRecorded: 0,
        currentSum: null,
        preprocessingComparisons: 0,
        preprocessingSwaps: 0,
        preprocessingReads: 0,
        preprocessingWrites: 0,
      },
    };

    if (n < 3) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.NOT_FOUND,
          state: raw,
          pointers: [],
          explanation: `Array length ${n} cannot form a 3-element triplet summing to ${target}.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats,
          twoPointerMeta: {
            visualizerKind: 'combination-results',
            target,
            stage: 'search',
            results: [],
          },
          twoPointerResult: buildTwoPointerResult({
            status: 'not-found',
            resultType: TwoPointerResultType.UNIQUE_TRIPLETS,
            found: false,
            triplets: [],
            count: 0,
            summary: `Found 0 triplets (need >= 3 elements).`,
          }),
        }),
      ];
    }

    const frames = [];
    const working = runSortPreprocessingWithFrames({
      inputValues: raw,
      codeLines: CODE_LINES.init,
      frames,
      stats,
      resultType: TwoPointerResultType.UNIQUE_TRIPLETS,
      buildTwoPointerResultFn: buildTwoPointerResult,
    });

    const arr = working.map((item) => item.value);
    const tags = working.map((item) => item.tag);
    const origins = working.map((item) => item.initialIndex);
    const triplets = [];

    for (let i = 0; i < n - 2; i++) {
      if (i > 0 && arr[i] === arr[i - 1]) {
        stats.comparisons += 1;
        stats.custom.duplicatesSkipped += 1;
        stats.custom.pointerAdvances += 1;
        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.DUPLICATE_SKIP,
            state: arr,
            eliminatedIds: [i],
            pointers: [{ name: 'i', index: i, role: 'anchor', color: 'purple' }],
            elementTags: tags,
            originIndices: origins,
            explanation: `Skip duplicate anchor i = ${i} (value ${arr[i]} == arr[${i - 1}]).`,
            codeLine: CODE_LINES.anchorSkip.c,
            codeLines: CODE_LINES.anchorSkip,
            stats,
            twoPointerMeta: {
              visualizerKind: 'combination-results',
              target,
              stage: 'search',
              stageLabel: 'Stage 2: Multi-Pointer Search',
              results: triplets.map((t) => [...t]),
            },
          })
        );
        continue;
      }

      let left = i + 1;
      let right = n - 1;

      while (left < right) {
        stats.reads += 3;
        stats.comparisons += 1;
        stats.custom.sumEvaluations += 1;
        const sum = arr[i] + arr[left] + arr[right];
        stats.custom.currentSum = sum;

        const ptrs = [
          { name: 'i', index: i, role: 'anchor', color: 'purple' },
          { name: 'L', index: left, role: 'left', color: 'indigo' },
          { name: 'R', index: right, role: 'right', color: 'amber' },
        ];

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.SUM_EVAL,
            state: arr,
            comparisonIds: [i, left, right],
            pointers: ptrs,
            elementTags: tags,
            originIndices: origins,
            explanation: `Evaluate (${arr[i]}, ${arr[left]}, ${arr[right]}) at [${i}, ${left}, ${right}] -> sum = ${sum} vs target ${target}.`,
            codeLine: CODE_LINES.evalSum.c,
            codeLines: CODE_LINES.evalSum,
            stats,
            twoPointerMeta: {
              visualizerKind: 'combination-results',
              target,
              stage: 'search',
              stageLabel: 'Stage 2: Multi-Pointer Search',
              currentSum: sum,
              results: triplets.map((t) => [...t]),
            },
          })
        );

        if (sum === target) {
          triplets.push([arr[i], arr[left], arr[right]]);
          stats.custom.matchesFound = triplets.length;
          stats.custom.matchesRecorded = triplets.length;

          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.MATCH_RECORD,
              state: arr,
              finalizedIds: [i, left, right],
              pointers: ptrs,
              elementTags: tags,
              originIndices: origins,
              explanation: `Recorded unique triplet #${triplets.length}: [${arr[i]}, ${arr[left]}, ${arr[right]}].`,
              codeLine: CODE_LINES.record.c,
              codeLines: CODE_LINES.record,
              stats,
              twoPointerMeta: {
                visualizerKind: 'combination-results',
                target,
                stage: 'search',
                stageLabel: 'Stage 2: Multi-Pointer Search',
                currentSum: sum,
                results: triplets.map((t) => [...t]),
              },
            })
          );

          let skippedThisTurn = 0;
          while (left < right && arr[left] === arr[left + 1]) {
            left += 1;
            skippedThisTurn += 1;
            stats.custom.duplicatesSkipped += 1;
            stats.custom.pointerAdvances += 1;
          }
          while (left < right && arr[right] === arr[right - 1]) {
            right -= 1;
            skippedThisTurn += 1;
            stats.custom.duplicatesSkipped += 1;
            stats.custom.pointerAdvances += 1;
          }
          if (skippedThisTurn > 0) {
            frames.push(
              createTwoPointerFrame({
                stepIndex: frames.length,
                operationType: OperationType.DUPLICATE_SKIP,
                state: arr,
                pointers: [
                  { name: 'i', index: i, role: 'anchor', color: 'purple' },
                  { name: 'L', index: left, role: 'left', color: 'indigo' },
                  { name: 'R', index: right, role: 'right', color: 'amber' },
                ],
                elementTags: tags,
                originIndices: origins,
                explanation: `Skipped ${skippedThisTurn} duplicate inner boundary element(s) before continuing.`,
                codeLine: CODE_LINES.record.c,
                codeLines: CODE_LINES.record,
                stats,
                twoPointerMeta: {
                  visualizerKind: 'combination-results',
                  target,
                  stage: 'search',
                  stageLabel: 'Stage 2: Multi-Pointer Search',
                  results: triplets.map((t) => [...t]),
                },
              })
            );
          }

          left += 1;
          right -= 1;
          stats.custom.pointerAdvances += 2;
        } else if (sum < target) {
          left += 1;
          stats.custom.pointerAdvances += 1;
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.POINTER_MOVE,
              state: arr,
              pointers:
                left < right
                  ? [
                      { name: 'i', index: i, role: 'anchor', color: 'purple' },
                      { name: 'L', index: left, role: 'left', color: 'indigo' },
                      { name: 'R', index: right, role: 'right', color: 'amber' },
                    ]
                  : [{ name: 'i', index: i, role: 'anchor', color: 'purple' }],
              elementTags: tags,
              originIndices: origins,
              explanation: `Sum ${sum} < ${target}: increment L -> ${left}.`,
              codeLine: CODE_LINES.moveLeft.c,
              codeLines: CODE_LINES.moveLeft,
              stats,
              twoPointerMeta: {
                visualizerKind: 'combination-results',
                target,
                stage: 'search',
                stageLabel: 'Stage 2: Multi-Pointer Search',
                currentSum: sum,
                results: triplets.map((t) => [...t]),
              },
            })
          );
        } else {
          right -= 1;
          stats.custom.pointerAdvances += 1;
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.POINTER_MOVE,
              state: arr,
              pointers:
                left < right
                  ? [
                      { name: 'i', index: i, role: 'anchor', color: 'purple' },
                      { name: 'L', index: left, role: 'left', color: 'indigo' },
                      { name: 'R', index: right, role: 'right', color: 'amber' },
                    ]
                  : [{ name: 'i', index: i, role: 'anchor', color: 'purple' }],
              elementTags: tags,
              originIndices: origins,
              explanation: `Sum ${sum} > ${target}: decrement R -> ${right}.`,
              codeLine: CODE_LINES.moveRight.c,
              codeLines: CODE_LINES.moveRight,
              stats,
              twoPointerMeta: {
                visualizerKind: 'combination-results',
                target,
                stage: 'search',
                stageLabel: 'Stage 2: Multi-Pointer Search',
                currentSum: sum,
                results: triplets.map((t) => [...t]),
              },
            })
          );
        }
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: triplets.length > 0 ? OperationType.COMPLETE : OperationType.NOT_FOUND,
        state: arr,
        pointers: [],
        elementTags: tags,
        originIndices: origins,
        explanation:
          triplets.length > 0
            ? `Complete! Discovered ${triplets.length} unique triplet(s) summing to ${target}.`
            : `Complete! No triplet in the array sums to ${target}.`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats,
        twoPointerMeta: {
          visualizerKind: 'combination-results',
          target,
          stage: 'complete',
          results: triplets.map((t) => [...t]),
        },
        twoPointerResult: buildTwoPointerResult({
          status: triplets.length > 0 ? 'found' : 'not-found',
          resultType: TwoPointerResultType.UNIQUE_TRIPLETS,
          found: triplets.length > 0,
          triplets: triplets.map((t) => [...t]),
          count: triplets.length,
          summary: `Found ${triplets.length} unique triplet(s) for target ${target}.`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n^2)',
      average: 'O(n^2)',
      worst: 'O(n^2)',
      bestNote: 'Explicit sort O(n^2) / O(n log n) followed by O(n^2) outer anchor + inner two-pointer scan',
      averageNote: 'Anchor loop n iterations * linear inner (L, R) convergence',
      worstNote: 'O(n^2) dominant phase',
    },
    space: {
      auxiliary: 'O(n)',
      auxiliaryNote: 'Working sorted copy + output triplet list (O(1) extra during two-pointer phase)',
    },
    explanation: 'Sorting enables duplicate skipping via adjacent equality and cuts 3Sum from O(n^3) brute force down to O(n^2).',
  },

  educationalDetails: {
    definition: 'Finds all unique value triplets [a, b, c] in an integer array such that a + b + c == target.',
    coreIntuition: 'First sort explicitly so duplicates become adjacent; then fix anchor a = sorted[i] and solve sorted 2Sum(target - a) on suffix [i+1..n-1].',
    inputRequirements: 'Any integer array up to 20 elements (sorted automatically in explicit Stage 1 preprocessing).',
    howItWorks: [
      'Stage 1: Sort a working copy of input ascending while preserving element identity tags.',
      'Stage 2: Loop anchor i from 0 to n - 3, skipping equal anchors sorted[i] == sorted[i - 1].',
      'Set left = i + 1 and right = n - 1, adjust pointers by sum vs target, and skip equal inner neighbors after each recorded match.',
    ],
    properties: [
      { name: 'Two-Stage Transparency', description: 'Tracks preprocessing sort metrics independently from two-pointer search metrics.' },
      { name: 'Value Uniqueness Guaranteed', description: 'Skips adjacent duplicates at both anchor i and boundaries left / right.' },
    ],
    invariant: 'For every completed anchor index k < i, all unique triplets beginning with sorted[k] have been emitted.',
    pseudocode: `function threeSum(nums, target):
  sort(nums)
  for i = 0 to n - 3:
    if i > 0 and nums[i] == nums[i - 1]: continue
    left = i + 1, right = n - 1
    while left < right:
      sum = nums[i] + nums[left] + nums[right]
      if sum == target: record & skip duplicates
      else if sum < target: left += 1
      else: right -= 1`,
    advantages: ['Eliminates hash-table tuple deduplication by relying on sorted duplicate skipping.'],
    limitations: ['Capped at 20 items in live visualizer to keep detailed step-by-step playback crisp.'],
    commonMistakes: ['Forgetting to sort before skipping duplicates.', 'Skipping only i duplicates while neglecting left/right duplicates.'],
    useCases: ['Combinatorial balance queries and K-Sum reductions'],
    relatedAlgorithms: ['Pair with Target Sum', 'Four Sum'],
    comparisonWithOthers: 'Reduces brute-force O(n^3) triplet search to O(n^2) and generalizes cleanly to Four Sum.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
