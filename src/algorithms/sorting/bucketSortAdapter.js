/**
 * @file bucketSortAdapter.js
 * Distribution Bucket Sort Adapter for AlgoLens (Phase 01.COMPLETE).
 * Grounded on canonical `implementations/c/bucket_sort.c`: range-normalized bucket scatter,
 * equal-value zero-range protection, configurable bucket counts, internal insertion sort, and ordered collection.
 */

import { OperationType, SortingCategoryTag } from '../../engine/types.js';
import { buildDuplicateTags } from '../../engine/identityUtils.js';
import {
  makeRange,
  parseSortingPayload,
  validateConfiguredSortingInput,
} from './sortingAdapterHelpers.js';
import cSourceRaw from '../../../implementations/c/bucket_sort.c?raw';

const C_SOURCE = cSourceRaw;

const CPP_SOURCE = `#include <algorithm>
#include <vector>

void bucketSort(std::vector<int>& arr, int bucketCount = 5) {
    int n = static_cast<int>(arr.size());
    if (n <= 1) return;
    int minVal = *std::min_element(arr.begin(), arr.end());
    int maxVal = *std::max_element(arr.begin(), arr.end());
    if (minVal == maxVal) return;

    std::vector<std::vector<int>> buckets(bucketCount);
    long long span = static_cast<long long>(maxVal) - minVal;
    for (int x : arr) {
        int b = static_cast<int>(((static_cast<long long>(x) - minVal) * (bucketCount - 1)) / span);
        buckets[b].push_back(x);
    }

    int k = 0;
    for (auto& bucket : buckets) {
        for (size_t i = 1; i < bucket.size(); i++) {
            int key = bucket[i], j = static_cast<int>(i) - 1;
            while (j >= 0 && bucket[j] > key) {
                bucket[j + 1] = bucket[j];
                j--;
            }
            bucket[j + 1] = key;
        }
        for (int v : bucket) arr[k++] = v;
    }
}`;

const JS_SOURCE = `function bucketSort(arr, bucketCount = 5) {
    if (arr.length <= 1) return arr;
    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    if (minVal === maxVal) return arr;

    const buckets = Array.from({ length: bucketCount }, () => []);
    const span = maxVal - minVal;
    for (const x of arr) {
        const b = Math.floor(((x - minVal) * (bucketCount - 1)) / span);
        buckets[b].push(x);
    }

    let k = 0;
    for (const bucket of buckets) {
        for (let i = 1; i < bucket.length; i++) {
            const key = bucket[i];
            let j = i - 1;
            while (j >= 0 && bucket[j] > key) {
                bucket[j + 1] = bucket[j];
                j--;
            }
            bucket[j + 1] = key;
        }
        for (const v of bucket) arr[k++] = v;
    }
    return arr;
}`;

const PYTHON_SOURCE = `def bucket_sort(arr, bucket_count=5):
    if len(arr) <= 1:
        return arr
    min_val, max_val = min(arr), max(arr)
    if min_val == max_val:
        return arr

    buckets = [[] for _ in range(bucket_count)]
    span = max_val - min_val
    for x in arr:
        b = ((x - min_val) * (bucket_count - 1)) // span
        buckets[b].append(x)

    k = 0
    for bucket in buckets:
        for i in range(1, len(bucket)):
            key = bucket[i]
            j = i - 1
            while j >= 0 and bucket[j] > key:
                bucket[j + 1] = bucket[j]
                j -= 1
            bucket[j + 1] = key
        for v in bucket:
            arr[k] = v
            k += 1
    return arr`;

