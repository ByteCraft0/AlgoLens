import { describe, it, expect } from 'vitest';

import {
  simulateHardwareStateAtStep,
} from '../hardware/memoryFrameAdapter.js';

function simulate(
  algorithmId,
  frames,
  stepIndex = frames.length - 1,
  extra = {}
) {
  const result = simulateHardwareStateAtStep({
    algorithmId,
    frames,
    stepIndex,
    ...extra,
  });

  if (algorithmId !== 'unknown-algorithm') {
    expect(result.supported).toBe(true);

    if (frames.length > 0) {
      expect(result.memory).not.toBeNull();
    }
  }

  return result;
}

const nodes = [
  {
    id: 'n1',
    value: 10,
    next: 'n2',
  },
  {
    id: 'n2',
    value: 20,
    next: null,
  },
];

const linkedFrames = [
  {
    operationType: 'init',
    nodes,
    head: 'n1',
    tail: 'n2',
  },
  {
    operationType: 'compare',
    activeNodeId: 'n1',
  },
];

const mergeFrames = [
  {
    operationType: 'init',
    state: [4, 2],
  },
  {
    operationType: 'write',
    state: [4, 2],
    auxiliary: [2, 4],
  },
];

describe('Batch 4 - Memory lifecycle integrity', () => {
  it('supports the linked-list instrumentation fixture', () => {
    const result = simulate(
      'singly-linked-list-deletion',
      linkedFrames,
      0
    );

    expect(result.supported).toBe(true);
    expect(result.pointers).not.toBeNull();
    expect(result.memory).not.toBeNull();
  });

  it('preserves node allocations when a frame omits nodes', () => {
    const initial = simulate(
      'singly-linked-list-deletion',
      linkedFrames,
      0
    );

    const next = simulate(
      'singly-linked-list-deletion',
      linkedFrames,
      1
    );

    expect(next.telemetry.deallocationCount)
      .toBe(initial.telemetry.deallocationCount);

    expect(initial.pointers.nodes).toHaveLength(2);
    expect(next.pointers.nodes).toHaveLength(2);

    // Initial allocation highlights should reset
    // when the next frame does not modify the nodes.
    expect(
      initial.pointers.nodes.map(node => node.isChanged)
    ).toEqual([true, true]);

    expect(
      next.pointers.nodes.map(node => node.isChanged)
    ).toEqual([false, false]);

    // All persistent node properties must remain identical.
    expect(next.pointers.nodes)
      .toEqual(
        initial.pointers.nodes.map(node => ({
          ...node,
          isChanged: false,
        }))
      );

    expect(next.pointers.nodes.every(
      node => node.released === false
    )).toBe(true);

    expect(next.telemetry.allocationCount)
      .toBe(initial.telemetry.allocationCount);

    expect(next.telemetry.allocatedBytes)
      .toBe(initial.telemetry.allocatedBytes);
  });

  it('releases nodes when an explicit empty snapshot is received', () => {
    const frames = [
      ...linkedFrames,
      {
        operationType: 'delete',
        nodes: [],
        head: null,
        tail: null,
      },
    ];

    const before = simulate(
      'singly-linked-list-deletion',
      frames,
      1
    );

    const after = simulate(
      'singly-linked-list-deletion',
      frames,
      2
    );

    expect(after.telemetry.deallocationCount)
      .toBeGreaterThan(
        before.telemetry.deallocationCount
      );
  });

  it('releases removed nodes in a reduced snapshot', () => {
    const frames = [
      linkedFrames[0],
      {
        operationType: 'delete',
        nodes: [
          {
            id: 'n1',
            value: 10,
            next: null,
          },
        ],
      },
    ];

    const before = simulate(
      'singly-linked-list-deletion',
      frames,
      0
    );

    const after = simulate(
      'singly-linked-list-deletion',
      frames,
      1
    );

    expect(after.telemetry.deallocationCount)
      .toBeGreaterThan(
        before.telemetry.deallocationCount
      );
  });

  it('does not repeatedly release nodes across absent snapshots', () => {
    const frames = [
      ...linkedFrames,
      { operationType: 'compare' },
      { operationType: 'visit' },
      { operationType: 'compare' },
    ];

    const initial = simulate(
      'singly-linked-list-deletion',
      frames,
      0
    );

    const final = simulate(
      'singly-linked-list-deletion',
      frames
    );

    expect(final.telemetry.deallocationCount)
      .toBe(initial.telemetry.deallocationCount);
  });

  it('preserves the original execution frames', () => {
    const frames = structuredClone(linkedFrames);
    const original = structuredClone(frames);

    simulate(
      'singly-linked-list-deletion',
      frames
    );

    expect(frames).toEqual(original);
  });

  it('supports the Merge Sort instrumentation fixture', () => {
    const result = simulate(
      'merge-sort',
      mergeFrames
    );

    expect(result.supported).toBe(true);
    expect(result.memory).not.toBeNull();
  });

  it('allocates auxiliary memory when required', () => {
    const initial = simulate(
      'merge-sort',
      mergeFrames,
      0
    );

    const merged = simulate(
      'merge-sort',
      mergeFrames,
      1
    );

    expect(merged.telemetry.allocationCount)
      .toBeGreaterThan(
        initial.telemetry.allocationCount
      );
  });

  it('releases auxiliary memory at completion', () => {
    const frames = [
      ...mergeFrames,
      {
        operationType: 'complete',
        state: [2, 4],
      },
    ];

    const before = simulate(
      'merge-sort',
      frames,
      1
    );

    const after = simulate(
      'merge-sort',
      frames,
      2
    );

    expect(after.telemetry.deallocationCount)
      .toBeGreaterThan(
        before.telemetry.deallocationCount
      );
  });

  it('releases auxiliary memory when the final array is empty', () => {
    const frames = [
      ...mergeFrames,
      {
        operationType: 'complete',
        state: [],
      },
    ];

    const before = simulate(
      'merge-sort',
      frames,
      1
    );

    const after = simulate(
      'merge-sort',
      frames,
      2
    );

    expect(
      after.telemetry.deallocationCount -
      before.telemetry.deallocationCount
    ).toBeGreaterThanOrEqual(2);
  });

  it('releases auxiliary memory without a final array snapshot', () => {
    const frames = [
      ...mergeFrames,
      {
        operationType: 'complete',
      },
    ];

    const before = simulate(
      'merge-sort',
      frames,
      1
    );

    const after = simulate(
      'merge-sort',
      frames,
      2
    );

    expect(after.telemetry.deallocationCount)
      .toBeGreaterThan(
        before.telemetry.deallocationCount
      );
  });

  it('releases auxiliary memory even if the final frame retains its payload', () => {
    const frames = [
      ...mergeFrames,
      {
        operationType: 'complete',
        state: [2, 4],
        auxiliary: [2, 4],
      },
    ];

    const before = simulate(
      'merge-sort',
      frames,
      1
    );

    const after = simulate(
      'merge-sort',
      frames,
      2
    );

    expect(after.telemetry.deallocationCount)
      .toBeGreaterThan(
        before.telemetry.deallocationCount
      );
  });

  it('preserves deterministic forward and reverse replay', () => {
    const frames = [
      ...mergeFrames,
      {
        operationType: 'complete',
        state: [2, 4],
      },
    ];

    const first = simulate(
      'merge-sort',
      frames,
      1
    );

    simulate('merge-sort', frames, 2);
    simulate('merge-sort', frames, 0);

    const repeated = simulate(
      'merge-sort',
      frames,
      1
    );

    expect(repeated).toEqual(first);
  });

  it.each([
    [-100, 0],
    [1000, 1],
    [NaN, 0],
    [Infinity, 0],
    [0.9, 0],
  ])('normalizes playback index %s', (index, expected) => {
    const result = simulate(
      'merge-sort',
      mergeFrames,
      index
    );

    expect(result.stepIndex).toBe(expected);
  });

  it('handles malformed intermediate frames', () => {
    const frames = [
      linkedFrames[0],
      null,
      undefined,
      42,
      [],
    ];

    const initial = simulate(
      'singly-linked-list-deletion',
      frames,
      0
    );

    const result = simulate(
      'singly-linked-list-deletion',
      frames
    );

    expect(result.supported).toBe(true);

    expect(result.telemetry.deallocationCount)
      .toBe(initial.telemetry.deallocationCount);
  });

  it('returns an uninitialized state without execution frames', () => {
    const result = simulate(
      'merge-sort',
      [],
      0
    );

    expect(result.supported).toBe(true);
    expect(result.uninitialized).toBe(true);
    expect(result.memory).toBeNull();
    expect(result.telemetry.reads).toBeNull();
  });

  it('returns an unsupported state for unknown algorithms', () => {
    const result = simulate(
      'unknown-algorithm',
      mergeFrames
    );

    expect(result.supported).toBe(false);
    expect(result.memory).toBeNull();
    expect(result.events).toEqual([]);
  });
});