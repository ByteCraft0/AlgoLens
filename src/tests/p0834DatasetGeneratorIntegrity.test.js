import { describe, it, expect } from 'vitest';

import {
  createSeededRng,
  generateDataset,
  TEST_GEN_LIMITS,
} from '../intelligence/testGenerator.js';

function generate(overrides = {}) {
  return generateDataset({
    structure: 'int-array',
    preset: 'random',
    size: 8,
    seed: 42,
    count: 1,
    ...overrides,
  });
}

function data(overrides = {}) {
  return generate(overrides)[0].data;
}

function components(graph) {
  const adjacency = Array.from(
    { length: graph.nodes },
    () => []
  );

  for (const [u, v] of graph.edges) {
    adjacency[u].push(v);
    adjacency[v].push(u);
  }

  const visited = new Set();
  let count = 0;

  for (let node = 0; node < graph.nodes; node += 1) {
    if (visited.has(node)) continue;

    count += 1;

    const pending = [node];

    visited.add(node);

    while (pending.length > 0) {
      const current = pending.pop();

      for (const next of adjacency[current]) {
        if (visited.has(next)) continue;

        visited.add(next);
        pending.push(next);
      }
    }
  }

  return count;
}

describe('C63C - Seeded RNG contract', () => {
  it('produces deterministic random sequences', () => {
    const a = createSeededRng(42);
    const b = createSeededRng(42);

    for (let i = 0; i < 100; i += 1) {
      expect(a()).toBe(b());
    }
  });

  it('produces values in the half-open interval [0, 1)', () => {
    const rng = createSeededRng(42);

    for (let i = 0; i < 1000; i += 1) {
      const value = rng();

      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    4294967296,
    'invalid',
  ])('rejects invalid RNG seed %s', seed => {
    expect(() => createSeededRng(seed))
      .toThrow(RangeError);
  });

  it('accepts the maximum supported seed', () => {
    const rng = createSeededRng(4294967295);

    expect(Number.isFinite(rng())).toBe(true);
  });

  it('uses a deterministic default seed', () => {
    expect(createSeededRng()())
      .toBe(createSeededRng(42)());
  });
});

describe('C63C - Generator configuration boundaries', () => {
  it.each([
    0,
    -1,
    1.5,
    21,
    Infinity,
    'invalid',
    null,
  ])('rejects invalid count %s', count => {
    expect(() => generate({ count }))
      .toThrow(RangeError);
  });

  it.each([
    -1,
    0.5,
    201,
    NaN,
    Infinity,
    'invalid',
  ])('rejects invalid dataset size %s', size => {
    expect(() => generate({ size }))
      .toThrow(RangeError);
  });

  it.each([
    0,
    -1,
    1.5,
    4294967296,
    NaN,
    'invalid',
  ])('rejects invalid generator seed %s', seed => {
    expect(() => generate({ seed }))
      .toThrow(RangeError);
  });

  it('rejects unsupported structures', () => {
    expect(() => generate({
      structure: 'unsupported',
    })).toThrow(RangeError);
  });

  it('rejects unsupported presets', () => {
    expect(() => generate({
      preset: 'unsupported',
    })).toThrow(RangeError);
  });

  it('rejects incompatible structure and preset pairs', () => {
    expect(() => generate({
      structure: 'matrix',
      preset: 'dense-graph',
    })).toThrow(RangeError);
  });

  it('accepts the maximum case count', () => {
    expect(generate({
      count: TEST_GEN_LIMITS.MAX_CASES,
    })).toHaveLength(TEST_GEN_LIMITS.MAX_CASES);
  });

  it('accepts the maximum integer array size', () => {
    expect(data({
      size: TEST_GEN_LIMITS.MAX_SIZE,
    })).toHaveLength(TEST_GEN_LIMITS.MAX_SIZE);
  });

  it('normalizes validated decimal configuration strings', () => {
    expect(generate({
      count: '2',
      size: '8',
      seed: '42',
    })).toEqual(generate({
      count: 2,
      size: 8,
      seed: 42,
    }));
  });
});

describe('C63C - Numeric range correctness', () => {
  it.each([
    { minVal: 10, maxVal: 1 },
    { minVal: NaN },
    { maxVal: Infinity },
    { minVal: 0.5 },
    { minVal: '1' },
    { minVal: -2147483649 },
    { maxVal: 2147483648 },
  ])('rejects malformed numeric bounds %j', bounds => {
    expect(() => generate(bounds))
      .toThrow(RangeError);
  });

  it('preserves requested numeric bounds', () => {
    const values = data({
      size: 200,
      minVal: 4,
      maxVal: 9,
    });

    for (const value of values) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(4);
      expect(value).toBeLessThanOrEqual(9);
    }
  });

  it('supports equal numeric bounds', () => {
    expect(data({
      size: 5,
      minVal: 7,
      maxVal: 7,
    })).toEqual([7, 7, 7, 7, 7]);
  });

  it('does not generate negative values outside requested bounds', () => {
    const values = data({
      preset: 'negative',
      minVal: -3,
      maxVal: -1,
      size: 200,
    });

    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThanOrEqual(-1);
    }
  });

  it('restricts mixed ranges to their negative portion', () => {
    const values = data({
      preset: 'negative',
      minVal: -5,
      maxVal: 20,
      size: 100,
    });

    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(-5);
      expect(value).toBeLessThan(0);
    }
  });

  it('rejects negative presets without a negative range', () => {
    expect(() => generate({
      preset: 'negative',
      minVal: 0,
      maxVal: 10,
    })).toThrow(/negative/i);
  });

  it('rejects zero presets outside the numeric range', () => {
    expect(() => generate({
      preset: 'zero',
      minVal: 1,
      maxVal: 10,
    })).toThrow(/zero/i);
  });

  it('accepts zero when it is within the range', () => {
    expect(data({
      preset: 'zero',
      size: 4,
      minVal: -5,
      maxVal: 5,
    })).toEqual([0, 0, 0, 0]);
  });
});

