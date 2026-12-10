import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  alignUp,
  computeElementAddress,
  SimulatedMemoryAllocator,
} from '../hardware/memoryAllocator.js';
import { MEMORY_REGIONS } from '../hardware/memoryEvents.js';
import { PointerTracker } from '../hardware/pointerTracker.js';
import { CallStackTracker } from '../hardware/callStackTracker.js';
import { CacheSimulator, validateCacheConfig } from '../hardware/cacheSimulator.js';
import { ExecutionProfiler } from '../hardware/executionProfiler.js';
import { getInstrumentationCapability } from '../hardware/instrumentationRegistry.js';
import { simulateHardwareStateAtStep } from '../hardware/memoryFrameAdapter.js';
import { MemoryExecutionView } from '../components/hardware/MemoryExecutionView.jsx';
import MemoryLayoutLabPage from '../pages/MemoryLayoutLabPage.jsx';
import StackHeapLabPage from '../pages/StackHeapLabPage.jsx';
import CpuCacheLabPage from '../pages/CpuCacheLabPage.jsx';
import { resolveLoadingVariant } from '../components/loading/loadingRegistry.js';

describe('P03 Memory Model & Simulated Allocator', () => {
  it('computes contiguous addresses, alignment, and non-overlapping blocks deterministically', () => {
    expect(alignUp(5, 4)).toBe(8);
    expect(alignUp(8, 8)).toBe(8);
    expect(computeElementAddress(0x2000, 3, 4)).toBe(0x200c);
    expect(computeElementAddress(0x2000, 2, 8)).toBe(0x2010);

    const alloc = new SimulatedMemoryAllocator();
    const b1 = alloc.allocateBlock({
      id: 'a1',
      label: 'arr1',
      region: MEMORY_REGIONS.HEAP,
      elementSize: 4,
      elementCount: 3, // 12 bytes
      alignment: 4,
      values: [10, 20, 30],
    });
    const b2 = alloc.allocateBlock({
      id: 'a2',
      label: 'arr2',
      region: MEMORY_REGIONS.HEAP,
      elementSize: 8,
      elementCount: 2, // 16 bytes
      alignment: 8,
      values: [100, 200],
    });

    expect(b1.address).toBe(0x2000);
    expect(b1.endAddress).toBe(0x200c);
    // 0x200c aligned up to 8-byte boundary -> 0x2010
    expect(b2.address).toBe(0x2010);
    expect(b2.address).toBeGreaterThanOrEqual(b1.endAddress);
  });

  it('performs valid reads/writes, release reuse, and controlled bounds/use-after-free diagnostics', () => {
    const alloc = new SimulatedMemoryAllocator();
    const b1 = alloc.allocateBlock({
      id: 'buf',
      label: 'buf',
      region: MEMORY_REGIONS.HEAP,
      elementSize: 4,
      elementCount: 4, // 16 bytes at 0x2000
      alignment: 4,
      values: [1, 2, 3, 4],
      stepIndex: 0,
    });

    expect(alloc.readMemory('buf', 2, 1)).toMatchObject({ ok: true, value: 3, address: 0x2008 });
    expect(alloc.writeMemory('buf', 2, 99, 2)).toMatchObject({ ok: true, value: 99 });
    expect(alloc.readMemory('buf', 2, 3).value).toBe(99);

    // Out of bounds
    const oob = alloc.readMemory('buf', 10, 4);
    expect(oob.ok).toBe(false);
    expect(oob.errorKind).toBe('OUT_OF_BOUNDS');

    // Release & use-after-free
    expect(alloc.releaseBlock('buf', 5).ok).toBe(true);
    expect(alloc.releaseBlock('buf', 6).ok).toBe(false); // double-free
    const uaf = alloc.readMemory('buf', 0, 7);
    expect(uaf.ok).toBe(false);
    expect(uaf.errorKind).toBe('USE_AFTER_FREE');

    // Reuse freed 0x2000 region on next compatible allocation
    const reused = alloc.allocateBlock({
      id: 'buf2',
      label: 'buf2',
      region: MEMORY_REGIONS.HEAP,
      elementSize: 4,
      elementCount: 4,
      alignment: 4,
      values: [5, 6, 7, 8],
      stepIndex: 8,
    });
    expect(reused.address).toBe(b1.address);
  });
});

