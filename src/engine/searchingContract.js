/**
 * @file searchingContract.js
 * Unified Searching Adapter Contract, Capability Resolver, Result Contract,
 * and Reusable Domain Validation Utilities for AlgoLens Phase 02.1.
 */

import {
  MAX_SEARCH_ARRAY_SIZE,
  MAX_SEARCH_MATRIX_ROWS,
  MAX_SEARCH_MATRIX_COLS,
  SAFE_INT_MIN,
  SAFE_INT_MAX,
  SearchResultType,
  DEFAULT_SEARCHING_CAPABILITIES,
  DEFAULT_SEARCHING_INPUT_CONSTRAINTS,
  SEARCHING_STAT_DESCRIPTORS,
  resolveSearchingCapabilities,
  resolveSearchingInputConstraints,
} from './searchingDescriptors.js';

export {
  MAX_SEARCH_ARRAY_SIZE,
  MAX_SEARCH_MATRIX_ROWS,
  MAX_SEARCH_MATRIX_COLS,
  SAFE_INT_MIN,
  SAFE_INT_MAX,
  SearchResultType,
  DEFAULT_SEARCHING_CAPABILITIES,
  DEFAULT_SEARCHING_INPUT_CONSTRAINTS,
  SEARCHING_STAT_DESCRIPTORS,
  resolveSearchingCapabilities,
  resolveSearchingInputConstraints,
};

/**
 * Builds a normalized searchResult object using only applicable fields (Section 7).
 */
export function buildSearchResult({
  status = 'pending',
  found = false,
  index,
  row,
  column,
  insertionIndex,
  resultType = SearchResultType.EXACT_MATCH,
  target,
  matchedValue = null,
}) {
  const res = {
    status,
    found: Boolean(found),
    resultType,
    target,
    matchedValue: matchedValue !== undefined ? matchedValue : null,
  };

  if (index !== undefined) {
    res.index = index;
  }
  if (row !== undefined) {
    res.row = row;
  }
  if (column !== undefined) {
    res.column = column;
  }
  if (insertionIndex !== undefined) {
    res.insertionIndex = insertionIndex;
  }
  return res;
}

/**
 * Checks whether an integer array is sorted in non-decreasing (ascending) order.
 */
export function isSortedAscending(arr) {
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) return false;
  }
  return true;
}

/**
 * Checks whether an integer array is a rotated non-decreasing sorted array
 * (at most one descent wrap-around: arr[i] > arr[(i + 1) % n]).
 */
export function isRotatedSortedArray(arr) {
  if (arr.length <= 1) return true;
  let drops = 0;
  for (let i = 0; i < arr.length; i++) {
    const next = arr[(i + 1) % arr.length];
    if (arr[i] > next) {
      drops += 1;
      if (drops > 1) return false;
    }
  }
  return true;
}

/**
 * Checks whether an integer array is 1-nearly sorted: every element is displaced
 * by at most 1 index from its sorted position.
 * Equivalent exact characterization: arr[i] >= max(arr[0..i-2]) for all i >= 2.
 */
export function isNearlySortedArray(arr) {
  if (arr.length <= 2) return true;
  let maxTwoBack = arr[0];
  for (let i = 2; i < arr.length; i++) {
    if (arr[i] < maxTwoBack) return false;
    if (arr[i - 1] > maxTwoBack) {
      maxTwoBack = arr[i - 1];
    }
  }
  return true;
}

/**
 * Checks whether a 2D array is rectangular and has rows & columns individually sorted ascending.
 */
export function validateSortedMatrixDomain(matrix, maxRows = MAX_SEARCH_MATRIX_ROWS, maxCols = MAX_SEARCH_MATRIX_COLS) {
  if (!Array.isArray(matrix)) {
    return { isValid: false, error: 'Matrix must be a 2D array of integers.' };
  }
  if (matrix.length > maxRows) {
    return {
      isValid: false,
      error: `Matrix cannot exceed ${maxRows} rows for responsive visualization.`,
    };
  }
  if (matrix.length === 0) {
    return { isValid: true, sanitizedMatrix: [], rows: 0, cols: 0 };
  }
  if (!Array.isArray(matrix[0])) {
    return { isValid: false, error: 'Each matrix row must be an array of integers.' };
  }
  const cols = matrix[0].length;
  if (cols > maxCols) {
    return {
      isValid: false,
      error: `Matrix cannot exceed ${maxCols} columns for responsive visualization.`,
    };
  }
  const sanitized = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    if (!Array.isArray(row) || row.length !== cols) {
      return {
        isValid: false,
        error: `Matrix must be rectangular: row ${r} has length ${Array.isArray(row) ? row.length : 'invalid'} (expected ${cols}).`,
      };
    }
    const cleanRow = [];
    for (let c = 0; c < cols; c++) {
      const val = Number(row[c]);
      if (!Number.isFinite(val) || !Number.isInteger(val)) {
        return {
          isValid: false,
          error: `Matrix cell (${r}, ${c}) must be a finite integer.`,
        };
      }
      if (val < SAFE_INT_MIN || val > SAFE_INT_MAX) {
        return {
          isValid: false,
          error: `Matrix cell (${r}, ${c}) value ${val} is outside safe integer bounds [${SAFE_INT_MIN}, ${SAFE_INT_MAX}].`,
        };
      }
      if (c > 0 && val < cleanRow[c - 1]) {
        return {
          isValid: false,
          error: `Row ${r} is not sorted in ascending order at column ${c} (${cleanRow[c - 1]} > ${val}).`,
        };
      }
      if (r > 0 && val < sanitized[r - 1][c]) {
        return {
          isValid: false,
          error: `Column ${c} is not sorted in ascending order at row ${r} (${sanitized[r - 1][c]} > ${val}).`,
        };
      }
      cleanRow.push(val);
    }
    sanitized.push(cleanRow);
  }
  return { isValid: true, sanitizedMatrix: sanitized, rows: matrix.length, cols };
}

