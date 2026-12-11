/**
 * @file sorting.js
 * Concept quiz bank for Sorting (25 algorithms × 3 = 75 questions).
 */

import { buildThreeConceptQuestions } from './conceptQuestionBuilder.js';

function sortSpec(id, name, { avg, worst, space, stable, adaptive, keyIdea, misconception, correctBool }) {
  return {
    id,
    name,
    behaviorQ: {
      obj: `Understand the core mechanism of ${name}.`,
      q: `Which statement best describes the core mechanism of ${name}?`,
      options: [
        { id: 'a', label: keyIdea },
        { id: 'b', label: 'It always requires a balanced binary search tree for sorting.' },
        { id: 'c', label: 'It sorts only by hashing keys into random buckets without ordering.' },
        { id: 'd', label: 'It runs in O(1) worst-case time on arbitrary inputs.' },
      ],
      correct: 'a',
      hints: [
        `Recall how ${name} organizes or partitions elements.`,
        `Eliminate options that contradict comparison/distribution sorting fundamentals.`,
        `Focus on the defining operation of ${name}.`,
        keyIdea,
      ],
      exp: `${name}: ${keyIdea}`,
    },
    complexityQ: {
      obj: `Identify time, space, and stability properties of ${name}.`,
      q: `For ${name}, which combination of worst-case time, auxiliary space, and stability is accurate?`,
      options: [
        {
          id: 'a',
          label: `Worst time ${worst}, Average ${avg}, Auxiliary space ${space}, ${stable ? 'Stable' : 'Not stable'}`,
        },
        {
          id: 'b',
          label: `Worst time O(1), Average O(1), Auxiliary space O(n²), ${stable ? 'Not stable' : 'Stable'}`,
        },
        {
          id: 'c',
          label: `Worst time O(2ⁿ), Average O(n²), Auxiliary space O(n), ${stable ? 'Not stable' : 'Stable'}`,
        },
      ],
      correct: 'a',
      hints: [
        `Check whether ${name} preserves relative order of equal keys (${stable ? 'stable' : 'unstable'}).`,
        `Consider its worst-case runtime (${worst}) and extra memory (${space}).`,
        'Compare option (a) against the impossible O(1) and O(2ⁿ) distractors.',
        `Option (a) accurately states ${worst} worst-case, ${avg} average, ${space} space, ${stable ? 'stable' : 'unstable'}.`,
      ],
      exp: `${name} has ${avg} average time, ${worst} worst-case time, ${space} auxiliary space, and is ${stable ? 'stable' : 'unstable'}.`,
    },
    misconceptionQ: {
      obj: `Address common misconception or use-case property of ${name}.`,
      q: misconception,
      correctBool,
      hints: [
        `Review whether ${name} is ${adaptive ? 'adaptive to presorted input' : 'non-adaptive'} and ${stable ? 'stable' : 'unstable'}.`,
        'Test the claim against a small boundary input (sorted, reverse-sorted, or duplicate keys).',
        'Check if the statement overgeneralizes or contradicts the invariant.',
        `The statement is ${correctBool ? 'True' : 'False'}.`,
      ],
      exp: `${correctBool ? 'True' : 'False'}. ${name} (${avg} avg, ${worst} worst, ${space} space, ${stable ? 'stable' : 'unstable'}).`,
    },
  };
}

