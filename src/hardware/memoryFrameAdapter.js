/**
 * @file memoryFrameAdapter.js
 * Synchronizes existing AlgoLens execution frames with the P03 hardware simulation
 * subsystems (allocator, pointers, call stack, cache, profiler).
 *
 * Guarantees deterministic forward and backward playback:
 * state at stepIndex S depends strictly on frames[0..S], algorithmId, and settings.
 */

import { SimulatedMemoryAllocator } from './memoryAllocator.js';
import { PointerTracker } from './pointerTracker.js';
import { CallStackTracker } from './callStackTracker.js';
import { CacheSimulator } from './cacheSimulator.js';
import { ExecutionProfiler } from './executionProfiler.js';
import {
  DEFAULT_ADDRESS_SPACE,
  MEMORY_REGIONS,
  SUPPORTED_DATA_TYPES,
} from './memoryEvents.js';
import { getInstrumentationCapability } from './instrumentationRegistry.js';

function readIndicesFromFrame(frame) {
  const reads = new Set();
  const writes = new Set();
  const op = frame?.operationType;
  const isPassiveFrame = op === 'init' || op === 'complete' || op === 'finalize';

  if (Array.isArray(frame.comparing)) frame.comparing.forEach((i) => Number.isInteger(i) && reads.add(i));
  if (Array.isArray(frame.comparisonIds)) frame.comparisonIds.forEach((i) => Number.isInteger(i) && reads.add(i));
  if (Array.isArray(frame.activeIndices)) frame.activeIndices.forEach((i) => Number.isInteger(i) && reads.add(i));
  if (!isPassiveFrame && Array.isArray(frame.activeIds)) {
    frame.activeIds.forEach((i) => Number.isInteger(i) && reads.add(i));
  }
  if (Number.isInteger(frame.mid)) reads.add(frame.mid);
  if (Number.isInteger(frame.low)) reads.add(frame.low);
  if (Number.isInteger(frame.high)) reads.add(frame.high);
  if (Number.isInteger(frame.currentIndex)) reads.add(frame.currentIndex);
  if (Number.isInteger(frame.probeIndex)) reads.add(frame.probeIndex);
  if (Array.isArray(frame.probing)) frame.probing.forEach((i) => Number.isInteger(i) && reads.add(i));

  if (Array.isArray(frame.swapping)) {
    frame.swapping.forEach((i) => {
      if (Number.isInteger(i)) {
        reads.add(i);
        writes.add(i);
      }
    });
  }
  if (Array.isArray(frame.modifiedIds)) {
    frame.modifiedIds.forEach((i) => {
      if (Number.isInteger(i)) {
        if (op === 'swap') reads.add(i);
        writes.add(i);
      }
    });
  }
  if (Array.isArray(frame.written)) frame.written.forEach((i) => Number.isInteger(i) && writes.add(i));
  if (Number.isInteger(frame.writeIndex)) writes.add(frame.writeIndex);

  return {
    reads: Array.from(reads),
    writes: Array.from(writes),
  };
}

function getArrayPayload(frame) {
  if (Array.isArray(frame?.state)) return frame.state;
  if (Array.isArray(frame?.array)) return frame.array;
  if (Array.isArray(frame?.table)) return frame.table.map((bucket) => (Array.isArray(bucket) ? bucket.length : bucket ?? 0));
  if (Array.isArray(frame?.dp)) return frame.dp.flat().slice(0, 64);
  if (Array.isArray(frame?.board)) return frame.board.flat().slice(0, 64);
  return null;
}

function getAuxiliaryArrayPayload(frame) {
  if (Array.isArray(frame?.auxiliary) && frame.auxiliary.length > 0) {
    return frame.auxiliary;
  }
  const metaAux = frame?.metadata?.auxiliary || frame?.metadata?.recursion?.auxiliary;
  if (metaAux && (Array.isArray(metaAux.left) || Array.isArray(metaAux.right))) {
    const left = Array.isArray(metaAux.left) ? metaAux.left : [];
    const right = Array.isArray(metaAux.right) ? metaAux.right : [];
    const combined = [...left, ...right];
    if (combined.length > 0) return combined;
  }
  return null;
}

/**
 * Deterministically simulate hardware state at stepIndex by replaying frames[0..stepIndex].
 */
