/**
 * @file firstOccurrenceSearchAdapter.js
 * First Occurrence Search Adapter for AlgoLens Phase 02.1 (Batch D).
 */

import { SearchingCategoryTag } from '../../engine/types.js';
import { SearchResultType, validateSearchingInput } from '../../engine/searchingContract.js';
import { buildStandardSearchPresets } from './searchingAdapterHelpers.js';
import { generateOccurrenceFrames } from './boundarySearchHelpers.js';
import cSourceRaw from '../../../implementations/c/first_occurrence_search.c?raw';

const CPP_SOURCE = `#include <vector>

int firstOccurrenceSearch(const std::vector<int>& arr, int target) {
    int low = 0;
    int high = static_cast<int>(arr.size()) - 1;
    int candidate = -1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) {
            candidate = mid;
            high = mid - 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}`;

const JS_SOURCE = `function firstOccurrenceSearch(arr, target) {
    let low = 0;
    let high = arr.length - 1;
    let candidate = -1;

    while (low <= high) {
        const mid = low + Math.floor((high - low) / 2);
        if (arr[mid] === target) {
            candidate = mid;
            high = mid - 1;
        } else if (arr[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return candidate;
}`;

const PYTHON_SOURCE = `def first_occurrence_search(arr, target):
    low = 0
    high = len(arr) - 1
    candidate = -1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            candidate = mid
            high = mid - 1
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return candidate`;

const JAVA_SOURCE = `public class FirstOccurrenceSearch {
    public static int firstOccurrenceSearch(int[] arr, int target) {
        if (arr == null) return -1;
        int low = 0;
        int high = arr.length - 1;
        int candidate = -1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) {
                candidate = mid;
                high = mid - 1;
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
  restrictionNote: 'Requires ascending sorted input; locates the smallest matching index.',
};

export const firstOccurrenceSearchAdapter = {
  id: 'first-occurrence-search',
  name: 'First Occurrence Search',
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
  resultType: SearchResultType.FIRST_OCCURRENCE,
  description:
    'Duplicate-aware Binary Search variant that records a match candidate and keeps narrowing leftward (high = mid - 1) to locate the smallest index matching target.',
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
    return generateOccurrenceFrames(arr, target, 'first', CODE_LINES);
  },

  complexity: {
    time: {
      best: 'O(log n) / O(1) n<=1',
      average: 'O(log n)',
      worst: 'O(log n)',
      bestNote: 'Always completes interval narrowing to verify no earlier match exists',
      averageNote: 'Guaranteed logarithmic regardless of duplicate run length',
      worstNote: 'At most floor(log2 n) + 1 probes',
    },
    space: {
      auxiliary: 'O(1)',
      auxiliaryNote: 'Tracks candidate index in one scalar variable',
    },
    explanation:
      'Unlike standard Binary Search which stops on the first match found, First Occurrence Search continues halving leftward even after finding target so no duplicate run can force an O(n) linear scan.',
  },

  educationalDetails: {
    definition:
      'First Occurrence Search returns the smallest index i in an ascending sorted array such that arr[i] == target, or -1 if target is absent.',
    coreIntuition:
      'Finding arr[mid] == target proves mid is a valid match, so we save candidate = mid and discard [mid..high] to check if an earlier match exists in [low..mid - 1].',
    howItWorks: [
      'Initialize low = 0, high = n - 1, candidate = -1.',
      'While low <= high, probe mid = low + floor((high - low) / 2).',
      'If arr[mid] == target, save candidate = mid and set high = mid - 1.',
      'Otherwise adjust low = mid + 1 or high = mid - 1 as in standard Binary Search.',
      'Return candidate after low > high.',
    ],
    inputRequirements: 'Requires an ascending sorted integer array.',
    properties: [
      { name: 'Duplicate-Safe O(log n)', description: 'Avoids linear leftward scanning over long duplicate runs.' },
      { name: 'Candidate Persistence', description: 'Maintains best known leftmost match across subsequent interval updates.' },
    ],
    invariant:
      'Every index in [0..low - 1] is < target, and if candidate != -1 then arr[candidate] == target and no match exists in [candidate + 1..high] that is smaller.',
    pseudocode: `function firstOccurrenceSearch(arr, n, target):
  low = 0, high = n - 1, candidate = -1
  while low <= high:
    mid = low + floor((high - low) / 2)
    if arr[mid] == target:
      candidate = mid
      high = mid - 1
    else if arr[mid] < target: low = mid + 1
    else: high = mid - 1
  return candidate`,
    advantages: [
      'Guaranteed O(log n) even when all n elements equal target.',
    ],
    limitations: [
      'Cannot exit early upon seeing target; always finishes the O(log n) search.',
    ],
    commonMistakes: [
      'Walking backward linearly from the first match (`while (arr[i - 1] == target) i--`), degrading to O(n) on all-equal arrays.',
    ],
    useCases: [
      'Counting duplicate frequencies via lastOccurrence - firstOccurrence + 1 in O(log n) time.',
    ],
    relatedAlgorithms: [
      'Last Occurrence Search',
      'Lower Bound',
    ],
    comparisonWithOthers:
      'First Occurrence Search returns -1 when target is absent, whereas Lower Bound returns the insertion index where target would be placed.',
  },

  code: {
    c: cSourceRaw,
    cpp: CPP_SOURCE,
    javascript: JS_SOURCE,
    python: PYTHON_SOURCE,
    java: JAVA_SOURCE,
  },
};
