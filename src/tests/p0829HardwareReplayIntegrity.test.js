import { describe, it, expect } from 'vitest';

import {
  simulateHardwareStateAtStep,
} from '../hardware/memoryFrameAdapter.js';

import {
  SimulatedMemoryAllocator,
} from '../hardware/memoryAllocator.js';

import {
  PointerTracker,
} from '../hardware/pointerTracker.js';

import {
  getInstrumentationCapability,
  getInstrumentedAlgorithmIds,
} from '../hardware/instrumentationRegistry.js';

import {
  DEFAULT_ADDRESS_SPACE,
  MEMORY_REGIONS,
} from '../hardware/memoryEvents.js';

function simulate(frames, options = {}) {
  return simulateHardwareStateAtStep({
    algorithmId: 'bubble-sort',
    frames,
    stepIndex: frames.length - 1,
    ...options,
  });
}

function primary(snapshot) {
  return snapshot.memory.blocks.find(
    block => block.label === 'arr' && !block.released
  );
}

function activeAux(snapshot) {
  return snapshot.memory.blocks.find(
    block => block.label === 'aux' && !block.released
  );
}

describe('Batch 16.3.2 - Memory allocator integrity', () => {
  it('resolves reused addresses to the active allocation', () => {
    const allocator = new SimulatedMemoryAllocator();

    const first = allocator.allocateBlock({
      id: 'old',
      values: [1, 2],
      elementCount: 2,
    });

    allocator.releaseBlock('old');

    const second = allocator.allocateBlock({
      id: 'new',
      values: [10, 20],
      elementCount: 2,
    });

    expect(second.address).toBe(first.address);

    expect(allocator.readMemory(second.address))
      .toMatchObject({ ok: true, value: 10 });

    expect(allocator.readMemory('old', 0))
      .toMatchObject({
        ok: false,
        errorKind: 'USE_AFTER_FREE',
      });

    expect(allocator.writeMemory(second.address, null, 42).ok)
      .toBe(true);

    expect(allocator.readMemory('new', 0).value)
      .toBe(42);
  });

  it.each([
    -1, 0.5, NaN, Infinity, '1', 2,
  ])('rejects invalid memory index %s safely', index => {
    const allocator = new SimulatedMemoryAllocator();

    allocator.allocateBlock({
      id: 'buffer',
      elementCount: 2,
      values: [1, 2],
    });

    const read = allocator.readMemory('buffer', index);
    const write = allocator.writeMemory('buffer', index, 99);

    expect(read).toMatchObject({
      ok: false,
      errorKind: 'OUT_OF_BOUNDS',
    });

    expect(write).toMatchObject({
      ok: false,
      errorKind: 'OUT_OF_BOUNDS',
    });

    expect(allocator.getSnapshot().blocks[0].cells.map(c => c.value))
      .toEqual([1, 2]);
  });

  it('retains use-after-free diagnostics for unreused addresses', () => {
    const allocator = new SimulatedMemoryAllocator();

    const block = allocator.allocateBlock({
      id: 'released',
      values: [5],
    });

    allocator.releaseBlock(block.id);

    expect(allocator.readMemory(block.address))
      .toMatchObject({
        ok: false,
        errorKind: 'USE_AFTER_FREE',
      });
  });
});