/**
 * Validates a finite integer array + target + optional searching configuration without ever mutating input.
 */
export function validateSearchingInput(input, constraints = {}) {
  const resolved = { ...DEFAULT_SEARCHING_INPUT_CONSTRAINTS, ...constraints };

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      isValid: false,
      error: 'Searching input must be an object containing array/matrix and target.',
    };
  }

  const targetNum = Number(input.target);
  if (
    input.target === undefined ||
    input.target === null ||
    input.target === '' ||
    !Number.isFinite(targetNum) ||
    !Number.isInteger(targetNum)
  ) {
    return {
      isValid: false,
      error: 'Search target must be a finite integer.',
    };
  }
  if (targetNum < SAFE_INT_MIN || targetNum > SAFE_INT_MAX) {
    return {
      isValid: false,
      error: `Search target ${targetNum} is outside safe integer bounds [${SAFE_INT_MIN}, ${SAFE_INT_MAX}].`,
    };
  }

  if (resolved.requiresMatrix) {
    const matrixCheck = validateSortedMatrixDomain(
      input.matrix,
      resolved.maxRows,
      resolved.maxCols
    );
    if (!matrixCheck.isValid) {
      return matrixCheck;
    }
    return {
      isValid: true,
      sanitizedInput: {
        matrix: matrixCheck.sanitizedMatrix,
        target: targetNum,
      },
    };
  }

  const rawArray = input.array;
  if (!Array.isArray(rawArray)) {
    return { isValid: false, error: 'Input array must be an array of finite integers.' };
  }
  if (rawArray.length < resolved.minSize) {
    return {
      isValid: false,
      error: `Input array must contain at least ${resolved.minSize} elements.`,
    };
  }
  if (rawArray.length > resolved.maxSize) {
    return {
      isValid: false,
      error: `Input array cannot exceed ${resolved.maxSize} elements for clear visualization.`,
    };
  }

  const sanitizedArray = [];
  for (let i = 0; i < rawArray.length; i++) {
    const val = Number(rawArray[i]);
    if (!Number.isFinite(val) || !Number.isInteger(val)) {
      return {
        isValid: false,
        error: `Element at index ${i} must be a finite integer.`,
      };
    }
    if (val < resolved.minValue || val > resolved.maxValue) {
      return {
        isValid: false,
        error: `Element ${val} at index ${i} is outside safe integer bounds [${resolved.minValue}, ${resolved.maxValue}].`,
      };
    }
    sanitizedArray.push(val);
  }

  if (resolved.requiresSorted && !isSortedAscending(sanitizedArray)) {
    return {
      isValid: false,
      requiresSortedAction: true,
      error:
        'This algorithm requires an ascending sorted array. Sort the input explicitly or switch to Linear Search.',
    };
  }

  if (resolved.requiresRotatedSorted && !isRotatedSortedArray(sanitizedArray)) {
    return {
      isValid: false,
      error:
        'Input must be a rotated sorted array (ascending sequence rotated at most once).',
    };
  }

  if (resolved.requiresNearlySorted && !isNearlySortedArray(sanitizedArray)) {
    return {
      isValid: false,
      error:
        'Input must be 1-nearly sorted: every element may be displaced by at most 1 position from its sorted index.',
    };
  }

  const sanitizedInput = {
    array: sanitizedArray,
    target: targetNum,
  };

  if (resolved.supportsBlockSize && input.blockSize !== undefined && input.blockSize !== null) {
    const b = Number(input.blockSize);
    if (!Number.isInteger(b) || b < 1 || b > Math.max(1, sanitizedArray.length)) {
      return {
        isValid: false,
        error: `Block size must be an integer between 1 and ${Math.max(1, sanitizedArray.length)}.`,
      };
    }
    sanitizedInput.blockSize = b;
  }

  if (resolved.supportsStartHint && input.startHint !== undefined && input.startHint !== null) {
    const h = Number(input.startHint);
    const maxHint = Math.max(0, sanitizedArray.length - 1);
    if (!Number.isInteger(h) || h < 0 || h > maxHint) {
      return {
        isValid: false,
        error: `Starting hint index must be an integer between 0 and ${maxHint}.`,
      };
    }
    sanitizedInput.startHint = h;
  }

  return { isValid: true, sanitizedInput };
}
