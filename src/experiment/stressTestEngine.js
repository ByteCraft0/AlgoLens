/**
 * @file stressTestEngine.js
 * Controlled local Stress-Test Arena engine for P06.
 * Measures scaling behavior over increasing input sizes within documented browser-safe bounds,
 * validates every run with independent correctness oracles, and separates non-visual
 * computation from bounded visualization traces.
 */

import { computeBenchmarkStats } from './raceEngine.js';
import {
  EXPERIMENT_BOUNDS,
  clampSize,
  generateArrayInput,
  generateSearchInput,
} from './inputGenerators.js';
import { verifySearchingOutput, verifySortingOutput } from './correctnessOracles.js';

/**
 * Compute input size steps between minSize and maxSize.
 */
export function buildSizeSchedule({
  minSize = 10,
  maxSize = 400,
  stepStrategy = 'geometric',
  points = 6,
} = {}) {
  const safeMin = clampSize(minSize, EXPERIMENT_BOUNDS.MIN_ARRAY_SIZE, EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE);
  const safeMax = clampSize(Math.max(safeMin, maxSize), safeMin, EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE);
  const count = Math.max(2, Math.min(12, Math.floor(Number(points) || 6)));

  if (safeMin === safeMax) return [safeMin];

  const sizes = new Set();
  if (stepStrategy === 'linear') {
    for (let i = 0; i < count; i += 1) {
      const val = Math.round(safeMin + ((safeMax - safeMin) * i) / (count - 1));
      sizes.add(val);
    }
  } else {
    const ratio = Math.pow(safeMax / safeMin, 1 / (count - 1));
    for (let i = 0; i < count; i += 1) {
      sizes.add(Math.min(safeMax, Math.round(safeMin * Math.pow(ratio, i))));
    }
    sizes.add(safeMax);
  }
  return Array.from(sizes).sort((a, b) => a - b);
}

/**
 * Lightweight non-visual sorting kernels with exact operation counters.
 * Keeps visual trace limits intact while allowing safe larger-n scaling experiments.
 */
const STRESS_SORTING_KERNELS = {
  'bubble-sort': (input) => {
    const arr = [...input];
    let comparisons = 0;
    let swaps = 0;
    let writes = 0;
    for (let i = 0; i < arr.length - 1; i += 1) {
      let swapped = false;
      for (let j = 0; j < arr.length - i - 1; j += 1) {
        comparisons += 1;
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps += 1;
          writes += 2;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    return { output: arr, comparisons, swaps, writes, reads: comparisons * 2 };
  },
  'selection-sort': (input) => {
    const arr = [...input];
    let comparisons = 0;
    let swaps = 0;
    let writes = 0;
    for (let i = 0; i < arr.length - 1; i += 1) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j += 1) {
        comparisons += 1;
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        swaps += 1;
        writes += 2;
      }
    }
    return { output: arr, comparisons, swaps, writes, reads: comparisons * 2 };
  },
  'insertion-sort': (input) => {
    const arr = [...input];
    let comparisons = 0;
    let writes = 0;
    for (let i = 1; i < arr.length; i += 1) {
      const key = arr[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons += 1;
        if (arr[j] > key) {
          arr[j + 1] = arr[j];
          writes += 1;
          j -= 1;
        } else {
          break;
        }
      }
      arr[j + 1] = key;
      writes += 1;
    }
    return { output: arr, comparisons, swaps: null, writes, reads: comparisons + writes };
  },
  'merge-sort': (input) => {
    const arr = [...input];
    let comparisons = 0;
    let writes = 0;
    function sort(lo, hi) {
      if (lo >= hi) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid + 1, hi);
      const left = arr.slice(lo, mid + 1);
      const right = arr.slice(mid + 1, hi + 1);
      let i = 0;
      let j = 0;
      let k = lo;
      while (i < left.length && j < right.length) {
        comparisons += 1;
        if (left[i] <= right[j]) {
          arr[k++] = left[i++];
        } else {
          arr[k++] = right[j++];
        }
        writes += 1;
      }
      while (i < left.length) {
        arr[k++] = left[i++];
        writes += 1;
      }
      while (j < right.length) {
        arr[k++] = right[j++];
        writes += 1;
      }
    }
    sort(0, arr.length - 1);
    return { output: arr, comparisons, swaps: null, writes, reads: comparisons * 2 };
  },
  'quick-sort-lomuto': (input) => {
    const arr = [...input];
    let comparisons = 0;
    let swaps = 0;
    let writes = 0;
    // Iterative stack to avoid call-stack overflow on worst-case sorted n=1200
    const stack = [[0, arr.length - 1]];
    while (stack.length > 0) {
      const [lo, hi] = stack.pop();
      if (lo >= hi) continue;
      const pivot = arr[hi];
      let i = lo;
      for (let j = lo; j < hi; j += 1) {
        comparisons += 1;
        if (arr[j] <= pivot) {
          if (i !== j) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
            swaps += 1;
            writes += 2;
          }
          i += 1;
        }
      }
      if (i !== hi) {
        [arr[i], arr[hi]] = [arr[hi], arr[i]];
        swaps += 1;
        writes += 2;
      }
      if (i - 1 > lo) stack.push([lo, i - 1]);
      if (i + 1 < hi) stack.push([i + 1, hi]);
    }
    return { output: arr, comparisons, swaps, writes, reads: comparisons * 2 };
  },
  'heap-sort': (input) => {
    const arr = [...input];
    const n = arr.length;
    let comparisons = 0;
    let swaps = 0;
    let writes = 0;
    function heapify(size, root) {
      let idx = root;
      while (true) {
        let largest = idx;
        const left = 2 * idx + 1;
        const right = 2 * idx + 2;
        if (left < size) {
          comparisons += 1;
          if (arr[left] > arr[largest]) largest = left;
        }
        if (right < size) {
          comparisons += 1;
          if (arr[right] > arr[largest]) largest = right;
        }
        if (largest === idx) break;
        [arr[idx], arr[largest]] = [arr[largest], arr[idx]];
        swaps += 1;
        writes += 2;
        idx = largest;
      }
    }
    for (let i = Math.floor(n / 2) - 1; i >= 0; i -= 1) heapify(n, i);
    for (let i = n - 1; i > 0; i -= 1) {
      [arr[0], arr[i]] = [arr[i], arr[0]];
      swaps += 1;
      writes += 2;
      heapify(i, 0);
    }
    return { output: arr, comparisons, swaps, writes, reads: comparisons * 2 };
  },
};

