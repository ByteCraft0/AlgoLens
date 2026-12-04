import {
  AlgoLensError,
  assertArrayContainer,
  assertIntArray,
  assertRectangularMatrix,
  assertSafeInt,
} from './contracts.js';

import { linearSearch as implLinearSearch } from '../../../implementations/javascript/linear_search.js';
import { sentinelLinearSearch as implSentinelLinearSearch } from '../../../implementations/javascript/sentinel_linear_search.js';
import { binarySearchIterative as implBinarySearchIterative } from '../../../implementations/javascript/binary_search_iterative.js';
import { binarySearchRecursive as implBinarySearchRecursive } from '../../../implementations/javascript/binary_search_recursive.js';
import { jumpSearch as implJumpSearch } from '../../../implementations/javascript/jump_search.js';
import { interpolationSearch as implInterpolationSearch } from '../../../implementations/javascript/interpolation_search.js';
import { exponentialSearch as implExponentialSearch } from '../../../implementations/javascript/exponential_search.js';
import { fibonacciSearch as implFibonacciSearch } from '../../../implementations/javascript/fibonacci_search.js';
import { ternarySearch as implTernarySearch } from '../../../implementations/javascript/ternary_search.js';
import { uniformBinarySearch as implUniformBinarySearch } from '../../../implementations/javascript/uniform_binary_search.js';
import { metaBinarySearch as implMetaBinarySearch } from '../../../implementations/javascript/meta_binary_search.js';
import { gallopingSearch as implGallopingSearch } from '../../../implementations/javascript/galloping_search.js';
import { blockSearch as implBlockSearch } from '../../../implementations/javascript/block_search.js';
import { firstOccurrenceSearch as implFirstOccurrenceSearch } from '../../../implementations/javascript/first_occurrence_search.js';
import { lastOccurrenceSearch as implLastOccurrenceSearch } from '../../../implementations/javascript/last_occurrence_search.js';
import { lowerBound as implLowerBound } from '../../../implementations/javascript/lower_bound.js';
import { upperBound as implUpperBound } from '../../../implementations/javascript/upper_bound.js';
import { rotatedArraySearch as implRotatedArraySearch } from '../../../implementations/javascript/rotated_array_search.js';
import { nearlySortedArraySearch as implNearlySortedArraySearch } from '../../../implementations/javascript/nearly_sorted_array_search.js';
import { sortedMatrixSearch as implSortedMatrixSearch } from '../../../implementations/javascript/sorted_matrix_search.js';

export function linearSearch(arr, target) {
  assertIntArray(arr);
  assertSafeInt(target);
  return implLinearSearch(arr, target);
}

export function sentinelLinearSearch(arr, target) {
  assertIntArray(arr);
  assertSafeInt(target);
  return implSentinelLinearSearch([...arr], target);
}

export function binarySearchIterative(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implBinarySearchIterative(arr, target);
}

export function binarySearchRecursive(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implBinarySearchRecursive(arr, target);
}

export function jumpSearch(arr, target, blockSize = 0) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  assertSafeInt(blockSize, 'blockSize');
  if (blockSize < 0) {
    throw new AlgoLensError(`blockSize must be >= 0 (got ${blockSize})`, 'ALGOLENS_INVALID_ARG');
  }
  return implJumpSearch(arr, target, blockSize);
}

export function interpolationSearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implInterpolationSearch(arr, target);
}

export function exponentialSearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implExponentialSearch(arr, target);
}

export function fibonacciSearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implFibonacciSearch(arr, target);
}

export function ternarySearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implTernarySearch(arr, target);
}

export function uniformBinarySearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implUniformBinarySearch(arr, target);
}

export function metaBinarySearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implMetaBinarySearch(arr, target);
}

export function gallopingSearch(arr, target, startHint = 0) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  assertSafeInt(startHint, 'startHint');
  return implGallopingSearch(arr, target, startHint);
}

export function blockSearch(arr, target, blockSize = 0) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  assertSafeInt(blockSize, 'blockSize');
  if (blockSize < 0) {
    throw new AlgoLensError(`blockSize must be >= 0 (got ${blockSize})`, 'ALGOLENS_INVALID_ARG');
  }
  return implBlockSearch(arr, target, blockSize);
}

export function firstOccurrenceSearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implFirstOccurrenceSearch(arr, target);
}

export function lastOccurrenceSearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implLastOccurrenceSearch(arr, target);
}

export function lowerBound(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implLowerBound(arr, target);
}

export function upperBound(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implUpperBound(arr, target);
}

export function rotatedArraySearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implRotatedArraySearch(arr, target);
}

export function nearlySortedArraySearch(arr, target) {
  assertArrayContainer(arr);
  assertSafeInt(target);
  return implNearlySortedArraySearch(arr, target);
}

export function sortedMatrixSearch(matrix, target) {
  assertRectangularMatrix(matrix);
  assertSafeInt(target);
  return implSortedMatrixSearch(matrix, target);
}