describe('Batch 16.3.2 - Pointer and node integrity', () => {
  it('supports numeric node zero as a genuine reference', () => {
    const allocator = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(allocator);

    const zero = tracker.ensureNode({
      id: 0,
      value: 10,
      fields: { next: null },
    });

    tracker.ensureNode({
      id: 1,
      value: 20,
      fields: { next: 0 },
    });

    const head = tracker.assignPointer('head', 0);

    expect(head.targetNodeId).toBe(0);
    expect(head.targetAddress).toBe(zero.address);

    const node = tracker.getSnapshot().nodes.find(n => n.id === 1);

    expect(node.fields.next).toMatchObject({
      targetId: 0,
      address: zero.address,
    });
  });

  it('preserves null and dangling reference distinctions', () => {
    const allocator = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(allocator);

    tracker.ensureNode({
      id: 1,
      fields: { next: 0, prev: null },
    });

    let node = tracker.getSnapshot().nodes[0];

    expect(node.fields.next.hexAddress).toBe('DANGLING');

    expect(node.fields.prev.address)
      .toBe(DEFAULT_ADDRESS_SPACE.NULL_ADDRESS);

    tracker.ensureNode({ id: 0, value: 5 });

    node = tracker.getSnapshot().nodes[0];

    expect(node.fields.next.address)
      .not.toBeNull();

    tracker.releaseNode(0);

    node = tracker.getSnapshot().nodes[0];

    expect(node.fields.next.hexAddress).toBe('DANGLING');
  });

  it('updates node memory without relocating the node', () => {
    const allocator = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(allocator);

    const before = tracker.ensureNode({
      id: 'node',
      value: 10,
    });

    const address = before.address;

    const after = tracker.ensureNode({
      id: 'node',
      value: 99,
      stepIndex: 1,
    });

    expect(after.address).toBe(address);
    expect(after.value).toBe(99);

    expect(allocator.readMemory('node-node', 0).value)
      .toBe(99);

    expect(allocator.getSnapshot().stats.allocationCount)
      .toBe(1);
  });
});

describe('Batch 16.3.2 - Instrumentation capabilities', () => {
  it.each([
    'constructor', '__proto__', 'toString',
    'hasOwnProperty', null, undefined, 42,
  ])('rejects unregistered instrumentation ID %s', algorithmId => {
    const capability = getInstrumentationCapability(algorithmId);

    expect(capability.supported).toBe(false);

    const result = simulateHardwareStateAtStep({
      algorithmId,
      frames: [{ state: [1, 2] }],
    });

    expect(result.supported).toBe(false);
    expect(result.memory).toBeNull();
    expect(result.telemetry.reads).toBeNull();
  });

  it('preserves the existing instrumentation manifest', () => {
    const ids = getInstrumentedAlgorithmIds();

    expect(ids).toHaveLength(38);
    expect(new Set(ids).size).toBe(ids.length);

    for (const id of ids) {
      expect(getInstrumentationCapability(id).supported)
        .toBe(true);
    }
  });

  it('distinguishes supported-but-uninitialized execution', () => {
    const result = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames: [],
    });

    expect(result.supported).toBe(true);
    expect(result.uninitialized).toBe(true);
    expect(result.memory).toBeNull();
    expect(result.telemetry.allocatedBytes).toBeNull();
    expect(result.events).toEqual([]);
  });
});

describe('Batch 16.3.2 - Playback bounds and data types', () => {
  const frames = [
    { state: [2, 1], operationType: 'init' },
    { state: [1, 2], operationType: 'swap' },
  ];

  it.each([
    [-1, 0],
    [NaN, 0],
    [Infinity, 0],
    [0.9, 0],
    [99, 1],
    ['1', 0],
  ])('normalizes playback index %s', (stepIndex, expected) => {
    const result = simulate(frames, { stepIndex });

    expect(result.stepIndex).toBe(expected);
    expect(primary(result).cells.map(c => c.value))
      .toEqual(frames[expected].state);
  });

  it.each([
    ['int32', 4],
    ['int64', 8],
    ['char', 1],
    ['unknown', 4],
    ['constructor', 4],
  ])('uses safe data-type layout %s', (dataTypeId, size) => {
    const result = simulate([
      { state: [10, 20, 30] },
    ], { dataTypeId });

    const block = primary(result);

    expect(block.elementSize).toBe(size);
    expect(block.sizeBytes).toBe(3 * size);
    expect(block.cells[1].address - block.cells[0].address)
      .toBe(size);
  });

  it('handles absent and malformed frames without crashing', () => {
    const result = simulate([
      null,
      false,
      'invalid',
      { state: [4, 5] },
    ]);

    expect(result.stepIndex).toBe(3);
    expect(primary(result).cells.map(c => c.value))
      .toEqual([4, 5]);
  });
});