const STRESS_SEARCH_KERNELS = {
  'linear-search': (arr, target) => {
    let comparisons = 0;
    for (let i = 0; i < arr.length; i += 1) {
      comparisons += 1;
      if (arr[i] === target) return { index: i, comparisons, reads: comparisons };
    }
    return { index: -1, comparisons, reads: comparisons };
  },
  'binary-search-iterative': (arr, target) => {
    let comparisons = 0;
    let lo = 0;
    let hi = arr.length - 1;
    while (lo <= hi) {
      const mid = lo + ((hi - lo) >> 1);
      comparisons += 1;
      if (arr[mid] === target) return { index: mid, comparisons, reads: comparisons };
      if (arr[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return { index: -1, comparisons, reads: comparisons };
  },
  'jump-search': (arr, target) => {
    const n = arr.length;
    if (n === 0) return { index: -1, comparisons: 0, reads: 0 };
    let comparisons = 0;
    const step = Math.max(1, Math.floor(Math.sqrt(n)));
    let prev = 0;
    let curr = step;
    while (prev < n) {
      comparisons += 1;
      if (arr[Math.min(curr, n) - 1] >= target) break;
      prev = curr;
      curr += step;
      if (prev >= n) return { index: -1, comparisons, reads: comparisons };
    }
    for (let i = prev; i < Math.min(curr, n); i += 1) {
      comparisons += 1;
      if (arr[i] === target) return { index: i, comparisons, reads: comparisons };
    }
    return { index: -1, comparisons, reads: comparisons };
  },
};

export const STRESS_SUPPORTED_ALGORITHMS = Object.freeze([
  { id: 'bubble-sort', name: 'Bubble Sort', domain: 'sorting', quadratic: true, complexity: 'O(n^2)' },
  { id: 'selection-sort', name: 'Selection Sort', domain: 'sorting', quadratic: true, complexity: 'O(n^2)' },
  { id: 'insertion-sort', name: 'Insertion Sort', domain: 'sorting', quadratic: true, complexity: 'O(n^2)' },
  { id: 'quick-sort-lomuto', name: 'Quick Sort (Lomuto)', domain: 'sorting', quadratic: true, complexity: 'O(n log n) / O(n^2)' },
  { id: 'merge-sort', name: 'Merge Sort', domain: 'sorting', quadratic: false, complexity: 'O(n log n)' },
  { id: 'heap-sort', name: 'Heap Sort', domain: 'sorting', quadratic: false, complexity: 'O(n log n)' },
  { id: 'linear-search', name: 'Linear Search', domain: 'searching', quadratic: false, complexity: 'O(n)' },
  { id: 'binary-search-iterative', name: 'Iterative Binary Search', domain: 'searching', quadratic: false, complexity: 'O(log n)' },
  { id: 'jump-search', name: 'Jump Search', domain: 'searching', quadratic: false, complexity: 'O(sqrt(n))' },
]);

/**
 * Run a controlled local stress test across increasing input sizes.
 */
export function runStressTest({
  algorithmId = 'merge-sort',
  distribution = 'uniform-random',
  minSize = 20,
  maxSize = 500,
  stepStrategy = 'geometric',
  points = 6,
  repetitions = 5,
  seed = EXPERIMENT_BOUNDS.DEFAULT_SEED,
  maxDurationMs = 4000,
  onProgress = null,
  signal = null,
} = {}) {
  const descriptor = STRESS_SUPPORTED_ALGORITHMS.find((a) => a.id === algorithmId);
  if (!descriptor) {
    throw new Error(`Algorithm "${algorithmId}" is not registered for Stress-Test Arena.`);
  }

  const maxAllowed = descriptor.quadratic
    ? EXPERIMENT_BOUNDS.MAX_QUADRATIC_STRESS_SIZE
    : EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE;

  const schedule = buildSizeSchedule({
    minSize,
    maxSize: Math.min(maxSize, maxAllowed),
    stepStrategy,
    points,
  });

  const safeReps = Math.max(1, Math.min(EXPERIMENT_BOUNDS.MAX_REPETITIONS, Number(repetitions) || 5));
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rows = [];
  let failedRuns = 0;
  let abortedReason = null;

  for (let idx = 0; idx < schedule.length; idx += 1) {
    const n = schedule[idx];
    if (signal?.aborted) {
      abortedReason = 'Cancelled by user.';
      break;
    }
    const elapsedTotal = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
    if (elapsedTotal > maxDurationMs) {
      abortedReason = `Stopped at n=${n} after exceeding ${maxDurationMs} ms job time limit.`;
      break;
    }

    const runSeed = seed + idx * 101;
    const timings = [];
    let lastMetrics = null;
    let oracleResult = null;

    if (descriptor.domain === 'searching') {
      const searchInput = generateSearchInput({
        configuration: distribution,
        size: n,
        seed: runSeed,
        requiresSorted: algorithmId !== 'linear-search',
        maxSize: maxAllowed,
      });
      const kernel = STRESS_SEARCH_KERNELS[algorithmId];
      for (let r = 0; r < safeReps; r += 1) {
        const arrCopy = [...searchInput.array];
        const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const res = kernel(arrCopy, searchInput.target);
        const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        timings.push(Math.max(0, t1 - t0));
        lastMetrics = res;
        if (r === 0) {
          oracleResult = verifySearchingOutput({
            input: searchInput.array,
            target: searchInput.target,
            returnedIndex: res.index,
            semantics: 'exact-match',
            seed: runSeed,
          });
        }
      }
    } else {
      const arrInput = generateArrayInput({
        distribution,
        size: n,
        seed: runSeed,
        maxSize: maxAllowed,
        challengingAlgorithmId: algorithmId,
      });
      const kernel = STRESS_SORTING_KERNELS[algorithmId];
      for (let r = 0; r < safeReps; r += 1) {
        const arrCopy = [...arrInput];
        const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const res = kernel(arrCopy);
        const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        timings.push(Math.max(0, t1 - t0));
        lastMetrics = res;
        if (r === 0) {
          oracleResult = verifySortingOutput({
            input: arrInput,
            output: res.output,
            seed: runSeed,
          });
        }
      }
    }

    if (!oracleResult?.passed) {
      failedRuns += 1;
    }

    const timingStats = computeBenchmarkStats(timings);
    rows.push({
      size: n,
      seed: runSeed,
      repetitions: safeReps,
      comparisons: lastMetrics?.comparisons ?? null,
      writes: lastMetrics?.writes ?? null,
      swaps: lastMetrics?.swaps ?? null,
      reads: lastMetrics?.reads ?? null,
      timing: timingStats,
      oracle: oracleResult,
    });

    if (typeof onProgress === 'function') {
      onProgress({
        completed: idx + 1,
        total: schedule.length,
        currentSize: n,
      });
    }
  }

  return {
    algorithmId,
    algorithmName: descriptor.name,
    domain: descriptor.domain,
    complexity: descriptor.complexity,
    distribution,
    seed,
    repetitions: safeReps,
    maxAllowedSize: maxAllowed,
    abortedReason,
    failedRuns,
    allPassed: failedRuns === 0 && !abortedReason,
    rows,
    environment: {
      runtime: 'JavaScript (Isolated Non-Visual Kernel)',
      timingNote: 'Times measured in milliseconds; browser timer precision may limit sub-millisecond resolution.',
    },
  };
}
