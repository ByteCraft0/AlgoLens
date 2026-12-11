/**
 * @file challengingInputs.js
 * Educational challenging-input intelligence for P06.
 * Explains why specific distributions stress-test or trigger unfavorable behavior
 * in an algorithm, which operations increase, complexity assumptions, and whether
 * the case is a proven worst case or an illustrative challenging example.
 */

const CHALLENGING_PROFILES = Object.freeze({
  'quick-sort-lomuto': {
    recommendedDistribution: 'sorted-ascending',
    classification: 'Proven Worst Case',
    title: 'Already-Sorted Array (Last-Element Pivot)',
    whyChallenging:
      'Lomuto partition picks the rightmost element as the pivot. When the array is already sorted ascending (or descending, or all equal), every partition produces a 0-element subarray and an (n - 1)-element subarray.',
    expectedIncrease: ['comparisons', 'recursionDepth', 'stackFrames'],
    complexityAssumption: 'Degrades from O(n log n) average to Θ(n²) comparisons and O(n) call-stack depth.',
  },
  'quick-sort-hoare': {
    recommendedDistribution: 'sorted-descending',
    classification: 'Challenging Example (Implementation-Dependent)',
    title: 'Sorted / Reverse-Sorted Boundary Pivot',
    whyChallenging:
      'When Hoare partition selects an endpoint pivot on monotonic input, one side of the partition shrinks by only a single element per recursive call.',
    expectedIncrease: ['comparisons', 'recursionDepth'],
    complexityAssumption: 'Can approach O(n²) comparisons if pivot selection is not randomized or median-of-three.',
  },
  'insertion-sort': {
    recommendedDistribution: 'sorted-descending',
    classification: 'Proven Worst Case',
    title: 'Strictly Reverse-Sorted Array',
    whyChallenging:
      'Every new element at index i is smaller than all i preceding elements, forcing the inner loop to shift the entire sorted prefix right by one position.',
    expectedIncrease: ['comparisons', 'shifts', 'writes'],
    complexityAssumption: 'Exactly n(n - 1)/2 comparisons and shifts — Θ(n²) time.',
  },
  'bubble-sort': {
    recommendedDistribution: 'sorted-descending',
    classification: 'Proven Worst Case',
    title: 'Reverse-Sorted Array',
    whyChallenging:
      'The largest element starts at index 0 and every pair is inverted, preventing early-exit termination and forcing all n - 1 passes with maximum adjacent swaps.',
    expectedIncrease: ['comparisons', 'swaps', 'writes'],
    complexityAssumption: 'n(n - 1)/2 comparisons and n(n - 1)/2 swaps — Θ(n²) time.',
  },
  'selection-sort': {
    recommendedDistribution: 'sorted-descending',
    classification: 'Input-Insensitive Comparison Cost',
    title: 'Any Ordering (Comparison Count Fixed)',
    whyChallenging:
      'Selection Sort always scans the entire unsorted suffix to find the minimum, performing n(n - 1)/2 comparisons even on an already-sorted array.',
    expectedIncrease: ['comparisons', 'reads'],
    complexityAssumption: 'Always Θ(n²) comparisons regardless of distribution; swaps remain O(n).',
  },
  'merge-sort': {
    recommendedDistribution: 'alternating-high-low',
    classification: 'Challenging Example (Maximal Merge Comparisons)',
    title: 'Alternating / Interleaved Subarrays',
    whyChallenging:
      'While Merge Sort remains O(n log n) on all inputs, interleaved values prevent one sub-run from draining early during merge, maximizing comparisons per merge step.',
    expectedIncrease: ['comparisons', 'writes'],
    complexityAssumption: 'Remains Θ(n log n) comparisons and O(n) auxiliary space.',
  },
  'tim-sort': {
    recommendedDistribution: 'sawtooth',
    classification: 'Challenging Example',
    title: 'Short Descending / Sawtooth Runs',
    whyChallenging:
      'TimSort thrives on long natural runs. Sawtooth and alternating patterns break natural run lengths, reducing galloping and forcing frequent binary insertion + merge work.',
    expectedIncrease: ['comparisons', 'writes'],
    complexityAssumption: 'Transitions from O(n) best-case on sorted runs toward O(n log n).',
  },
  'linear-search': {
    recommendedDistribution: 'target-absent',
    classification: 'Proven Worst Case',
    title: 'Absent Target',
    whyChallenging:
      'Because the target is not in the array, Linear Search must inspect every single element from index 0 to n - 1 before concluding absence.',
    expectedIncrease: ['comparisons', 'reads'],
    complexityAssumption: 'Exactly n comparisons — Θ(n) worst-case time.',
  },
  'binary-search-iterative': {
    recommendedDistribution: 'target-absent',
    classification: 'Proven Worst Case',
    title: 'Absent Target / Leaf Boundary',
    whyChallenging:
      'An absent target forces the interval [low..high] to shrink all the way down until low > high, executing the maximum ⌊log₂(n)⌋ + 1 probes.',
    expectedIncrease: ['comparisons', 'reads'],
    complexityAssumption: 'Θ(log n) worst-case comparisons.',
  },
  'interpolation-search': {
    recommendedDistribution: 'sorted-ascending',
    classification: 'Challenging Example (Non-Uniform Exponential Gaps)',
    title: 'Skewed / Non-Uniform Distribution',
    whyChallenging:
      'Interpolation Search assumes uniformly distributed keys. Exponentially growing gaps mislead the linear probe formula into scanning step-by-step.',
    expectedIncrease: ['comparisons', 'reads'],
    complexityAssumption: 'Degrades from O(log log n) average on uniform keys to O(n) worst case on skewed keys.',
  },
});

const DEFAULT_PROFILE = {
  recommendedDistribution: 'sorted-descending',
  classification: 'Challenging Example',
  title: 'Reverse-Ordered / High-Entropy Input',
  whyChallenging:
    'Reverse-ordered or high-inversion inputs maximize element displacement and prevent adaptive early-exit shortcuts.',
  expectedIncrease: ['comparisons', 'writes'],
  complexityAssumption: 'Demonstrates non-adaptive upper-bound behavior for the algorithm.',
};

/**
 * Retrieve educational challenging-input profile for an algorithm ID.
 * @param {string} algorithmId
 */
export function getChallengingInputProfile(algorithmId) {
  const profile = CHALLENGING_PROFILES[algorithmId] || DEFAULT_PROFILE;
  return {
    algorithmId,
    ...profile,
  };
}
