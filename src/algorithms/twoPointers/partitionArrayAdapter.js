/**
 * @file partitionArrayAdapter.js
 * Partition Array Around Pivot Threshold (< pivot vs >= pivot) adapter for AlgoLens Phase 02.2.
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
import cSourceRaw from '../../../implementations/c/partition_array.c?raw';

const CPP_SOURCE = `#include <utility>
#include <vector>

int partitionArray(std::vector<int>& arr, int pivot) {
    int boundary = 0;
    for (int scan = 0; scan < static_cast<int>(arr.size()); scan++) {
        if (arr[scan] < pivot) {
            if (boundary != scan) {
                std::swap(arr[boundary], arr[scan]);
            }
            boundary++;
        }
    }
    return boundary;
}`;

const JS_SOURCE = `function partitionArray(arr, pivot) {
    let boundary = 0;
    for (let scan = 0; scan < arr.length; scan++) {
        if (arr[scan] < pivot) {
            if (boundary !== scan) {
                [arr[boundary], arr[scan]] = [arr[scan], arr[boundary]];
            }
            boundary++;
        }
    }
    return boundary;
}`;

const PYTHON_SOURCE = `def partition_array(arr, pivot):
    boundary = 0
    for scan in range(len(arr)):
        if arr[scan] < pivot:
            if boundary != scan:
                arr[boundary], arr[scan] = arr[scan], arr[boundary]
            boundary += 1
    return boundary`;

const JAVA_SOURCE = `public class PartitionArray {
    public static int partitionArray(int[] arr, int pivot) {
        if (arr == null) return 0;
        int boundary = 0;
        for (int scan = 0; scan < arr.length; scan++) {
            if (arr[scan] < pivot) {
                if (boundary != scan) {
                    int tmp = arr[boundary];
                    arr[boundary] = arr[scan];
                    arr[scan] = tmp;
                }
                boundary++;
            }
        }
        return boundary;
    }
}`;

const CODE_LINES = {
  init: makeCodeLines(14, 4, 2, 2, 4),
  compare: makeCodeLines(16, 6, 4, 4, 6),
  swap: makeCodeLines(18, 8, 6, 6, 8),
  complete: makeCodeLines(24, 13, 11, 8, 15),
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: false,
  supportsPivot: true,
  restrictionNote:
    'Separates elements strictly < pivot into [0..boundary-1] and >= pivot into [boundary..n-1].',
};

export const partitionArrayAdapter = {
  id: 'partition-array',
  name: 'Partition Array',
  category: 'two-pointers',
  primaryCategory: 'Partitioning',
  categoryTags: [TwoPointerCategoryTag.PARTITIONING],
  dataStructureType: 'array',
  resultType: TwoPointerResultType.PARTITION_REGIONS,
  canonicalCPath: 'implementations/c/partition_array.c',
  canonicalCNames: ['partitionArray'],
  description:
    'In-place threshold partitioner advancing scan and boundary pointers to group elements < pivot before elements >= pivot.',
  defaultInput: { array: [9, 3, 7, 1, 8, 2, 5, 4], pivot: 5 },
  presets: [
    { label: 'Pivot Splits Array', input: { array: [9, 3, 7, 1, 8, 2, 5, 4], pivot: 5 } },
    { label: 'All < Pivot (boundary = n)', input: { array: [1, 2, 3, 4], pivot: 10 } },
    { label: 'All >= Pivot (boundary = 0)', input: { array: [5, 8, 9, 12], pivot: 5 } },
    { label: 'Deterministic Seed 12', input: { array: generateTwoPointerDataset('unsorted', 12, 64), pivot: 4 } },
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
      pivot: Number(input?.pivot),
      constraints: INPUT_CONSTRAINTS,
    });
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const raw = Array.isArray(input?.array) ? [...input.array] : [];
    const pivot = Number(input?.pivot ?? 0);
    const tracked = createTrackedElements(raw, { idPrefix: 'part' });
    const items = tracked.map((item) => ({ ...item }));
    const n = items.length;

    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;
    let pointerAdvances = 0;
    let partitionSwaps = 0;

    const getValues = () => items.map((x) => x.value);
    const getTags = () => items.map((x) => x.tag);
    const getOrigins = () => items.map((x) => x.initialIndex);

    const buildStats = (boundary) => ({
      comparisons,
      swaps,
      reads,
      writes,
      custom: {
        pointerAdvances,
        partitionSwaps,
        partitionBoundary: boundary,
      },
    });

    const buildMeta = (boundary, scan) => ({
      visualizerKind: 'partition-regions',
      partitionMode: 'threshold-pivot',
      pivot,
      boundary,
      scan,
      partitionBoundary: boundary,
      leftRange: boundary > 0 ? [0, boundary - 1] : null,
      rightRange: scan > boundary ? [boundary, scan - 1] : null,
      unknownRange: scan < n ? [scan, n - 1] : null,
    });

    if (n === 0) {
      return [
        createTwoPointerFrame({
          stepIndex: 0,
          operationType: OperationType.COMPLETE,
          state: [],
          pointers: [],
          explanation: `Empty array produces partition boundary 0 for pivot ${pivot}.`,
          codeLine: CODE_LINES.complete.c,
          codeLines: CODE_LINES.complete,
          stats: buildStats(0),
          twoPointerMeta: buildMeta(0, 0),
          twoPointerResult: buildTwoPointerResult({
            status: 'complete',
            resultType: TwoPointerResultType.PARTITION_REGIONS,
            outputArray: [],
            partitionBoundary: 0,
            summary: `Boundary index = 0 (empty array).`,
          }),
        }),
      ];
    }

    const frames = [];
    let boundary = 0;

    frames.push(
      createTwoPointerFrame({
        stepIndex: 0,
        operationType: OperationType.POINTER_INIT,
        state: getValues(),
        elementTags: getTags(),
        originIndices: getOrigins(),
        pointers: [
          { name: 'boundary', index: 0, role: 'write', color: 'emerald' },
          { name: 'scan', index: 0, role: 'read', color: 'cyan' },
        ],
        explanation: `Initialize boundary = 0 and scan = 0 for pivot threshold ${pivot} (< ${pivot} moves left of boundary).`,
        codeLine: CODE_LINES.init.c,
        codeLines: CODE_LINES.init,
        stats: buildStats(0),
        twoPointerMeta: buildMeta(0, 0),
        twoPointerResult: buildTwoPointerResult({
          status: 'pending',
          resultType: TwoPointerResultType.PARTITION_REGIONS,
          partitionBoundary: 0,
        }),
      })
    );

    for (let scan = 0; scan < n; scan++) {
      reads += 1;
      comparisons += 1;
      const lessThanPivot = items[scan].value < pivot;

      frames.push(
        createTwoPointerFrame({
          stepIndex: frames.length,
          operationType: OperationType.COMPARE,
          state: getValues(),
          comparisonIds: [scan],
          elementTags: getTags(),
          originIndices: getOrigins(),
          pointers: [
            { name: 'boundary', index: Math.min(boundary, n - 1), role: 'write', color: 'emerald' },
            { name: 'scan', index: scan, role: 'read', color: 'cyan' },
          ],
          explanation: lessThanPivot
            ? `arr[${scan}] (${items[scan].value}) < ${pivot}: belongs inside left partition (< ${pivot}).`
            : `arr[${scan}] (${items[scan].value}) >= ${pivot}: stays in right partition [boundary..scan].`,
          codeLine: CODE_LINES.compare.c,
          codeLines: CODE_LINES.compare,
          stats: buildStats(boundary),
          twoPointerMeta: buildMeta(boundary, scan),
        })
      );

      if (lessThanPivot) {
        const swapNeeded = boundary !== scan;
        if (swapNeeded) {
          const tmp = items[boundary];
          items[boundary] = items[scan];
          items[scan] = tmp;
          swaps += 1;
          writes += 2;
          partitionSwaps += 1;
        }
        const prevB = boundary;
        boundary += 1;
        pointerAdvances += 2;

        frames.push(
          createTwoPointerFrame({
            stepIndex: frames.length,
            operationType: OperationType.PARTITION_STEP,
            state: getValues(),
            modifiedIds: swapNeeded ? [prevB, scan] : [prevB],
            elementTags: getTags(),
            originIndices: getOrigins(),
            pointers: [
              { name: 'boundary', index: Math.min(boundary, n - 1), role: 'write', color: 'emerald' },
              { name: 'scan', index: scan, role: 'read', color: 'cyan' },
            ],
            explanation: swapNeeded
              ? `Swap arr[${prevB}] and arr[${scan}], then advance boundary -> ${boundary}.`
              : `Already aligned at index ${prevB}; advance boundary -> ${boundary}.`,
            codeLine: CODE_LINES.swap.c,
            codeLines: CODE_LINES.swap,
            stats: buildStats(boundary),
            twoPointerMeta: buildMeta(boundary, scan + 1),
          })
        );
      } else {
        pointerAdvances += 1;
      }
    }

    frames.push(
      createTwoPointerFrame({
        stepIndex: frames.length,
        operationType: OperationType.COMPLETE,
        state: getValues(),
        finalizedIds: Array.from({ length: n }, (_, i) => i),
        elementTags: getTags(),
        originIndices: getOrigins(),
        pointers: boundary < n ? [{ name: 'boundary', index: boundary, role: 'boundary', color: 'emerald' }] : [],
        explanation: `Partition complete! Boundary index = ${boundary}: [${getValues().slice(0, boundary).join(', ')}] (< ${pivot}) | [${getValues().slice(boundary).join(', ')}] (>= ${pivot}).`,
        codeLine: CODE_LINES.complete.c,
        codeLines: CODE_LINES.complete,
        stats: buildStats(boundary),
        twoPointerMeta: {
          visualizerKind: 'partition-regions',
          partitionMode: 'threshold-pivot',
          pivot,
          boundary,
          scan: n,
          partitionBoundary: boundary,
          leftRange: boundary > 0 ? [0, boundary - 1] : null,
          rightRange: boundary < n ? [boundary, n - 1] : null,
          unknownRange: null,
        },
        twoPointerResult: buildTwoPointerResult({
          status: 'complete',
          resultType: TwoPointerResultType.PARTITION_REGIONS,
          outputArray: getValues(),
          partitionBoundary: boundary,
          summary: `Partition boundary = ${boundary} around pivot ${pivot}.`,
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
      bestNote: 'Single forward scan comparing each element against pivot once',
      averageNote: 'n comparisons total',
      worstNote: 'At most n swaps when all elements < pivot (with boundary != scan skipped)',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Only boundary and scan cursors',
    },
    explanation: 'Separates an array into two threshold-based regions in-place using a unidirectional write boundary.',
  },

  educationalDetails: {
    definition: 'Reorders array elements in-place around pivot so indices [0..boundary-1] contain elements < pivot and [boundary..n-1] contain elements >= pivot.',
    coreIntuition: 'Whenever scan encounters an element < pivot, swapping it with boundary extends the left partition rightward by one.',
    inputRequirements: 'Any integer array up to 50 elements plus integer pivot threshold.',
    howItWorks: [
      'Initialize boundary = 0.',
      'For scan = 0 to n - 1: check arr[scan] < pivot.',
      'If true, swap arr[boundary] and arr[scan] when indices differ, then increment boundary.',
      'Return boundary index (in [0..n]).',
    ],
    properties: [
      { name: 'Threshold Invariant', description: 'Pivot need not even appear inside the array.' },
      { name: 'Not Relative-Order Stable', description: 'Swapping arr[scan] with arr[boundary] can jump across earlier elements >= pivot.' },
    ],
    invariant: 'arr[0..boundary-1] < pivot and arr[boundary..scan-1] >= pivot throughout the loop.',
    pseudocode: `function partitionArray(arr, n, pivot):
  boundary = 0
  for scan = 0 to n - 1:
    if arr[scan] < pivot:
      swap(arr[boundary], arr[scan])
      boundary += 1
  return boundary`,
    advantages: ['O(1) extra space, clean Lomuto-style boundary maintenance.'],
    limitations: ['Unstable relative ordering among elements >= pivot when swaps jump across equal or larger items.'],
    commonMistakes: ['Returning boundary - 1 instead of boundary (off-by-one when boundary == 0).'],
    useCases: ['QuickSort Lomuto partition building block', 'Boolean predicate segregator'],
    relatedAlgorithms: ['Dutch National Flag / Sort Colors', 'Lomuto QuickSort'],
    comparisonWithOthers: 'Faster/simpler than 3-way Dutch National Flag when only two predicate groups (< pivot vs >= pivot) are needed.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