describe('C63C - Array preset semantics', () => {
  it('produces sorted ascending values', () => {
    const values = data({
      preset: 'sorted',
      size: 100,
    });

    expect(values).toEqual(
      [...values].sort((a, b) => a - b)
    );
  });

  it('produces reverse-sorted values', () => {
    const values = data({
      preset: 'reverse-sorted',
      size: 100,
    });

    expect(values).toEqual(
      [...values].sort((a, b) => b - a)
    );
  });

  it('produces equal values for the all-equal preset', () => {
    const values = data({
      preset: 'all-equal',
      size: 20,
    });

    expect(values).toHaveLength(20);
    expect(new Set(values).size).toBe(1);
  });

  it('uses a bounded value pool for duplicates', () => {
    const values = data({
      preset: 'duplicates',
      size: 100,
      minVal: 0,
      maxVal: 10,
    });

    expect(new Set(values).size)
      .toBeLessThanOrEqual(3);

    expect(new Set(values).size)
      .toBeLessThan(values.length);
  });

  it('normalizes single-element datasets', () => {
    expect(data({
      preset: 'single',
      size: 20,
    })).toHaveLength(1);
  });

  it('normalizes empty datasets', () => {
    expect(data({
      preset: 'empty',
      size: 20,
    })).toEqual([]);
  });

  it('supports linked-list input sequences', () => {
    expect(data({
      structure: 'linked-list',
      size: 10,
    })).toHaveLength(10);
  });

  it('supports tree input sequences', () => {
    expect(data({
      structure: 'tree',
      size: 10,
    })).toHaveLength(10);
  });
});

describe('C63C - Scalar and string generators', () => {
  it('generates bounded integer scalars', () => {
    const value = data({
      structure: 'int',
      minVal: 7,
      maxVal: 7,
    });

    expect(value).toBe(7);
  });

  it('alternates scalar boundary values', () => {
    const cases = generate({
      structure: 'int',
      preset: 'boundary',
      minVal: -7,
      maxVal: 9,
      count: 4,
    });

    expect(cases.map(item => item.data))
      .toEqual([-7, 9, -7, 9]);
  });

  it('produces zero scalar input', () => {
    expect(data({
      structure: 'int',
      preset: 'zero',
    })).toBe(0);
  });

  it('generates strings of the requested length', () => {
    expect(data({
      structure: 'string',
      size: 64,
    })).toMatch(/^[a-z]{64}$/);
  });

  it('uses a restricted alphabet for duplicate strings', () => {
    expect(data({
      structure: 'string',
      preset: 'duplicates',
      size: 64,
    })).toMatch(/^[ab]{64}$/);
  });

  it('supports empty string input', () => {
    expect(data({
      structure: 'string',
      preset: 'empty',
    })).toBe('');
  });

  it('supports single-character input', () => {
    expect(data({
      structure: 'string',
      preset: 'single',
    })).toHaveLength(1);
  });

  it('generates correctly sized string arrays', () => {
    const values = data({
      structure: 'string-array',
      size: 40,
    });

    expect(values).toHaveLength(40);

    for (const value of values) {
      expect(value).toMatch(/^[abcde]{2,7}$/);
    }
  });

  it('sorts string arrays lexicographically', () => {
    const values = data({
      structure: 'string-array',
      preset: 'sorted',
      size: 20,
    });

    expect(values).toEqual([...values].sort());
  });

  it('reverse-sorts string arrays lexicographically', () => {
    const values = data({
      structure: 'string-array',
      preset: 'reverse-sorted',
      size: 20,
    });

    expect(values).toEqual(
      [...values].sort().reverse()
    );
  });
});

