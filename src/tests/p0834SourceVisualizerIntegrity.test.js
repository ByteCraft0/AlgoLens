import { describe, it, expect } from 'vitest';

import {
  buildVisualizationFromTrace,
  VISUALIZATION_LIMITS,
} from '../intelligence/sourceVisualizer.js';

function event(overrides = {}) {
  return {
    eventId: 0,
    line: 1,
    eventType: 'assignment',
    scopeId: 'global',
    functionName: 'main',
    instruction: 'Recorded assignment',
    globals: {},
    locals: {},
    arrays: [],
    callStack: [],
    output: [],
    status: 'running',
    ...overrides,
  };
}

function visualize(events) {
  return buildVisualizationFromTrace(
    { events },
    'js-subset'
  );
}

describe('Batch 16.4.4C52 - Native trace contract', () => {
  it('preserves native event identity and metadata', () => {
    const result = visualize([
      event({
        eventId: 7,
        line: 9,
        eventType: 'assignment',
      }),
    ]);

    expect(result.supported).toBe(true);
    expect(result.totalFrames).toBe(1);

    expect(result.frames[0]).toMatchObject({
      step: 0,
      eventId: 7,
      sourceEventIndex: 0,
      line: 9,
      kind: 'assignment',
      explanation: 'Recorded assignment',
      scopeId: 'global',
      functionName: 'main',
      status: 'running',
    });
  });

  it('reads actual global and local variable snapshots', () => {
    const result = visualize([
      event({
        globals: { n: 5 },
        locals: { i: 2 },
      }),
    ]);

    expect(result.frames[0].variables)
      .toEqual({ n: 5, i: 2 });

    expect(result.frames[0].globals)
      .toEqual({ n: 5 });

    expect(result.frames[0].locals)
      .toEqual({ i: 2 });
  });

  it('preserves local shadowing without losing global snapshots', () => {
    const result = visualize([
      event({
        globals: { n: 5 },
        locals: { n: 9 },
      }),
    ]);

    expect(result.frames[0].variables.n)
      .toBe(9);

    expect(result.frames[0].globals.n)
      .toBe(5);
  });

  it('prioritizes native fields over legacy metadata', () => {
    const result = visualize([
      event({
        globals: { actual: 42 },
        variables: { obsolete: 99 },
        output: ['actual'],
        consoleOutput: ['obsolete'],
        kind: 'obsolete',
      }),
    ]);

    const frame = result.frames[0];

    expect(frame.variables)
      .toEqual({ actual: 42 });

    expect(frame.consoleOutput)
      .toEqual(['actual']);

    expect(frame.kind)
      .toBe('assignment');
  });

  it('reads native console output', () => {
    const result = visualize([
      event({
        output: ['42', 'Done'],
      }),
    ]);

    expect(result.frames[0].consoleOutput)
      .toEqual(['42', 'Done']);
  });

  it('preserves genuine diagnostics', () => {
    const result = visualize([
      event({
        diagnostic: {
          message: 'Recorded runtime error',
          line: 1,
        },
      }),
    ]);

    expect(result.frames[0].diagnostic)
      .toEqual({
        message: 'Recorded runtime error',
        line: 1,
      });
  });

  it('preserves historical trace compatibility', () => {
    const result = visualize([
      {
        line: 1,
        kind: 'step',
        variables: { n: 5 },
        consoleOutput: ['5'],
        explanation: 'Legacy explanation',
      },
    ]);

    expect(result.frames[0]).toMatchObject({
      line: 1,
      kind: 'step',
      variables: { n: 5 },
      consoleOutput: ['5'],
      explanation: 'Legacy explanation',
    });
  });

  it('does not invent missing event identities', () => {
    const result = visualize([
      { line: 7 },
    ]);

    expect(result.frames[0].eventId)
      .toBeNull();

    expect(result.frames[0].kind)
      .toBe('unknown');
  });
});