describe('Batch 16.3.2 - Array and auxiliary reconstruction', () => {
  it('reallocates primary blocks when an array grows', () => {
    const result = simulate([
      { state: [1, 2] },
      { state: [1, 2, 3, 4], writeIndex: 3 },
    ]);

    expect(primary(result).elementCount).toBe(4);

    expect(primary(result).cells.map(c => c.value))
      .toEqual([1, 2, 3, 4]);

    const old = result.memory.blocks.find(
      b => b.id === 'primary-array'
    );

    expect(old.released).toBe(true);
    expect(result.telemetry.deallocationCount).toBe(1);
    expect(result.telemetry.allocatedBytes).toBe(16);
  });

  it('reallocates primary blocks when an array shrinks', () => {
    const result = simulate([
      { state: [1, 2, 3, 4] },
      { state: [1, 2] },
    ]);

    expect(primary(result).elementCount).toBe(2);
    expect(result.telemetry.allocatedBytes).toBe(8);
  });

  it('releases primary storage when an explicit array becomes empty', () => {
    const result = simulate([
      { state: [1, 2] },
      { state: [] },
    ]);

    expect(primary(result)).toBeUndefined();
    expect(result.telemetry.allocatedBytes).toBe(0);
    expect(result.telemetry.deallocationCount).toBe(1);
  });

  it('allocates a fresh block when an empty array grows again', () => {
    const result = simulate([
      { state: [1, 2] },
      { state: [] },
      { state: [9, 8, 7] },
    ]);

    expect(primary(result).cells.map(c => c.value))
      .toEqual([9, 8, 7]);

    expect(result.telemetry.allocationCount).toBe(2);
    expect(result.telemetry.deallocationCount).toBe(1);
  });

  it('reconstructs auxiliary storage after release', () => {
    const result = simulate([
      { state: [1, 2], auxiliary: [5, 6] },
      { state: [1, 2], operationType: 'complete' },
      { state: [1, 2], auxiliary: [7, 8] },
    ]);

    expect(activeAux(result).cells.map(c => c.value))
      .toEqual([7, 8]);

    expect(result.memory.diagnostics).toEqual([]);

    expect(result.memory.blocks.find(
      b => b.id === 'aux-array-0'
    ).released).toBe(true);
  });

  it('updates and resizes auxiliary arrays', () => {
    const frames = [
      {
        state: [1, 2, 3],
        auxiliary: [1, 2],
      },
      {
        state: [1, 2, 3],
        auxiliary: [2, 1],
      },
      {
        state: [1, 2, 3],
        auxiliary: [1, 2, 3],
      },
    ];

    const middle = simulate(frames, { stepIndex: 1 });

    expect(activeAux(middle).cells.map(c => c.value))
      .toEqual([2, 1]);

    const final = simulate(frames);

    expect(activeAux(final).elementCount).toBe(3);
    expect(activeAux(final).cells.map(c => c.value))
      .toEqual([1, 2, 3]);
  });

  it.each([
    {
      metadata: {
        auxiliary: { left: [1], right: [2, 3] },
      },
    },
    {
      metadata: {
        recursion: {
          auxiliary: { left: [1, 2, 3] },
        },
      },
    },
    {
      metadata: {
        auxiliary: { right: [1, 2, 3] },
      },
    },
  ])('reconstructs metadata-based auxiliary arrays', metadata => {
    const result = simulate([
      { state: [1, 2, 3], ...metadata },
    ]);

    expect(activeAux(result).cells.map(c => c.value))
      .toEqual([1, 2, 3]);
  });

  it.each([
    [{ table: [[1, 2], null, 9] }, [2, 0, 9]],
    [{ dp: [[1, 2], [3, 4]] }, [1, 2, 3, 4]],
    [{ board: [[0, 1], [1, 0]] }, [0, 1, 1, 0]],
  ])('normalizes alternate state payloads', (frame, expected) => {
    expect(primary(simulate([frame])).cells.map(c => c.value))
      .toEqual(expected);
  });
});

