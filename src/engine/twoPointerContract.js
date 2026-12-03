/**
 * @file twoPointerContract.js
 * Unified Two-Pointer Adapter Contract, Result Builder, and Reusable Domain Validators
 * for AlgoLens Phase 02.2.
 */

import {
  MAX_TWO_POINTER_ARRAY_SIZE,
  SAFE_INT_MIN,
  SAFE_INT_MAX,
  SAFE_SQUARE_MIN,
  SAFE_SQUARE_MAX,
  TwoPointerResultType,
  DEFAULT_TWO_POINTER_CAPABILITIES,
  DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS,
  TWO_POINTER_STAT_DESCRIPTORS,
  resolveTwoPointerCapabilities,
  resolveTwoPointerInputConstraints,
} from './twoPointerDescriptors.js';

export {
  MAX_TWO_POINTER_ARRAY_SIZE,
  SAFE_INT_MIN,
  SAFE_INT_MAX,
  SAFE_SQUARE_MIN,
  SAFE_SQUARE_MAX,
  TwoPointerResultType,
  DEFAULT_TWO_POINTER_CAPABILITIES,
  DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS,
  TWO_POINTER_STAT_DESCRIPTORS,
  resolveTwoPointerCapabilities,
  resolveTwoPointerInputConstraints,
};

/**
 * Checks whether an integer array is sorted in non-decreasing (ascending) order.
 * @param {number[]} arr
 * @returns {boolean}
 */
export function isSortedAscending(arr) {
  if (!Array.isArray(arr)) return false;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) return false;
  }
  return true;
}

/**
 * Validates elements inside a numeric integer array against range/domain constraints.
 * @param {number[]} arr
 * @param {string} label
 * @param {Record<string, any>} c
 * @returns {string|null}
 */
function validateArrayElements(arr, label, c) {
  const minVal = typeof c.minValue === 'number' ? c.minValue : SAFE_INT_MIN;
  const maxVal = typeof c.maxValue === 'number' ? c.maxValue : SAFE_INT_MAX;

  for (let i = 0; i < arr.length; i++) {
    const val = arr[i];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return `${label} element at index ${i} must be a finite number.`;
    }
    if (c.integersOnly && !Number.isInteger(val)) {
      return `${label} element at index ${i} (${val}) must be an integer.`;
    }
    if ((!c.allowNegative || c.requiresNonNegative) && val < 0) {
      return `${label} element at index ${i} (${val}) must be non-negative (>= 0).`;
    }
    if (c.requiresDutchFlagValues && val !== 0 && val !== 1 && val !== 2) {
      return `Dutch National Flag requires strictly values in {0, 1, 2}. Found ${val} at index ${i}.`;
    }
    if (val < minVal || val > maxVal) {
      return `${label} element ${val} at index ${i} must be within [${minVal}, ${maxVal}].`;
    }
  }
  return null;
}

function failValidation(error, extra = {}) {
  return { valid: false, isValid: false, error, ...extra };
}

function okValidation() {
  return { valid: true, isValid: true };
}

/**
 * Shared validation for single-array Two-Pointer adapters.
 * Never mutates caller input and returns explicit `requiresSortedAction` when sorted order is violated.
 */
