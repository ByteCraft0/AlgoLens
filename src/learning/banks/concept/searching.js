/**
 * @file searching.js
 * Concept quiz bank for Searching (20 algorithms × 3 = 60 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function searchSpec(id, name, { sortedReq, worst, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the search strategy and preconditions of ${name}.`,
      q: `Which description accurately captures how ${name} locates a target?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It hashes every array element into a trie before each query.' },
        { id: 'c', label: 'It sorts the array in-place on every search call.' },
        { id: 'd', label: 'It always examines only index 0 and index n - 1.' },
      ],
      correct: 'a',
      hints: [
        `Think about how ${name} narrows or scans the search space.`,
        `Requires sorted input: ${sortedReq ? 'Yes' : 'No'}.`,
        'Rule out options that invent unrelated data structures.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Identify worst-case time, auxiliary space, and precondition of ${name}.`,
      q: `Which complexity and precondition profile is accurate for ${name}?`,
      options: [
        {
          id: 'a',
          label: `Worst time ${worst}, Auxiliary space ${space}, Sorted input required: ${sortedReq ? 'Yes' : 'No'}`,
        },
        {
          id: 'b',
          label: `Worst time O(1), Auxiliary space O(n²), Sorted input required: ${sortedReq ? 'No' : 'Yes'}`,
        },
        {
          id: 'c',
          label: `Worst time O(n!), Auxiliary space O(n), Sorted input required: ${sortedReq ? 'No' : 'Yes'}`,
        },
      ],
      correct: 'a',
      hints: [
        `Does ${name} require a sorted/monotonic input? (${sortedReq ? 'Yes' : 'No'}).`,
        `Check worst-case time (${worst}) and auxiliary space (${space}).`,
        'Compare against the O(1) and O(n!) distractors.',
        `Option (a) is accurate: ${worst} worst time, ${space} space.`,
      ],
      exp: `${name} has ${worst} worst-case time, ${space} auxiliary space, and ${sortedReq ? 'requires sorted/structured input' : 'works on unsorted arrays'}.`,
    },
    misconceptionQ: {
      obj: `Verify edge cases and misconceptions for ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        `Consider ${name} preconditions and worst-case inputs.`,
        'Think about duplicates, missing targets, or distribution skew.',
        'Check whether the statement holds universally.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name}: ${worst} worst time, ${space} space.`,
    },
  };
}

const SPECS = [
  searchSpec('linear-search', 'Linear Search', {
    sortedReq: false, worst: 'O(n)', space: 'O(1)',
    keyIdea: 'Scans elements sequentially from index 0 until the target matches or the array ends.',
    misconception: 'True or False: Linear Search requires the input array to be sorted.',
    correctBool: false,
  }),
  searchSpec('sentinel-linear-search', 'Sentinel Linear Search', {
    sortedReq: false, worst: 'O(n)', space: 'O(1)',
    keyIdea: 'Places the target temporarily at the last position (saving the original) to eliminate the loop-bounds check per iteration.',
    misconception: 'True or False: Sentinel Linear Search changes the asymptotic complexity from O(n) to O(log n).',
    correctBool: false,
  }),
  searchSpec('binary-search-iterative', 'Iterative Binary Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Halves a sorted search interval [low, high] repeatedly by comparing the midpoint against the target.',
    misconception: 'True or False: Using low + (high - low) / 2 avoids signed integer overflow compared to (low + high) / 2.',
    correctBool: true,
  }),
  searchSpec('binary-search-recursive', 'Recursive Binary Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(log n) call stack',
    keyIdea: 'Recursively narrows the sorted interval [low, high] to either the left or right half around mid.',
    misconception: 'True or False: Recursive Binary Search uses O(1) call-stack space.',
    correctBool: false,
  }),
  searchSpec('jump-search', 'Jump Search', {
    sortedReq: true, worst: 'O(√n)', space: 'O(1)',
    keyIdea: 'Jumps ahead by fixed blocks of size √n on a sorted array, then performs a linear scan inside the candidate block.',
    misconception: 'True or False: The optimal fixed block size for Jump Search on n elements is √n.',
    correctBool: true,
  }),
  searchSpec('interpolation-search', 'Interpolation Search', {
    sortedReq: true, worst: 'O(n) (O(log log n) uniform)', space: 'O(1)',
    keyIdea: 'Estimates the probe position linearly from target value relative to arr[low] and arr[high] in sorted arrays.',
    misconception: 'True or False: Interpolation Search guarantees O(log log n) worst-case time on exponentially skewed sorted data.',
    correctBool: false,
  }),
  searchSpec('exponential-search', 'Exponential Search', {
    sortedReq: true, worst: 'O(log i) <= O(log n)', space: 'O(1)',
    keyIdea: 'Doubles the bound index (1, 2, 4, 8, ...) until exceeding target, then runs Binary Search in [bound/2, min(bound, n-1)].',
    misconception: 'True or False: Exponential Search is especially effective for unbounded or infinite sorted streams when the target is near the start.',
    correctBool: true,
  }),
  searchSpec('fibonacci-search', 'Fibonacci Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Divides the sorted array using consecutive Fibonacci numbers, avoiding division operations.',
    misconception: 'True or False: Fibonacci Search only uses addition and subtraction to compute split offsets.',
    correctBool: true,
  }),
  searchSpec('ternary-search', 'Ternary Search', {
    sortedReq: true, worst: 'O(log₃ n)', space: 'O(1)',
    keyIdea: 'Splits the sorted interval into thirds using two midpoints (mid1, mid2) per iteration.',
    misconception: 'True or False: Ternary Search always performs fewer element comparisons than Binary Search on sorted arrays.',
    correctBool: false,
  }),
  searchSpec('uniform-binary-search', 'Uniform Binary Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(log n) lookup table',
    keyIdea: 'Uses a precomputed delta table of step offsets to adjust the midpoint without recomputing (low + high) / 2.',
    misconception: 'True or False: Uniform Binary Search trades O(log n) delta-table space to avoid midpoint arithmetic during queries.',
    correctBool: true,
  }),
  searchSpec('meta-binary-search', 'Meta Binary Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Constructs the target index bit-by-bit from most significant bit to least significant bit in a sorted array.',
    misconception: 'True or False: Meta Binary Search (one-sided binary search) requires the input array to be sorted.',
    correctBool: true,
  }),
  searchSpec('galloping-search', 'Galloping Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Expands step sizes exponentially from the current cursor to bracket the target, then binary-searches the bracket.',
    misconception: 'True or False: TimSort uses galloping search during merge when one run consistently wins.',
    correctBool: true,
  }),
  searchSpec('block-search', 'Block Search', {
    sortedReq: true, worst: 'O(√n)', space: 'O(1)',
    keyIdea: 'Partitions the sorted array into contiguous blocks, scans block maxima to locate the block, then scans within the block.',
    misconception: 'True or False: Block Search works on completely unsorted arrays without preprocessing.',
    correctBool: false,
  }),
  searchSpec('first-occurrence-search', 'First Occurrence Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'When arr[mid] == target, records mid as a candidate and continues searching the left half [low, mid - 1].',
    misconception: 'True or False: Standard Binary Search that returns immediately on arr[mid] == target always returns the first occurrence.',
    correctBool: false,
  }),
  searchSpec('last-occurrence-search', 'Last Occurrence Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'When arr[mid] == target, records mid as a candidate and continues searching the right half [mid + 1, high].',
    misconception: 'True or False: Finding both first and last occurrence lets you count duplicates in O(log n) time.',
    correctBool: true,
  }),
  searchSpec('lower-bound', 'Lower Bound', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Finds the first index i in [0, n] such that arr[i] >= target using half-open interval [low, high).',
    misconception: 'True or False: If all elements in the array are strictly less than target, Lower Bound returns n.',
    correctBool: true,
  }),
  searchSpec('upper-bound', 'Upper Bound', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'Finds the first index i in [0, n] such that arr[i] > target using half-open interval [low, high).',
    misconception: 'True or False: Lower Bound and Upper Bound return the same index when target is not present in the sorted array.',
    correctBool: true,
  }),
  searchSpec('rotated-array-search', 'Rotated Sorted Array Search', {
    sortedReq: true, worst: 'O(log n) (distinct)', space: 'O(1)',
    keyIdea: 'In a rotated sorted array with distinct elements, at least one half [low..mid] or [mid..high] is guaranteed sorted at each step.',
    misconception: 'True or False: With arbitrary duplicate elements, worst-case rotated array search can degrade to O(n).',
    correctBool: true,
  }),
  searchSpec('nearly-sorted-array-search', 'Nearly Sorted Array Search', {
    sortedReq: true, worst: 'O(log n)', space: 'O(1)',
    keyIdea: 'In an array where each element is at most 1 index away from its sorted position, checks mid, mid - 1, and mid + 1 before jumping by 2.',
    misconception: 'True or False: Modified binary search on a k=1 nearly sorted array still runs in O(log n) time.',
    correctBool: true,
  }),
  searchSpec('sorted-matrix-search', 'Sorted 2D Matrix Search', {
    sortedReq: true, worst: 'O(log(m·n)) or O(m + n)', space: 'O(1)',
    keyIdea: 'Staircase search starts at top-right (or bottom-left) of a row/column-sorted matrix, eliminating one row or column per step.',
    misconception: 'True or False: Starting staircase search at the top-left corner uniquely eliminates either a row or column on comparison.',
    correctBool: false,
  }),
];

export const SEARCHING_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('searching', s));
