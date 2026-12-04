import {
  AlgoLensError,
  MAX_COUNTING_RANGE,
  MAX_PIGEONHOLE_RANGE,
  assertIntArray,
  assertNonNegativeInts,
  assertPowerOfTwo,
  assertRangeLimit,
  assertSafeInt,
} from './contracts.js';

import { bubbleSort as implBubbleSort } from '../../../implementations/javascript/bubble_sort.js';
import { selectionSort as implSelectionSort } from '../../../implementations/javascript/selection_sort.js';
import { insertionSort as implInsertionSort } from '../../../implementations/javascript/insertion_sort.js';
import { mergeSort as implMergeSort } from '../../../implementations/javascript/merge_sort.js';
import { quickSort as implQuickSortLomuto } from '../../../implementations/javascript/quick_sort_lomuto.js';
import { quickSort as implQuickSortHoare } from '../../../implementations/javascript/quick_sort_hoare.js';
import { heapSort as implHeapSort } from '../../../implementations/javascript/heap_sort.js';
import { shellSort as implShellSort } from '../../../implementations/javascript/shell_sort.js';
import { countingSort as implCountingSort } from '../../../implementations/javascript/counting_sort.js';
import { radixSort as implRadixSort } from '../../../implementations/javascript/radix_sort.js';
import { bucketSort as implBucketSort } from '../../../implementations/javascript/bucket_sort.js';
import { cocktailShakerSort as implCocktailShakerSort } from '../../../implementations/javascript/cocktail_shaker_sort.js';
import { combSort as implCombSort } from '../../../implementations/javascript/comb_sort.js';
import { gnomeSort as implGnomeSort } from '../../../implementations/javascript/gnome_sort.js';
import { cycleSort as implCycleSort } from '../../../implementations/javascript/cycle_sort.js';
import { pigeonholeSort as implPigeonholeSort } from '../../../implementations/javascript/pigeonhole_sort.js';
import { timSort as implTimSort } from '../../../implementations/javascript/tim_sort.js';
import { introSort as implIntroSort } from '../../../implementations/javascript/intro_sort.js';
import { threeWayQuickSort as implThreeWayQuickSort } from '../../../implementations/javascript/quick_sort_three_way.js';
import { randomizedQuickSort as implRandomizedQuickSort } from '../../../implementations/javascript/quick_sort_randomized.js';
import { bitonicSort as implBitonicSort } from '../../../implementations/javascript/bitonic_sort.js';
import { oddEvenSort as implOddEvenSort } from '../../../implementations/javascript/odd_even_sort.js';
import { pancakeSort as implPancakeSort } from '../../../implementations/javascript/pancake_sort.js';
import { strandSort as implStrandSort } from '../../../implementations/javascript/strand_sort.js';
import { treeSort as implTreeSort } from '../../../implementations/javascript/tree_sort.js';

export function bubbleSort(arr) {
  assertIntArray(arr);
  return implBubbleSort(arr);
}

export function selectionSort(arr) {
  assertIntArray(arr);
  return implSelectionSort(arr);
}

export function insertionSort(arr) {
  assertIntArray(arr);
  return implInsertionSort(arr);
}

export function mergeSort(arr) {
  assertIntArray(arr);
  if (arr.length > 1) implMergeSort(arr, 0, arr.length - 1);
  return arr;
}

export function quickSortLomuto(arr) {
  assertIntArray(arr);
  if (arr.length > 1) implQuickSortLomuto(arr, 0, arr.length - 1);
  return arr;
}

export function quickSortHoare(arr) {
  assertIntArray(arr);
  if (arr.length > 1) implQuickSortHoare(arr, 0, arr.length - 1);
  return arr;
}

export function heapSort(arr) {
  assertIntArray(arr);
  return implHeapSort(arr);
}

export function shellSort(arr) {
  assertIntArray(arr);
  return implShellSort(arr);
}

export function countingSort(arr) {
  assertIntArray(arr);
  assertRangeLimit(arr, MAX_COUNTING_RANGE, 'countingSort');
  return implCountingSort(arr);
}

export function radixSort(arr, base = 10) {
  assertIntArray(arr);
  assertSafeInt(base, 'base');
  if (base < 2) {
    throw new AlgoLensError(`radixSort requires base >= 2 (got ${base})`, 'ALGOLENS_INVALID_ARG');
  }
  assertNonNegativeInts(arr, 'radixSort');
  return implRadixSort(arr, base);
}

export function bucketSort(arr, bucketCount = 5) {
  assertIntArray(arr);
  assertSafeInt(bucketCount, 'bucketCount');
  if (bucketCount < 1) {
    throw new AlgoLensError(`bucketSort requires bucketCount >= 1 (got ${bucketCount})`, 'ALGOLENS_INVALID_ARG');
  }
  return implBucketSort(arr, bucketCount);
}

export function cocktailShakerSort(arr) {
  assertIntArray(arr);
  return implCocktailShakerSort(arr);
}

export function combSort(arr) {
  assertIntArray(arr);
  return implCombSort(arr);
}

export function gnomeSort(arr) {
  assertIntArray(arr);
  return implGnomeSort(arr);
}

export function cycleSort(arr) {
  assertIntArray(arr);
  return implCycleSort(arr);
}

export function pigeonholeSort(arr) {
  assertIntArray(arr);
  assertRangeLimit(arr, MAX_PIGEONHOLE_RANGE, 'pigeonholeSort');
  return implPigeonholeSort(arr);
}

export function timSort(arr) {
  assertIntArray(arr);
  return implTimSort(arr);
}

export function introSort(arr) {
  assertIntArray(arr);
  return implIntroSort(arr);
}

export function threeWayQuickSort(arr) {
  assertIntArray(arr);
  if (arr.length > 1) implThreeWayQuickSort(arr, 0, arr.length - 1);
  return arr;
}

export function randomizedQuickSort(arr, rng = Math.random) {
  assertIntArray(arr);
  if (typeof rng !== 'function') {
    throw new AlgoLensError('rng must be a function returning [0, 1)', 'ALGOLENS_TYPE_ERROR');
  }
  if (arr.length > 1) implRandomizedQuickSort(arr, 0, arr.length - 1, rng);
  return arr;
}

export function bitonicSort(arr) {
  assertIntArray(arr);
  assertPowerOfTwo(arr.length, 'bitonicSort');
  return implBitonicSort(arr);
}

export function oddEvenSort(arr) {
  assertIntArray(arr);
  return implOddEvenSort(arr);
}

export function pancakeSort(arr) {
  assertIntArray(arr);
  return implPancakeSort(arr);
}

export function strandSort(arr) {
  assertIntArray(arr);
  return implStrandSort(arr);
}

export function treeSort(arr) {
  assertIntArray(arr);
  return implTreeSort(arr);
}
