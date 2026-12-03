/**
 * @file fourSumAdapter.js
 * Four Sum (Stage 1 Explicit Sort Preprocessing + Dual Outer Anchors i, j + Opposite Pointers)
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
import cSourceRaw from '../../../implementations/c/four_sum.c?raw';

const CPP_SOURCE = `#include <vector>

static void insertionSort(std::vector<int>& arr) {
    for (int i = 1; i < static_cast<int>(arr.size()); i++) {
        int key = arr[i], j = i - 1;
        while (j >= 0 && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
        arr[j + 1] = key;
    }
}

std::vector<std::vector<int>> fourSum(std::vector<int> arr, long long target) {
    insertionSort(arr);
    std::vector<std::vector<int>> res;
    int n = static_cast<int>(arr.size());
    for (int i = 0; i < n - 3; i++) {
        if (i > 0 && arr[i] == arr[i - 1]) continue;
        for (int j = i + 1; j < n - 2; j++) {
            if (j > i + 1 && arr[j] == arr[j - 1]) continue;
            int left = j + 1, right = n - 1;
            while (left < right) {
                long long sum = static_cast<long long>(arr[i]) + arr[j] + arr[left] + arr[right];
                if (sum == target) {
                    res.push_back({arr[i], arr[j], arr[left], arr[right]});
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

function fourSum(nums, target = 0) {
    const arr = [...nums];
    insertionSortAscending(arr);
    const res = [];
    for (let i = 0; i < arr.length - 3; i++) {
        if (i > 0 && arr[i] === arr[i - 1]) continue;
        for (let j = i + 1; j < arr.length - 2; j++) {
            if (j > i + 1 && arr[j] === arr[j - 1]) continue;
            let left = j + 1;
            let right = arr.length - 1;
            while (left < right) {
                const sum = arr[i] + arr[j] + arr[left] + arr[right];
                if (sum === target) {
                    res.push([arr[i], arr[j], arr[left], arr[right]]);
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

def four_sum(nums, target=0):
    arr = list(nums)
    _insertion_sort(arr)
    res = []
    n = len(arr)
    for i in range(n - 3):
        if i > 0 and arr[i] == arr[i - 1]:
            continue
        for j in range(i + 1, n - 2):
            if j > i + 1 and arr[j] == arr[j - 1]:
                continue
            left, right = j + 1, n - 1
            while left < right:
                s = arr[i] + arr[j] + arr[left] + arr[right]
                if s == target:
                    res.append([arr[i], arr[j], arr[left], arr[right]])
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

public class FourSum {
    private static void insertionSort(int[] arr) {
        for (int i = 1; i < arr.length; i++) {
            int key = arr[i], j = i - 1;
            while (j >= 0 && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
            arr[j + 1] = key;
        }
    }

    public static List<int[]> fourSum(int[] nums, long target) {
        List<int[]> res = new ArrayList<>();
        if (nums == null || nums.length < 4) return res;
        int[] arr = nums.clone();
        insertionSort(arr);
        int n = arr.length;
        for (int i = 0; i < n - 3; i++) {
            if (i > 0 && arr[i] == arr[i - 1]) continue;
            for (int j = i + 1; j < n - 2; j++) {
                if (j > i + 1 && arr[j] == arr[j - 1]) continue;
                int left = j + 1, right = n - 1;
                while (left < right) {
                    long sum = (long) arr[i] + arr[j] + arr[left] + arr[right];
                    if (sum == target) {
                        res.add(new int[] { arr[i], arr[j], arr[left], arr[right] });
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
        }
        return res;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(35, 13, 15, 12, 16),
  anchorSkip: makeCodeLines(42, 18, 20, 19, 22),
  evalSum: makeCodeLines(49, 21, 24, 23, 25),
  record: makeCodeLines(52, 23, 26, 25, 27),
  moveLeft: makeCodeLines(65, 28, 32, 33, 32),
  moveRight: makeCodeLines(67, 30, 34, 35, 34),
  complete: makeCodeLines(74, 35, 39, 36, 39),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 14,
  requiresSorted: false,
  supportsTarget: true,
  restrictionNote:
    'Capped at 14 elements so explicit sort preprocessing + O(n^3) multi-pointer search remain responsive inside the 5000-frame budget.',
};

export const fourSumAdapter = {
  id: 'four-sum',
  name: 'Four Sum',
  category: 'two-pointers',
  primaryCategory: 'Multi-Pointer Sum',
  categoryTags: [TwoPointerCategoryTag.MULTI_POINTER],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.UNIQUE_QUADRUPLETS,
  canonicalCPath: 'implementations/c/four_sum.c',
  canonicalCNames: ['fourSum'],
  description:
    'Combines explicit sort preprocessing with two outer anchors (i, j) and inward (L, R) two-pointer scan to enumerate unique quadruplets summing to target.',
  defaultInput: { array: [1, 0, -1, 0, -2, 2], target: 0 },
  presets: [
    { label: 'Classic Zero Sum', input: { array: [1, 0, -1, 0, -2, 2], target: 0 } },
    { label: 'All Equal Duplicates [2,2,2,2,2]', input: { array: [2, 2, 2, 2, 2], target: 8 } },
    { label: 'No Matching Quadruplets', input: { array: [5, 10, 15, 20, 25], target: 0 } },
    { label: 'Deterministic Seed 9', input: { array: generateTwoPointerDataset('unsorted', 9, 51), target: 0 } },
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

    if (n < 4) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.NOT_FOUND,
          state: raw,
          pointers: [],
          explanation: `Array length ${n} cannot form a 4-element quadruplet summing to ${target}.`,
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
            resultType: TwoPointerResultType.UNIQUE_QUADRUPLETS,
            found: false,
            quadruplets: [],
            count: 0,
            summary: `Found 0 quadruplets (need >= 4 elements).`,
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
      resultType: TwoPointerResultType.UNIQUE_QUADRUPLETS,
      buildTwoPointerResultFn: buildTwoPointerResult,
    });

    const arr = working.map((item) => item.value);
    const tags = working.map((item) => item.tag);
    const origins = working.map((item) => item.initialIndex);
    const quads = [];

    for (let i = 0; i < n - 3; i++) {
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
            explanation: `Skip duplicate outer anchor i = ${i} (value ${arr[i]} == arr[${i - 1}]).`,
            codeLine: CODE_LINES.anchorSkip.c,
            codeLines: CODE_LINES.anchorSkip,
            stats,
            twoPointerMeta: {
              visualizerKind: 'combination-results',
              target,
              stage: 'search',
              stageLabel: 'Stage 2: Multi-Pointer Search',
              results: quads.map((q) => [...q]),
            },
          })
        );
        continue;
      }

      for (let j = i + 1; j < n - 2; j++) {
        if (j > i + 1 && arr[j] === arr[j - 1]) {
          stats.comparisons += 1;
          stats.custom.duplicatesSkipped += 1;
          stats.custom.pointerAdvances += 1;
          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.DUPLICATE_SKIP,
              state: arr,
              eliminatedIds: [j],
              pointers: [
                { name: 'i', index: i, role: 'anchor', color: 'purple' },
                { name: 'j', index: j, role: 'secondary', color: 'pink' },
              ],
              elementTags: tags,
              originIndices: origins,
              explanation: `Skip duplicate second anchor j = ${j} (value ${arr[j]} == arr[${j - 1}]).`,
              codeLine: CODE_LINES.anchorSkip.c,
              codeLines: CODE_LINES.anchorSkip,
              stats,
              twoPointerMeta: {
                visualizerKind: 'combination-results',
                target,
                stage: 'search',
                stageLabel: 'Stage 2: Multi-Pointer Search',
                results: quads.map((q) => [...q]),
              },
            })
          );
          continue;
        }

        let left = j + 1;
        let right = n - 1;

        while (left < right) {
          stats.reads += 4;
          stats.comparisons += 1;
          stats.custom.sumEvaluations += 1;
          const sum = arr[i] + arr[j] + arr[left] + arr[right];
          stats.custom.currentSum = sum;

          const ptrs = [
            { name: 'i', index: i, role: 'anchor', color: 'purple' },
            { name: 'j', index: j, role: 'secondary', color: 'pink' },
            { name: 'L', index: left, role: 'left', color: 'indigo' },
            { name: 'R', index: right, role: 'right', color: 'amber' },
          ];

          frames.push(
            createTwoPointerFrame({
              stepIndex: frames.length,
              operationType: OperationType.SUM_EVAL,
              state: arr,
              comparisonIds: [i, j, left, right],
              pointers: ptrs,
              elementTags: tags,
              originIndices: origins,
              explanation: `Evaluate (${arr[i]}, ${arr[j]}, ${arr[left]}, ${arr[right]}) -> sum = ${sum} vs target ${target}.`,
              codeLine: CODE_LINES.evalSum.c,
              codeLines: CODE_LINES.evalSum,
              stats,
              twoPointerMeta: {
                visualizerKind: 'combination-results',
                target,
                stage: 'search',
                stageLabel: 'Stage 2: Multi-Pointer Search',
                currentSum: sum,
                results: quads.map((q) => [...q]),
              },
            })
          );

          if (sum === target) {
            quads.push([arr[i], arr[j], arr[left], arr[right]]);
            stats.custom.matchesFound = quads.length;
            stats.custom.matchesRecorded = quads.length;

            frames.push(
              createTwoPointerFrame({
                stepIndex: frames.length,
                operationType: OperationType.MATCH_RECORD,
                state: arr,
                finalizedIds: [i, j, left, right],
                pointers: ptrs,
                elementTags: tags,
                originIndices: origins,
                explanation: `Recorded unique quadruplet #${quads.length}: [${arr[i]}, ${arr[j]}, ${arr[left]}, ${arr[right]}].`,
                codeLine: CODE_LINES.record.c,
                codeLines: CODE_LINES.record,
                stats,
                twoPointerMeta: {
                  visualizerKind: 'combination-results',
                  target,
                  stage: 'search',
                  stageLabel: 'Stage 2: Multi-Pointer Search',
                  currentSum: sum,
                  results: quads.map((q) => [...q]),
                },
              })
            );

            while (left < right && arr[left] === arr[left + 1]) {
              left += 1;
              stats.custom.duplicatesSkipped += 1;
              stats.custom.pointerAdvances += 1;
            }
            while (left < right && arr[right] === arr[right - 1]) {
              right -= 1;
              stats.custom.duplicatesSkipped += 1;
              stats.custom.pointerAdvances += 1;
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
                pointers: [
                  { name: 'i', index: i, role: 'anchor', color: 'purple' },
                  { name: 'j', index: j, role: 'secondary', color: 'pink' },
                  ...(left < right
                    ? [
                        { name: 'L', index: left, role: 'left', color: 'indigo' },
                        { name: 'R', index: right, role: 'right', color: 'amber' },
                      ]
                    : []),
                ],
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
                  results: quads.map((q) => [...q]),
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
                pointers: [
                  { name: 'i', index: i, role: 'anchor', color: 'purple' },
                  { name: 'j', index: j, role: 'secondary', color: 'pink' },
                  ...(left < right
                    ? [
                        { name: 'L', index: left, role: 'left', color: 'indigo' },
                        { name: 'R', index: right, role: 'right', color: 'amber' },
                      ]
                    : []),
                ],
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
                  results: quads.map((q) => [...q]),
                },
              })
            );
          }
        }
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: quads.length > 0 ? OperationType.COMPLETE : OperationType.NOT_FOUND,
        state: arr,
        pointers: [],
        elementTags: tags,
        originIndices: origins,
        explanation:
          quads.length > 0
            ? `Complete! Discovered ${quads.length} unique quadruplet(s) summing to ${target}.`
            : `Complete! No quadruplet sums to ${target}.`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats,
        twoPointerMeta: {
          visualizerKind: 'combination-results',
          target,
          stage: 'complete',
          results: quads.map((q) => [...q]),
        },
        twoPointerResult: buildTwoPointerResult({
          status: quads.length > 0 ? 'found' : 'not-found',
          resultType: TwoPointerResultType.UNIQUE_QUADRUPLETS,
          found: quads.length > 0,
          quadruplets: quads.map((q) => [...q]),
          count: quads.length,
          summary: `Found ${quads.length} unique quadruplet(s) for target ${target}.`,
        }),
      })
    );

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n^3)',
      average: 'O(n^3)',
      worst: 'O(n^3)',
      bestNote: 'Dual anchors i, j with inner O(n) two-pointer scan',
      averageNote: 'Explicit sort + O(n^3) search',
      worstNote: 'O(n^3) dominant cost',
    },
    space: {
      auxiliary: 'O(n)',
      auxiliaryNote: 'Working sorted copy (plus output quadruplets)',
    },
    explanation: 'Reduces O(n^4) brute-force 4-element search to O(n^3) by sorting upfront and applying sorted 2Sum inside (i, j).',
  },

  educationalDetails: {
    definition: 'Enumerates all unique sorted quadruplets [a, b, c, d] summing to target.',
    coreIntuition: 'Sorts explicitly first, then fixes two outer anchors (i, j) and runs opposite-direction pointers (left, right) on [j+1..n-1].',
    inputRequirements: 'Any integer array up to 14 elements (Stage 1 sorts ascending cleanly).',
    howItWorks: [
      'Stage 1: Insertion-sort a working copy of input while tracking duplicate identity tags.',
      'Stage 2: Loop i = 0..n-4 and j = i+1..n-3, skipping adjacent equal anchor values.',
      'Run inward (left, right) sum comparisons against target, skipping equal inner neighbors upon recording matches.',
    ],
    properties: [
      { name: 'K-Sum Generalization', description: 'Demonstrates reducing K-Sum by fixing K-2 sorted anchors before 2Sum.' },
      { name: '64-Bit Widened Sum', description: 'Prevents overflow across extreme [-1e9, 1e9] sums.' },
    ],
    invariant: 'All unique quadruplets starting with already-completed (i, j) pairs have been emitted exactly once.',
    pseudocode: `function fourSum(nums, target):
  sort(nums)
  for i = 0 to n - 4:
    if i > 0 and nums[i] == nums[i-1]: continue
    for j = i + 1 to n - 3:
      if j > i + 1 and nums[j] == nums[j-1]: continue
      left = j + 1, right = n - 1
      while left < right:
        sum = nums[i] + nums[j] + nums[left] + nums[right]
        adjust left/right or record & skip duplicates`,
    advantages: ['Shaves an entire factor of n compared to 4-nested brute force without needing tuple hash sets.'],
    limitations: ['O(n^3) runtime motivates smaller n limits (<= 14 in live UI).'],
    commonMistakes: ['Using j > 0 instead of j > i + 1 when deduplicating anchor j!', 'Overflowing 32-bit int when summing four values.'],
    useCases: ['Combinatorial balance & K-Sum reduction study'],
    relatedAlgorithms: ['Three Sum', 'Pair with Target Sum'],
    comparisonWithOthers: 'Extends Three Sum cleanly with one nested deduplicated anchor loop.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