describe('C63C - Matrix and graph integrity', () => {
  it('generates a valid square matrix', () => {
    const matrix = data({
      structure: 'matrix',
      size: 20,
    });

    expect(matrix).toHaveLength(20);

    for (const row of matrix) {
      expect(row).toHaveLength(20);

      for (const value of row) {
        expect(Number.isInteger(value)).toBe(true);
      }
    }
  });

  it('rejects oversized matrices', () => {
    expect(() => generate({
      structure: 'matrix',
      size: 21,
    })).toThrow(RangeError);
  });

  it('rejects fractional graph sizes', () => {
    expect(() => generate({
      structure: 'graph',
      size: 4.5,
    })).toThrow(RangeError);
  });

  it('rejects invalid graph node counts', () => {
    expect(() => generate({
      structure: 'graph',
      size: 1,
    })).toThrow(RangeError);
  });

  it('produces connected sparse graphs', () => {
    const graph = data({
      structure: 'graph',
      preset: 'sparse-graph',
      size: 30,
    });

    expect(graph.edges).toHaveLength(29);
    expect(components(graph)).toBe(1);
  });

  it('produces disconnected graphs', () => {
    const graph = data({
      structure: 'graph',
      preset: 'disconnected-graph',
      size: 30,
    });

    expect(components(graph)).toBe(2);
  });

  it.each([
    'random',
    'sparse-graph',
    'dense-graph',
    'disconnected-graph',
  ])('produces valid graph edges for %s', preset => {
    const graph = data({
      structure: 'graph',
      preset,
      size: 30,
    });

    const edges = new Set();

    for (const [u, v] of graph.edges) {
      expect(Number.isInteger(u)).toBe(true);
      expect(Number.isInteger(v)).toBe(true);

      expect(u).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(graph.nodes);
      expect(u).toBeLessThan(v);

      const key = `${u}-${v}`;

      expect(edges.has(key)).toBe(false);
      edges.add(key);
    }
  });

  it('serializes graph metadata consistently', () => {
    const item = generate({
      structure: 'graph',
      preset: 'dense-graph',
      size: 10,
    })[0];

    const [header, ...lines] =
      item.stdin.trim().split('\n');

    expect(header).toBe(
      `${item.data.nodes} ${item.data.edges.length}`
    );

    expect(lines.map(line =>
      line.split(' ').map(Number)
    )).toEqual(item.data.edges);
  });
});

describe('C63C - Dataset serialization and metadata', () => {
  it('preserves deterministic dataset generation', () => {
    expect(generate({
      seed: 123,
      count: 5,
    })).toEqual(generate({
      seed: 123,
      count: 5,
    }));
  });

  it('generates different representative datasets for different seeds', () => {
    expect(data({ seed: 123, size: 20 }))
      .not.toEqual(data({ seed: 456, size: 20 }));
  });

  it('generates unique identifiers within a batch', () => {
    const cases = generate({ count: 20 });

    expect(new Set(
      cases.map(item => item.id)
    ).size).toBe(20);
  });

  it('serializes integer arrays consistently', () => {
    const item = generate()[0];

    const [length, values] =
      item.stdin.split('\n');

    expect(Number(length))
      .toBe(item.data.length);

    expect(values.split(' ').map(Number))
      .toEqual(item.data);
  });

  it('does not fabricate expected outputs', () => {
    const item = generate()[0];

    expect(item.expectedOutput)
      .toBeUndefined();

    expect(item.expectedOutputSource)
      .toMatch(/none/i);
  });

  it('rejects datasets exceeding the execution input limit', () => {
    expect(() => generate({
      structure: 'matrix',
      size: 20,
      minVal: -2147483648,
      maxVal: -2147483648,
    })).toThrow(/4096-byte/i);
  });

  it('preserves the validated numeric seed in metadata', () => {
    const item = generate({
      seed: '42',
    })[0];

    expect(item.seed).toBe(42);
    expect(item.id).toBe('gen-42-1');
  });
});