/**
 * @file hashEngine.js
 * Shared Hash Table Engine supporting Separate Chaining, Linear Probing,
 * Quadratic Probing, and Double Hashing with deterministic negative-key normalization,
 * tombstone handling, bounded probing, and collision/probe telemetry.
 */

import {
  TREE_LIMITS,
  TreeOperationType,
  createEmptyTreeStats,
  createTreeOperationResult,
  isValidInt32,
} from '../trees/contracts.js';
import { formatSimAddress } from '../trees/nodeModel.js';

export const SlotStatus = Object.freeze({
  EMPTY: 'EMPTY',
  OCCUPIED: 'OCCUPIED',
  DELETED: 'DELETED',
});

export function normalizeMod(key, mod) {
  return ((key % mod) + mod) % mod;
}

export function largestPrimeLessThan(n) {
  for (let cand = n - 1; cand >= 2; cand -= 1) {
    let isPrime = true;
    for (let d = 2; d * d <= cand; d += 1) {
      if (cand % d === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) return cand;
  }
  return 1;
}

export function computeHashFormula(strategy, key, capacity, step = 0) {
  const h1 = normalizeMod(key, capacity);
  if (strategy === 'hash-separate-chaining') {
    return { h1, h2: null, bucket: h1, formula: `h(${key}) = ${key} mod ${capacity} = ${h1}` };
  }
  if (strategy === 'hash-linear-probing') {
    const bucket = (h1 + step) % capacity;
    return {
      h1,
      h2: 1,
      bucket,
      formula: `(${h1} + ${step}) mod ${capacity} = ${bucket}`,
    };
  }
  if (strategy === 'hash-quadratic-probing') {
    const bucket = (h1 + step * step) % capacity;
    return {
      h1,
      h2: null,
      bucket,
      formula: `(${h1} + ${step}²) mod ${capacity} = ${bucket}`,
    };
  }
  // Double hashing
  const primeR = largestPrimeLessThan(capacity);
  const h2 = primeR - normalizeMod(key, primeR);
  const bucket = (h1 + step * h2) % capacity;
  return {
    h1,
    h2,
    bucket,
    formula: `(${h1} + ${step} · (${primeR} - (${key} mod ${primeR}))) mod ${capacity} = ${bucket}`,
  };
}

export function cloneHashState(state) {
  return {
    ...state,
    buckets: state.buckets.map((chain) => chain.map((n) => ({ ...n }))),
    slots: state.slots.map((s) => ({ ...s })),
    logicalKeys: [...state.logicalKeys],
  };
}

export function buildInitialHashState(
  strategy = 'hash-separate-chaining',
  capacity = TREE_LIMITS.DEFAULT_HASH_CAPACITY,
  initialKeys = []
) {
  const cap = Math.max(3, Math.min(TREE_LIMITS.MAX_HASH_CAPACITY, Number(capacity) || 11));
  let state = {
    kind: 'hashing',
    strategy,
    capacity: cap,
    size: 0,
    nextNumericId: 1,
    buckets: Array.from({ length: cap }, () => []),
    slots: Array.from({ length: cap }, (_, i) => ({
      index: i,
      status: SlotStatus.EMPTY,
      key: null,
      address: null,
    })),
    logicalKeys: [],
  };

  for (const k of initialKeys) {
    const res = runHashInsert(state, k);
    if (res.result.ok) state = res.nextState;
  }
  return state;
}

function buildHashFrame({
  stepIndex,
  state,
  operation,
  description,
  codeLine = 1,
  stats,
  activeBucket = null,
  probeSequence = [],
  collisionBuckets = [],
  matchedBucket = null,
  formula = '',
  key = null,
}) {
  const loadFactor = Number((state.size / state.capacity).toFixed(3));
  return {
    stepIndex,
    algorithmId: state.strategy,
    operation,
    description,
    codeLine,
    stats: { ...stats },
    snapshot: {
      kind: 'hashing',
      strategy: state.strategy,
      capacity: state.capacity,
      size: state.size,
      loadFactor,
      buckets: state.buckets.map((c) => c.map((n) => ({ ...n }))),
      slots: state.slots.map((s) => ({ ...s })),
      logicalKeys: [...state.logicalKeys],
      activeBucket,
      probeSequence: [...probeSequence],
      collisionBuckets: [...collisionBuckets],
      matchedBucket,
      formula,
      key,
    },
  };
}

export function runHashInsert(prevState, rawKey) {
  const key = Number(rawKey);
  if (!isValidInt32(key)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.HASH_INSERT,
        error: 'Key must be a 32-bit signed integer.',
      }),
    };
  }

  const state = cloneHashState(prevState);
  const frames = [];
  const stats = createEmptyTreeStats();
  const { strategy, capacity } = state;

  if (strategy === 'hash-separate-chaining') {
    const calc = computeHashFormula(strategy, key, capacity, 0);
    const chain = state.buckets[calc.bucket];
    frames.push(
      buildHashFrame({
        stepIndex: frames.length,
        state,
        operation: TreeOperationType.HASH_INSERT,
        description: `Computed ${calc.formula}. Inspecting bucket ${calc.bucket}.`,
        codeLine: 2,
        stats,
        activeBucket: calc.bucket,
        probeSequence: [calc.bucket],
        formula: calc.formula,
        key,
      })
    );

    for (let i = 0; i < chain.length; i += 1) {
      stats.comparisons += 1;
      stats.probes += 1;
      if (chain[i].key === key) {
        frames.push(
          buildHashFrame({
            stepIndex: frames.length,
            state,
            operation: TreeOperationType.HASH_INSERT,
            description: `Duplicate key ${key} found in bucket ${calc.bucket}; rejected.`,
            codeLine: 4,
            stats,
            activeBucket: calc.bucket,
            matchedBucket: calc.bucket,
            probeSequence: [calc.bucket],
            formula: calc.formula,
            key,
          })
        );
        return {
          frames,
          nextState: prevState,
          result: createTreeOperationResult({
            ok: false,
            operation: TreeOperationType.HASH_INSERT,
            value: key,
            error: `Duplicate key ${key} rejected.`,
            stats,
          }),
        };
      }
    }

    if (chain.length > 0) stats.collisions += 1;
    const node = {
      id: `hnode-${state.nextNumericId}`,
      address: formatSimAddress(state.nextNumericId),
      key,
    };
    state.nextNumericId += 1;
    chain.push(node);
    state.size += 1;
    state.logicalKeys.push(key);
    stats.allocations += 1;

    frames.push(
      buildHashFrame({
        stepIndex: frames.length,
        state,
        operation: TreeOperationType.HASH_INSERT,
        description: `Inserted ${key} into bucket ${calc.bucket} chain (length ${chain.length}).`,
        codeLine: 6,
        stats,
        activeBucket: calc.bucket,
        matchedBucket: calc.bucket,
        collisionBuckets: chain.length > 1 ? [calc.bucket] : [],
        probeSequence: [calc.bucket],
        formula: calc.formula,
        key,
      })
    );

    return {
      frames,
      nextState: state,
      result: createTreeOperationResult({
        ok: true,
        operation: TreeOperationType.HASH_INSERT,
        value: key,
        message: `Inserted ${key} at bucket ${calc.bucket}.`,
        stats,
      }),
    };
  }

  // Open Addressing (Linear, Quadratic, Double Hashing)
  const probeSequence = [];
  const collisionBuckets = [];
  let firstTombstone = -1;

  for (let i = 0; i < capacity; i += 1) {
    const calc = computeHashFormula(strategy, key, capacity, i);
    const idx = calc.bucket;
    probeSequence.push(idx);
    stats.probes += 1;
    const slot = state.slots[idx];

    if (slot.status === SlotStatus.EMPTY) {
      const targetIdx = firstTombstone !== -1 ? firstTombstone : idx;
      state.slots[targetIdx] = {
        index: targetIdx,
        status: SlotStatus.OCCUPIED,
        key,
        address: formatSimAddress(state.nextNumericId++),
      };
      state.size += 1;
      state.logicalKeys.push(key);
      stats.allocations += 1;

      frames.push(
        buildHashFrame({
          stepIndex: frames.length,
          state,
          operation: TreeOperationType.HASH_INSERT,
          description:
            firstTombstone !== -1
              ? `Reached EMPTY slot ${idx}; reusing earlier tombstone at slot ${targetIdx} for ${key}.`
              : `Inserted ${key} into EMPTY slot ${targetIdx} via ${calc.formula}.`,
          codeLine: 6,
          stats,
          activeBucket: targetIdx,
          matchedBucket: targetIdx,
          probeSequence,
          collisionBuckets,
          formula: calc.formula,
          key,
        })
      );

      return {
        frames,
        nextState: state,
        result: createTreeOperationResult({
          ok: true,
          operation: TreeOperationType.HASH_INSERT,
          value: key,
          message: `Inserted ${key} at slot ${targetIdx} (${stats.collisions} collision(s)).`,
          stats,
        }),
      };
    }

    if (slot.status === SlotStatus.OCCUPIED) {
      stats.comparisons += 1;
      if (slot.key === key) {
        frames.push(
          buildHashFrame({
            stepIndex: frames.length,
            state,
            operation: TreeOperationType.HASH_INSERT,
            description: `Duplicate key ${key} found at slot ${idx}; rejected.`,
            codeLine: 4,
            stats,
            activeBucket: idx,
            matchedBucket: idx,
            probeSequence,
            collisionBuckets,
            formula: calc.formula,
            key,
          })
        );
        return {
          frames,
          nextState: prevState,
          result: createTreeOperationResult({
            ok: false,
            operation: TreeOperationType.HASH_INSERT,
            value: key,
            error: `Duplicate key ${key} rejected.`,
            stats,
          }),
        };
      }
      stats.collisions += 1;
      collisionBuckets.push(idx);
      frames.push(
        buildHashFrame({
          stepIndex: frames.length,
          state,
          operation: TreeOperationType.HASH_INSERT,
          description: `Collision at slot ${idx} (occupied by ${slot.key}); probing next.`,
          codeLine: 5,
          stats,
          activeBucket: idx,
          probeSequence,
          collisionBuckets,
          formula: calc.formula,
          key,
        })
      );
    } else if (slot.status === SlotStatus.DELETED) {
      if (firstTombstone === -1) firstTombstone = idx;
      frames.push(
        buildHashFrame({
          stepIndex: frames.length,
          state,
          operation: TreeOperationType.HASH_INSERT,
          description: `Slot ${idx} is TOMBSTONE; recording for reuse and continuing duplicate check.`,
          codeLine: 5,
          stats,
          activeBucket: idx,
          probeSequence,
          collisionBuckets,
          formula: calc.formula,
          key,
        })
      );
    }
  }

  // Probe loop exhausted: if we saw a tombstone and confirmed no duplicate, reuse it!
  if (firstTombstone !== -1) {
    state.slots[firstTombstone] = {
      index: firstTombstone,
      status: SlotStatus.OCCUPIED,
      key,
      address: formatSimAddress(state.nextNumericId++),
    };
    state.size += 1;
    state.logicalKeys.push(key);
    stats.allocations += 1;
    frames.push(
      buildHashFrame({
        stepIndex: frames.length,
        state,
        operation: TreeOperationType.HASH_INSERT,
        description: `Probe cycle complete; reused tombstone slot ${firstTombstone} for ${key}.`,
        codeLine: 7,
        stats,
        activeBucket: firstTombstone,
        matchedBucket: firstTombstone,
        probeSequence,
        collisionBuckets,
        key,
      })
    );
    return {
      frames,
      nextState: state,
      result: createTreeOperationResult({
        ok: true,
        operation: TreeOperationType.HASH_INSERT,
        value: key,
        message: `Inserted ${key} at tombstone slot ${firstTombstone}.`,
        stats,
      }),
    };
  }

  const reason = state.size >= capacity ? 'Hash table is full.' : 'Probe sequence exhausted without finding a free slot.';
  return {
    frames,
    nextState: prevState,
    result: createTreeOperationResult({
      ok: false,
      operation: TreeOperationType.HASH_INSERT,
      value: key,
      error: reason,
      stats,
    }),
  };
}