export function validateSingleTwoPointerInput({
  array,
  target,
  pivot,
  constraints = {},
} = {}) {
  const c = { ...DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS, ...constraints };

  if (!Array.isArray(array)) {
    return failValidation('Input must provide an integer array.');
  }

  if (array.length < c.minSize) {
    return failValidation(
      `Array must contain at least ${c.minSize} element${c.minSize === 1 ? '' : 's'}.`
    );
  }

  if (array.length > c.maxSize) {
    return failValidation(
      `Array length (${array.length}) exceeds maximum supported size (${c.maxSize}).`
    );
  }

  const elemErr = validateArrayElements(array, 'Array', c);
  if (elemErr) {
    return failValidation(elemErr);
  }

  if (c.requiresSorted && !isSortedAscending(array)) {
    return failValidation(
      'Input array is not sorted in ascending order. Sort the input or switch to a valid sorted preset.',
      { requiresSortedAction: true }
    );
  }

  if (c.supportsTarget) {
    if (typeof target !== 'number' || !Number.isFinite(target) || !Number.isInteger(target)) {
      return failValidation('Target value must be a finite integer.');
    }
    if (target < SAFE_INT_MIN || target > SAFE_INT_MAX) {
      return failValidation(
        `Target ${target} must lie within [${SAFE_INT_MIN}, ${SAFE_INT_MAX}].`
      );
    }
  }

  if (c.supportsPivot) {
    if (typeof pivot !== 'number' || !Number.isFinite(pivot) || !Number.isInteger(pivot)) {
      return failValidation('Pivot threshold must be a finite integer.');
    }
    if (pivot < SAFE_INT_MIN || pivot > SAFE_INT_MAX) {
      return failValidation(
        `Pivot ${pivot} must lie within [${SAFE_INT_MIN}, ${SAFE_INT_MAX}].`
      );
    }
  }

  return okValidation();
}

/**
 * Shared validation for dual-array Two-Pointer adapters (`arrayA`, `arrayB`).
 */
export function validateDualTwoPointerInput({
  arrayA,
  arrayB,
  constraints = {},
} = {}) {
  const c = { ...DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS, ...constraints };

  if (!Array.isArray(arrayA) || !Array.isArray(arrayB)) {
    return failValidation('Dual-array input must provide both arrayA and arrayB.');
  }

  if (arrayA.length < c.minSize || arrayB.length < c.minSize) {
    return failValidation(`Each input array must contain at least ${c.minSize} elements.`);
  }

  if (arrayA.length > c.maxSize || arrayB.length > c.maxSize) {
    return failValidation(
      `Each array length must not exceed ${c.maxSize} (got ${arrayA.length} and ${arrayB.length}).`
    );
  }

  const errA = validateArrayElements(arrayA, 'Array A', c);
  if (errA) return failValidation(errA);

  const errB = validateArrayElements(arrayB, 'Array B', c);
  if (errB) return failValidation(errB);

  if (c.requiresSorted && (!isSortedAscending(arrayA) || !isSortedAscending(arrayB))) {
    return failValidation(
      'Both Array A and Array B must be sorted in non-decreasing ascending order before merging or intersecting.',
      { requiresSortedAction: true }
    );
  }

  return okValidation();
}

/**
 * Builds a normalized Two-Pointer result payload containing only applicable fields.
 */
export function buildTwoPointerResult({
  status = 'pending',
  resultType,
  found,
  pairIndices,
  pairValues,
  pairs,
  maxArea,
  bestPair,
  totalWater,
  logicalLength,
  outputArray,
  triplets,
  quadruplets,
  partitionBoundary,
  count,
  summary,
} = {}) {
  const res = {
    status,
    resultType,
  };

  if (found !== undefined) res.found = Boolean(found);
  if (pairIndices !== undefined) res.pairIndices = pairIndices;
  if (pairValues !== undefined) res.pairValues = pairValues;
  if (pairs !== undefined) res.pairs = pairs;
  if (maxArea !== undefined) res.maxArea = maxArea;
  if (bestPair !== undefined) res.bestPair = bestPair;
  if (totalWater !== undefined) res.totalWater = totalWater;
  if (logicalLength !== undefined) res.logicalLength = logicalLength;
  if (outputArray !== undefined) res.outputArray = outputArray;
  if (triplets !== undefined) res.triplets = triplets;
  if (quadruplets !== undefined) res.quadruplets = quadruplets;
  if (partitionBoundary !== undefined) res.partitionBoundary = partitionBoundary;
  if (count !== undefined) res.count = count;
  if (summary !== undefined) res.summary = summary;

  return res;
}