describe('Batch 16.4.4C52 - Array snapshot integrity', () => {
  it('extracts arrays from native global variables', () => {
    const result = visualize([
      event({
        globals: { arr: [3, 1, 2] },
      }),
    ]);

    expect(result.frames[0].arrays[0])
      .toMatchObject({
        name: 'arr',
        values: [3, 1, 2],
        changedIndices: [],
      });
  });

  it('extracts arrays from native local variables', () => {
    const result = visualize([
      event({
        locals: { arr: [4, 5] },
      }),
    ]);

    expect(result.frames[0].arrays[0].values)
      .toEqual([4, 5]);
  });

  it('supports explicit interpreter array snapshots', () => {
    const result = visualize([
      event({
        arrays: [{
          name: 'arr',
          values: [1, 2, 3],
        }],
      }),
    ]);

    expect(result.frames[0].arrays[0].values)
      .toEqual([1, 2, 3]);
  });

  it('does not duplicate arrays present in both snapshots', () => {
    const result = visualize([
      event({
        globals: { arr: [1, 2] },
        arrays: [{
          name: 'arr',
          values: [1, 2],
        }],
      }),
    ]);

    expect(result.frames[0].arrays)
      .toHaveLength(1);
  });

  it('identifies exact changed array positions', () => {
    const result = visualize([
      event({
        globals: { arr: [3, 1, 2] },
      }),
      event({
        eventId: 1,
        globals: { arr: [1, 3, 2] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([0, 1]);
  });

  it('does not mark unchanged positions', () => {
    const result = visualize([
      event({
        locals: { arr: [1, 2, 3] },
      }),
      event({
        locals: { arr: [1, 2, 3] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([]);
  });

  it('marks appended array positions', () => {
    const result = visualize([
      event({
        locals: { arr: [1] },
      }),
      event({
        locals: { arr: [1, 2, 3] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([1, 2]);
  });

  it('discloses removed array elements', () => {
    const result = visualize([
      event({
        locals: { arr: [1, 2, 3] },
      }),
      event({
        locals: { arr: [1] },
      }),
    ]);

    expect(result.frames[1].arrays[0])
      .toMatchObject({
        values: [1],
        previousLength: 3,
        removedCount: 2,
      });
  });

  it('does not infer changes after array disappearance', () => {
    const result = visualize([
      event({
        locals: { arr: [1] },
      }),
      event(),
      event({
        locals: { arr: [9] },
      }),
    ]);

    expect(
      result.frames[2].arrays[0].changedIndices
    ).toEqual([]);
  });

  it('does not compare unrelated scopes', () => {
    const result = visualize([
      event({
        scopeId: 'scope-a',
        locals: { arr: [1] },
      }),
      event({
        scopeId: 'scope-b',
        locals: { arr: [9] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([]);
  });

  it('supports empty arrays', () => {
    const result = visualize([
      event({
        locals: { arr: [] },
      }),
    ]);

    expect(result.frames[0].arrays[0].values)
      .toEqual([]);
  });

  it('supports string arrays', () => {
    const result = visualize([
      event({
        locals: { arr: ['b', 'a'] },
      }),
      event({
        locals: { arr: ['a', 'b'] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([0, 1]);
  });

  it.each([
    { label: 'NaN', arr: [NaN] },
    { label: 'Infinity', arr: [Infinity] },
    { label: 'negative infinity', arr: [-Infinity] },
    { label: 'object', arr: [{}] },
    { label: 'null', arr: [null] },
    { label: 'boolean', arr: [true] },
    { label: 'nested array', arr: [[1, 2]] },
    { label: 'sparse array', arr: new Array(2) },
  ])('excludes unsupported array values: $label', ({ arr }) => {
    expect(Array.isArray(arr)).toBe(true);
    const result = visualize([
      event({
        locals: { arr },
      }),
    ]);

    expect(result.frames[0].arrays)
      .toHaveLength(0);
  });

  it('accepts arrays at the visualization boundary', () => {
    const arr = Array.from(
      { length: VISUALIZATION_LIMITS.MAX_ARRAY_LENGTH },
      (_, index) => index
    );

    const result = visualize([
      event({ locals: { arr } }),
    ]);

    expect(result.frames[0].arrays[0].values)
      .toEqual(arr);
  });

  it('does not visualize oversized arrays as complete arrays', () => {
    const arr = Array.from(
      {
        length:
          VISUALIZATION_LIMITS.MAX_ARRAY_LENGTH + 1,
      },
      (_, index) => index
    );

    const result = visualize([
      event({ locals: { arr } }),
    ]);

    expect(result.frames[0].arrays)
      .toHaveLength(0);
  });
});

describe('Batch 16.4.4C52 - Malformed trace protection', () => {
  it.each([
    'c',
    'cpp',
    'python',
    'java',
    undefined,
  ])('rejects unsupported languages', language => {
    const result = buildVisualizationFromTrace(
      { events: [event()] },
      language
    );

    expect(result.supported).toBe(false);
    expect(result.frames).toEqual([]);
  });

  it.each([
    null,
    undefined,
    {},
    { events: null },
    { events: {} },
    { events: [] },
  ])('handles absent or invalid trace inventories', trace => {
    const result = buildVisualizationFromTrace(
      trace,
      'js-subset'
    );

    expect(result.supported).toBe(false);
    expect(result.frames).toEqual([]);
  });

  it.each([
    null,
    undefined,
    [],
    42,
    'invalid',
    {},
    { line: 0 },
    { line: -1 },
    { line: 1.5 },
    { line: '1' },
    { line: Infinity },
  ])('rejects malformed trace events without inventing frames', item => {
    const result = visualize([item]);

    expect(result.supported).toBe(false);
    expect(result.totalFrames).toBe(0);
    expect(result.skippedEvents).toBe(1);
  });

  it('preserves genuine event positions after skipping malformed events', () => {
    const result = visualize([
      event({ line: 5 }),
      null,
      event({
        eventId: 2,
        line: 8,
      }),
    ]);

    expect(result.supported).toBe(true);
    expect(result.totalFrames).toBe(2);
    expect(result.skippedEvents).toBe(1);
    expect(result.sourceEventCount).toBe(3);

    expect(result.frames[1])
      .toMatchObject({
        step: 1,
        sourceEventIndex: 2,
        eventId: 2,
        line: 8,
      });
  });

  it('does not compare arrays across malformed events', () => {
    const result = visualize([
      event({
        locals: { arr: [1] },
      }),
      null,
      event({
        locals: { arr: [9] },
      }),
    ]);

    expect(
      result.frames[1].arrays[0].changedIndices
    ).toEqual([]);
  });

  it('handles malformed optional trace fields', () => {
    const result = visualize([
      {
        line: 1,
        globals: null,
        locals: [],
        variables: 42,
        arrays: {},
        callStack: null,
        output: {},
      },
    ]);

    expect(result.supported).toBe(true);
    expect(result.frames[0].variables).toEqual({});
    expect(result.frames[0].arrays).toEqual([]);
    expect(result.frames[0].callStack).toEqual([]);
    expect(result.frames[0].consoleOutput).toEqual([]);
  });
});

describe('Batch 16.4.4C52 - Snapshot isolation and bounds', () => {
  it('does not retain mutable source references', () => {
    const original = event({
      globals: { arr: [1, 2] },
      callStack: [{
        args: [3],
      }],
      output: ['original'],
    });

    const result = visualize([original]);

    original.globals.arr[0] = 99;
    original.callStack[0].args[0] = 99;
    original.output[0] = 'changed';

    const frame = result.frames[0];

    expect(frame.variables.arr)
      .toEqual([1, 2]);

    expect(frame.arrays[0].values)
      .toEqual([1, 2]);

    expect(frame.callStack[0].args)
      .toEqual([3]);

    expect(frame.consoleOutput)
      .toEqual(['original']);
  });

  it('keeps separate visualization frames independent', () => {
    const shared = [1, 2];

    const result = visualize([
      event({
        locals: { arr: shared },
      }),
      event({
        locals: { arr: shared },
      }),
    ]);

    result.frames[0].variables.arr[0] = 99;
    result.frames[0].arrays[0].values[0] = 99;

    expect(result.frames[1].variables.arr)
      .toEqual([1, 2]);

    expect(result.frames[1].arrays[0].values)
      .toEqual([1, 2]);

    expect(shared).toEqual([1, 2]);
  });

  it('handles circular snapshot values', () => {
    const circular = {};
    circular.self = circular;

    const result = visualize([
      event({
        locals: { circular },
      }),
    ]);

    expect(
      result.frames[0].variables.circular.self
    ).toBe('[Circular reference]');
  });

  it('handles reserved object-property names safely', () => {
    const variables = JSON.parse(
      '{"__proto__":[1,2],"constructor":[3]}'
    );

    const result = visualize([
      event({ locals: variables }),
    ]);

    expect(
      Object.hasOwn(
        result.frames[0].variables,
        '__proto__'
      )
    ).toBe(true);

    expect(
      result.frames[0].changedIndices.__proto__
    ).toEqual([]);

    expect(Object.getPrototypeOf(
      result.frames[0].changedIndices
    )).toBeNull();
  });

  it('bounds long snapshot strings', () => {
    const result = visualize([
      event({
        locals: {
          text: 'x'.repeat(10000),
        },
      }),
    ]);

    expect(result.frames[0].variables.text)
      .toHaveLength(
        VISUALIZATION_LIMITS.MAX_STRING_LENGTH
      );
  });

  it('discloses the frame inventory limit', () => {
    const result = visualize(
      Array.from(
        {
          length:
            VISUALIZATION_LIMITS.MAX_FRAMES + 1,
        },
        (_, index) => event({
          eventId: index,
        })
      )
    );

    expect(result.totalFrames)
      .toBe(VISUALIZATION_LIMITS.MAX_FRAMES);

    expect(result.sourceEventCount)
      .toBe(VISUALIZATION_LIMITS.MAX_FRAMES + 1);

    expect(result.truncated).toBe(true);
  });

  it('does not mark the exact frame limit as truncated', () => {
    const result = visualize(
      Array.from(
        { length: VISUALIZATION_LIMITS.MAX_FRAMES },
        (_, index) => event({
          eventId: index,
        })
      )
    );

    expect(result.truncated).toBe(false);
  });

  it('bounds the variable inventory', () => {
    const locals = Object.fromEntries(
      Array.from(
        { length: 200 },
        (_, index) => [
          `var${index}`,
          index,
        ]
      )
    );

    const result = visualize([
      event({ locals }),
    ]);

    expect(
      Object.keys(
        result.frames[0].variables
      )
    ).toHaveLength(
      VISUALIZATION_LIMITS.MAX_VARIABLES
    );
  });
});

describe('Accelerated B1 - Snapshot resource bounds', () => {
  it('discloses shortened snapshot strings', () => {
    const result = visualize([
      event({
        globals: {
          text: 'x'.repeat(10000),
        },
      }),
    ]);

    expect(result.snapshotLimited).toBe(true);

    expect(result.frames[0].variables.text.length)
      .toBe(VISUALIZATION_LIMITS.MAX_STRING_LENGTH);
  });

  it('discloses oversized snapshot collections', () => {
    const result = visualize([
      event({
        globals: {
          items: Array.from(
            { length: 1000 },
            (_, index) => index
          ),
        },
      }),
    ]);

    expect(result.snapshotLimited).toBe(true);

    expect(result.frames[0].variables.items.length)
      .toBeLessThanOrEqual(
        VISUALIZATION_LIMITS.MAX_COLLECTION_LENGTH
      );
  });

  it('bounds aggregate snapshot copying across frames', () => {
    const text = 'x'.repeat(4096);

    const events = Array.from(
      { length: 1000 },
      (_, index) => event({
        eventId: index,
        globals: { text },
      })
    );

    const result = visualize(events);

    expect(result.snapshotLimited).toBe(true);
    expect(result.budgetTruncated).toBe(true);
    expect(result.truncated).toBe(true);

    expect(result.totalFrames)
      .toBeLessThan(events.length);

    expect(result.totalFrames)
      .toBeGreaterThan(0);

    expect(result.frames)
      .toHaveLength(result.totalFrames);
  });

  it('bounds repeated nested snapshot structures', () => {
    let nested = [1, 2, 3];

    for (let index = 0; index < 7; index += 1) {
      nested = Array(12).fill(nested);
    }

    const result = visualize([
      event({
        globals: { nested },
      }),
    ]);

    expect(result.snapshotLimited).toBe(true);
    expect(result.budgetTruncated).toBe(true);
  });

  it('does not expose unfinished frames after budget exhaustion', () => {
    const text = 'x'.repeat(4096);

    const result = visualize(
      Array.from(
        { length: 1000 },
        (_, index) => event({
          eventId: index,
          globals: { text },
        })
      )
    );

    for (const frame of result.frames) {
      expect(frame.variables.text).toBe(text);
      expect(frame.globals.text).toBe(text);
    }
  });

  it('keeps ordinary traces free of budget warnings', () => {
    const result = visualize([
      event({ globals: { x: 3 } }),
      event({ globals: { x: 4 } }),
    ]);

    expect(result.snapshotLimited).toBe(false);
    expect(result.budgetTruncated).toBe(false);
  });

  it('discloses circular value substitution', () => {
    const circular = {};
    circular.self = circular;

    const result = visualize([
      event({ globals: { circular } }),
    ]);

    expect(result.snapshotLimited).toBe(true);
  });

  it('does not retain oversized function metadata', () => {
    const result = visualize([
      event({
        functionName: 'f'.repeat(10000),
      }),
    ]);

    expect(result.frames[0].functionName.length)
      .toBe(VISUALIZATION_LIMITS.MAX_STRING_LENGTH);

    expect(result.snapshotLimited).toBe(true);
  });

  it('produces deterministic results with bounded snapshots', () => {
    const events = [
      event({
        globals: {
          text: 'x'.repeat(5000),
        },
      }),
    ];

    expect(visualize(events))
      .toEqual(visualize(events));
  });
});
