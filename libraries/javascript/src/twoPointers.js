import {
  assertDnfDomain,
  assertIntArray,
  assertNonNegativeInts,
  assertSafeInt,
} from './contracts.js';

import { pairWithTargetSum as implPairWithTargetSum } from '../../../implementations/javascript/pair_with_target_sum.js';
import { containerWithMostWater as implContainerWithMostWater } from '../../../implementations/javascript/container_with_most_water.js';
import { trappingRainWater as implTrappingRainWater } from '../../../implementations/javascript/trapping_rain_water.js';
import { reverseArray as implReverseArray } from '../../../implementations/javascript/reverse_array.js';
import { sortedSquares as implSortedSquares } from '../../../implementations/javascript/sorted_squares.js';
import { removeDuplicatesSortedArray as implRemoveDuplicatesSortedArray } from '../../../implementations/javascript/remove_duplicates_sorted_array.js';
import { removeElement as implRemoveElement } from '../../../implementations/javascript/remove_element.js';
import { moveZeroes as implMoveZeroes } from '../../../implementations/javascript/move_zeroes.js';
import { mergeTwoSortedArrays as implMergeTwoSortedArrays } from '../../../implementations/javascript/merge_two_sorted_arrays.js';
import { intersectionSortedArrays as implIntersectionSortedArrays } from '../../../implementations/javascript/intersection_sorted_arrays.js';
import { threeSum as implThreeSum } from '../../../implementations/javascript/three_sum.js';
import { fourSum as implFourSum } from '../../../implementations/javascript/four_sum.js';
import { dutchNationalFlag as implDutchNationalFlag } from '../../../implementations/javascript/dutch_national_flag.js';
import { partitionArray as implPartitionArray } from '../../../implementations/javascript/partition_array.js';

export function pairWithTargetSum(arr, target) {
  assertIntArray(arr);
  assertSafeInt(target);
  return implPairWithTargetSum(arr, target);
}

export function containerWithMostWater(height) {
  assertIntArray(height, 'height');
  assertNonNegativeInts(height, 'height');
  return implContainerWithMostWater(height);
}

export function trappingRainWater(height) {
  assertIntArray(height, 'height');
  assertNonNegativeInts(height, 'height');
  return implTrappingRainWater(height);
}

export function reverseArray(arr) {
  assertIntArray(arr);
  return implReverseArray(arr);
}

export function sortedSquares(arr) {
  assertIntArray(arr);
  return implSortedSquares(arr);
}

export function removeDuplicatesSortedArray(arr) {
  assertIntArray(arr);
  return implRemoveDuplicatesSortedArray(arr);
}

export function removeElement(arr, targetVal) {
  assertIntArray(arr);
  assertSafeInt(targetVal, 'targetVal');
  return implRemoveElement(arr, targetVal);
}

export function moveZeroes(arr) {
  assertIntArray(arr);
  return implMoveZeroes(arr);
}

export function mergeTwoSortedArrays(a, b) {
  assertIntArray(a, 'a');
  assertIntArray(b, 'b');
  return implMergeTwoSortedArrays(a, b);
}

export function intersectionSortedArrays(a, b) {
  assertIntArray(a, 'a');
  assertIntArray(b, 'b');
  return implIntersectionSortedArrays(a, b);
}

export function threeSum(nums, target = 0) {
  assertIntArray(nums, 'nums');
  assertSafeInt(target);
  return implThreeSum(nums, target);
}

export function fourSum(nums, target = 0) {
  assertIntArray(nums, 'nums');
  assertSafeInt(target);
  return implFourSum(nums, target);
}

export function dutchNationalFlag(arr) {
  assertIntArray(arr);
  assertDnfDomain(arr);
  return implDutchNationalFlag(arr);
}

export function partitionArray(arr, pivot) {
  assertIntArray(arr);
  assertSafeInt(pivot, 'pivot');
  return implPartitionArray(arr, pivot);
}
