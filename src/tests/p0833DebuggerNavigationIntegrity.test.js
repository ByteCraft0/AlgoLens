import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  parseBreakpointLine,
  clampTraceIndex,
  isBreakpointEvent,
  getCallDepth,
  findFirstBreakpoint,
  navigateTrace,
  advanceTracePlayback,
} from '../codestudio/debuggerNavigation.js';

function frame(line, depth) {
  return {
    line,
    callStack: Array.from(
      { length: depth },
      (_, index) => ({
        id: `frame-${index}`,
        name: `function-${index}`,
      })
    ),
  };
}

const TRACE = [
  frame(1, 1),
  frame(2, 1),
  frame(10, 2),
  frame(20, 3),
  frame(11, 2),
  frame(3, 1),
  frame(4, 1),
  frame(5, 0),
];

describe('Batch 16.4.4B3 - Breakpoint validation', () => {
  const source = 'first\nsecond\nthird';

  it.each([
    '',
    '0',
    '-1',
    '1.5',
    'NaN',
    'Infinity',
    '1e3',
    '0x2',
    '4',
    '9007199254740992',
    null,
    undefined,
    {},
    true,
  ])('rejects invalid or out-of-range breakpoint input', input => {
    expect(parseBreakpointLine(input, source))
      .toBeNull();
  });

  it.each([
    ['1', 1],
    ['2', 2],
    [3, 3],
    [' 2 ', 2],
    ['003', 3],
  ])('accepts a valid source line', (input, expected) => {
    expect(parseBreakpointLine(input, source))
      .toBe(expected);
  });

  it('handles Windows line endings', () => {
    expect(parseBreakpointLine(
      '3', 'a\r\nb\r\nc'
    )).toBe(3);

    expect(parseBreakpointLine(
      '4', 'a\r\nb\r\nc'
    )).toBeNull();
  });

  it('handles standalone carriage returns', () => {
    expect(parseBreakpointLine(
      '3', 'a\rb\rc'
    )).toBe(3);
  });

  it('recognizes the final empty source line', () => {
    expect(parseBreakpointLine(
      '2', 'source\n'
    )).toBe(2);
  });

  it('recognizes an empty editor as one line', () => {
    expect(parseBreakpointLine(1, ''))
      .toBe(1);

    expect(parseBreakpointLine(2, ''))
      .toBeNull();
  });

  it('rejects invalid source values', () => {
    expect(parseBreakpointLine(1, null))
      .toBeNull();
  });
});

describe('Batch 16.4.4B3 - Timeline bounds', () => {
  it.each([
    [-1, 0],
    [0, 0],
    [3, 3],
    [7, 7],
    [99, 7],
    [NaN, 0],
    [Infinity, 0],
    [2.5, 0],
    ['3', 0],
    [undefined, 0],
  ])('normalizes a timeline position', (input, expected) => {
    expect(clampTraceIndex(input, TRACE))
      .toBe(expected);
  });

  it('handles empty and malformed traces', () => {
    expect(clampTraceIndex(8, [])).toBe(0);
    expect(clampTraceIndex(8, null)).toBe(0);
  });

  it('handles boundary navigation', () => {
    expect(navigateTrace(
      TRACE, 0, 'previous'
    )).toBe(0);

    expect(navigateTrace(
      TRACE, 7, 'next'
    )).toBe(7);

    expect(navigateTrace(
      TRACE, 4, 'start'
    )).toBe(0);

    expect(navigateTrace(
      TRACE, 2, 'end'
    )).toBe(7);
  });

  it('moves exactly one frame in either direction', () => {
    expect(navigateTrace(
      TRACE, 4, 'next'
    )).toBe(5);

    expect(navigateTrace(
      TRACE, 4, 'previous'
    )).toBe(3);
  });

  it('ignores unknown navigation actions', () => {
    expect(navigateTrace(
      TRACE, 3, 'unknown'
    )).toBe(3);
  });

  it('handles navigation without a trace', () => {
    expect(navigateTrace(
      [], 2, 'continue'
    )).toBe(0);
  });
});

describe('Batch 16.4.4B3 - Breakpoint navigation', () => {
  it('matches valid breakpoint events', () => {
    expect(isBreakpointEvent(
      frame(10, 2), new Set([10])
    )).toBe(true);
  });

  it('rejects malformed breakpoint events', () => {
    const points = new Set([0, 2, '2']);

    expect(isBreakpointEvent(null, points))
      .toBe(false);

    expect(isBreakpointEvent(
      { line: 0 }, points
    )).toBe(false);

    expect(isBreakpointEvent(
      { line: '2' }, points
    )).toBe(false);
  });

  it('rejects invalid breakpoint inventories', () => {
    expect(isBreakpointEvent(
      frame(2, 1), [2]
    )).toBe(false);
  });

  it('locates the first matching breakpoint', () => {
    expect(findFirstBreakpoint(
      TRACE, new Set([10, 4])
    )).toBe(2);
  });

  it('returns the first frame when no breakpoint matches', () => {
    expect(findFirstBreakpoint(
      TRACE, new Set([999])
    )).toBe(0);

    expect(findFirstBreakpoint(
      null, new Set([1])
    )).toBe(0);
  });

  it('continues to the next matching breakpoint', () => {
    expect(navigateTrace(
      TRACE, 1, 'continue', new Set([2, 11, 5])
    )).toBe(4);
  });

  it('continues past the current breakpoint', () => {
    expect(navigateTrace(
      TRACE, 2, 'continue', new Set([10, 4])
    )).toBe(6);
  });

  it('handles repeated breakpoint lines', () => {
    const events = [
      frame(2, 1),
      frame(3, 1),
      frame(2, 1),
    ];

    expect(navigateTrace(
      events, 0, 'continue', new Set([2])
    )).toBe(2);
  });

  it('continues to the end without another breakpoint', () => {
    expect(navigateTrace(
      TRACE, 3, 'continue', new Set([999])
    )).toBe(7);
  });

  it('skips malformed frames during Continue', () => {
    expect(navigateTrace(
      [frame(1, 1), null, {}, frame(4, 1)],
      0,
      'continue',
      new Set([4])
    )).toBe(3);
  });
});

