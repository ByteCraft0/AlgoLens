import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  prepareGeneratedTests,
  GENERATED_TEST_LIMITS,
} from '../intelligence/generatedTestIntegration.js';

import {
  generateDataset,
} from '../intelligence/testGenerator.js';

function existing(id = 'existing-1') {
  return {
    id,
    name: 'Verified Test',
    stdin: '4',
    expectedOutput: '16',
    comparisonMode: 'exact',
    selected: true,
  };
}

function generated(overrides = {}) {
  return {
    id: 'gen-42-1',
    name: 'Generated Case',
    stdin: '1 2 3',
    ...overrides,
  };
}

function inventory(count) {
  return Array.from(
    { length: count },
    (_, index) => existing(`existing-${index}`)
  );
}

describe('Batch 16.4.4C31 - Generated test conversion', () => {
  it('converts generated inputs into unselected test drafts', () => {
    const result = prepareGeneratedTests(
      [],
      [generated()]
    );

    expect(result.ok).toBe(true);
    expect(result.addedCount).toBe(1);

    expect(result.testCases[0]).toEqual({
      id: 'gen-42-1',
      name: 'Generated Case',
      stdin: '1 2 3',
      expectedOutput: '',
      comparisonMode: 'trim-trailing',
      tolerance: 1e-6,
      selected: false,
    });
  });

  it('does not fabricate or trust supplied expected outputs', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({
        expectedOutput: 'Unverified answer',
        selected: true,
      })]
    );

    expect(result.ok).toBe(true);

    expect(result.testCases[0].expectedOutput)
      .toBe('');

    expect(result.testCases[0].selected)
      .toBe(false);
  });

  it('preserves all existing verified test properties', () => {
    const original = existing();

    const result = prepareGeneratedTests(
      [original],
      [generated()]
    );

    expect(result.testCases[0])
      .toEqual(original);

    expect(result.testCases[0].expectedOutput)
      .toBe('16');

    expect(result.testCases[0].selected)
      .toBe(true);
  });

  it('preserves existing test order', () => {
    const originals = inventory(5);

    const result = prepareGeneratedTests(
      originals,
      [generated()]
    );

    expect(result.testCases.slice(0, 5))
      .toEqual(originals);
  });

  it('does not mutate either input inventory', () => {
    const originals = [
      Object.freeze(existing()),
    ];

    const inputs = [
      Object.freeze(generated()),
    ];

    Object.freeze(originals);
    Object.freeze(inputs);

    expect(() => {
      prepareGeneratedTests(
        originals,
        inputs
      );
    }).not.toThrow();

    expect(originals).toHaveLength(1);
    expect(inputs).toHaveLength(1);
  });

  it('preserves empty program input', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({ stdin: '' })]
    );

    expect(result.ok).toBe(true);
    expect(result.testCases[0].stdin).toBe('');
  });

  it('preserves input whitespace exactly', () => {
    const stdin = '  1  \n2\r\n 3 ';

    const result = prepareGeneratedTests(
      [],
      [generated({ stdin })]
    );

    expect(result.testCases[0].stdin)
      .toBe(stdin);
  });

  it('normalizes blank test names', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({ name: '   ' })]
    );

    expect(result.testCases[0].name)
      .toBe('Generated Input 1');
  });

  it('bounds long generated test names', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({ name: 'x'.repeat(500) })]
    );

    expect(result.testCases[0].name)
      .toHaveLength(
        GENERATED_TEST_LIMITS.MAX_NAME_LENGTH
      );
  });

  it('does not copy arbitrary generated metadata', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({
        executable: true,
        data: [1, 2, 3],
        unexpected: 'metadata',
      })]
    );

    expect(result.testCases[0])
      .not.toHaveProperty('executable');

    expect(result.testCases[0])
      .not.toHaveProperty('unexpected');

    expect(result.testCases[0])
      .not.toHaveProperty('data');
  });
});

describe('Batch 16.4.4C31 - Identifier integrity', () => {
  it('resolves collisions with existing identifiers', () => {
    const result = prepareGeneratedTests(
      [existing('gen-42-1')],
      [generated()]
    );

    expect(result.addedTests[0].id)
      .toBe('gen-42-1-2');
  });

  it('resolves multiple occupied suffixes', () => {
    const result = prepareGeneratedTests(
      [
        existing('gen-42-1'),
        existing('gen-42-1-2'),
        existing('gen-42-1-3'),
      ],
      [generated()]
    );

    expect(result.addedTests[0].id)
      .toBe('gen-42-1-4');
  });

  it('resolves duplicate identifiers within a generated batch', () => {
    const result = prepareGeneratedTests(
      [],
      [
        generated(),
        generated(),
        generated(),
      ]
    );

    expect(
      result.testCases.map(test => test.id)
    ).toEqual([
      'gen-42-1',
      'gen-42-1-2',
      'gen-42-1-3',
    ]);
  });

  it('supports saving the same seeded dataset again', () => {
    const inputs = generateDataset({
      seed: 42,
      count: 3,
    });

    const first = prepareGeneratedTests(
      [],
      inputs
    );

    const second = prepareGeneratedTests(
      first.testCases,
      inputs
    );

    expect(second.ok).toBe(true);
    expect(second.testCases).toHaveLength(6);

    expect(new Set(
      second.testCases.map(test => test.id)
    ).size).toBe(6);
  });

  it.each([
    undefined,
    null,
    '',
    {},
    'invalid id',
    '../invalid',
    'x'.repeat(100),
  ])('replaces malformed generated identifiers', id => {
    const result = prepareGeneratedTests(
      [],
      [generated({ id })]
    );

    expect(result.ok).toBe(true);

    expect(result.addedTests[0].id)
      .toBe('generated-input-1');
  });

  it('rejects duplicate identifiers in the existing inventory', () => {
    const result = prepareGeneratedTests(
      [
        existing('duplicate'),
        existing('duplicate'),
      ],
      [generated()]
    );

    expect(result.ok).toBe(false);

    expect(result.error)
      .toMatch(/duplicate identifiers/i);
  });
});

