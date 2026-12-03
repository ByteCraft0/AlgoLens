/**
 * @file lowerBoundAdapter.js
 * Lower Bound Adapter for AlgoLens Phase 02.1 (Batch D).
 */

import { SearchingCategoryTag } from '../../engine/types.js';
import { SearchResultType, validateSearchingInput } from '../../engine/searchingContract.js';
import { buildStandardSearchPresets } from './searchingAdapterHelpers.js';
import { generateBoundFrames } from './boundarySearchHelpers.js';
import cSourceRaw from '../../../implementations/c/lower_bound.c?raw';

const CPP_SOURCE = `#include <vector>

int lowerBound(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size());

    while (low < high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}`;

const JS_SOURCE = `function lowerBound(arr, target) {
    let low = 0;
    let high = arr.length;

    while (low < high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}`;

const PYTHON_SOURCE = `def lower_bound(arr, target):
    low = 0
    high = len(arr)

    while low < high:
        mid = low + (high - low) // 2
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid
    return low`;

const JAVA_SOURCE = `public class LowerBound {
    public static int lowerBound(int[] arr, int target) {
        if (arr == null) return 0;
        int low = 0;
        int high = arr.length;

        while (low < high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] < target) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }
}`;

const CODE_LINES = {
  init: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  probe: { c: 18, cpp: 8, javascript: 6, python: 6, java: 8 },
  moveRight: { c: 20, cpp: 10, javascript: 8, python: 8, java: 10 },
  moveLeft: { c: 22, cpp: 12, javascript: 10, python: 10, java: 12 },
  done: { c: 25, cpp: 15, javascript: 13, python: 11, java: 15 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote:
    'Half-open [0, n) binary search returning first index i in [0..n] with arr[i] >= target (including n and 0 for empty).',
};

export const lowerBoundAdapter = {
  id: 'lower-bound',
  name: 'Lower Bound',
  category: 'Searching',
  subCategory: 'Boundary Search (Variant of Binary Search)',
  isVariant: true,
  variantOf: 'binary-search-iterative',
  categoryTags: [
    SearchingCategoryTag.SORTED_REQUIRED,
    SearchingCategoryTag.ITERATIVE,
    SearchingCategoryTag.BOUNDARY_SEARCH,
    SearchingCategoryTag.VARIANT,
  ],
  dataStructureType: 'array',
  resultType: SearchResultType.INSERTION_BOUNDARY,
  description:
    'Locates the first valid insertion position i in [0..n] such that arr[i] >= target using half-open [low, high) Binary Search. Returns n when target exceeds all elements.',
  defaultInput: { array: [2, 5, 5, 5, 8, 12, 12, 18, 25], target: 5 },
  presets: buildStandardSearchPresets({ sorted: true, duplicateFocus: true }),
  capabilities: {
    arrayView: true,
    cellViewToggle: true,
    matrixView: false,
    searchRange: true,
    searchResult: true,
    searchBlocks: false,
    searchFormula: true,
    recursionTree: false,
    callStack: false,
  },
  inputConstraints: INPUT_CONSTRAINTS,

  validateInput(input) {
    return validateSearchingInput(input, INPUT_CONSTRAINTS);
  },

  generateInitialState(input) {
    return Array.isArray(input?.array) ? [...input.array] : [];
  },

  generateFrames(input) {
    const arr = Array.isArray(input?.array) ? [...input.array] : [];
    const target = Number(input?.target ?? 0);
    return generateBoundFrames(arr, target, 'lower', CODE_LINES);
  },

  complexity: {
    time: {
      best: 'O(log n)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Converges when low == high',
      averageNote: 'Strictly floor(log2(n + 1)) or ceil(log2(n + 1)) iterations',
      worstNote: 'Halves [low, high) until low == high',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds low, high, mid',
    },
    explanation:
      'Lower Bound executes half-open [0, n) Binary Search, halving the candidate boundary space until low == high in O(log n) time and O(1) space.',
  },

  educationalDetails: {
    definition:
      'Lower Bound returns the smallest index i in [0..n] where arr[i] >= target (with arr[n] treated conceptually as +infinity), which is the earliest position where target can be inserted while keeping arr sorted.',
    coreIntuition:
      'Because the answer can be n (after the last element), we initialize high = n (half-open [low, high)). Whenever arr[mid] < target, mid cannot be the boundary so low = mid + 1; otherwise mid is a valid candidate so high = mid.',
    howItWorks: [
      'Initialize half-open bounds low = 0, high = n.',
      'While low < high, compute mid = low + floor((high - low) / 2).',
      'If arr[mid] < target, set low = mid + 1; else set high = mid.',
      'When low == high, return low (in [0..n]; 0 for empty arrays).',
    ],
    inputRequirements: 'Requires an ascending sorted integer array (empty array returns 0).',
    properties: [
      { name: 'Half-Open Interval [low, high)', description: 'high = n avoids invalid array reads because mid < high strictly.' },
      { name: 'Insertion Boundary Semantics', description: 'Returning n is a valid insertion position, never an error or failed search.' },
    ],
    invariant:
      'For all i < low, arr[i] < target; for all i >= high (with i < n), arr[i] >= target.',
    pseudocode: `function lowerBound(arr, n, target):
  low = 0, high = n
  while low < high:
    mid = low + floor((high - low) / 2)
    if arr[mid] < target: low = mid + 1
    else: high = mid
  return low`,
    advantages: [
      'Unified foundation for binary search on answers, insertion indices, and duplicate counting.',
    ],
    limitations: [
      'Callers wanting an exact-match index must additionally verify idx < n && arr[idx] == target.',
    ],
    commonMistakes: [
      'Initializing high = n - 1, making it impossible to return n when target > arr[n - 1].',
      'Treating returned index n as an error instead of a valid end-of-array insertion slot.',
    ],
    useCases: [
      'Maintaining sorted order during insertion, range queries, and C++ std::lower_bound / Python bisect_left semantics.',
    ],
    relatedAlgorithms: [
      'Upper Bound',
      'First Occurrence Search',
    ],
    comparisonWithOthers:
      'Lower Bound finds the first element >= target (so it lands on the first duplicate if present), whereas Upper Bound finds the first element > target.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
