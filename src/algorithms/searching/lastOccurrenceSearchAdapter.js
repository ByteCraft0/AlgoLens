/**
 * @file lastOccurrenceSearchAdapter.js
 * Last Occurrence Search Adapter for AlgoLens Phase 02.1 (Batch D).
 */

import { SearchingCategoryTag } from '../../engine/types.js';
import { SearchResultType, validateSearchingInput } from '../../engine/searchingContract.js';
import { buildStandardSearchPresets } from './searchingAdapterHelpers.js';
import { generateOccurrenceFrames } from './boundarySearchHelpers.js';
import cSourceRaw from '../../../implementations/c/last_occurrence_search.c?raw';

const CPP_SOURCE = `#include <vector>

int lastOccurrenceSearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;
    int candidate = -1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            candidate = mid;
            low = mid + 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}`;

const JS_SOURCE = `function lastOccurrenceSearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;
    let candidate = -1;

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) {
            candidate = mid;
            low = mid + 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}`;

const PYTHON_SOURCE = `def last_occurrence_search(arr, target):
    low = 0
    high = len(arr) - 1
    candidate = -1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            candidate = mid
            low = mid + 1
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return candidate`;

const JAVA_SOURCE = `public class LastOccurrenceSearch {
    public static int lastOccurrenceSearch(int[] arr, int target) {
        if (arr == null) return -1;
        int low = 0;
        int high = arr.length - 1;
        int candidate = -1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) {
                candidate = mid;
                low = mid + 1;
            } else if (arr[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return candidate;
    }
}`;

const CODE_LINES = {
  init: { c: 14, cpp: 4, javascript: 2, python: 2, java: 4 },
  probe: { c: 19, cpp: 9, javascript: 7, python: 7, java: 9 },
  onMatch: { c: 21, cpp: 11, javascript: 9, python: 9, java: 11 },
  goRight: { c: 24, cpp: 14, javascript: 12, python: 12, java: 14 },
  goLeft: { c: 26, cpp: 16, javascript: 14, python: 14, java: 16 },
  done: { c: 29, cpp: 19, javascript: 17, python: 15, java: 19 },
};

const INPUT_CONSTRAINTS = {
  minSize: 0,
  uiMinSize: 0,
  maxSize: 50,
  requiresSorted: true,
  restrictionNote: 'Requires ascending sorted input; locates the largest matching index.',
};

export const lastOccurrenceSearchAdapter = {
  id: 'last-occurrence-search',
  name: 'Last Occurrence Search',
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
  resultType: SearchResultType.LAST_OCCURRENCE,
  description:
    'Duplicate-aware Binary Search variant that records a match candidate and keeps narrowing rightward (low = mid + 1) to locate the largest index matching target.',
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
    return generateOccurrenceFrames(arr, target, 'last', CODE_LINES);
  },

  complexity: {
    time: {
      best: 'O(log n) / O(1) n<=1',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Always completes interval narrowing to verify no later match exists',
      averageNote: 'Guaranteed logarithmic regardless of duplicate run length',
      worstNote: 'At most floor(log2 n) + 1 probes',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Tracks candidate index in one scalar variable',
    },
    explanation:
      'Last Occurrence Search guarantees O(log n) worst-case runtime even on all-equal arrays by setting low = mid + 1 after recording candidate = mid.',
  },

  educationalDetails: {
    definition:
      'Last Occurrence Search returns the largest index i in an ascending sorted array such that arr[i] == target, or -1 if target is absent.',
    coreIntuition:
      'Upon seeing arr[mid] == target, mid is a valid rightmost candidate; we store candidate = mid and advance low = mid + 1 to check if any later copy exists.',
    howItWorks: [
      'Initialize low = 0, high = n - 1, candidate = -1.',
      'While low <= high, probe mid = low + floor((high - low) / 2).',
      'If arr[mid] == target, save candidate = mid and set low = mid + 1.',
      'Otherwise adjust low or high as in standard Binary Search, returning candidate when done.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Duplicate-Safe O(log n)', description: 'Never degrades to linear scanning on duplicate blocks.' },
      { name: 'Pairs with First Occurrence', description: 'Together they compute duplicate range [first..last] in O(log n).' },
    ],
    invariant:
      'Every index > high is > target, and if candidate != -1 then arr[candidate] == target.',
    pseudocode: `function lastOccurrenceSearch(arr, n, target):
  low = 0, high = n - 1, candidate = -1
  while low <= high:
    mid = low + floor((high - low) / 2)
    if arr[mid] == target:
      candidate = mid
      low = mid + 1
    else if arr[mid] < target: low = mid + 1
    else: high = mid - 1
  return candidate`,
    advantages: [
      'Guaranteed O(log n) worst-case even when every element equals target.',
    ],
    limitations: [
      'Requires full O(log n) pass without early return.',
    ],
    commonMistakes: [
      'Scanning linearly rightward from an arbitrary binary search match (`while (arr[i + 1] == target) i++`), which breaks O(log n) on all-equal arrays.',
    ],
    useCases: [
      'Finding upper duplicate boundaries and counting key occurrences in O(log n).',
    ],
    relatedAlgorithms: [
      'First Occurrence Search',
      'Upper Bound (note: Upper Bound - 1 equals Last Occurrence when target is present)',
    ],
    comparisonWithOthers:
      'When target exists in arr, Last Occurrence equals upperBound(arr, target) - 1; when absent, Last Occurrence returns -1 while Upper Bound returns the insertion index.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
