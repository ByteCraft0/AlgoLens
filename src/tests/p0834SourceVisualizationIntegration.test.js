import { describe, it, expect } from 'vitest';

import {
  executeEducationalProgram,
} from '../codestudio/interpreter/interpreter.js';

import {
  buildVisualizationFromTrace,
} from '../intelligence/sourceVisualizer.js';

function execute(source, rawInput = '') {
  const trace = executeEducationalProgram({
    source,
    rawInput,
  });

  expect(
    trace.ok,
    trace.error || 'Interpreter execution failed'
  ).toBe(true);

  expect(trace.events.length).toBeGreaterThan(0);

  const visualization =
    buildVisualizationFromTrace(
      trace,
      'js-subset'
    );

  expect(visualization.supported).toBe(true);

  return { trace, visualization };
}

function arrayAt(frame, name) {
  return frame.arrays.find(
    array => array.name === name
  );
}

describe('Batch 16.4.4C54 - Real interpreter visualization', () => {
  it('constructs frames from real executed source', () => {
    const { trace, visualization } = execute(`
      let x = 42;
      console.log(x);
    `);

    expect(visualization.totalFrames)
      .toBe(trace.events.length);

    expect(visualization.skippedEvents)
      .toBe(0);
  });

  it('preserves real event identities and source lines', () => {
    const { trace, visualization } = execute(`
      let x = 1;
      x = 2;
      console.log(x);
    `);

    for (const frame of visualization.frames) {
      const event =
        trace.events[frame.sourceEventIndex];

      expect(frame.eventId).toBe(event.eventId);
      expect(frame.line).toBe(event.line);
      expect(frame.kind).toBe(event.eventType);
    }
  });

  it('preserves actual global variable values', () => {
    const { visualization } = execute(`
      let x = 17;
      console.log(x);
    `);

    const final =
      visualization.frames.at(-1);

    expect(final.globals.x).toBe(17);
    expect(final.variables.x).toBe(17);
  });

  it('tracks actual variable assignments', () => {
    const { visualization } = execute(`
      let x = 1;
      x = 9;
      console.log(x);
    `);

    const values = visualization.frames
      .filter(frame =>
        Object.hasOwn(frame.variables, 'x')
      )
      .map(frame => frame.variables.x);

    expect(values).toContain(1);
    expect(values).toContain(9);

    expect(values.at(-1)).toBe(9);
  });

  it('visualizes actual global arrays', () => {
    const { visualization } = execute(`
      let arr = [3, 1, 2];
      console.log(arr);
    `);

    const final =
      visualization.frames.at(-1);

    expect(arrayAt(final, 'arr').values)
      .toEqual([3, 1, 2]);
  });

  it('tracks actual indexed array mutation', () => {
    const { visualization } = execute(`
      let arr = [1, 2, 3];
      arr[1] = 9;
      console.log(arr);
    `);

    expect(
      visualization.frames.some(frame => {
        const array = arrayAt(frame, 'arr');

        return (
          array?.values[1] === 9 &&
          array.changedIndices.includes(1)
        );
      })
    ).toBe(true);

    expect(
      arrayAt(
        visualization.frames.at(-1),
        'arr'
      ).values
    ).toEqual([1, 9, 3]);
  });

  it('preserves genuine console output', () => {
    const { trace, visualization } = execute(`
      console.log(42);
      console.log("Done");
    `);

    expect(
      visualization.frames.at(-1).consoleOutput
    ).toEqual(trace.output);

    expect(trace.output)
      .toEqual(['42', 'Done']);
  });

  it('preserves actual recorded instructions', () => {
    const { trace, visualization } = execute(`
      let n = 4;
      n = n + 1;
      console.log(n);
    `);

    for (const frame of visualization.frames) {
      const event =
        trace.events[frame.sourceEventIndex];

      if (
        typeof event.instruction === 'string' &&
        event.instruction
      ) {
        expect(frame.explanation)
          .toBe(event.instruction);
      }
    }
  });

  it('visualizes function-local variables', () => {
    const { visualization } = execute(`
      function calculate(n) {
        let result = n + 1;
        return result;
      }

      let answer = calculate(4);
      console.log(answer);
    `);

    expect(
      visualization.frames.some(
        frame => frame.locals.result === 5
      )
    ).toBe(true);

    expect(
      visualization.frames.at(-1)
        .variables.answer
    ).toBe(5);
  });

  it('preserves actual function call-stack snapshots', () => {
    const { trace, visualization } = execute(`
      function square(x) {
        return x * x;
      }

      let answer = square(3);
      console.log(answer);
    `);

    expect(
      visualization.frames.some(
        frame => frame.callStack.length > 1
      )
    ).toBe(true);

    for (const frame of visualization.frames) {
      expect(frame.callStack).toEqual(
        trace.events[frame.sourceEventIndex]
          .callStack
      );
    }
  });

  it('preserves interpreter-provided input arrays', () => {
    const { visualization } = execute(
      'console.log(INPUT);',
      '[4, 2, 8]'
    );

    expect(
      arrayAt(
        visualization.frames.at(-1),
        'INPUT'
      ).values
    ).toEqual([4, 2, 8]);
  });

  it('visualizes a complete bubble-sort execution', () => {
    const { visualization } = execute(`
      const arr = [6, 2, 8, 1, 5];

      for (let i = 0; i < arr.length - 1; i++) {
        for (let j = 0; j < arr.length - 1 - i; j++) {
          if (arr[j] > arr[j + 1]) {
            let tmp = arr[j];
            arr[j] = arr[j + 1];
            arr[j + 1] = tmp;
          }
        }
      }

      console.log(arr);
    `);

    const final =
      visualization.frames.at(-1);

    expect(arrayAt(final, 'arr').values)
      .toEqual([1, 2, 5, 6, 8]);

    expect(
      visualization.frames.some(
        frame =>
          arrayAt(frame, 'arr')
            ?.changedIndices.length > 0
      )
    ).toBe(true);
  });

  it('preserves historical snapshots after later mutations', () => {
    const { visualization } = execute(`
      let arr = [1, 2, 3];
      arr[0] = 9;
      arr[2] = 8;
      console.log(arr);
    `);

    const snapshots = visualization.frames
      .map(frame => arrayAt(frame, 'arr'))
      .filter(Boolean);

    expect(snapshots[0].values)
      .toEqual([1, 2, 3]);

    expect(snapshots.at(-1).values)
      .toEqual([9, 2, 8]);
  });

  it('generates deterministic frames for identical source', () => {
    const source = `
      let arr = [2, 1];
      arr[0] = 1;
      arr[1] = 2;
      console.log(arr);
    `;

    const first = execute(source);
    const second = execute(source);

    expect(first.visualization)
      .toEqual(second.visualization);
  });

  it('does not modify interpreter trace snapshots', () => {
    const { trace, visualization } = execute(`
      let arr = [1, 2, 3];
      console.log(arr);
    `);

    const frame =
      visualization.frames.at(-1);

    frame.variables.arr[0] = 999;

    expect(trace.events.at(-1).globals.arr)
      .toEqual([1, 2, 3]);
  });

  it('does not fabricate visualization frames for syntax failures', () => {
    const trace = executeEducationalProgram({
      source: 'let x = ;',
    });

    expect(trace.ok).toBe(false);

    const visualization =
      buildVisualizationFromTrace(
        trace,
        'js-subset'
      );

    expect(visualization.supported).toBe(false);
    expect(visualization.frames).toEqual([]);
  });
});