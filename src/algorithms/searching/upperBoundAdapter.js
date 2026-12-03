/**
 * @file upperBoundAdapter.js
 * Upper Bound Adapter for AlgoLens Phase 02.1 (Batch D).
 */

import { SearchingCategoryTag } from '../../engine/types.js';
import { SearchResultType, validateSearchingInput } from '../../engine/searchingContract.js';
import { buildStandardSearchPresets } from './searchingAdapterHelpers.js';
import { generateBoundFrames } from './boundarySearchHelpers.js';
import cSourceRaw from '../../../implementations/c/upper_bound.c?raw';
import cppSourceRaw from '../../../implementations/cpp/upper_bound.cpp?raw';
import jsSourceRaw from '../../../implementations/javascript/upper_bound.js?raw';
import pythonSourceRaw from '../../../implementations/python/upper_bound.py?raw';
import javaSourceRaw from '../../../implementations/java/UpperBound.java?raw';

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
    'Half-open [0, n) binary search returning first index i in [0..n] with arr[i] > target (including n and 0 for empty).',
};

export const upperBoundAdapter = {
  id: 'upper-bound',
  canonicalCPath: 'implementations/c/upper_bound.c',
  name: 'Upper Bound',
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
    'Locates the first valid insertion position i in [0..n] such that arr[i] > target using half-open [low, high) Binary Search. Returns n when all elements are <= target.',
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
    return generateBoundFrames(arr, target, 'upper', CODE_LINES);
  },

  complexity: {
    time: {
      best: 'O(log n)',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Converges when low == high',
      averageNote: 'Halves half-open [low, high) in O(log n) iterations',
      worstNote: 'At most ceil(log2(n + 1)) iterations',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Constant scalar bounds low, high, mid',
    },
    explanation:
      'Upper Bound uses half-open [0, n) Binary Search to find the first element strictly greater than target in O(log n) time and O(1) space.',
  },

  educationalDetails: {
    definition:
      'Upper Bound returns the smallest index i in [0..n] where arr[i] > target (returning n if every element is <= target, and 0 on empty arrays).',
    coreIntuition:
      'The only difference from Lower Bound is the predicate `arr[mid] <= target` instead of `arr[mid] < target`, pushing low past all duplicates of target.',
    howItWorks: [
      'Initialize half-open bounds low = 0, high = n.',
      'While low < high, compute mid = low + floor((high - low) / 2).',
      'If arr[mid] <= target, set low = mid + 1; else set high = mid.',
      'When low == high, return low (valid boundary in [0..n]).',
    ],
    inputRequirements: 'Requires an ascending sorted integer array (empty array returns 0).',
    properties: [
      { name: 'Half-Open Interval [low, high)', description: 'Safely returns n when target >= arr[n - 1] without reading arr[n].' },
      { name: 'Count Formula', description: 'Count of target in sorted arr equals upperBound(target) - lowerBound(target).' },
    ],
    invariant:
      'For all i < low, arr[i] <= target; for all i >= high (with i < n), arr[i] > target.',
    pseudocode: `function upperBound(arr, n, target):
  low = 0, high = n
  while low < high:
    mid = low + floor((high - low) / 2)
    if arr[mid] <= target: low = mid + 1
    else: high = mid
  return low`,
    advantages: [
      'Computes exact duplicate counts and exclusive range ends cleanly in O(log n).',
    ],
    limitations: [
      'Does not indicate directly whether target appeared; pair with Lower Bound for presence checks.',
    ],
    commonMistakes: [
      'Using `<` instead of `<=` (which computes Lower Bound instead of Upper Bound).',
      'Initializing high = n - 1 and missing insertion index n.',
    ],
    useCases: [
      'C++ std::upper_bound / Python bisect_right semantics, histogram binning, and range counting.',
    ],
    relatedAlgorithms: [
      'Lower Bound',
      'Last Occurrence Search',
    ],
    comparisonWithOthers:
      'Lower Bound stops at the start of any duplicate run of target, whereas Upper Bound stops immediately past the end of that duplicate run.',
  },

  code: {
    c: cSourceRaw,
    cpp: cppSourceRaw,
    javascript: jsSourceRaw,
    python: pythonSourceRaw,
    java: javaSourceRaw,
  },
};