describe('P03 Pointer Tracker & Call Stack Tracker', () => {
  it('maintains stable simulated node addresses, NULL references, and updates', () => {
    const alloc = new SimulatedMemoryAllocator();
    const tracker = new PointerTracker(alloc);

    const n1 = tracker.ensureNode({ id: 'n1', value: 10, fields: { next: null }, stepIndex: 0 });
    const n2 = tracker.ensureNode({ id: 'n2', value: 20, fields: { next: null }, stepIndex: 1 });
    tracker.assignPointer('head', 'n1', 1);

    const n1Updated = tracker.ensureNode({ id: 'n1', value: 10, fields: { next: 'n2' }, stepIndex: 2 });
    expect(n1Updated.address).toBe(n1.address);

    const snap = tracker.getSnapshot();
    const s1 = snap.nodes.find((n) => n.id === 'n1');
    const s2 = snap.nodes.find((n) => n.id === 'n2');
    expect(s1.fields.next.address).toBe(n2.address);
    expect(s2.fields.next.hexAddress).toBe('NULL (0x0000)');

    tracker.releaseNode('n2', 3);
    const snapAfterFree = tracker.getSnapshot();
    expect(snapAfterFree.nodes.find((n) => n.id === 'n2').released).toBe(true);
  });

  it('tracks nested call stack frames, depth, locals, and return values', () => {
    const alloc = new SimulatedMemoryAllocator();
    const stack = new CallStackTracker(alloc);

    stack.enterFrame({ functionName: 'binarySearch', args: { low: 0, high: 7 }, stepIndex: 0 });
    stack.updateLocal('mid', 3, 1);
    stack.enterFrame({ functionName: 'binarySearch', args: { low: 4, high: 7 }, stepIndex: 2 });

    let snap = stack.getSnapshot();
    expect(snap.currentDepth).toBe(2);
    expect(snap.maxDepth).toBe(2);
    expect(snap.frames[1].parentFunctionName).toBe('binarySearch');

    stack.exitFrame({ returnValue: 5, stepIndex: 3 });
    snap = stack.getSnapshot();
    expect(snap.currentDepth).toBe(1);
    expect(snap.maxDepth).toBe(2);
    expect(snap.lastEvent).toMatchObject({ kind: 'pop' });
    expect(snap.recentReturned[0].returnValue).toBe(5);
  });
});

describe('P03 Cache Simulator & Execution Profiler', () => {
  it('simulates direct-mapped conflict misses vs 2-way LRU hits accurately', () => {
    // 64B cache, 16B lines -> 4 lines.
    // Direct-mapped (4 sets): 0x2000 (set 0) and 0x2040 (set 0) conflict!
    const dm = new CacheSimulator({
      capacityBytes: 64,
      lineSizeBytes: 16,
      associativity: 1,
      replacementPolicy: 'LRU',
    });
    expect(dm.access(0x2000).hit).toBe(false); // miss
    expect(dm.access(0x2040).hit).toBe(false); // conflict miss + eviction
    expect(dm.access(0x2000).hit).toBe(false); // conflict miss again
    expect(dm.getMetrics()).toMatchObject({ accesses: 3, hits: 0, misses: 3, evictions: 2 });

    // 2-way set-associative (2 sets, 2 ways): 0x2000 and 0x2040 both fit in set 0!
    const sa = new CacheSimulator({
      capacityBytes: 64,
      lineSizeBytes: 16,
      associativity: 2,
      replacementPolicy: 'LRU',
    });
    expect(sa.access(0x2000).hit).toBe(false);
    expect(sa.access(0x2040).hit).toBe(false);
    expect(sa.access(0x2000).hit).toBe(true);
    expect(sa.getMetrics()).toMatchObject({ accesses: 3, hits: 1, misses: 2, evictions: 0 });
  });

  it('rejects invalid cache geometry configurations', () => {
    expect(validateCacheConfig({ capacityBytes: 100, lineSizeBytes: 16, associativity: 1 }).valid).toBe(false);
    expect(validateCacheConfig({ capacityBytes: 64, lineSizeBytes: 32, associativity: 4 }).valid).toBe(false);
  });

  it('aggregates inclusive and exclusive operation costs for nested calls', () => {
    const prof = new ExecutionProfiler();
    prof.enter('mergeSort', '0..3');
    prof.recordCost(2);
    prof.enter('mergeSort', '0..1');
    prof.recordCost(3);
    prof.exit();
    prof.exit();
    prof.finalizeOpenFrames();

    const snap = prof.getSnapshot();
    expect(snap.totalCost).toBe(5);
    expect(snap.maxDepth).toBe(2);
    const outer = snap.blocks.find((b) => b.name === 'mergeSort(0..3)');
    const inner = snap.blocks.find((b) => b.name === 'mergeSort(0..1)');
    expect(outer.inclusiveCost).toBe(5);
    expect(outer.exclusiveCost).toBe(2);
    expect(outer.widthPct).toBe(100);
    expect(inner.inclusiveCost).toBe(3);
    expect(inner.widthPct).toBe(60);
  });
});

