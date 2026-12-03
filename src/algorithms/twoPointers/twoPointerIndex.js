/**
 * @file twoPointerIndex.js
 * Lightweight metadata index for all 14 Phase 02.2 Two-Pointer algorithms used by
 * the router registry, global search modal, Overview dashboard, and workspace switcher
 * without pulling heavy validators or algorithm adapters into the initial JS chunk.
 */

export const TwoPointerImplementationStatus = Object.freeze({
  AVAILABLE: 'available',
  PLANNED: 'planned',
});

export const TWO_POINTER_INDEX = Object.freeze([
  {
    id: 'pair-with-target-sum',
    slug: 'pair-with-target-sum',
    name: 'Pair with Target Sum',
    primaryCategory: 'Opposite-Direction',
    categoryTags: ['opposite-direction'],
    description:
      'Converges inward on a sorted array to find a pair matching target sum in linear time.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'container-with-most-water',
    slug: 'container-with-most-water',
    name: 'Container With Most Water',
    primaryCategory: 'Opposite-Direction',
    categoryTags: ['opposite-direction'],
    description:
      'Maximizes rectangular container area between vertical boundary walls by advancing the shorter wall.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'trapping-rain-water',
    slug: 'trapping-rain-water',
    name: 'Trapping Rain Water',
    primaryCategory: 'Opposite-Direction',
    categoryTags: ['opposite-direction'],
    description:
      'Maintains monotonic left/right elevation envelopes to accumulate trapped water in O(1) extra space.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'reverse-array',
    slug: 'reverse-array',
    name: 'Reverse Array',
    primaryCategory: 'Opposite-Direction',
    categoryTags: ['opposite-direction'],
    description:
      'Reverses array elements in-place using symmetric inward boundary swaps while tracking element identities.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'sorted-squares',
    slug: 'sorted-squares',
    name: 'Squares of a Sorted Array',
    primaryCategory: 'Opposite-Direction',
    categoryTags: ['opposite-direction'],
    description:
      'Places largest squared magnitudes from negative and positive tails into the output from right to left.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'remove-duplicates-sorted-array',
    slug: 'remove-duplicates-sorted-array',
    name: 'Remove Duplicates from Sorted Array',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: ['slow-fast'],
    description:
      'Compacts unique elements into the logical front prefix [0..k-1] using slow/fast pointers.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'remove-element',
    slug: 'remove-element',
    name: 'Remove Element',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: ['slow-fast'],
    description:
      'Removes every occurrence of target value in-place using a write compaction boundary.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'move-zeroes',
    slug: 'move-zeroes',
    name: 'Move Zeroes',
    primaryCategory: 'Slow / Fast & Read / Write',
    categoryTags: ['slow-fast'],
    description:
      'Compacts all non-zero elements in original relative order and fills trailing positions with zeroes.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'merge-two-sorted-arrays',
    slug: 'merge-two-sorted-arrays',
    name: 'Merge Two Sorted Arrays',
    primaryCategory: 'Parallel Pointers',
    categoryTags: ['parallel-pointers'],
    description:
      'Advancing dual cursors i and j over two sorted sequences to produce a unified sorted output.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'intersection-sorted-arrays',
    slug: 'intersection-sorted-arrays',
    name: 'Intersection of Sorted Arrays',
    primaryCategory: 'Parallel Pointers',
    categoryTags: ['parallel-pointers'],
    description:
      'Finds the multiset intersection of two sorted arrays in linear time using synchronized parallel pointers.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'three-sum',
    slug: 'three-sum',
    name: 'Three Sum',
    primaryCategory: 'Multi-Pointer Sum',
    categoryTags: ['multi-pointer'],
    description:
      'Combines explicit sort preprocessing with a fixed anchor and opposite-direction pointers to find unique triplets.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'four-sum',
    slug: 'four-sum',
    name: 'Four Sum',
    primaryCategory: 'Multi-Pointer Sum',
    categoryTags: ['multi-pointer'],
    description:
      'Extends multi-pointer search with nested anchors (i, j) and deduplicated opposite-direction scan.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'dutch-national-flag',
    slug: 'dutch-national-flag',
    name: 'Dutch National Flag / Sort Colors',
    primaryCategory: 'Partitioning',
    categoryTags: ['partitioning'],
    description:
      'Three-way in-place partitioning over {0, 1, 2} using low, mid, and high region invariants.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
  {
    id: 'partition-array',
    slug: 'partition-array',
    name: 'Partition Array',
    primaryCategory: 'Partitioning',
    categoryTags: ['partitioning'],
    description:
      'Lomuto-style two-pointer boundary partitioning separating elements < pivot from elements >= pivot.',
    status: TwoPointerImplementationStatus.AVAILABLE,
  },
]);

export function getTwoPointerIndexById(id) {
  return TWO_POINTER_INDEX.find((entry) => entry.id === id) || null;
}

export function getImplementedTwoPointerIndexEntries() {
  return TWO_POINTER_INDEX.filter(
    (entry) => entry.status === TwoPointerImplementationStatus.AVAILABLE
  );
}
