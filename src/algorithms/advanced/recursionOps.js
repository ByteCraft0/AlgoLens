/**
 * @file recursionOps.js
 * Recursion Studio Engines: Fibonacci Recursion, Tower of Hanoi, Recursive Subset Generation.
 */

import { ADVANCED_LIMITS, AdvancedAlgorithmId } from './contracts.js';
import { createAdvancedFrameBuilder } from './frameBuilder.js';
import { validateHanoiMoves } from './invariants.js';

export function runFibonacciRecursion(input = {}) {
  const n = Number(input.n ?? 5);
  if (!Number.isInteger(n) || n < 0 || n > ADVANCED_LIMITS.MAX_FIB_RECURSIVE) {
    return {
      valid: false,
      error: `Fibonacci Recursion requires integer n in [0, ${ADVANCED_LIMITS.MAX_FIB_RECURSIVE}].`,
      frames: [],
      summary: null,
    };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.FIB_RECURSION, 'recursion');
  const nodes = [];
  const stack = [];
  const seenArgs = new Map();
  let nextId = 1;
  let totalCalls = 0;
  let repeatedSubproblems = 0;
  let maxDepth = 0;

  function cloneTree() {
    return nodes.map((node) => ({ ...node }));
  }

  function fib(k, parentId = null, depth = 0) {
    const id = `call-${nextId++}`;
    const isRepeated = seenArgs.has(k);
    if (isRepeated) repeatedSubproblems++;
    seenArgs.set(k, (seenArgs.get(k) || 0) + 1);
    totalCalls++;
    maxDepth = Math.max(maxDepth, depth + 1);

    const node = {
      id,
      parentId,
      label: `fib(${k})`,
      arg: k,
      depth,
      status: k <= 1 ? 'base' : 'active',
      repeated: isRepeated,
      result: null,
    };
    nodes.push(node);
    stack.push({ id, label: `fib(${k})`, depth });

    fb.pushFrame({
      message: k <= 1
        ? `Base case reached: fib(${k}) = ${k}.`
        : `Call fib(${k})${isRepeated ? ' (repeated subproblem)' : ''}.`,
      codeLine: k <= 1 ? 2 : 4,
      snapshot: {
        kind: 'recursion-tree',
        treeNodes: cloneTree(),
        callStack: stack.map((s) => ({ ...s })),
        activeNodeId: id,
      },
      metrics: { totalCalls, repeatedSubproblems, maxDepth },
    });

    let val;
    if (k <= 1) {
      val = k;
    } else {
      val = fib(k - 1, id, depth + 1) + fib(k - 2, id, depth + 1);
    }

    node.result = val;
    node.status = 'completed';
    stack.pop();

    fb.pushFrame({
      message: `Return fib(${k}) = ${val}.`,
      codeLine: k <= 1 ? 2 : 5,
      snapshot: {
        kind: 'recursion-tree',
        treeNodes: cloneTree(),
        callStack: stack.map((s) => ({ ...s })),
        activeNodeId: id,
      },
      metrics: { totalCalls, repeatedSubproblems, maxDepth },
    });

    return val;
  }

  const result = fib(n);
  const summary = {
    algorithm: AdvancedAlgorithmId.FIB_RECURSION,
    n,
    result,
    totalCalls,
    repeatedSubproblems,
    maxDepth,
    traceTruncated: fb.isTruncated(),
  };

  fb.pushFrame({
    message: `Fibonacci(${n}) = ${result} (${totalCalls} total calls, ${repeatedSubproblems} repeated).`,
    codeLine: 6,
    snapshot: {
      kind: 'recursion-tree',
      treeNodes: cloneTree(),
      callStack: [],
      activeNodeId: null,
    },
    metrics: { totalCalls, repeatedSubproblems, maxDepth },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runTowerOfHanoi(input = {}) {
  const disks = Number(input.disks ?? 3);
  if (!Number.isInteger(disks) || disks < 1 || disks > ADVANCED_LIMITS.MAX_HANOI_DISKS) {
    return {
      valid: false,
      error: `Tower of Hanoi requires integer disks in [1, ${ADVANCED_LIMITS.MAX_HANOI_DISKS}].`,
      frames: [],
      summary: null,
    };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.TOWER_OF_HANOI, 'recursion');
  const rods = {
    A: Array.from({ length: disks }, (_, i) => disks - i),
    B: [],
    C: [],
  };
  const moves = [];
  const stack = [];

  function cloneRods() {
    return { A: [...rods.A], B: [...rods.B], C: [...rods.C] };
  }

  fb.pushFrame({
    message: `Initialize Tower of Hanoi with ${disks} disk(s) on rod A.`,
    codeLine: 1,
    snapshot: { kind: 'hanoi', disks, rods: cloneRods(), moves: [], callStack: [] },
    metrics: { moveCount: 0, expectedMoves: (1 << disks) - 1 },
  });

  function solve(n, from, to, aux, depth = 0) {
    if (n === 0) return;
    stack.push({ label: `hanoi(${n}, ${from}→${to})`, depth });
    solve(n - 1, from, aux, to, depth + 1);

    const disk = rods[from].pop();
    rods[to].push(disk);
    const move = { step: moves.length + 1, disk, from, to };
    moves.push(move);

    fb.pushFrame({
      message: `Move disk ${disk} from ${from} to ${to}.`,
      codeLine: 4,
      snapshot: {
        kind: 'hanoi',
        disks,
        rods: cloneRods(),
        lastMove: move,
        moves: [...moves],
        callStack: stack.map((s) => ({ ...s })),
      },
      metrics: { moveCount: moves.length, expectedMoves: (1 << disks) - 1 },
    });

    solve(n - 1, aux, to, from, depth + 1);
    stack.pop();
  }

  solve(disks, 'A', 'C', 'B');
  const check = validateHanoiMoves(disks, moves);
  const summary = {
    algorithm: AdvancedAlgorithmId.TOWER_OF_HANOI,
    disks,
    moveCount: moves.length,
    expectedMoves: (1 << disks) - 1,
    moves,
    invariantValid: check.valid,
  };

  fb.pushFrame({
    message: `Tower of Hanoi complete in ${moves.length} legal moves (2^${disks} - 1).`,
    codeLine: 6,
    snapshot: { kind: 'hanoi', disks, rods: cloneRods(), moves: [...moves], callStack: [] },
    metrics: { moveCount: moves.length, expectedMoves: (1 << disks) - 1 },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}

export function runRecursiveSubsets(input = {}) {
  const raw = Array.isArray(input.items) ? input.items : [1, 2, 3];
  if (raw.length > ADVANCED_LIMITS.MAX_SUBSET_ITEMS) {
    return {
      valid: false,
      error: `Recursive Subsets supports at most ${ADVANCED_LIMITS.MAX_SUBSET_ITEMS} items in browser studio.`,
      frames: [],
      summary: null,
    };
  }
  const items = raw.map((v) => Number(v));
  if (items.some((v) => !Number.isFinite(v))) {
    return { valid: false, error: 'All items must be finite numbers.', frames: [], summary: null };
  }

  const fb = createAdvancedFrameBuilder(AdvancedAlgorithmId.RECURSIVE_SUBSETS, 'recursion');
  const subsets = [];
  const current = [];
  const stack = [];

  fb.pushFrame({
    message: `Generate all 2^${items.length} = ${1 << items.length} index-distinct subsets.`,
    codeLine: 1,
    snapshot: { kind: 'decision-list', items, current: [], index: 0, results: [], callStack: [] },
    metrics: { generated: 0, expected: 1 << items.length },
  });

  function backtrack(idx) {
    if (idx === items.length) {
      subsets.push([...current]);
      fb.pushFrame({
        message: `Leaf reached: record subset [${current.join(', ')}].`,
        codeLine: 3,
        snapshot: {
          kind: 'decision-list',
          items,
          current: [...current],
          index: idx,
          results: subsets.map((s) => [...s]),
          callStack: [...stack],
        },
        metrics: { generated: subsets.length, expected: 1 << items.length },
      });
      return;
    }

    // Include branch
    current.push(items[idx]);
    stack.push({ label: `include ${items[idx]} @${idx}`, depth: idx });
    fb.pushFrame({
      message: `Include item[${idx}] = ${items[idx]}.`,
      codeLine: 5,
      snapshot: {
        kind: 'decision-list',
        items,
        current: [...current],
        index: idx + 1,
        results: subsets.map((s) => [...s]),
        callStack: [...stack],
      },
      metrics: { generated: subsets.length, expected: 1 << items.length },
    });
    backtrack(idx + 1);
    current.pop();
    stack.pop();

    // Exclude branch
    stack.push({ label: `exclude ${items[idx]} @${idx}`, depth: idx });
    fb.pushFrame({
      message: `Exclude item[${idx}] = ${items[idx]} (undo include).`,
      codeLine: 7,
      snapshot: {
        kind: 'decision-list',
        items,
        current: [...current],
        index: idx + 1,
        results: subsets.map((s) => [...s]),
        callStack: [...stack],
      },
      metrics: { generated: subsets.length, expected: 1 << items.length },
    });
    backtrack(idx + 1);
    stack.pop();
  }

  backtrack(0);

  const summary = {
    algorithm: AdvancedAlgorithmId.RECURSIVE_SUBSETS,
    items,
    subsets,
    count: subsets.length,
    expectedCount: 1 << items.length,
  };

  fb.pushFrame({
    message: `Subset generation complete: ${subsets.length} subset(s).`,
    codeLine: 9,
    snapshot: {
      kind: 'decision-list',
      items,
      current: [],
      index: items.length,
      results: subsets.map((s) => [...s]),
      callStack: [],
    },
    metrics: { generated: subsets.length, expected: 1 << items.length },
    summary,
    forceFinal: true,
  });

  return { valid: true, error: null, frames: fb.getFrames(), summary };
}