export function simulateHardwareStateAtStep({
  algorithmId,
  frames = [],
  stepIndex = 0,
  cacheConfig = { capacityBytes: 256, lineSizeBytes: 16, associativity: 1, replacementPolicy: 'LRU' },
  dataTypeId = 'int32',
}) {
  const capability = getInstrumentationCapability(algorithmId);
  const hasFrames = Array.isArray(frames) && frames.length > 0;
  if (!capability.supported || !hasFrames) {
    return {
      supported: capability.supported,
      uninitialized: capability.supported && !hasFrames,
      capability,
      stepIndex: 0,
      memory: null,
      pointers: null,
      callStack: null,
      cache: null,
      profiler: null,
      telemetry: {
        reads: null,
        writes: null,
        allocatedBytes: null,
        peakAllocatedBytes: null,
        allocationCount: null,
        deallocationCount: null,
        currentStackDepth: null,
        maxStackDepth: null,
        cacheHits: null,
        cacheMisses: null,
        cacheHitRate: null,
      },
      events: [],
    };
  }

  const normalizedStep = Number.isFinite(stepIndex)
    ? Math.trunc(stepIndex)
    : 0;

  const clampedStep = Math.max(
    0,
    Math.min(normalizedStep, frames.length - 1)
  );

  const dataType = Object.hasOwn(SUPPORTED_DATA_TYPES, dataTypeId)
    ? SUPPORTED_DATA_TYPES[dataTypeId]
    : SUPPORTED_DATA_TYPES.int32;

  const maxStackDepth = Math.floor(
    (DEFAULT_ADDRESS_SPACE.STACK_LIMIT -
      DEFAULT_ADDRESS_SPACE.STACK_BASE) / 32
  );

  const allocator = new SimulatedMemoryAllocator();
  const pointerTracker = capability.pointers ? new PointerTracker(allocator) : null;
  const callStackTracker = capability.callStack ? new CallStackTracker(allocator) : null;
  const cache = capability.cache ? new CacheSimulator(cacheConfig) : null;
  const profiler = capability.profiling ? new ExecutionProfiler() : null;

  const entryFnName = capability.name.replace(/[^a-zA-Z0-9]+/g, '_');
  if (profiler && !callStackTracker) {
    profiler.enter(entryFnName);
  }
  if (callStackTracker && !capability.layoutModel.includes('recursive')) {
    callStackTracker.enterFrame({
      functionName: entryFnName,
      args: { n: getArrayPayload(frames[0])?.length ?? 0 },
      stepIndex: 0,
    });
    profiler?.enter(entryFnName);
  }

  let primaryBlock = null;
  let auxBlock = null;
  let prevDepth = 0;

  for (let s = 0; s <= clampedStep; s += 1) {
    const candidate = frames[s];
    const frame =
      candidate && typeof candidate === 'object' &&
      !Array.isArray(candidate)
        ? candidate
        : {};
    allocator.clearStepHighlights();
    pointerTracker?.clearStepHighlights();
    callStackTracker?.clearStepHighlights();

    // 1. Contiguous array / table state
    const arr = getArrayPayload(frame);
    if (arr && arr.length === 0 && primaryBlock) {
      allocator.releaseBlock(primaryBlock.id, s);
      primaryBlock = null;
    }

    if (arr && arr.length > 0) {
      if (
        !primaryBlock ||
        primaryBlock.elementCount !== arr.length
      ) {
        if (primaryBlock && !primaryBlock.released) {
          allocator.releaseBlock(primaryBlock.id, s);
        }

        primaryBlock = allocator.allocateBlock({
          id: allocator.blocks.has('primary-array')
            ? `primary-array-${s}`
            : 'primary-array',
          label: 'arr',
          region: MEMORY_REGIONS.HEAP,
          elementSize: dataType.sizeBytes,
          elementCount: arr.length,
          alignment: dataType.alignment,
          owner: algorithmId,
          values: arr,
          stepIndex: s,
        });
      }

      const { reads, writes } = readIndicesFromFrame(frame);
      for (const idx of reads) {
        if (idx >= 0 && idx < primaryBlock.elementCount) {
          const r = allocator.readMemory(primaryBlock.id, idx, s);
          if (r.ok && cache) cache.access(r.address, 'read', s);
          profiler?.recordCost(1);
        }
      }
      for (const idx of writes) {
        if (idx >= 0 && idx < primaryBlock.elementCount) {
          const w = allocator.writeMemory(primaryBlock.id, idx, arr[idx], s);
          if (w.ok && cache) cache.access(w.address, 'write', s);
          profiler?.recordCost(1);
        }
      }

      // Synchronize shifted values when frame modified array outside explicit indices
      for (let idx = 0; idx < Math.min(arr.length, primaryBlock.cells.length); idx += 1) {
        if (primaryBlock.cells[idx].value !== arr[idx]) {
          const w = allocator.writeMemory(primaryBlock.id, idx, arr[idx], s);
          if (w.ok && cache) cache.access(w.address, 'write', s);
          if (w.ok) profiler?.recordCost(1);
        }
      }

      // Auxiliary array (e.g. Merge Sort)
      const auxPayload = getAuxiliaryArrayPayload(frame);
      if (auxPayload && auxPayload.length > 0) {
        if (
          !auxBlock ||
          auxBlock.released ||
          auxBlock.elementCount !== auxPayload.length
        ) {
          if (auxBlock && !auxBlock.released) {
            allocator.releaseBlock(auxBlock.id, s);
          }
          auxBlock = allocator.allocateBlock({
            id: `aux-array-${s}`,
            label: 'aux',
            region: MEMORY_REGIONS.HEAP,
            elementSize: dataType.sizeBytes,
            elementCount: auxPayload.length,
            alignment: dataType.alignment,
            owner: algorithmId,
            values: auxPayload,
            stepIndex: s,
          });
        } else {
          for (let i = 0; i < auxPayload.length; i += 1) {
            if (auxBlock.cells[i].value !== auxPayload[i]) {
              const w = allocator.writeMemory(auxBlock.id, i, auxPayload[i], s);
              if (w.ok && cache) cache.access(w.address, 'write', s);
              if (w.ok) profiler?.recordCost(1);
            }
          }
        }
      }
    }

    if (
      auxBlock &&
      !auxBlock.released &&
      frame.operationType === 'complete'
    ) {
      allocator.releaseBlock(auxBlock.id, s);
      auxBlock = null;
    }

    // 2. Pointer & Linked / Tree nodes
    if (pointerTracker) {
      const hasNodeSnapshot =
        Array.isArray(frame.nodes) ||
        Array.isArray(frame.tree?.nodes);

      const nodeList = Array.isArray(frame.nodes)
        ? frame.nodes
        : Array.isArray(frame.tree?.nodes)
          ? frame.tree.nodes
          : [];
      const activeIds = new Set();
      for (const n of nodeList) {
        if (!n || n.id === undefined) continue;
        activeIds.add(n.id);
        const ensured = pointerTracker.ensureNode({
          id: n.id,
          label: n.label || 'Node',
          value: n.value ?? n.val ?? n.key ?? n.id,
          fields: {
            ...(n.next !== undefined ? { next: n.next } : {}),
            ...(n.prev !== undefined ? { prev: n.prev } : {}),
            ...(n.left !== undefined ? { left: n.left } : {}),
            ...(n.right !== undefined ? { right: n.right } : {}),
          },
          stepIndex: s,
        });
        if (cache && (frame.activeNodeId === n.id || frame.activeNode === n.id)) {
          cache.access(ensured.address, 'read', s);
          profiler?.recordCost(1);
        }
      }
      if (hasNodeSnapshot) {
        for (const tracked of pointerTracker.nodes.values()) {
          if (!tracked.released && !activeIds.has(tracked.id)) {
            pointerTracker.releaseNode(tracked.id, s);
          }
        }
      }
      if (frame.pointers && typeof frame.pointers === 'object') {
        for (const [pName, pTarget] of Object.entries(frame.pointers)) {
          pointerTracker.assignPointer(pName, pTarget ?? null, s);
        }
      } else {
        if (frame.head !== undefined) pointerTracker.assignPointer('head', frame.head, s);
        if (frame.tail !== undefined) pointerTracker.assignPointer('tail', frame.tail, s);
        if (frame.activeNodeId !== undefined) pointerTracker.assignPointer('curr', frame.activeNodeId, s);
      }
    }

    // 3. Call stack & recursion synchronization
    if (callStackTracker) {
      const frameCallStack = Array.isArray(frame.callStack)
        ? frame.callStack
        : Array.isArray(frame.recursion?.callStack)
          ? frame.recursion.callStack
          : Array.isArray(frame.metadata?.recursion?.callStack)
            ? frame.metadata.recursion.callStack
            : null;
      if (frameCallStack !== null) {
        if (frameCallStack.length > maxStackDepth) {
          allocator._recordDiagnostic(
            'STACK_DEPTH_TRUNCATED',
            `Requested ${frameCallStack.length} frames; simulated capacity is ${maxStackDepth}.`,
            s
          );
        }

        const targetFrames = frameCallStack.slice(0, maxStackDepth);

        let sharedPrefix = 0;

        while (
          sharedPrefix < callStackTracker.frames.length &&
          sharedPrefix < targetFrames.length
        ) {
          const target = targetFrames[sharedPrefix] || {};
          const current = callStackTracker.frames[sharedPrefix];

          const targetName =
            target.fn || target.functionName || entryFnName;

          if (current.functionName !== targetName) break;

          if (target.args) {
            current.args = { ...target.args };
          }

          if (target.locals) {
            current.locals = { ...target.locals };
          }

          sharedPrefix += 1;
        }

        while (callStackTracker.frames.length > sharedPrefix) {
          callStackTracker.exitFrame({ returnValue: frame.returnValue, stepIndex: s });
          profiler?.exit();
        }
        for (let i = callStackTracker.frames.length; i < targetFrames.length; i += 1) {
          const tf = targetFrames[i] || {};
          const fnName = tf.fn || tf.functionName || entryFnName;
          const args = tf.args || (tf.label ? { state: tf.label } : {});
          callStackTracker.enterFrame({
            functionName: fnName,
            args,
            locals: tf.locals || {},
            stepIndex: s,
          });
          profiler?.enter(fnName);
        }
        profiler?.recordCost(1);
        prevDepth = targetFrames.length;
      } else if (frame.recursion || capability.callStack) {
        const rawDepth = frame.recursion?.depth ??
          frame.depth ??
          (
            frame.operationType === 'complete'
              ? 0
              : frame.operationType === 'call'
                ? prevDepth + 1
                : prevDepth || 1
          );

        const numericDepth = Number(rawDepth);

        if (!Number.isFinite(numericDepth) || numericDepth < 0) {
          allocator._recordDiagnostic(
            'INVALID_STACK_DEPTH',
            'Invalid recursion depth metadata; using a safe empty stack.',
            s
          );
        } else if (numericDepth > maxStackDepth) {
          allocator._recordDiagnostic(
            'STACK_DEPTH_TRUNCATED',
            `Requested ${numericDepth} frames; simulated capacity is ${maxStackDepth}.`,
            s
          );
        }

        const targetDepth = Number.isFinite(numericDepth)
          ? Math.max(
              0,
              Math.min(Math.trunc(numericDepth), maxStackDepth)
            )
          : 0;
        while (callStackTracker.frames.length > targetDepth) {
          callStackTracker.exitFrame({ returnValue: frame.returnValue, stepIndex: s });
          profiler?.exit();
        }
        while (callStackTracker.frames.length < targetDepth) {
          const args = {};
          if (frame.low !== undefined) args.low = frame.low;
          if (frame.high !== undefined) args.high = frame.high;
          if (frame.mid !== undefined) args.mid = frame.mid;
          if (frame.recursion?.label) args.scope = frame.recursion.label;
          callStackTracker.enterFrame({
            functionName: entryFnName,
            args,
            stepIndex: s,
          });
          profiler?.enter(entryFnName);
        }
        if (frame.mid !== undefined) {
          callStackTracker.updateLocal('mid', frame.mid, s);
        }
        if (frame.pivot !== undefined) {
          callStackTracker.updateLocal('pivot', frame.pivot, s);
        }
        profiler?.recordCost(1);
        prevDepth = targetDepth;
      }
    } else if (profiler) {
      profiler.recordCost(1);
    }
  }

  profiler?.finalizeOpenFrames();

  const memSnap = allocator.getSnapshot();
  const pointerSnap = pointerTracker ? pointerTracker.getSnapshot() : null;
  const stackSnap = callStackTracker ? callStackTracker.getSnapshot() : null;
  const cacheSnap = cache ? cache.getSnapshot() : null;
  const profSnap = profiler ? profiler.getSnapshot() : null;

  return {
    supported: true,
    capability,
    stepIndex: clampedStep,
    dataType,
    memory: memSnap,
    pointers: pointerSnap,
    callStack: stackSnap,
    cache: cacheSnap,
    profiler: profSnap,
    telemetry: {
      reads: capability.memory ? memSnap.stats.reads : null,
      writes: capability.memory ? memSnap.stats.writes : null,
      allocatedBytes: capability.memory ? memSnap.stats.allocatedBytes : null,
      peakAllocatedBytes: capability.memory ? memSnap.stats.peakAllocatedBytes : null,
      allocationCount: capability.memory ? memSnap.stats.allocationCount : null,
      deallocationCount: capability.memory ? memSnap.stats.deallocationCount : null,
      currentStackDepth: capability.callStack ? stackSnap.currentDepth : null,
      maxStackDepth: capability.callStack ? stackSnap.maxDepth : null,
      cacheHits: capability.cache ? cacheSnap.metrics.hits : null,
      cacheMisses: capability.cache ? cacheSnap.metrics.misses : null,
      cacheHitRate: capability.cache ? cacheSnap.metrics.hitRate : null,
    },
    events: allocator.events.slice(-40).reverse(),
  };
}