describe('Batch 16.4.4B3 - Call-depth navigation', () => {
  it('distinguishes an empty stack from an unavailable stack', () => {
    expect(getCallDepth(frame(1, 0))).toBe(0);
    expect(getCallDepth({})).toBeNull();
    expect(getCallDepth(null)).toBeNull();
    expect(getCallDepth({ callStack: 'bad' }))
      .toBeNull();
  });

  it('steps over a nested function execution', () => {
    expect(navigateTrace(
      TRACE, 1, 'step-over'
    )).toBe(5);
  });

  it('steps over deeper recursion', () => {
    expect(navigateTrace(
      TRACE, 2, 'step-over'
    )).toBe(4);
  });

  it('steps over to a shallower frame when necessary', () => {
    expect(navigateTrace(
      TRACE, 3, 'step-over'
    )).toBe(4);
  });

  it('steps out of the deepest function', () => {
    expect(navigateTrace(
      TRACE, 3, 'step-out'
    )).toBe(4);
  });

  it('steps out past same-depth frames', () => {
    expect(navigateTrace(
      TRACE, 2, 'step-out'
    )).toBe(5);
  });

  it('steps out of the root frame to an empty stack', () => {
    expect(navigateTrace(
      TRACE, 0, 'step-out'
    )).toBe(7);
  });

  it('does not advance beyond the final frame', () => {
    expect(navigateTrace(
      TRACE, 7, 'step-over'
    )).toBe(7);

    expect(navigateTrace(
      TRACE, 7, 'step-out'
    )).toBe(7);
  });

  it('uses single-step fallback for missing current stack data', () => {
    const events = [
      {},
      frame(2, 2),
      frame(3, 1),
    ];

    expect(navigateTrace(
      events, 0, 'step-over'
    )).toBe(1);

    expect(navigateTrace(
      events, 0, 'step-out'
    )).toBe(1);
  });

  it('does not interpret missing candidate stacks as depth zero', () => {
    const events = [
      frame(1, 2),
      null,
      {},
      frame(4, 3),
      frame(5, 1),
    ];

    expect(navigateTrace(
      events, 0, 'step-over'
    )).toBe(4);

    expect(navigateTrace(
      events, 0, 'step-out'
    )).toBe(4);
  });

  it('falls back to the final frame without a matching return', () => {
    const events = [
      frame(1, 1),
      frame(2, 2),
      frame(3, 3),
    ];

    expect(navigateTrace(
      events, 0, 'step-over'
    )).toBe(2);

    expect(navigateTrace(
      events, 0, 'step-out'
    )).toBe(2);
  });
});

describe('Batch 16.4.4B3 - Playback transitions', () => {
  it('advances ordinary playback by one frame', () => {
    expect(advanceTracePlayback(
      TRACE, 0
    )).toEqual({
      index: 1,
      playing: true,
    });
  });

  it('stops immediately upon reaching a breakpoint', () => {
    expect(advanceTracePlayback(
      TRACE, 1, new Set([10])
    )).toEqual({
      index: 2,
      playing: false,
    });
  });

  it('stops immediately at the final frame', () => {
    expect(advanceTracePlayback(
      TRACE, 6
    )).toEqual({
      index: 7,
      playing: false,
    });
  });

  it('cannot advance beyond completion', () => {
    expect(advanceTracePlayback(
      TRACE, 7
    )).toEqual({
      index: 7,
      playing: false,
    });
  });

  it('does not start playback for an empty trace', () => {
    expect(advanceTracePlayback(
      [], 0
    )).toEqual({
      index: 0,
      playing: false,
    });
  });

  it('handles single-frame traces', () => {
    expect(advanceTracePlayback(
      [frame(1, 1)], 0
    )).toEqual({
      index: 0,
      playing: false,
    });
  });

  it('normalizes out-of-range playback positions', () => {
    expect(advanceTracePlayback(
      TRACE, 99
    )).toEqual({
      index: 7,
      playing: false,
    });
  });

  it('supports malformed intermediate frames without crashing', () => {
    expect(advanceTracePlayback(
      [frame(1, 1), null, frame(3, 1)],
      0,
      new Set([2])
    )).toEqual({
      index: 1,
      playing: true,
    });
  });
});