describe('Batch 16.3.2 - Memory access telemetry', () => {
  it('deduplicates explicit read and write indices', () => {
    const result = simulate([
      {
        state: [1, 2, 3],
        operationType: 'init',
        activeIds: [0, 1, 2],
      },
      {
        state: [2, 1, 3],
        operationType: 'swap',
        comparing: [0, 1, 1],
        comparisonIds: [0],
        activeIndices: [1],
        activeIds: [0, 1],
        swapping: [0, 1, -1, 99, '0'],
        modifiedIds: [0, 1],
        written: [1],
        writeIndex: 0,
      },
    ]);

    expect(result.telemetry.reads).toBe(2);
    expect(result.telemetry.writes).toBe(2);

    expect(result.cache.metrics.accesses).toBe(4);

    expect(primary(result).cells.map(c => c.value))
      .toEqual([2, 1, 3]);
  });

  it('tracks search boundaries and probe indices', () => {
    const result = simulate([
      {
        state: [1, 2, 3, 4, 5],
        operationType: 'compare',
        low: 0,
        high: 4,
        mid: 2,
        currentIndex: 2,
        probeIndex: 3,
        probing: [3, 4, -1, 1.5],
      },
    ]);

    expect(result.telemetry.reads).toBe(4);
    expect(result.telemetry.writes).toBe(0);
  });

  it('synchronizes values changed outside explicit indices', () => {
    const result = simulate([
      { state: [1, 2, 3] },
      { state: [1, 9, 3] },
    ]);

    expect(primary(result).cells[1].value).toBe(9);
    expect(result.telemetry.writes).toBe(1);
  });

  it('does not fabricate reads from passive activeIds metadata', () => {
    for (const operationType of ['init', 'complete', 'finalize']) {
      const result = simulate([
        {
          state: [1, 2],
          activeIds: [0, 1],
          operationType,
        },
      ]);

      expect(result.telemetry.reads).toBe(0);
    }
  });
});

describe('Batch 16.3.2 - Stack reconstruction', () => {
  const recursive = {
    algorithmId: 'binary-search-recursive',
  };

  it('honors an explicitly empty call stack', () => {
    const result = simulate([
      {
        state: [1, 2],
        callStack: [{ fn: 'search', args: { low: 0 } }],
      },
      {
        state: [1, 2],
        callStack: [],
        returnValue: 1,
      },
    ], recursive);

    expect(result.callStack.currentDepth).toBe(0);
    expect(result.callStack.maxDepth).toBe(1);
    expect(result.callStack.recentReturned[0].returnValue)
      .toBe(1);
  });

  it('handles nested recursion call-stack metadata', () => {
    const frames = [
      {
        recursion: {
          callStack: [
            { fn: 'outer', args: { n: 4 } },
            {
              functionName: 'inner',
              label: 'left',
              locals: { mid: 1 },
            },
          ],
        },
      },
      {
        metadata: {
          recursion: {
            callStack: [{ fn: 'outer' }],
          },
        },
        returnValue: 4,
      },
    ];

    const first = simulate(frames, {
      ...recursive,
      stepIndex: 0,
    });

    expect(first.callStack.currentDepth).toBe(2);
    expect(first.callStack.frames[1]).toMatchObject({
      functionName: 'inner',
      args: { state: 'left' },
      locals: { mid: 1 },
    });

    const final = simulate(frames, recursive);

    expect(final.callStack.currentDepth).toBe(1);
    expect(final.callStack.recentReturned[0].returnValue)
      .toBe(4);
  });

  it('closes inferred recursive frames on completion', () => {
    const result = simulate([
      { operationType: 'call', recursion: { depth: 1 } },
      { operationType: 'call', recursion: { depth: 2 } },
      { operationType: 'complete', returnValue: 42 },
    ], recursive);

    expect(result.callStack.currentDepth).toBe(0);
    expect(result.callStack.maxDepth).toBe(2);
  });

  it.each([NaN, Infinity, -Infinity, -100])(
    'handles malformed recursion depth %s',
    depth => {
      const result = simulate([
        { recursion: { depth } },
      ], recursive);

      expect(result.callStack.currentDepth).toBe(0);
    }
  );

  it('bounds oversized recursive depth to the simulated stack', () => {
    const result = simulate([
      { recursion: { depth: 1000000 } },
    ], recursive);

    const capacity =
      (DEFAULT_ADDRESS_SPACE.STACK_LIMIT -
        DEFAULT_ADDRESS_SPACE.STACK_BASE) / 32;

    expect(result.callStack.currentDepth).toBe(capacity);

    const blocks = result.memory.blocks.filter(
      b => b.region === MEMORY_REGIONS.STACK && !b.released
    );

    expect(blocks).toHaveLength(capacity);

    for (const block of blocks) {
      expect(block.endAddress)
        .toBeLessThanOrEqual(DEFAULT_ADDRESS_SPACE.STACK_LIMIT);
    }
  });

  it('preserves recursive argument and local metadata', () => {
    const result = simulate([
      {
        recursion: { depth: 1, label: 'left-half' },
        low: 0,
        high: 5,
        mid: 2,
        pivot: 7,
      },
    ], recursive);

    expect(result.callStack.frames[0].args).toEqual({
      low: 0,
      high: 5,
      mid: 2,
      scope: 'left-half',
    });

    expect(result.callStack.frames[0].locals).toEqual({
      mid: 2,
      pivot: 7,
    });
  });
});