describe('P03 Playback Synchronization, Capability Manifest & UI', () => {
  it('produces identical hardware state during forward and backward playback', () => {
    const frames = [
      { array: [5, 3, 1], comparing: [0, 1], operationType: 'compare' },
      { array: [3, 5, 1], swapping: [0, 1], operationType: 'swap' },
      { array: [3, 1, 5], comparing: [1, 2], operationType: 'compare' },
      { array: [1, 3, 5], swapping: [1, 2], operationType: 'swap' },
    ];

    const forwardStep1 = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames,
      stepIndex: 1,
    });
    // Simulate scrubbing forward to 3 then back to 1
    simulateHardwareStateAtStep({ algorithmId: 'bubble-sort', frames, stepIndex: 3 });
    const backwardStep1 = simulateHardwareStateAtStep({
      algorithmId: 'bubble-sort',
      frames,
      stepIndex: 1,
    });

    expect(backwardStep1.telemetry).toEqual(forwardStep1.telemetry);
    expect(backwardStep1.memory.blocks[0].cells.map((c) => c.value)).toEqual([3, 5, 1]);
  });

  it('reports explicit unsupported state without fabricating zero telemetry', () => {
    const cap = getInstrumentationCapability('non-existent-algo');
    expect(cap.supported).toBe(false);

    render(
      <MemoryRouter>
        <MemoryExecutionView algorithmId="non-existent-algo" frames={[]} stepIndex={0} />
      </MemoryRouter>
    );
    expect(screen.getByText(/Memory & Hardware Instrumentation Unavailable/i)).toBeInTheDocument();
  });

  it('renders MemoryExecutionView subviews and all three Hardware Labs', () => {
    const frames = [
      { array: [8, 4, 2], comparing: [0, 1], operationType: 'compare' },
      { array: [4, 8, 2], swapping: [0, 1], operationType: 'swap' },
    ];
    const memView = render(
      <MemoryRouter>
        <MemoryExecutionView algorithmId="bubble-sort" frames={frames} stepIndex={1} wallClockMs={1.2} />
      </MemoryRouter>
    );
    expect(screen.getByText(/Simulated Hardware Telemetry/i)).toBeInTheDocument();
    expect(screen.getAllByText(/0x2000/).length).toBeGreaterThan(0);
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /CPU Cache/i }));
    expect(screen.getByText(/Educational CPU Cache Configuration/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Profiler/i }));
    expect(screen.getByText(/Operation-Count Flame Graph/i)).toBeInTheDocument();
    memView.unmount();

    const lab1 = render(
      <MemoryRouter>
        <MemoryLayoutLabPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Memory Layout Laboratory/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Test Out-of-Bounds/i }));
    expect(screen.getByText(/Controlled Memory Diagnostics/i)).toBeInTheDocument();
    lab1.unmount();

    const lab2 = render(
      <MemoryRouter>
        <StackHeapLabPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Stack & Heap Laboratory/i)).toBeInTheDocument();
    lab2.unmount();

    render(
      <MemoryRouter>
        <CpuCacheLabPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/CPU Cache & Locality Laboratory/i)).toBeInTheDocument();
    expect(screen.getByText(/Sequential vs\. Strided Locality Comparison/i)).toBeInTheDocument();

    expect(resolveLoadingVariant('/labs/memory-layout')).toBe('hardware-lab');
    expect(resolveLoadingVariant('/labs/stack-heap')).toBe('hardware-lab');
    expect(resolveLoadingVariant('/labs/cpu-cache')).toBe('hardware-lab');
  });
});
