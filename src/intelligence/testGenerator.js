import {
  validateGeneratorConfiguration,
} from './generatorConfiguration.js';

/**
 * @file testGenerator.js
 * Deterministic seeded local Test Case Generator for AlgoLens (P07.8).
 * Generates bounded representative datasets for integers, arrays, strings, matrices,
 * linked lists, trees, and graphs. Never fabricates expected outputs.
 */

export const TEST_GEN_LIMITS = Object.freeze({
  MAX_CASES: 20,
  MAX_SIZE: 200,
  MAX_MATRIX_DIM: 20,
  MAX_GRAPH_NODES: 30,
});

export function createSeededRng(seed = 42) {
  if (
    !Number.isSafeInteger(seed) ||
    seed < 1 ||
    seed > 4294967295
  ) {
    throw new RangeError(
      'Seed must be an integer from 1 to 4294967295.'
    );
  }

  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng, min, max) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.floor(rng() * (hi - lo + 1)) + lo;
}

function generateArrayByPreset(preset, size, minVal, maxVal, rng) {
  const n = Math.min(TEST_GEN_LIMITS.MAX_SIZE, Math.max(0, size));
  if (preset === 'empty') return [];
  if (preset === 'single') return [randInt(rng, minVal, maxVal)];
  if (preset === 'all-equal') {
    const v = randInt(rng, minVal, maxVal);
    return Array.from({ length: n }, () => v);
  }
  if (preset === 'zero') return Array.from({ length: n }, () => 0);
  if (preset === 'negative') {
    const negHi = Math.min(-1, maxVal);
    const negLo = minVal;
    return Array.from({ length: n }, () => randInt(rng, negLo, negHi));
  }
  if (preset === 'duplicates') {
    const pool = [minVal, Math.floor((minVal + maxVal) / 2), maxVal];
    return Array.from({ length: n }, () => pool[randInt(rng, 0, pool.length - 1)]);
  }
  const base = Array.from({ length: n }, () => randInt(rng, minVal, maxVal));
  if (preset === 'sorted') return [...base].sort((a, b) => a - b);
  if (preset === 'reverse-sorted') return [...base].sort((a, b) => b - a);
  return base;
}

export function generateDataset({
  structure = 'int-array',
  preset = 'random',
  size = 8,
  minVal = -20,
  maxVal = 50,
  seed = 42,
  count = 1,
} = {}) {
  const validation =
    validateGeneratorConfiguration({
      structure,
      preset,
      size,
      seed,
      count,
    });

  if (!validation.ok) {
    throw new RangeError(validation.error);
  }

  const configuration =
    validation.configuration;

  const safeCount = configuration.count;
  const safeSize = configuration.size;
  const safeSeed = configuration.seed;

  const usesNumericValues = [
    'int',
    'int-array',
    'linked-list',
    'tree',
    'matrix',
  ].includes(structure);

  if (usesNumericValues) {
    if (
      !Number.isSafeInteger(minVal) ||
      !Number.isSafeInteger(maxVal) ||
      minVal < -2147483648 ||
      maxVal > 2147483647 ||
      minVal > maxVal
    ) {
      throw new RangeError(
        'Numeric bounds must be ordered signed 32-bit integers.'
      );
    }

    if (
      preset === 'negative' &&
      minVal >= 0
    ) {
      throw new RangeError(
        'The negative preset requires at least one negative value in the numeric range.'
      );
    }

    if (
      preset === 'zero' &&
      (minVal > 0 || maxVal < 0)
    ) {
      throw new RangeError(
        'The zero preset requires zero within the numeric range.'
      );
    }
  }

  const rng = createSeededRng(safeSeed);
  const cases = [];

  for (let c = 0; c < safeCount; c += 1) {
    let data;
    let stdin;

    if (structure === 'int') {
      const val =
        preset === 'zero'
          ? 0
          : preset === 'boundary'
            ? (c % 2 === 0 ? minVal : maxVal)
            : randInt(rng, minVal, maxVal);
      data = val;
      stdin = String(val);
    } else if (structure === 'string') {
      const len = preset === 'empty' ? 0 : preset === 'single' ? 1 : Math.max(1, Math.min(64, safeSize));
      const alphabet = preset === 'duplicates' ? 'ab' : 'abcdefghijklmnopqrstuvwxyz';
      let s = '';
      for (let i = 0; i < len; i += 1) s += alphabet[randInt(rng, 0, alphabet.length - 1)];
      data = s;
      stdin = s;
    } else if (structure === 'string-array') {
      const n = preset === 'empty' ? 0 : preset === 'single' ? 1 : Math.min(40, safeSize);
      const arr = Array.from({ length: n }, () => {
        const len = randInt(rng, 2, 7);
        let s = '';
        for (let i = 0; i < len; i += 1) s += 'abcde'[randInt(rng, 0, 4)];
        return s;
      });
      if (preset === 'sorted') arr.sort();
      if (preset === 'reverse-sorted') arr.sort().reverse();
      data = arr;
      stdin = `${arr.length}\n${arr.join(' ')}`;
    } else if (structure === 'matrix') {
      const dim = Math.min(TEST_GEN_LIMITS.MAX_MATRIX_DIM, Math.max(1, safeSize));
      const mat = Array.from({ length: dim }, () =>
        Array.from({ length: dim }, () => randInt(rng, minVal, maxVal))
      );
      data = mat;
      stdin = `${dim} ${dim}\n${mat.map((r) => r.join(' ')).join('\n')}`;
    } else if (structure === 'graph') {
      const n = Math.min(TEST_GEN_LIMITS.MAX_GRAPH_NODES, Math.max(2, safeSize));
      const edges = [];
      if (preset === 'dense-graph') {
        for (let u = 0; u < n; u += 1) {
          for (let v = u + 1; v < n; v += 1) {
            if (rng() < 0.65) edges.push([u, v]);
          }
        }
      } else if (preset === 'disconnected-graph') {
        const split = Math.floor(n / 2);
        for (let u = 0; u < split - 1; u += 1) edges.push([u, u + 1]);
        for (let u = split; u < n - 1; u += 1) edges.push([u, u + 1]);
      } else {
        // Connected sparse graph represented by a spanning tree.
        for (let v = 1; v < n; v += 1) edges.push([randInt(rng, 0, v - 1), v]);
      }
      data = { nodes: n, edges };
      stdin = `${n} ${edges.length}\n${edges.map(([u, v]) => `${u} ${v}`).join('\n')}`;
    } else {
      // 'int-array' | 'linked-list' | 'tree'
      const arr = generateArrayByPreset(preset, safeSize, minVal, maxVal, rng);
      data = arr;
      stdin = `${arr.length}\n${arr.join(' ')}`;
    }

    if (
      new TextEncoder().encode(stdin).length > 4096
    ) {
      throw new RangeError(
        'Generated input exceeds the 4096-byte execution input limit.'
      );
    }

    cases.push({
      id: `gen-${safeSeed}-${c + 1}`,
      name: `${structure} (${preset}) #${c + 1}`,
      structure,
      preset,
      seed: safeSeed,
      data,
      stdin,
      expectedOutputSource: 'none (user or verified oracle required)',
    });
  }

  return cases;
}