describe('Batch 16.3.2 - Deterministic reconstruction', () => {
  it('reconstructs identical snapshots after forward and reverse playback', () => {
    const frames = Object.freeze([
      Object.freeze({
        state: Object.freeze([5, 3, 1]),
        operationType: 'init',
      }),
      Object.freeze({
        state: Object.freeze([3, 5, 1]),
        swapping: Object.freeze([0, 1]),
        operationType: 'swap',
      }),
      Object.freeze({
        state: Object.freeze([3, 1, 5]),
        swapping: Object.freeze([1, 2]),
        operationType: 'swap',
      }),
    ]);

    const before = JSON.stringify(frames);

    const first = simulate(frames, { stepIndex: 1 });

    simulate(frames, { stepIndex: 2 });

    const second = simulate(frames, { stepIndex: 1 });

    expect(second).toEqual(first);
    expect(JSON.stringify(frames)).toBe(before);
  });

  it('never incorporates later frames into an earlier snapshot', () => {
    const frames = [
      { state: [5, 2] },
      { state: [2, 5], swapping: [0, 1] },
    ];

    const extended = [
      ...frames,
      { state: [99, 100, 101] },
    ];

    expect(simulate(extended, { stepIndex: 1 }))
      .toEqual(simulate(frames, { stepIndex: 1 }));
  });
});