describe('Batch 16.4.4C31 - Capacity protection', () => {
  it('accepts an import that fills the exact remaining capacity', () => {
    const result = prepareGeneratedTests(
      inventory(48),
      [
        generated(),
        generated(),
      ]
    );

    expect(result.ok).toBe(true);
    expect(result.testCases).toHaveLength(50);
  });

  it('rejects overflow rather than partially importing', () => {
    const originals = inventory(48);

    const result = prepareGeneratedTests(
      originals,
      [
        generated(),
        generated(),
        generated(),
      ]
    );

    expect(result.ok).toBe(false);
    expect(result.addedCount).toBe(0);
    expect(result.error).toMatch(/Only 2/);
    expect(result.testCases).toBeUndefined();

    expect(originals).toHaveLength(48);
  });

  it('rejects imports when no capacity remains', () => {
    const result = prepareGeneratedTests(
      inventory(50),
      [generated()]
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/Only 0/);
  });

  it('accepts the maximum generated batch size', () => {
    const result = prepareGeneratedTests(
      [],
      Array.from(
        { length: 20 },
        () => generated()
      )
    );

    expect(result.ok).toBe(true);
    expect(result.addedCount).toBe(20);
  });

  it('rejects generated batches above the limit', () => {
    const result = prepareGeneratedTests(
      [],
      Array.from(
        { length: 21 },
        () => generated()
      )
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/exceed 20/);
  });

  it('allows importing after existing test removal', () => {
    const originals = inventory(50);

    expect(prepareGeneratedTests(
      originals,
      [generated()]
    ).ok).toBe(false);

    const result = prepareGeneratedTests(
      originals.slice(1),
      [generated()]
    );

    expect(result.ok).toBe(true);
    expect(result.testCases).toHaveLength(50);
  });
});

describe('Batch 16.4.4C31 - Input integrity', () => {
  it.each([null, undefined, {}, 'invalid'])(
    'rejects invalid existing inventories',
    inventoryValue => {
      expect(prepareGeneratedTests(
        inventoryValue,
        [generated()]
      ).ok).toBe(false);
    }
  );

  it.each([null, undefined, {}, [], 'invalid'])(
    'rejects invalid or empty generated inventories',
    inputs => {
      expect(prepareGeneratedTests(
        [],
        inputs
      ).ok).toBe(false);
    }
  );

  it.each([
    null,
    [],
    {},
    { stdin: 42 },
    { stdin: null },
    { stdin: {} },
  ])('rejects malformed generated cases', item => {
    const result = prepareGeneratedTests(
      [],
      [item]
    );

    expect(result.ok).toBe(false);
    expect(result.addedCount).toBe(0);
  });

  it('rejects the whole batch when a later case is malformed', () => {
    const result = prepareGeneratedTests(
      [existing()],
      [
        generated(),
        { stdin: null },
      ]
    );

    expect(result.ok).toBe(false);
    expect(result.addedCount).toBe(0);
    expect(result.testCases).toBeUndefined();
  });

  it('accepts input at the exact configured limit', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({
        stdin: 'x'.repeat(
          GENERATED_TEST_LIMITS.MAX_INPUT_LENGTH
        ),
      })]
    );

    expect(result.ok).toBe(true);
  });

  it('rejects oversized input without truncating it', () => {
    const stdin = 'x'.repeat(
      GENERATED_TEST_LIMITS.MAX_INPUT_LENGTH + 1
    );

    const result = prepareGeneratedTests(
      [],
      [generated({ stdin })]
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/input limit/i);
  });

  it('enforces the input byte limit for multibyte characters', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({
        stdin: '\u00e9'.repeat(3000),
      })]
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/input limit/i);
  });

  it('accepts multibyte input at the exact byte limit', () => {
    const result = prepareGeneratedTests(
      [],
      [generated({
        stdin: '\u00e9'.repeat(2048),
      })]
    );

    expect(result.ok).toBe(true);
  });

  it('rejects sparse generated case arrays', () => {
    const result = prepareGeneratedTests(
      [],
      new Array(2)
    );

    expect(result.ok).toBe(false);
  });

  it('rejects sparse existing test arrays', () => {
    const result = prepareGeneratedTests(
      new Array(2),
      [generated()]
    );

    expect(result.ok).toBe(false);
  });
});