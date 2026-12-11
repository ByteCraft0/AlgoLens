/**
 * @file complexityEngine.js
 * Theoretical growth-rate functions, exact worst-case operation count models,
 * and input-size scaling utilities for the P04 Complexity Challenge Engine.
 * Clearly separates asymptotic growth classes from exact operation counts.
 */

export const GROWTH_FUNCTIONS = Object.freeze([
  { id: 'O(1)', label: 'O(1) Constant', fn: () => 1, color: '#34D399' },
  { id: 'O(log n)', label: 'O(log₂ n) Logarithmic', fn: (n) => (n <= 1 ? 1 : Math.log2(n)), color: '#22D3EE' },
  { id: 'O(n)', label: 'O(n) Linear', fn: (n) => n, color: '#60A5FA' },
  { id: 'O(n log n)', label: 'O(n log₂ n) Linearithmic', fn: (n) => (n <= 1 ? 1 : n * Math.log2(n)), color: '#A78BFA' },
  { id: 'O(n^2)', label: 'O(n²) Quadratic', fn: (n) => n * n, color: '#FBBF24' },
  { id: 'O(2^n)', label: 'O(2ⁿ) Exponential', fn: (n) => (n > 25 ? Math.pow(2, 25) : Math.pow(2, n)), color: '#F87171' },
]);

/**
 * Exact worst-case comparison/operation count formulas for distinct algorithms
 * so learners see that same Big-O class != identical exact operation counts.
 */
export const EXACT_OPERATION_MODELS = Object.freeze({
  'binary-search-iterative': {
    name: 'Binary Search (Worst Case)',
    bigO: 'O(log n)',
    formulaLabel: '⌊log₂(n)⌋ + 1 comparisons',
    exactOps: (n) => (n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1),
  },
  'ternary-search': {
    name: 'Ternary Search (Worst Case)',
    bigO: 'O(log n)',
    formulaLabel: '2·⌊log₃(n)⌋ + 2 comparisons',
    exactOps: (n) => (n <= 0 ? 0 : 2 * Math.floor(Math.log(n) / Math.log(3)) + 2),
  },
  'bubble-sort': {
    name: 'Bubble Sort (Worst Case)',
    bigO: 'O(n²)',
    formulaLabel: 'n(n - 1) / 2 comparisons + n(n - 1) / 2 swaps',
    exactOps: (n) => (n <= 1 ? 0 : n * (n - 1)),
  },
  'selection-sort': {
    name: 'Selection Sort (All Cases)',
    bigO: 'O(n²)',
    formulaLabel: 'n(n - 1) / 2 comparisons + at most (n - 1) swaps',
    exactOps: (n) => (n <= 1 ? 0 : (n * (n - 1)) / 2 + (n - 1)),
  },
  'merge-sort': {
    name: 'Merge Sort (Worst Case)',
    bigO: 'O(n log n)',
    formulaLabel: '≈ n·⌈log₂(n)⌉ - 2^⌈log₂(n)⌉ + 1 comparisons',
    exactOps: (n) => {
      if (n <= 1) return 0;
      const k = Math.ceil(Math.log2(n));
      return Math.max(1, n * k - Math.pow(2, k) + 1);
    },
  },
  'linear-search': {
    name: 'Linear Search (Worst Case)',
    bigO: 'O(n)',
    formulaLabel: 'n comparisons',
    exactOps: (n) => Math.max(0, n),
  },
});

/**
 * Compute scaling table across input sizes for theoretical growth visualization.
 * @param {number} n
 */
export function computeGrowthComparisonSeries(n = 64) {
  const clampedN = Math.max(2, Math.min(4096, Math.floor(Number(n) || 64)));
  return GROWTH_FUNCTIONS.map((gf) => {
    const val = gf.fn(clampedN);
    return {
      id: gf.id,
      label: gf.label,
      color: gf.color,
      n: clampedN,
      theoreticalValue: Number(val.toFixed(2)),
      capped: gf.id === 'O(2^n)' && clampedN > 25,
    };
  });
}

/**
 * Compute exact operation counts for representative algorithms at size n.
 * @param {number} n
 */
export function computeExactOperationComparison(n = 64) {
  const clampedN = Math.max(1, Math.min(4096, Math.floor(Number(n) || 64)));
  return Object.entries(EXACT_OPERATION_MODELS).map(([id, model]) => ({
    algorithmId: id,
    name: model.name,
    bigO: model.bigO,
    formulaLabel: model.formulaLabel,
    n: clampedN,
    exactOperations: model.exactOps(clampedN),
  }));
}