describe('Batch 16.3.3 - Final hardware correctness', () => {
  it('replaces a different function at the same stack depth', () => {
    const result = simulate([
      {
        callStack: [
          { fn: 'outer' },
          { fn: 'leftBranch', args: { n: 2 } },
        ],
      },
      {
        callStack: [
          { fn: 'outer' },
          { fn: 'rightBranch', args: { n: 3 } },
        ],
      },
    ], {
      algorithmId: 'merge-sort',
    });

    expect(result.callStack.currentDepth).toBe(2);

    expect(result.callStack.frames.map(f => f.functionName))
      .toEqual(['outer', 'rightBranch']);

    expect(result.callStack.frames[1].args)
      .toEqual({ n: 3 });

    expect(result.callStack.recentReturned[0].functionName)
      .toBe('leftBranch');

    expect(result.callStack.totalCalls).toBe(3);
  });

  it('updates retained stack frame arguments and locals', () => {
    const result = simulate([
      {
        callStack: [{
          fn: 'search',
          args: { low: 0 },
          locals: { mid: 2 },
        }],
      },
      {
        callStack: [{
          fn: 'search',
          args: { low: 3 },
          locals: { mid: 4 },
        }],
      },
    ], {
      algorithmId: 'binary-search-recursive',
    });

    expect(result.callStack.totalCalls).toBe(1);

    expect(result.callStack.frames[0].args)
      .toEqual({ low: 3 });

    expect(result.callStack.frames[0].locals)
      .toEqual({ mid: 4 });
  });

  it('marks named pointers as dangling after node release', () => {
    const allocator = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(allocator);

    tracker.ensureNode({ id: 0, value: 10 });
    tracker.assignPointer('head', 0);
    tracker.assignPointer('curr', 0);

    tracker.releaseNode(0, 1);

    const pointers = tracker.getSnapshot().namedPointers;

    expect(pointers).toHaveLength(2);

    for (const pointer of pointers) {
      expect(pointer.targetNodeId).toBe(0);
      expect(pointer.targetAddress).toBeNull();
      expect(pointer.hexAddress).toBe('DANGLING');
    }
  });

  it('allows explicit reassignment of dangling pointers', () => {
    const allocator = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(allocator);

    tracker.ensureNode({ id: 0, value: 10 });
    tracker.assignPointer('head', 0);
    tracker.releaseNode(0);

    const node = tracker.ensureNode({
      id: 1,
      value: 20,
    });

    const pointer = tracker.assignPointer('head', 1);

    expect(pointer.targetNodeId).toBe(1);
    expect(pointer.targetAddress).toBe(node.address);

    expect(tracker.assignPointer('head', null))
      .toMatchObject({
        targetNodeId: null,
        targetAddress: DEFAULT_ADDRESS_SPACE.NULL_ADDRESS,
      });
  });

  it('does not introduce extra synthetic recursive profiler depth', () => {
    const result = simulate([
      {
        callStack: [
          { fn: 'outer' },
          { fn: 'inner' },
        ],
      },
    ], {
      algorithmId: 'merge-sort',
    });

    expect(result.callStack.maxDepth).toBe(2);
    expect(result.profiler.maxDepth).toBe(2);
  });

  it('accounts for implicit primary array writes', () => {
    const result = simulate([
      { state: [1, 2] },
      { state: [1, 9] },
    ]);

    expect(result.telemetry.writes).toBe(1);

    // Two frame costs and one implicit memory write.
    expect(result.profiler.totalCost).toBe(3);
  });

  it('accounts for implicit auxiliary array writes', () => {
    const result = simulate([
      {
        state: [1, 2],
        auxiliary: [3, 4],
      },
      {
        state: [1, 2],
        auxiliary: [4, 3],
      },
    ]);

    expect(result.telemetry.writes).toBe(2);
    expect(result.profiler.totalCost).toBe(4);
  });

  it('reports when inferred recursion depth is truncated', () => {
    const result = simulate([
      { recursion: { depth: 1000 } },
    ], {
      algorithmId: 'merge-sort',
    });

    expect(result.callStack.currentDepth).toBe(128);

    expect(result.memory.diagnostics).toContainEqual(
      expect.objectContaining({
        kind: 'STACK_DEPTH_TRUNCATED',
        stepIndex: 0,
      })
    );
  });

  it('reports truncation of oversized explicit call stacks', () => {
    const callStack = Array.from(
      { length: 150 },
      (_, index) => ({ fn: `recursive-${index}` })
    );

    const result = simulate([
      { callStack },
    ], {
      algorithmId: 'merge-sort',
    });

    expect(result.callStack.currentDepth).toBe(128);

    expect(result.memory.diagnostics).toContainEqual(
      expect.objectContaining({
        kind: 'STACK_DEPTH_TRUNCATED',
      })
    );
  });

  it('reports invalid recursion depth without throwing', () => {
    const result = simulate([
      { recursion: { depth: Infinity } },
    ], {
      algorithmId: 'merge-sort',
    });

    expect(result.callStack.currentDepth).toBe(0);

    expect(result.memory.diagnostics).toContainEqual(
      expect.objectContaining({
        kind: 'INVALID_STACK_DEPTH',
      })
    );
  });
});