export function runHashSearch(state, rawKey) {
  const key = Number(rawKey);
  if (!isValidInt32(key)) {
    return {
      frames: [],
      nextState: state,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.HASH_SEARCH,
        error: 'Search key must be a 32-bit signed integer.',
      }),
    };
  }

  const frames = [];
  const stats = createEmptyTreeStats();
  const { strategy, capacity } = state;

  if (strategy === 'hash-separate-chaining') {
    const calc = computeHashFormula(strategy, key, capacity, 0);
    const chain = state.buckets[calc.bucket];
    for (let i = 0; i < chain.length; i += 1) {
      stats.probes += 1;
      stats.comparisons += 1;
      if (chain[i].key === key) {
        frames.push(
          buildHashFrame({
            stepIndex: frames.length,
            state,
            operation: TreeOperationType.HASH_SEARCH,
            description: `Found ${key} in bucket ${calc.bucket} at chain index ${i}.`,
            codeLine: 4,
            stats,
            activeBucket: calc.bucket,
            matchedBucket: calc.bucket,
            probeSequence: [calc.bucket],
            formula: calc.formula,
            key,
          })
        );
        return {
          frames,
          nextState: state,
          result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_SEARCH, value: key, found: true, message: `Found ${key}.`, stats }),
        };
      }
    }
    frames.push(
      buildHashFrame({
        stepIndex: frames.length,
        state,
        operation: TreeOperationType.HASH_SEARCH,
        description: `Key ${key} not found in bucket ${calc.bucket}.`,
        codeLine: 6,
        stats,
        activeBucket: calc.bucket,
        probeSequence: [calc.bucket],
        formula: calc.formula,
        key,
      })
    );
    return {
      frames,
      nextState: state,
      result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_SEARCH, value: key, found: false, message: `${key} not found.`, stats }),
    };
  }

  const probeSequence = [];
  for (let i = 0; i < capacity; i += 1) {
    const calc = computeHashFormula(strategy, key, capacity, i);
    const idx = calc.bucket;
    probeSequence.push(idx);
    stats.probes += 1;
    const slot = state.slots[idx];

    if (slot.status === SlotStatus.EMPTY) {
      frames.push(
        buildHashFrame({
          stepIndex: frames.length,
          state,
          operation: TreeOperationType.HASH_SEARCH,
          description: `Reached EMPTY slot ${idx}: ${key} is not in table.`,
          codeLine: 5,
          stats,
          activeBucket: idx,
          probeSequence,
          formula: calc.formula,
          key,
        })
      );
      return {
        frames,
        nextState: state,
        result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_SEARCH, value: key, found: false, message: `${key} not found.`, stats }),
      };
    }

    if (slot.status === SlotStatus.OCCUPIED) {
      stats.comparisons += 1;
      if (slot.key === key) {
        frames.push(
          buildHashFrame({
            stepIndex: frames.length,
            state,
            operation: TreeOperationType.HASH_SEARCH,
            description: `Found ${key} at slot ${idx} after ${stats.probes} probe(s).`,
            codeLine: 4,
            stats,
            activeBucket: idx,
            matchedBucket: idx,
            probeSequence,
            formula: calc.formula,
            key,
          })
        );
        return {
          frames,
          nextState: state,
          result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_SEARCH, value: key, found: true, message: `Found ${key} at slot ${idx}.`, stats }),
        };
      }
    }

    frames.push(
      buildHashFrame({
        stepIndex: frames.length,
        state,
        operation: TreeOperationType.HASH_SEARCH,
        description: `Probed slot ${idx} (${slot.status === SlotStatus.DELETED ? 'TOMBSTONE' : slot.key}); continuing.`,
        codeLine: 3,
        stats,
        activeBucket: idx,
        probeSequence,
        formula: calc.formula,
        key,
      })
    );
  }

  return {
    frames,
    nextState: state,
    result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_SEARCH, value: key, found: false, message: `${key} not found.`, stats }),
  };
}