const JAVA_SOURCE = `import java.util.ArrayList;
import java.util.List;

public class BucketSort {
    public static void bucketSort(int[] arr, int bucketCount) {
        if (arr.length <= 1) return;
        int minVal = arr[0], maxVal = arr[0];
        for (int v : arr) {
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
        }
        if (minVal == maxVal) return;

        List<List<Integer>> buckets = new ArrayList<>();
        for (int b = 0; b < bucketCount; b++) buckets.add(new ArrayList<>());
        long span = (long) maxVal - minVal;
        for (int v : arr) {
            int b = (int) (((long) (v - minVal) * (bucketCount - 1)) / span);
            buckets.get(b).add(v);
        }

        int k = 0;
        for (List<Integer> bucket : buckets) {
            for (int i = 1; i < bucket.size(); i++) {
                int key = bucket.get(i), j = i - 1;
                while (j >= 0 && bucket.get(j) > key) {
                    bucket.set(j + 1, bucket.get(j));
                    j--;
                }
                bucket.set(j + 1, key);
            }
            for (int v : bucket) arr[k++] = v;
        }
    }
}`;

const CODE_LINES = Object.freeze({
  init: { c: 17, cpp: 4, javascript: 1, python: 1, java: 5 },
  scatter: { c: 51, cpp: 13, javascript: 9, python: 10, java: 17 },
  sortBucket: { c: 6, cpp: 20, javascript: 16, python: 16, java: 24 },
  collect: { c: 60, cpp: 27, javascript: 25, python: 23, java: 31 },
  complete: { c: 67, cpp: 29, javascript: 27, python: 26, java: 33 },
});

