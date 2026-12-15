import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  GENERATOR_PRESETS,
  getGeneratorPresets,
  getGeneratorSizeBounds,
  validateGeneratorConfiguration,
} from '../intelligence/generatorConfiguration.js';

import {
  generateDataset,
} from '../intelligence/testGenerator.js';

function config(overrides = {}) {
  return {
    structure: 'int-array',
    preset: 'random',
    size: 8,
    seed: 42,
    count: 3,
    ...overrides,
  };
}

describe('Batch 16.4.4C32 - Generator validation', () => {
  it('accepts the default configuration', () => {
    expect(validateGeneratorConfiguration(
      config()
    )).toEqual({
      ok: true,
      error: null,
      configuration: config(),
    });
  });

  it('normalizes valid integer strings', () => {
    const result = validateGeneratorConfiguration(
      config({
        size: '8',
        seed: '42',
        count: '3',
      })
    );

    expect(result.configuration).toEqual(config());
  });

  it.each([null, undefined, [], 42, 'invalid'])(
    'rejects malformed configuration records',
    value => {
      expect(validateGeneratorConfiguration(value).ok)
        .toBe(false);
    }
  );

  it.each([
    'unknown',
    '__proto__',
    'constructor',
    null,
  ])('rejects unknown structures', structure => {
    expect(validateGeneratorConfiguration(
      config({ structure })
    ).ok).toBe(false);
  });

  it.each([
    '',
    'random-invalid',
    null,
    'dense-graph',
  ])('rejects unsupported presets', preset => {
    expect(validateGeneratorConfiguration(
      config({ preset })
    ).ok).toBe(false);
  });

  it.each([
    '',
    null,
    undefined,
    0,
    -1,
    21,
    1.5,
    Infinity,
    NaN,
    '1e1',
  ])('rejects invalid case counts', count => {
    expect(validateGeneratorConfiguration(
      config({ count })
    ).ok).toBe(false);
  });

  it.each([
    '',
    null,
    undefined,
    0,
    -1,
    1.5,
    Infinity,
    NaN,
    4294967296,
    '1e3',
  ])('rejects invalid seeds', seed => {
    expect(validateGeneratorConfiguration(
      config({ seed })
    ).ok).toBe(false);
  });

  it.each([1, 4294967295])(
    'accepts valid boundary seeds',
    seed => {
      expect(validateGeneratorConfiguration(
        config({ seed })
      ).ok).toBe(true);
    }
  );

  it.each([
    '',
    null,
    undefined,
    -1,
    201,
    2.5,
    Infinity,
    NaN,
    '1e2',
  ])('rejects invalid array sizes', size => {
    expect(validateGeneratorConfiguration(
      config({ size })
    ).ok).toBe(false);
  });

  it('accepts the maximum array size and case count', () => {
    expect(validateGeneratorConfiguration(
      config({
        size: 200,
        count: 20,
      })
    ).ok).toBe(true);
  });

  it('normalizes the size of an empty dataset', () => {
    const result = validateGeneratorConfiguration(
      config({
        preset: 'empty',
        size: 100,
      })
    );

    expect(result.configuration.size).toBe(0);
  });

  it('normalizes the size of a single-element dataset', () => {
    const result = validateGeneratorConfiguration(
      config({
        preset: 'single',
        size: 100,
      })
    );

    expect(result.configuration.size).toBe(1);
  });

  it('normalizes integer datasets to one scalar', () => {
    const result = validateGeneratorConfiguration(
      config({
        structure: 'int',
        size: 100,
      })
    );

    expect(result.configuration.size).toBe(1);
  });
});

describe('Batch 16.4.4C32 - Structure-specific bounds', () => {
  it.each([
    ['int', 1, 1],
    ['int-array', 0, 200],
    ['linked-list', 0, 200],
    ['tree', 0, 200],
    ['string', 1, 64],
    ['string-array', 0, 40],
    ['matrix', 1, 20],
    ['graph', 2, 30],
  ])('exposes correct bounds for %s', (structure, min, max) => {
    expect(getGeneratorSizeBounds(structure))
      .toEqual({ min, max });
  });

  it.each([
    ['matrix', 0],
    ['matrix', 21],
    ['graph', 1],
    ['graph', 31],
    ['string', 0],
    ['string', 65],
    ['string-array', 41],
  ])('rejects invalid structure-specific sizes', (structure, size) => {
    expect(validateGeneratorConfiguration(
      config({ structure, size })
    ).ok).toBe(false);
  });

  it.each([
    ['graph', 'empty'],
    ['matrix', 'sorted'],
    ['int', 'duplicates'],
    ['string', 'negative'],
    ['string-array', 'zero'],
  ])('rejects unsupported structure/preset combinations', (structure, preset) => {
    expect(validateGeneratorConfiguration(
      config({ structure, preset })
    ).ok).toBe(false);
  });

  it('does not expose inherited object properties as presets', () => {
    expect(getGeneratorPresets('__proto__'))
      .toEqual([]);

    expect(getGeneratorPresets('constructor'))
      .toEqual([]);
  });

  it('preserves the immutable preset manifest', () => {
    expect(Object.isFrozen(GENERATOR_PRESETS))
      .toBe(true);

    expect(Object.isFrozen(
      getGeneratorPresets('int-array')
    )).toBe(true);
  });
});

describe('Batch 16.4.4C32 - Generator compatibility', () => {
  it.each([
    ['int-array', 'random', 8],
    ['int', 'boundary', 1],
    ['string', 'duplicates', 8],
    ['string-array', 'sorted', 8],
    ['matrix', 'random', 4],
    ['graph', 'dense-graph', 6],
    ['graph', 'disconnected-graph', 6],
    ['graph', 'sparse-graph', 6],
  ])('generates deterministic validated datasets', (structure, preset, size) => {
    const validated = validateGeneratorConfiguration(
      config({ structure, preset, size })
    );

    expect(validated.ok).toBe(true);

    const first = generateDataset(
      validated.configuration
    );

    const second = generateDataset(
      validated.configuration
    );

    expect(first).toEqual(second);
    expect(first).toHaveLength(3);

    for (const item of first) {
      expect(typeof item.stdin).toBe('string');
      expect(item).not.toHaveProperty('expectedOutput');
    }
  });

  it('generates an actual empty string', () => {
    const validated = validateGeneratorConfiguration(
      config({
        structure: 'string',
        preset: 'empty',
      })
    );

    const cases = generateDataset(
      validated.configuration
    );

    expect(cases[0].data).toBe('');
    expect(cases[0].stdin).toBe('');
  });

  it('generates an actual empty integer array', () => {
    const validated = validateGeneratorConfiguration(
      config({ preset: 'empty' })
    );

    const cases = generateDataset(
      validated.configuration
    );

    expect(cases[0].data).toEqual([]);
  });
});