export function runHashDelete(prevState, rawKey) {
  const key = Number(rawKey);
  if (!isValidInt32(key)) {
    return {
      frames: [],
      nextState: prevState,
      result: createTreeOperationResult({
        ok: false,
        operation: TreeOperationType.HASH_DELETE,
        error: 'Delete key must be a 32-bit signed integer.',
      }),
    };
  }

  const state = cloneHashState(prevState);
  const frames = [];
  const stats = createEmptyTreeStats();
  const { strategy, capacity } = state;

  if (strategy === 'hash-separate-chaining') {
    const calc = computeHashFormula(strategy, key, capacity, 0);
    const chain = state.buckets[calc.bucket];
    const idx = chain.findIndex((n) => n.key === key);
    stats.probes += 1;
    stats.comparisons += idx === -1 ? chain.length : idx + 1;
    if (idx === -1) {
      frames.push(
        buildHashFrame({
          stepIndex: 0,
          state,
          operation: TreeOperationType.HASH_DELETE,
          description: `Key ${key} not found in bucket ${calc.bucket}.`,
          codeLine: 4,
          stats,
          activeBucket: calc.bucket,
          probeSequence: [calc.bucket],
          formula: calc.formula,
          key,
        })
      );
      return {
        frames,
        nextState: prevState,
        result: createTreeOperationResult({ ok: false, operation: TreeOperationType.HASH_DELETE, value: key, found: false, error: `${key} not found.`, stats }),
      };
    }

    chain.splice(idx, 1);
    state.size -= 1;
    state.logicalKeys = state.logicalKeys.filter((k) => k !== key);
    stats.releases += 1;
    frames.push(
      buildHashFrame({
        stepIndex: 0,
        state,
        operation: TreeOperationType.HASH_DELETE,
        description: `Removed ${key} from bucket ${calc.bucket} chain.`,
        codeLine: 6,
        stats,
        activeBucket: calc.bucket,
        probeSequence: [calc.bucket],
        formula: calc.formula,
        key,
      })
    );
    return {
      frames,
      nextState: state,
      result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_DELETE, value: key, found: true, message: `Deleted ${key}.`, stats }),
    };
  }

  const probeSequence = [];
  for (let i = 0; i < capacity; i += 1) {
    const calc = computeHashFormula(strategy, key, capacity, i);
    const idx = calc.bucket;
    probeSequence.push(idx);
    stats.probes += 1;
    const slot = state.slots[idx];

    if (slot.status === SlotStatus.EMPTY) {
      return {
        frames,
        nextState: prevState,
        result: createTreeOperationResult({ ok: false, operation: TreeOperationType.HASH_DELETE, value: key, found: false, error: `${key} not found.`, stats }),
      };
    }
    if (slot.status === SlotStatus.OCCUPIED) {
      stats.comparisons += 1;
      if (slot.key === key) {
        state.slots[idx] = { index: idx, status: SlotStatus.DELETED, key: null, address: null };
        state.size -= 1;
        state.logicalKeys = state.logicalKeys.filter((k) => k !== key);
        stats.releases += 1;
        frames.push(
          buildHashFrame({
            stepIndex: frames.length,
            state,
            operation: TreeOperationType.HASH_DELETE,
            description: `Deleted ${key} at slot ${idx} and placed TOMBSTONE marker.`,
            codeLine: 5,
            stats,
            activeBucket: idx,
            probeSequence,
            formula: calc.formula,
            key,
          })
        );
        return {
          frames,
          nextState: state,
          result: createTreeOperationResult({ ok: true, operation: TreeOperationType.HASH_DELETE, value: key, found: true, message: `Deleted ${key} (tombstone at ${idx}).`, stats }),
        };
      }
    }
  }

  return {
    frames,
    nextState: prevState,
    result: createTreeOperationResult({ ok: false, operation: TreeOperationType.HASH_DELETE, value: key, found: false, error: `${key} not found.`, stats }),
  };
}
