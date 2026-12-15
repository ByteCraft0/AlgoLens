/**
 * @file inputGenerators.js
 * Deterministic, bounded, seeded input generators for P06 Race & Stress-Test Arena.
 * Covers Array distributions, Searching configurations, Graph configurations, and String configurations.
 */

export const EXPERIMENT_BOUNDS = Object.freeze({
  MIN_ARRAY_SIZE: 2,
  MAX_VISUAL_ARRAY_SIZE: 50,
  MAX_STRESS_ARRAY_SIZE: 2500,
  MAX_QUADRATIC_STRESS_SIZE: 1200,
  MAX_REPETITIONS: 25,
  MAX_TRACE_FRAMES: 4000,
  MAX_GRAPH_NODES: 40,
  MAX_STRING_LENGTH: 200,
  DEFAULT_SEED: 42,
});

/**
 * Deterministic 32-bit seeded PRNG (Mulberry32).
 * @param {number} seed
 * @returns {() => number}
 */
export function createSeededRng(seed = EXPERIMENT_BOUNDS.DEFAULT_SEED) {
  let state = (Number(seed) >>> 0) || 1;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ARRAY_DISTRIBUTIONS = Object.freeze([
  { id: 'uniform-random', label: 'Uniform Random', description: 'Evenly distributed integers across [1..maxVal].' },
  { id: 'sorted-ascending', label: 'Sorted Ascending', description: 'Already sorted in nondecreasing order.' },
  { id: 'sorted-descending', label: 'Sorted Descending', description: 'Strictly or weakly decreasing order.' },
  { id: 'nearly-sorted', label: 'Nearly Sorted', description: 'Sorted array with ~10% local swaps.' },
  { id: 'all-equal', label: 'All Equal', description: 'Every element has the same value.' },
  { id: 'many-duplicates', label: 'Many Duplicates', description: 'Heavy repetition across small value buckets.' },
  { id: 'few-unique', label: 'Few Unique (3 values)', description: 'Only 3 distinct values (Dutch National Flag style).' },
  { id: 'alternating-high-low', label: 'Alternating High/Low', description: 'Zig-zag between large and small values.' },
  { id: 'organ-pipe', label: 'Organ-Pipe', description: 'Increases to peak at midpoint then decreases.' },
  { id: 'sawtooth', label: 'Sawtooth', description: 'Repeating ascending runs that reset sharply.' },
  { id: 'negative-positive', label: 'Negative & Positive Mix', description: 'Balanced negative, zero, and positive integers.' },
  { id: 'challenging', label: 'Algorithm-Challenging', description: 'Adversarial or unfavorable pattern for selected algorithm.' },
]);

export const SEARCH_CONFIGURATIONS = Object.freeze([
  { id: 'target-beginning', label: 'Target at Beginning', description: 'Target placed at index 0.' },
  { id: 'target-middle', label: 'Target in Middle', description: 'Target placed near floor(n / 2).' },
  { id: 'target-end', label: 'Target at End', description: 'Target placed at index n - 1.' },
  { id: 'target-absent', label: 'Target Absent', description: 'Target guaranteed not present in the array.' },
  { id: 'duplicate-targets', label: 'Duplicate Targets', description: 'Multiple contiguous or scattered occurrences of target.' },
  { id: 'boundary-targets', label: 'Boundary Targets', description: 'Target at min/max extremes or just outside bounds.' },
]);

export const GRAPH_CONFIGURATIONS = Object.freeze([
  { id: 'sparse', label: 'Sparse Graph', description: 'Low edge-to-vertex ratio (|E| ≈ 1.5 |V|).' },
  { id: 'dense', label: 'Dense Graph', description: 'High edge density approaching complete graph.' },
  { id: 'disconnected', label: 'Disconnected Graph', description: 'Multiple isolated connected components.' },
  { id: 'tree', label: 'Tree', description: 'Connected acyclic undirected graph (|E| = |V| - 1).' },
  { id: 'dag', label: 'Directed Acyclic Graph (DAG)', description: 'Topological ordering exists without cycles.' },
  { id: 'cyclic', label: 'Cyclic Graph', description: 'Contains directed or undirected cycles.' },
  { id: 'weighted', label: 'Weighted Graph', description: 'Positive integer edge weights.' },
  { id: 'zero-weight', label: 'Zero-Weight Edges', description: 'Valid non-negative weights including 0-cost edges.' },
]);

export const STRING_CONFIGURATIONS = Object.freeze([
  { id: 'repeated-chars', label: 'Repeated Characters', description: 'Long runs of identical characters (e.g. aaaaa...b).' },
  { id: 'repeated-prefixes', label: 'Repeated Prefixes', description: 'Pattern prefixes recurring before mismatch.' },
  { id: 'alternating-chars', label: 'Alternating Characters', description: 'Periodic ababab... sequences.' },
  { id: 'empty-input', label: 'Empty Input', description: 'Empty text or pattern edge case where permitted.' },
  { id: 'long-common-prefixes', label: 'Long Common Prefixes', description: 'Strings sharing extensive prefix segments.' },
  { id: 'overlapping-patterns', label: 'Overlapping Patterns', description: 'Pattern occurrences overlapping inside text.' },
]);

/**
 * Clamp requested size within safe bounds.
 */
export function clampSize(size, min = EXPERIMENT_BOUNDS.MIN_ARRAY_SIZE, max = EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE) {
  const n = Math.floor(Number(size) || min);
  return Math.max(min, Math.min(max, n));
}

/**
 * Generate a deterministic integer array for a given distribution and seed.
 */
export function generateArrayInput({
  distribution = 'uniform-random',
  size = 16,
  seed = EXPERIMENT_BOUNDS.DEFAULT_SEED,
  maxSize = EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE,
  challengingAlgorithmId = null,
} = {}) {
  const n = clampSize(size, EXPERIMENT_BOUNDS.MIN_ARRAY_SIZE, maxSize);
  const rng = createSeededRng(seed);
  const arr = new Array(n);

  switch (distribution) {
    case 'sorted-ascending': {
      for (let i = 0; i < n; i += 1) arr[i] = i * 3 + 5;
      break;
    }
    case 'sorted-descending': {
      for (let i = 0; i < n; i += 1) arr[i] = (n - i) * 3 + 2;
      break;
    }
    case 'nearly-sorted': {
      for (let i = 0; i < n; i += 1) arr[i] = i * 3 + 5;
      const swaps = Math.max(1, Math.floor(n * 0.1));
      for (let s = 0; s < swaps; s += 1) {
        const i = Math.floor(rng() * n);
        const j = Math.min(n - 1, Math.max(0, i + (rng() < 0.5 ? 1 : -1)));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      break;
    }
    case 'all-equal': {
      const val = 42;
      arr.fill(val);
      break;
    }
    case 'many-duplicates': {
      const buckets = Math.max(2, Math.min(6, Math.floor(Math.sqrt(n))));
      for (let i = 0; i < n; i += 1) {
        arr[i] = (Math.floor(rng() * buckets) + 1) * 10;
      }
      break;
    }
    case 'few-unique': {
      const palette = [10, 50, 90];
      for (let i = 0; i < n; i += 1) {
        arr[i] = palette[Math.floor(rng() * palette.length)];
      }
      break;
    }
    case 'alternating-high-low': {
      for (let i = 0; i < n; i += 1) {
        arr[i] = i % 2 === 0 ? 10 + i : 100 + (n - i);
      }
      break;
    }
    case 'organ-pipe': {
      const mid = Math.floor(n / 2);
      for (let i = 0; i < n; i += 1) {
        const dist = i <= mid ? i : n - 1 - i;
        arr[i] = 10 + dist * 4;
      }
      break;
    }
    case 'sawtooth': {
      const period = Math.max(3, Math.floor(n / 3));
      for (let i = 0; i < n; i += 1) {
        arr[i] = 10 + (i % period) * 8;
      }
      break;
    }
    case 'negative-positive': {
      for (let i = 0; i < n; i += 1) {
        arr[i] = Math.floor(rng() * 199) - 99;
      }
      break;
    }
    case 'challenging': {
      if (challengingAlgorithmId === 'quick-sort-lomuto' || challengingAlgorithmId === 'quick-sort') {
        for (let i = 0; i < n; i += 1) arr[i] = i * 3 + 5;
      } else {
        for (let i = 0; i < n; i += 1) arr[i] = (n - i) * 3 + 2;
      }
      break;
    }
    case 'uniform-random':
    default: {
      for (let i = 0; i < n; i += 1) {
        arr[i] = Math.floor(rng() * 95) + 5;
      }
      break;
    }
  }

  return arr;
}

/**
 * Generate a deterministic searching input (array + target) honoring sorted/unsorted preconditions.
 */
export function generateSearchInput({
  configuration = 'target-middle',
  size = 16,
  seed = EXPERIMENT_BOUNDS.DEFAULT_SEED,
  requiresSorted = true,
  maxSize = EXPERIMENT_BOUNDS.MAX_STRESS_ARRAY_SIZE,
} = {}) {
  const n = clampSize(size, EXPERIMENT_BOUNDS.MIN_ARRAY_SIZE, maxSize);
  const rng = createSeededRng(seed);
  let array;

  if (requiresSorted) {
    array = new Array(n);
    let current = 4;
    for (let i = 0; i < n; i += 1) {
      current += Math.floor(rng() * 5) + 1;
      array[i] = current;
    }
  } else {
    array = generateArrayInput({
      distribution: 'uniform-random',
      size: n,
      seed,
      maxSize,
    });
  }

  let target;
  switch (configuration) {
    case 'target-beginning':
      target = array[0];
      break;
    case 'target-end':
      target = array[n - 1];
      break;
    case 'target-absent': {
      const maxVal = Math.max(...array);
      target = maxVal + 17;
      break;
    }
    case 'duplicate-targets': {
      const mid = Math.floor(n / 2);
      const dupVal = array[mid];
      if (mid > 0) array[mid - 1] = dupVal;
      if (mid + 1 < n) array[mid + 1] = dupVal;
      target = dupVal;
      break;
    }
    case 'boundary-targets': {
      target = rng() < 0.5 ? array[0] : array[n - 1];
      break;
    }
    case 'target-middle':
    default:
      target = array[Math.floor(n / 2)];
      break;
  }

  return { array, target };
}

/**
 * Generate bounded deterministic graph test cases.
 */
export function generateGraphInput({
  configuration = 'sparse',
  nodeCount = 8,
  seed = EXPERIMENT_BOUNDS.DEFAULT_SEED,
} = {}) {
  const n = clampSize(nodeCount, 2, EXPERIMENT_BOUNDS.MAX_GRAPH_NODES);
  const rng = createSeededRng(seed);
  const nodes = Array.from({ length: n }, (_, i) => ({ id: i, label: `N${i}` }));
  const edges = [];
  const seen = new Set();

  const addEdge = (u, v, weight = 1, directed = false) => {
    if (u === v) return;
    const key = directed ? `${u}->${v}` : u < v ? `${u}-${v}` : `${v}-${u}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ from: u, to: v, weight });
  };

  switch (configuration) {
    case 'tree': {
      for (let i = 1; i < n; i += 1) {
        const parent = Math.floor(rng() * i);
        addEdge(parent, i, 1);
      }
      break;
    }
    case 'dag': {
      for (let u = 0; u < n - 1; u += 1) {
        addEdge(u, u + 1, Math.floor(rng() * 9) + 1, true);
        if (u + 2 < n && rng() < 0.5) {
          addEdge(u, u + 2, Math.floor(rng() * 9) + 1, true);
        }
      }
      break;
    }
    case 'disconnected': {
      const split = Math.max(1, Math.floor(n / 2));
      for (let i = 1; i < split; i += 1) addEdge(i - 1, i, Math.floor(rng() * 5) + 1);
      for (let i = split + 1; i < n; i += 1) addEdge(i - 1, i, Math.floor(rng() * 5) + 1);
      break;
    }
    case 'dense': {
      for (let u = 0; u < n; u += 1) {
        for (let v = u + 1; v < n; v += 1) {
          if (rng() < 0.75) {
            addEdge(u, v, Math.floor(rng() * 15) + 1);
          }
        }
      }
      break;
    }
    case 'zero-weight': {
      for (let i = 1; i < n; i += 1) {
        addEdge(i - 1, i, i % 2 === 0 ? 0 : Math.floor(rng() * 8) + 1);
      }
      break;
    }
    case 'cyclic': {
      for (let i = 1; i < n; i += 1) addEdge(i - 1, i, Math.floor(rng() * 9) + 1);
      addEdge(n - 1, 0, Math.floor(rng() * 9) + 1);
      break;
    }
    case 'weighted':
    case 'sparse':
    default: {
      for (let i = 1; i < n; i += 1) {
        addEdge(i - 1, i, Math.floor(rng() * 12) + 1);
      }
      const extra = Math.floor(n / 2);
      for (let k = 0; k < extra; k += 1) {
        const u = Math.floor(rng() * n);
        const v = Math.floor(rng() * n);
        addEdge(u, v, Math.floor(rng() * 12) + 1);
      }
      break;
    }
  }

  return { nodes, edges, source: 0, target: n - 1 };
}

/**
 * Generate bounded deterministic string matching inputs.
 */
export function generateStringInput({
  configuration = 'repeated-prefixes',
  length = 24,
  seed = EXPERIMENT_BOUNDS.DEFAULT_SEED,
} = {}) {
  const len = clampSize(length, 0, EXPERIMENT_BOUNDS.MAX_STRING_LENGTH);
  const rng = createSeededRng(seed);

  switch (configuration) {
    case 'empty-input':
      return { text: '', pattern: '' };
    case 'repeated-chars': {
      const text = 'a'.repeat(Math.max(1, len - 1)) + 'b';
      const pattern = 'a'.repeat(Math.max(1, Math.min(5, Math.floor(len / 3)))) + 'b';
      return { text, pattern };
    }
    case 'alternating-chars': {
      let text = '';
      for (let i = 0; i < Math.max(4, len); i += 1) text += i % 2 === 0 ? 'a' : 'b';
      return { text, pattern: 'abab' };
    }
    case 'long-common-prefixes': {
      const prefix = 'algolens_prefix_';
      return {
        text: `${prefix}alpha_${prefix}beta_${prefix}target`,
        pattern: `${prefix}target`,
      };
    }
    case 'overlapping-patterns': {
      const text = 'ababa'.repeat(Math.max(2, Math.floor(len / 5)));
      return { text, pattern: 'aba' };
    }
    case 'repeated-prefixes':
    default: {
      const alphabet = ['a', 'b', 'c'];
      let text = '';
      for (let i = 0; i < Math.max(8, len); i += 1) {
        text += alphabet[Math.floor(rng() * alphabet.length)];
      }
      const pattern = text.slice(Math.max(0, Math.floor(text.length / 2) - 2), Math.floor(text.length / 2) + 2) || 'aba';
      return { text, pattern };
    }
  }
}
