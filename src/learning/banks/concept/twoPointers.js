/**
 * @file twoPointers.js
 * Concept quiz bank for Two Pointers (14 algorithms × 3 = 42 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function tpSpec(id, name, { time, space, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand pointer invariants in ${name}.`,
      q: `How do the pointers coordinate in ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'Pointers move randomly until a hash collision occurs.' },
        { id: 'c', label: 'It constructs an O(n²) adjacency matrix first.' },
        { id: 'd', label: 'Only a single static index 0 is ever read.' },
      ],
      correct: 'a',
      hints: [
        `Identify the two (or more) pointer roles in ${name}.`,
        'Two-pointer algorithms maintain a monotonic invariant across passes.',
        'Eliminate options referencing unrelated structures.',
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Analyze time and auxiliary space complexity of ${name}.`,
      q: `What are the time and auxiliary space complexities of ${name}?`,
      options: [
        { id: 'a', label: `Time ${time}, Auxiliary space ${space}` },
        { id: 'b', label: 'Time O(2ⁿ), Auxiliary space O(n²)' },
        { id: 'c', label: 'Time O(1), Auxiliary space O(n³)' },
      ],
      correct: 'a',
      hints: [
        'Count how many total steps the pointers can advance.',
        'Check whether extra arrays are allocated or in-place updates are used.',
        'Compare against the exponential/cubic distractors.',
        `Time ${time}, Auxiliary space ${space}.`,
      ],
      exp: `${name} runs in ${time} time with ${space} auxiliary space.`,
    },
    misconceptionQ: {
      obj: `Verify preconditions and edge cases of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        `Check whether ${name} assumes sorted input or in-place mutation.`,
        'Test on duplicate elements or boundary lengths.',
        'Evaluate the statement carefully.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${time} time, ${space} space).`,
    },
  };
}

const SPECS = [
  tpSpec('pair-with-target-sum', 'Pair with Target Sum', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Left starts at 0 and right at n - 1 on a sorted array; sum < target advances left, sum > target decrements right.',
    misconception: 'True or False: Converging two-pointer Pair Sum works correctly on an unsorted array without sorting first.',
    correctBool: false,
  }),
  tpSpec('container-with-most-water', 'Container With Most Water', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Starts at widest bounds (0, n - 1) and always moves the pointer at the shorter vertical line inward.',
    misconception: 'True or False: Moving the taller line inward can never increase the area over the current width.',
    correctBool: true,
  }),
  tpSpec('trapping-rain-water', 'Trapping Rain Water', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Tracks leftMax and rightMax from both ends, accumulating water on the side with the smaller bounding maximum.',
    misconception: 'True or False: Two-pointer Trapping Rain Water requires O(n) prefix/suffix arrays.',
    correctBool: false,
  }),
  tpSpec('reverse-array', 'Reverse Array', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Swaps arr[left] and arr[right] while advancing left++ and right-- until left >= right.',
    misconception: 'True or False: In-place array reversal performs ⌊n / 2⌋ swaps.',
    correctBool: true,
  }),
  tpSpec('sorted-squares', 'Squares of a Sorted Array', {
    time: 'O(n)', space: 'O(n) output',
    keyIdea: 'Compares |arr[left]| and |arr[right]| from both ends of a sorted array (which may contain negatives) and fills output from back to front.',
    misconception: 'True or False: Squaring a sorted array containing negative numbers preserves sorted order automatically.',
    correctBool: false,
  }),
  tpSpec('remove-duplicates-sorted-array', 'Remove Duplicates from Sorted Array', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Fast pointer scans ahead while slow pointer marks the last unique position, copying whenever arr[fast] != arr[slow].',
    misconception: 'True or False: This in-place slow/fast technique requires the array to be sorted so duplicates are adjacent.',
    correctBool: true,
  }),
  tpSpec('remove-element', 'Remove Element', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Slow pointer writes every element not equal to target val as fast pointer scans the array.',
    misconception: 'True or False: The slow/fast compaction pattern preserves the relative order of retained elements.',
    correctBool: true,
  }),
  tpSpec('move-zeroes', 'Move Zeroes', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Compacts non-zero elements to the front using a write pointer while preserving their relative order, placing zeroes at the tail.',
    misconception: 'True or False: Move Zeroes preserves the relative order of non-zero elements.',
    correctBool: true,
  }),
  tpSpec('merge-two-sorted-arrays', 'Merge Two Sorted Arrays', {
    time: 'O(m + n)', space: 'O(m + n)',
    keyIdea: 'Advances two read cursors across two sorted arrays, emitting the smaller current element at each step.',
    misconception: 'True or False: Merging two sorted arrays of sizes m and n requires O((m + n) log(m + n)) comparisons.',
    correctBool: false,
  }),
  tpSpec('intersection-sorted-arrays', 'Intersection of Two Sorted Arrays', {
    time: 'O(m + n)', space: 'O(1) aux',
    keyIdea: 'Advances the pointer at the smaller value; when arr1[i] == arr2[j], records the match and advances both.',
    misconception: 'True or False: Two-pointer sorted intersection avoids hash tables and runs in O(m + n) time.',
    correctBool: true,
  }),
  tpSpec('three-sum', 'Three Sum (3Sum)', {
    time: 'O(n²)', space: 'O(1) aux (excl. sort)',
    keyIdea: 'Sorts the array, fixes each index i, and runs converging two-pointer search on [i + 1, n - 1] while skipping duplicates.',
    misconception: 'True or False: Sorting first enables 3Sum in O(n²) time instead of O(n³).',
    correctBool: true,
  }),
  tpSpec('four-sum', 'Four Sum (4Sum)', {
    time: 'O(n³)', space: 'O(1) aux (excl. sort)',
    keyIdea: 'Sorts the array, fixes pairs (i, j), and runs converging two-pointer search on [j + 1, n - 1] with duplicate skipping.',
    misconception: 'True or False: Two-pointer 4Sum runs in O(n²) worst-case time.',
    correctBool: false,
  }),
  tpSpec('dutch-national-flag', 'Dutch National Flag (3-Way Partition)', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Maintains three boundaries (low, mid, high) to partition 0s, 1s, and 2s in a single pass.',
    misconception: 'True or False: When swapping arr[mid] == 2 with arr[high], mid must NOT be incremented before inspecting the swapped element.',
    correctBool: true,
  }),
  tpSpec('partition-array', 'Partition Array Around Pivot', {
    time: 'O(n)', space: 'O(1)',
    keyIdea: 'Separates elements satisfying a predicate (< pivot) from (>= pivot) in one linear pass.',
    misconception: 'True or False: Standard in-place two-pointer partitioning is always stable.',
    correctBool: false,
  }),
];

export const TWO_POINTER_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('twoPointers', s));