const SPECS = [
  sortSpec('bubble-sort', 'Bubble Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, adaptive: true,
    keyIdea: 'Repeatedly compares and swaps adjacent out-of-order elements, bubbling extrema to the boundary.',
    misconception: 'True or False: With an early-exit swapped flag, Bubble Sort finishes in O(n) comparisons on an already sorted array.',
    correctBool: true,
  }),
  sortSpec('selection-sort', 'Selection Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: false, adaptive: false,
    keyIdea: 'Selects the minimum element from the unsorted suffix and swaps it into the next sorted prefix position.',
    misconception: 'True or False: Standard in-place Selection Sort is stable when swapping non-adjacent elements.',
    correctBool: false,
  }),
  sortSpec('insertion-sort', 'Insertion Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, adaptive: true,
    keyIdea: 'Inserts each next element into its proper position within the already-sorted prefix by shifting larger items right.',
    misconception: 'True or False: Insertion Sort is adaptive and performs O(n) work on nearly sorted arrays.',
    correctBool: true,
  }),
  sortSpec('merge-sort', 'Merge Sort', {
    avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: true, adaptive: false,
    keyIdea: 'Recursively divides the array into halves, sorts each half, and merges two sorted runs.',
    misconception: 'True or False: Top-down array Merge Sort runs in O(1) auxiliary space.',
    correctBool: false,
  }),
  sortSpec('quick-sort-lomuto', 'Quick Sort (Lomuto)', {
    avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) avg stack', stable: false, adaptive: false,
    keyIdea: 'Partitions around a pivot using a single forward scan boundary i and recurses on both sides.',
    misconception: 'True or False: Deterministic last-element Lomuto Quick Sort degrades to O(n²) on already sorted arrays.',
    correctBool: true,
  }),
  sortSpec('quick-sort-hoare', 'Quick Sort (Hoare)', {
    avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) avg stack', stable: false, adaptive: false,
    keyIdea: 'Uses two converging pointers from both ends to partition elements <= pivot and >= pivot with fewer swaps than Lomuto.',
    misconception: 'True or False: In Hoare partitioning, the pivot is guaranteed to end up at its final sorted index equal to the returned split index.',
    correctBool: false,
  }),
  sortSpec('heap-sort', 'Heap Sort', {
    avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: false, adaptive: false,
    keyIdea: 'Builds a max-heap in O(n) and repeatedly extracts the maximum element to the end of the array.',
    misconception: 'True or False: Heap Sort guarantees O(n log n) worst-case time while using O(1) auxiliary space.',
    correctBool: true,
  }),
  sortSpec('shell-sort', 'Shell Sort', {
    avg: 'O(n^(1.3..1.5))', worst: 'O(n²) (Shell gap)', space: 'O(1)', stable: false, adaptive: true,
    keyIdea: 'Performs gapped insertion sorts with decreasing gap sequences until gap = 1.',
    misconception: 'True or False: Shell Sort is a stable sorting algorithm because it is based on Insertion Sort.',
    correctBool: false,
  }),
  sortSpec('counting-sort', 'Counting Sort', {
    avg: 'O(n + k)', worst: 'O(n + k)', space: 'O(n + k)', stable: true, adaptive: false,
    keyIdea: 'Counts key frequencies in a range of size k and uses prefix sums to place elements stably without comparisons.',
    misconception: 'True or False: Counting Sort is efficient when key range k is vastly larger than n (e.g., 64-bit integers).',
    correctBool: false,
  }),
  sortSpec('radix-sort', 'Radix Sort', {
    avg: 'O(d(n + b))', worst: 'O(d(n + b))', space: 'O(n + b)', stable: true, adaptive: false,
    keyIdea: 'Sorts integers or fixed-length keys digit-by-digit from least significant to most significant using a stable subroutine.',
    misconception: 'True or False: LSD Radix Sort requires its per-digit subroutine to be stable for correctness.',
    correctBool: true,
  }),
  sortSpec('bucket-sort', 'Bucket Sort', {
    avg: 'O(n + k)', worst: 'O(n²)', space: 'O(n + k)', stable: true, adaptive: false,
    keyIdea: 'Distributes elements into range-partitioned buckets, sorts each bucket, and concatenates them.',
    misconception: 'True or False: If all elements fall into a single bucket and Insertion Sort is used per bucket, Bucket Sort degrades to O(n²).',
    correctBool: true,
  }),
  sortSpec('cocktail-shaker-sort', 'Cocktail Shaker Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, adaptive: true,
    keyIdea: 'Bidirectionally bubbles largest elements right and smallest elements left on alternating passes.',
    misconception: 'True or False: Cocktail Shaker Sort improves asymptotic worst-case complexity from O(n²) to O(n log n).',
    correctBool: false,
  }),
  sortSpec('comb-sort', 'Comb Sort', {
    avg: 'O(n²/2ᵖ)', worst: 'O(n²)', space: 'O(1)', stable: false, adaptive: true,
    keyIdea: 'Eliminates small trailing values ("turtles") by comparing elements at shrinking gaps (factor ~1.3) before gap 1.',
    misconception: 'True or False: Comb Sort is stable because it only swaps elements.',
    correctBool: false,
  }),
  sortSpec('gnome-sort', 'Gnome Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, adaptive: true,
    keyIdea: 'Steps forward when adjacent elements are ordered and steps backward swapping whenever an inversion is found.',
    misconception: 'True or False: Gnome Sort uses O(1) auxiliary space and is stable.',
    correctBool: true,
  }),
  sortSpec('cycle-sort', 'Cycle Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: false, adaptive: false,
    keyIdea: 'Decomposes the permutation into cycles to place each element directly into its final rank, minimizing writes.',
    misconception: 'True or False: Cycle Sort is designed to minimize the number of memory writes.',
    correctBool: true,
  }),
  sortSpec('pigeonhole-sort', 'Pigeonhole Sort', {
    avg: 'O(n + R)', worst: 'O(n + R)', space: 'O(n + R)', stable: true, adaptive: false,
    keyIdea: 'Places each item directly into a pigeonhole indexed by (key - min) for integer keys with small range R.',
    misconception: 'True or False: Pigeonhole Sort is a comparison-based sort.',
    correctBool: false,
  }),
  sortSpec('tim-sort', 'TimSort', {
    avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: true, adaptive: true,
    keyIdea: 'Detects natural monotonic runs, extends short runs with binary insertion sort, and merges runs via galloping.',
    misconception: 'True or False: TimSort achieves O(n) time on already sorted or reverse-sorted inputs.',
    correctBool: true,
  }),
  sortSpec('intro-sort', 'IntroSort', {
    avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(log n)', stable: false, adaptive: false,
    keyIdea: 'Starts with Quick Sort, switches to Heap Sort when recursion depth exceeds 2·log₂(n), and uses Insertion Sort for tiny partitions.',
    misconception: 'True or False: IntroSort avoids Quick Sort’s O(n²) worst case by falling back to Heap Sort.',
    correctBool: true,
  }),
  sortSpec('three-way-quick-sort', '3-Way Quick Sort', {
    avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) avg', stable: false, adaptive: true,
    keyIdea: 'Partitions into < pivot, == pivot, and > pivot regions so duplicate keys are excluded from recursion.',
    misconception: 'True or False: On an array where all elements are identical, 3-Way Quick Sort finishes in O(n) time.',
    correctBool: true,
  }),
  sortSpec('randomized-quick-sort', 'Randomized Quick Sort', {
    avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) expected', stable: false, adaptive: false,
    keyIdea: 'Selects a random pivot in each partition so no fixed input order triggers quadratic behavior deterministically.',
    misconception: 'True or False: Randomizing the pivot eliminates the theoretical O(n²) worst case completely.',
    correctBool: false,
  }),
  sortSpec('bitonic-sort', 'Bitonic Sort', {
    avg: 'O(n log² n)', worst: 'O(n log² n)', space: 'O(1) iterative', stable: false, adaptive: false,
    keyIdea: 'A data-oblivious sorting network that recursively builds and merges bitonic sequences via compare-and-exchange stages.',
    misconception: 'True or False: Bitonic Sort performs comparisons in a fixed schedule independent of input values, making it suited for parallel hardware.',
    correctBool: true,
  }),
  sortSpec('odd-even-sort', 'Odd-Even Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, adaptive: true,
    keyIdea: 'Alternates between comparing/swapping all odd-even pairs and all even-odd pairs until no swaps occur.',
    misconception: 'True or False: Odd-Even Sort runs in O(n log n) sequential comparisons.',
    correctBool: false,
  }),
  sortSpec('pancake-sort', 'Pancake Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: false, adaptive: false,
    keyIdea: 'Sorts exclusively using prefix-reversal ("flip") operations to bring each maximum element to its target suffix.',
    misconception: 'True or False: Pancake Sort is allowed to swap arbitrary non-adjacent pairs directly in one operation.',
    correctBool: false,
  }),
  sortSpec('strand-sort', 'Strand Sort', {
    avg: 'O(n²)', worst: 'O(n²)', space: 'O(n)', stable: true, adaptive: true,
    keyIdea: 'Repeatedly extracts an increasing subsequence (strand) from remaining items and merges it into the sorted result.',
    misconception: 'True or False: Strand Sort runs in O(n) time when the input is already strictly increasing.',
    correctBool: true,
  }),
  sortSpec('tree-sort', 'Tree Sort', {
    avg: 'O(n log n)', worst: 'O(n²)', space: 'O(n)', stable: false, adaptive: false,
    keyIdea: 'Inserts all elements into a Binary Search Tree and emits them via an in-order traversal.',
    misconception: 'True or False: Unbalanced BST Tree Sort degrades to O(n²) on already sorted input.',
    correctBool: true,
  }),
];

export const SORTING_CONCEPT_QUESTIONS = SPECS.flatMap((s) => buildThreeConceptQuestions('sorting', s));
