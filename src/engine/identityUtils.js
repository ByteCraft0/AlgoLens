/**
 * @file identityUtils.js
 * Shared element identity tracking, permutation verification, and stability assertion utilities
 * for AlgoLens sorting adapters and contract test suites.
 */

/**
 * Converts an index (0, 1, 2, ...) into an alphabetical duplicate badge ('A', 'B', ..., 'AA').
 * Preserves existing AlgoLens duplicate badge convention across all sorting visualizers.
 * @param {number} duplicateOffset - Zero-based occurrence offset among equal values.
 * @returns {string}
 */
export function formatDuplicateSuffix(duplicateOffset) {
  let idx = Math.max(0, Math.floor(duplicateOffset));
  let label = '';
  do {
    label = String.fromCharCode(65 + (idx % 26)) + label;
    idx = Math.floor(idx / 26) - 1;
  } while (idx >= 0);
  return label;
}

/**
 * Builds duplicate identity suffix tags parallel to an input numeric array.
 * Unique values receive `''`, while repeated values receive `'A'`, `'B'`, etc.
 * @param {number[]} values
 * @returns {string[]}
 */
export function buildDuplicateTags(values) {
  if (!Array.isArray(values)) return [];
  const counts = new Map();
  for (const val of values) {
    counts.set(val, (counts.get(val) || 0) + 1);
  }
  const seen = new Map();
  return values.map((val) => {
    if ((counts.get(val) || 0) <= 1) return '';
    const offset = seen.get(val) || 0;
    seen.set(val, offset + 1);
    return formatDuplicateSuffix(offset);
  });
}

/**
 * Creates identity-tracked element objects for stability-preserving visualizations and tests.
 * @param {number[]} values
 * @param {{ idPrefix?: string }} [options]
 * @returns {Array<{ id: string, value: number, initialIndex: number, tag: string, label: string }>}
 */
export function createTrackedElements(values, options = {}) {
  const prefix = options.idPrefix || 'item';
  const tags = buildDuplicateTags(values);
  return (Array.isArray(values) ? values : []).map((value, initialIndex) => {
    const tag = tags[initialIndex];
    return {
      id: `${prefix}-${initialIndex}`,
      value,
      initialIndex,
      tag,
      label: `${value}${tag}`,
    };
  });
}

/**
 * Shallow-clones an array of tracked element objects.
 * @template T
 * @param {T[]} items
 * @returns {T[]}
 */
export function cloneTrackedElements(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({ ...item }));
}

/**
 * Checks whether an array is sorted according to order ('asc' | 'desc').
 * @param {number[]} values
 * @param {'asc'|'desc'} [order='asc']
 * @returns {boolean}
 */
export function isSortedArray(values, order = 'asc') {
  if (!Array.isArray(values) || values.length <= 1) return true;
  for (let i = 1; i < values.length; i++) {
    if (order === 'desc') {
      if (values[i] > values[i - 1]) return false;
    } else if (values[i] < values[i - 1]) {
      return false;
    }
  }
  return true;
}

/**
 * Verifies multiset/permutation preservation between two numeric arrays regardless of order.
 * @param {number[]} initialValues
 * @param {number[]} finalValues
 * @returns {{ isPermutation: boolean, reason?: string }}
 */
export function checkPermutationInvariant(initialValues, finalValues) {
  if (!Array.isArray(initialValues) || !Array.isArray(finalValues)) {
    return { isPermutation: false, reason: 'Both inputs must be arrays.' };
  }
  if (initialValues.length !== finalValues.length) {
    return {
      isPermutation: false,
      reason: `Length mismatch: expected ${initialValues.length}, got ${finalValues.length}.`,
    };
  }

  const freq = new Map();
  for (const val of initialValues) {
    freq.set(val, (freq.get(val) || 0) + 1);
  }
  for (const val of finalValues) {
    const remaining = freq.get(val) || 0;
    if (remaining === 0) {
      return {
        isPermutation: false,
        reason: `Unexpected or over-represented element ${val} in output.`,
      };
    }
    freq.set(val, remaining - 1);
  }
  return { isPermutation: true };
}

/**
 * Verifies sort stability using tracked item identities (equal values must keep initialIndex ascending).
 * Note: Observing equal numeric values alone is never proof of stability; object identities are required.
 * @param {Array<{ id: string|number, value: number, initialIndex: number }>} initialItems
 * @param {Array<{ id: string|number, value: number, initialIndex: number }>} finalItems
 * @returns {{ isStableObserved: boolean, inversions: Array<{ value: number, firstId: string|number, secondId: string|number }> }}
 */
export function checkStabilityWithIdentities(initialItems, finalItems) {
  const inversions = [];
  if (!Array.isArray(initialItems) || !Array.isArray(finalItems)) {
    return { isStableObserved: false, inversions };
  }
  if (initialItems.length !== finalItems.length) {
    return { isStableObserved: false, inversions };
  }

  for (let i = 1; i < finalItems.length; i++) {
    const prev = finalItems[i - 1];
    const curr = finalItems[i];
    if (prev && curr && prev.value === curr.value && prev.initialIndex > curr.initialIndex) {
      inversions.push({
        value: curr.value,
        firstId: prev.id,
        secondId: curr.id,
      });
    }
  }

  return {
    isStableObserved: inversions.length === 0,
    inversions,
  };
}