export const bucketSortAdapter = {
  id: 'bucket-sort',
  name: 'Bucket Sort',
  category: 'Sorting',
  categoryTags: [
    SortingCategoryTag.DISTRIBUTION_BASED,
    SortingCategoryTag.NON_COMPARISON_BASED,
    SortingCategoryTag.STABLE,
  ],
  dataStructureType: 'array',
  description:
    'Distribution-based Bucket Sort scattering elements into k ordered value-range bins, sorting each bucket via Insertion Sort, and concatenating buckets in sequence.',
  defaultInput: [38, 27, 43, 3, 9, 82, 10],
  supportsOrder: true,

  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    orderToggle: true,
    treeHeap: false,
    auxiliaryArrays: false,
    buckets: true,
    sortingNetwork: false,
    recursionTree: false,
    callStack: false,
    partitionInfo: false,
    comparisonLab: false,
  },

  inputConstraints: {
    minSize: 0,
    uiMinSize: 2,
    maxSize: 50,
    minValue: -999,
    maxValue: 999,
    allowNegative: true,
    integersOnly: true,
    supportsBucketCount: true,
    restrictionNote:
      'Supports finite integers [-999..999] with configurable bucket count (2–16) and zero-range equal-input protection.',
  },

  presets: [
    { label: 'Default (C Ref)', values: [38, 27, 43, 3, 9, 82, 10] },
    { label: 'Stability Trace', values: [4, 2, 4, 1, 2] },
    { label: 'All Equal (No Div/0)', values: [25, 25, 25, 25, 25] },
    { label: 'With Negatives', values: [35, -20, 75, -50, 0, 42, -15] },
  ],

  validateInput(input) {
    return validateConfiguredSortingInput(input, this.inputConstraints);
  },

  generateInitialState(input) {
    const { array } = parseSortingPayload(input);
    return Array.isArray(array) ? [...array] : [];
  },

  generateFrames(input, options = {}) {
    const { array, order, bucketCount } = parseSortingPayload(input, options);
    const arr = array ? [...array] : [];
    const n = arr.length;
    const isDesc = order === 'desc';
    const tags = buildDuplicateTags(arr);
    const frames = [];

    let comparisons = 0;
    const swaps = 0;
    let reads = 0;
    let writes = 0;
    let bucketDistributions = 0;

    const pushFrame = ({
      opType,
      activeIds = [],
      modifiedIds = [],
      finalizedIds = [],
      explanation,
      codeLines,
      buckets = null,
    }) => {
      frames.push({
        stepIndex: frames.length,
        operationType: opType,
        state: [...arr],
        activeIds: [...activeIds],
        comparisonIds: [],
        modifiedIds: [...modifiedIds],
        finalizedIds: [...finalizedIds],
        candidateIds: [],
        explanation,
        codeLine: codeLines?.c ?? 1,
        stats: {
          comparisons,
          swaps,
          reads,
          writes,
          custom: {
            bucketDistributions,
            sortedCount: finalizedIds.length,
            unsortedCount: Math.max(0, n - finalizedIds.length),
          },
        },
        metadata: {
          order,
          bucketCount,
          elementTags: [...tags],
          codeLines: codeLines || CODE_LINES.init,
          buckets,
          array: { displayMode: 'bars' },
        },
      });
    };

    pushFrame({
      opType: OperationType.INIT,
      explanation: `Initialized Bucket Sort (k = ${bucketCount} buckets, ${order} order) with n = ${n} elements.`,
      codeLines: CODE_LINES.init,
    });

    if (n <= 1) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: n === 1 ? [0] : [],
        explanation: `Bucket Sort Complete: ${n === 0 ? 'empty array' : `[${arr[0]}]`} trivially sorted.`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const minVal = Math.min(...arr);
    const maxVal = Math.max(...arr);
    reads += n;

    if (minVal === maxVal) {
      pushFrame({
        opType: OperationType.COMPLETE,
        finalizedIds: makeRange(0, n - 1),
        explanation: `All elements equal (${minVal}); zero-range guard skips distribution and finalizes array in O(n).`,
        codeLines: CODE_LINES.complete,
      });
      return frames;
    }

    const span = maxVal - minVal;
    const buckets = Array.from({ length: bucketCount }, () => []);

    const makeBucketPayload = (phase, phaseLabel, activeBucketId = null) => ({
      phase,
      phaseLabel,
      activeBucketId,
      buckets: buckets.map((items, bIdx) => {
        const rangeLo = minVal + Math.floor((bIdx * span) / bucketCount);
        const rangeHi =
          bIdx === bucketCount - 1
            ? maxVal
            : minVal + Math.floor(((bIdx + 1) * span) / bucketCount) - 1;
        return {
          id: `bucket-${bIdx}`,
          label: `Bucket ${bIdx}`,
          rangeLabel: `[${rangeLo}..${rangeHi}]`,
          items: items.map((it) => ({ ...it })),
        };
      }),
    });

    // Distribute into buckets
    for (let i = 0; i < n; i++) {
      reads += 1;
      const val = arr[i];
      const rawIdx = Math.floor(((val - minVal) * (bucketCount - 1)) / span);
      const bIdx = isDesc ? bucketCount - 1 - rawIdx : rawIdx;
      bucketDistributions += 1;
      buckets[bIdx].push({
        id: `elem-${i}`,
        value: val,
        tag: tags[i],
        originIndex: i,
        status: 'active',
      });

      pushFrame({
        opType: OperationType.DISTRIBUTE,
        activeIds: [i],
        explanation: `Map arr[${i}] (${val}${tags[i]}) → Bucket ${bIdx}.`,
        codeLines: CODE_LINES.scatter,
        buckets: makeBucketPayload('distribute', 'Stage 1: Scatter into Buckets', `bucket-${bIdx}`),
      });
    }

    // Sort non-empty buckets via stable Insertion Sort
    for (let bIdx = 0; bIdx < bucketCount; bIdx++) {
      const bucket = buckets[bIdx];
      bucket.forEach((it) => {
        it.status = 'idle';
      });
      if (bucket.length <= 1) continue;

      for (let i = 1; i < bucket.length; i++) {
        const keyItem = bucket[i];
        let j = i - 1;
        while (j >= 0) {
          comparisons += 1;
          const move = isDesc
            ? bucket[j].value < keyItem.value
            : bucket[j].value > keyItem.value;
          pushFrame({
            opType: OperationType.COMPARE,
            explanation: `Bucket ${bIdx} insertion: compare ${bucket[j].value}${bucket[j].tag} vs key ${keyItem.value}${keyItem.tag} → ${move ? 'shift right' : 'keep order'}.`,
            codeLines: CODE_LINES.sortBucket,
            buckets: makeBucketPayload('sort-bucket', 'Stage 2: Sort Individual Buckets', `bucket-${bIdx}`),
          });
          if (!move) break;
          bucket[j + 1] = bucket[j];
          j -= 1;
        }
        bucket[j + 1] = { ...keyItem, status: 'inserted' };
        pushFrame({
          opType: OperationType.INSERT,
          explanation: `Bucket ${bIdx}: inserted ${keyItem.value}${keyItem.tag} at local slot [${j + 1}].`,
          codeLines: CODE_LINES.sortBucket,
          buckets: makeBucketPayload('sort-bucket', 'Stage 2: Sort Individual Buckets', `bucket-${bIdx}`),
        });
      }
    }

    // Ordered collection back into main array
    let writeIdx = 0;
    for (let bIdx = 0; bIdx < bucketCount; bIdx++) {
      for (const item of buckets[bIdx]) {
        arr[writeIdx] = item.value;
        tags[writeIdx] = item.tag;
        writes += 1;
        const finalized = makeRange(0, writeIdx);
        pushFrame({
          opType: OperationType.COLLECT,
          modifiedIds: [writeIdx],
          finalizedIds: finalized,
          explanation: `Collect ${item.value}${item.tag} from Bucket ${bIdx} → arr[${writeIdx}].`,
          codeLines: CODE_LINES.collect,
          buckets: makeBucketPayload('collect', 'Stage 3: Collect Ordered Buckets', `bucket-${bIdx}`),
        });
        writeIdx += 1;
      }
    }

    pushFrame({
      opType: OperationType.COMPLETE,
      finalizedIds: makeRange(0, n - 1),
      explanation: `Bucket Sort Complete (${bucketCount} buckets): [${arr.join(', ')}].`,
      codeLines: CODE_LINES.complete,
      buckets: makeBucketPayload('idle', 'Buckets Collected'),
    });

    return frames;
  },

  complexity: {
    time: {
      best: 'O(n + k)',
      average: 'O(n + k + n^2/k)',
      worst: 'O(n^2)',
      worstNote: 'Occurs when skewed inputs cluster all elements into a single bucket',
    },
    space: {
      auxiliary: 'O(n + k)',
      worst: 'O(n + k)',
      auxiliaryNote: 'Temporary storage across k variable-length buckets totaling n elements',
    },
    explanation:
      'Uniform distributions place O(1) expected items per bucket when k ≈ n, achieving O(n) expected time; adversarial clustered inputs land inside one bucket, falling back to O(n²) internal Insertion Sort.',
  },

  get educational() {
    return this.educationalDetails;
  },

  educationalDetails: {
    definition:
      'Bucket Sort partitions the value domain [min..max] into k ordered buckets, sorts non-empty buckets locally via Insertion Sort, and concatenates them sequentially.',
    howItWorks: [
      'Normalize keys linearly onto k ordered buckets using offset (x - min) * (k - 1) / (max - min) with a zero-span guard for equal arrays.',
      'Sort each populated bucket stably using strict > insertion sort.',
      'Collect elements in ascending (or descending) bucket index order back into the array.',
    ],
    invariant:
      'Bucket Ordering Invariant: For i < j, every key inside Bucket i is <= every key inside Bucket j (ascending).',
    stability: {
      isStable: true,
      explanation:
        'Bucket Sort is STABLE when items append in original arrival order (FIFO) and each bucket uses stable Insertion Sort.',
    },
    pseudocode: `BUCKET-SORT(A, n, k)
  min, max = extrema(A); if min == max return
  scatter each x into buckets[floor((x - min) * (k - 1) / (max - min))]
  for each bucket B: INSERTION-SORT(B)
  concatenate buckets -> A`,
    useCases: ['Uniformly distributed numeric data and external histogram-partition pipelines.'],
    advantages: ['O(n) average runtime on uniform distributions.', 'Naturally stable and intuitive.'],
    limitations: ['O(n²) worst case when clustered inputs fall into one bucket.'],
  },

  code: {
    c: C_SOURCE,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
