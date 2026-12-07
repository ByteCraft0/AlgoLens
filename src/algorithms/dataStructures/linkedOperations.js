/**
 * @file linkedOperations.js
 * Genuine node-based linked list operations for Singly, Doubly, Circular,
 * Floyd's Cycle Detection, and Iterative Singly Linked List Reversal.
 */

import { DSMode, DSOperationType, createOperationResult, isValidInt32 } from './contracts.js';
import { createNodeRecord } from './nodeModel.js';
import { DSFrameBuilder } from './frameBuilder.js';
import { validateStateInvariants } from './invariants.js';

function cloneLinkedState(state) {
  const nodes = new Map();
  for (const [k, v] of state.nodes.entries()) {
    nodes.set(k, { ...v });
  }
  return {
    nodes,
    headId: state.headId,
    tailId: state.tailId,
    size: state.size,
    nextNumericId: state.nextNumericId,
    circular: state.circular,
    cycleEntryIndex: state.cycleEntryIndex ?? -1,
  };
}

function addPtr(map, nodeId, label) {
  if (!nodeId) return;
  if (!map[nodeId]) map[nodeId] = [];
  if (!map[nodeId].includes(label)) map[nodeId].push(label);
}

function baseHeadTailPtrs(state) {
  const ptrs = {};
  if (state.headId) addPtr(ptrs, state.headId, 'head');
  if (state.tailId) addPtr(ptrs, state.tailId, 'tail');
  return ptrs;
}

export function executeLinkedOperation(mode, currentState, operation, payload = {}) {
  const state = cloneLinkedState(currentState);
  const fb = new DSFrameBuilder(mode);

  const commit = (result, description, activeLine = null) => {
    const inv = mode === DSMode.SINGLY && state.cycleEntryIndex >= 0
      ? { valid: true, errors: [] }
      : validateStateInvariants(mode, { linkedState: state });
    if (!inv.valid) {
      return {
        committed: false,
        nextState: currentState,
        frames: fb.getFrames(),
        result: createOperationResult({ ok: false, error: `Invariant violation: ${inv.errors.join('; ')}` }),
      };
    }
    fb.push({
      linkedState: state,
      pointerLabels: baseHeadTailPtrs(state),
      description,
      activeLine,
      result,
    });
    return {
      committed: true,
      nextState: state,
      frames: fb.getFrames(),
      result,
    };
  };

  const fail = (errorMsg, activeLine = null) => {
    const res = createOperationResult({ ok: false, error: errorMsg });
    fb.push({
      linkedState: currentState,
      pointerLabels: baseHeadTailPtrs(currentState),
      description: `Rejected: ${errorMsg}`,
      activeLine,
      result: res,
    });
    return {
      committed: false,
      nextState: currentState,
      frames: fb.getFrames(),
      result: res,
    };
  };

  // --- TRAVERSAL (Singly & Circular) ---
  if (operation === DSOperationType.TRAVERSE || operation === DSOperationType.TRAVERSE_FORWARD) {
    const traversed = [];
    if (!state.headId) {
      return commit(createOperationResult({ ok: true, traversed }), 'List is empty; nothing to traverse.', 2);
    }
    let currId = state.headId;
    let steps = 0;
    const limit = state.size + 1;
    do {
      const node = state.nodes.get(currId);
      if (!node) break;
      fb.stats.nodeVisits += 1;
      fb.stats.pointerReads += 1;
      traversed.push(node.value);
      const ptrs = baseHeadTailPtrs(state);
      addPtr(ptrs, currId, 'curr');
      fb.push({
        linkedState: state,
        highlights: { [currId]: 'visited' },
        pointerLabels: ptrs,
        description: `Visit node ${node.id} (${node.address}) with value ${node.value}.`,
        activeLine: 5,
      });
      currId = node.nextId;
      steps += 1;
      if (state.circular && currId === state.headId) break;
    } while (currId && steps < limit);
    return commit(
      createOperationResult({ ok: true, traversed }),
      `Traversal complete: [${traversed.join(', ')}].`,
      9
    );
  }

  // --- BACKWARD TRAVERSAL (Doubly) ---
  if (operation === DSOperationType.TRAVERSE_BACKWARD) {
    if (mode !== DSMode.DOUBLY) {
      return fail('Backward traversal requires a doubly linked list.');
    }
    const traversed = [];
    if (!state.tailId) {
      return commit(createOperationResult({ ok: true, traversed }), 'List is empty; nothing to traverse backward.', 2);
    }
    let currId = state.tailId;
    let steps = 0;
    while (currId && steps <= state.size) {
      const node = state.nodes.get(currId);
      if (!node) break;
      fb.stats.nodeVisits += 1;
      fb.stats.pointerReads += 1;
      traversed.push(node.value);
      const ptrs = baseHeadTailPtrs(state);
      addPtr(ptrs, currId, 'curr');
      fb.push({
        linkedState: state,
        highlights: { [currId]: 'visited' },
        pointerLabels: ptrs,
        description: `Visit node ${node.id} (${node.address}) moving backward via prev: ${node.value}.`,
        activeLine: 6,
      });
      currId = node.prevId;
      steps += 1;
    }
    return commit(
      createOperationResult({ ok: true, traversed }),
      `Backward traversal complete: [${traversed.join(', ')}].`,
      9
    );
  }

  // --- SEARCHING ---
  if (operation === DSOperationType.SEARCH) {
    const target = Number(payload.value);
    if (!isValidInt32(target)) return fail('Search target must be a valid 32-bit integer.');
    let currId = state.headId;
    let idx = 0;
    while (currId && idx < state.size) {
      const node = state.nodes.get(currId);
      if (!node) break;
      fb.stats.nodeVisits += 1;
      fb.stats.comparisons += 1;
      fb.stats.pointerReads += 1;
      const matched = node.value === target;
      const ptrs = baseHeadTailPtrs(state);
      addPtr(ptrs, currId, 'curr');
      fb.push({
        linkedState: state,
        highlights: { [currId]: matched ? 'matched' : 'active' },
        pointerLabels: ptrs,
        description: matched
          ? `Found ${target} at index ${idx} (${node.id}).`
          : `Compare index ${idx} (${node.value}) != ${target}; advance curr.`,
        activeLine: matched ? 6 : 8,
      });
      if (matched) {
        return commit(
          createOperationResult({ ok: true, found: true, position: idx, value: target }),
          `Value ${target} found at position ${idx}.`,
          6
        );
      }
      currId = node.nextId;
      idx += 1;
    }
    return commit(
      createOperationResult({ ok: true, found: false, position: -1, value: target }),
      `Value ${target} not found in list.`,
      10
    );
  }

  // --- INSERTION (Beginning / End / Position) ---
  if (
    operation === DSOperationType.INSERT_BEGINNING ||
    operation === DSOperationType.INSERT_END ||
    operation === DSOperationType.INSERT_POSITION
  ) {
    const value = Number(payload.value);
    if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
    let position = 0;
    if (operation === DSOperationType.INSERT_END) position = state.size;
    if (operation === DSOperationType.INSERT_POSITION) {
      position = Number(payload.position);
      if (!Number.isInteger(position) || position < 0 || position > state.size) {
        return fail(`Invalid position ${payload.position}. Must be between 0 and ${state.size}.`, 3);
      }
    }

    const newNode = createNodeRecord(state.nextNumericId++, value, null, null);
    fb.stats.allocations += 1;
    const allocPtrs = baseHeadTailPtrs(state);
    addPtr(allocPtrs, newNode.id, 'new');
    fb.push({
      linkedState: state,
      detachedNodes: [newNode],
      highlights: { [newNode.id]: 'new' },
      pointerLabels: allocPtrs,
      intermediate: true,
      memoryChanges: [{ type: 'alloc', nodeId: newNode.id, address: newNode.address, detail: `value=${value}` }],
      description: `Allocate new node ${newNode.id} (${newNode.address}) with value ${value}.`,
      activeLine: 3,
    });

    state.nodes.set(newNode.id, newNode);

    if (state.size === 0) {
      state.headId = newNode.id;
      state.tailId = newNode.id;
      if (state.circular) {
        newNode.nextId = newNode.id;
        fb.stats.pointerWrites += 1;
      }
      state.size = 1;
      return commit(
        createOperationResult({ ok: true, value, position: 0 }),
        `Inserted ${value} into empty list as head and tail.`,
        7
      );
    }

    if (position === 0) {
      newNode.nextId = state.headId;
      fb.stats.pointerWrites += 1;
      if (mode === DSMode.DOUBLY) {
        state.nodes.get(state.headId).prevId = newNode.id;
        fb.stats.pointerWrites += 1;
      }
      state.headId = newNode.id;
      if (state.circular) {
        state.nodes.get(state.tailId).nextId = state.headId;
        fb.stats.pointerWrites += 1;
      }
      state.size += 1;
      return commit(
        createOperationResult({ ok: true, value, position: 0 }),
        `Inserted ${value} at beginning (position 0); updated head.`,
        9
      );
    }

    if (position === state.size) {
      const oldTail = state.nodes.get(state.tailId);
      oldTail.nextId = newNode.id;
      fb.stats.pointerWrites += 1;
      if (mode === DSMode.DOUBLY) {
        newNode.prevId = oldTail.id;
        fb.stats.pointerWrites += 1;
      }
      if (state.circular) {
        newNode.nextId = state.headId;
        fb.stats.pointerWrites += 1;
      }
      state.tailId = newNode.id;
      state.size += 1;
      return commit(
        createOperationResult({ ok: true, value, position }),
        `Inserted ${value} at end (position ${position}); updated tail.`,
        12
      );
    }

    // Middle insertion (1 <= position < size)
    let prevId = state.headId;
    for (let i = 0; i < position - 1; i += 1) {
      fb.stats.nodeVisits += 1;
      fb.stats.pointerReads += 1;
      const ptrs = baseHeadTailPtrs(state);
      addPtr(ptrs, prevId, 'prev');
      fb.push({
        linkedState: state,
        detachedNodes: [newNode],
        highlights: { [prevId]: 'active', [newNode.id]: 'new' },
        pointerLabels: ptrs,
        intermediate: true,
        description: `Advance prev to index ${i} (${prevId}) seeking predecessor at ${position - 1}.`,
        activeLine: 11,
      });
      prevId = state.nodes.get(prevId).nextId;
    }

    const prevNode = state.nodes.get(prevId);
    const nextNode = state.nodes.get(prevNode.nextId);
    newNode.nextId = nextNode.id;
    prevNode.nextId = newNode.id;
    fb.stats.pointerWrites += 2;
    if (mode === DSMode.DOUBLY) {
      newNode.prevId = prevNode.id;
      nextNode.prevId = newNode.id;
      fb.stats.pointerWrites += 2;
    }
    state.size += 1;
    return commit(
      createOperationResult({ ok: true, value, position }),
      `Linked ${newNode.id} (${value}) at position ${position}.`,
      15
    );
  }

  // --- DELETION (Beginning / End / Position / Value) ---
  if (
    operation === DSOperationType.DELETE_BEGINNING ||
    operation === DSOperationType.DELETE_END ||
    operation === DSOperationType.DELETE_POSITION ||
    operation === DSOperationType.DELETE_VALUE
  ) {
    if (state.size === 0) {
      return fail('Cannot delete from an empty list.', 2);
    }

    let targetPos = 0;
    if (operation === DSOperationType.DELETE_END) targetPos = state.size - 1;
    if (operation === DSOperationType.DELETE_POSITION) {
      targetPos = Number(payload.position);
      if (!Number.isInteger(targetPos) || targetPos < 0 || targetPos >= state.size) {
        return fail(`Invalid position ${payload.position}. Must be between 0 and ${state.size - 1}.`, 3);
      }
    }
    if (operation === DSOperationType.DELETE_VALUE) {
      const targetVal = Number(payload.value);
      if (!isValidInt32(targetVal)) return fail('Value must be a valid 32-bit integer.');
      let currId = state.headId;
      let idx = 0;
      let foundPos = -1;
      while (currId && idx < state.size) {
        const node = state.nodes.get(currId);
        fb.stats.nodeVisits += 1;
        fb.stats.comparisons += 1;
        if (node.value === targetVal) {
          foundPos = idx;
          break;
        }
        currId = node.nextId;
        idx += 1;
      }
      if (foundPos === -1) {
        return fail(`Value ${targetVal} not found in list.`, 4);
      }
      targetPos = foundPos;
    }

    let removedNode = null;
    if (state.size === 1) {
      removedNode = state.nodes.get(state.headId);
      state.nodes.delete(removedNode.id);
      state.headId = null;
      state.tailId = null;
      state.size = 0;
    } else if (targetPos === 0) {
      removedNode = state.nodes.get(state.headId);
      const nextHead = state.nodes.get(removedNode.nextId);
      state.headId = nextHead.id;
      fb.stats.pointerWrites += 1;
      if (mode === DSMode.DOUBLY) {
        nextHead.prevId = null;
        fb.stats.pointerWrites += 1;
      }
      if (state.circular) {
        state.nodes.get(state.tailId).nextId = state.headId;
        fb.stats.pointerWrites += 1;
      }
      state.nodes.delete(removedNode.id);
      state.size -= 1;
    } else {
      let prevId = state.headId;
      for (let i = 0; i < targetPos - 1; i += 1) {
        fb.stats.nodeVisits += 1;
        fb.stats.pointerReads += 1;
        prevId = state.nodes.get(prevId).nextId;
      }
      const prevNode = state.nodes.get(prevId);
      removedNode = state.nodes.get(prevNode.nextId);
      prevNode.nextId = removedNode.nextId;
      fb.stats.pointerWrites += 1;
      if (removedNode.id === state.tailId) {
        state.tailId = prevNode.id;
      } else if (mode === DSMode.DOUBLY && removedNode.nextId) {
        state.nodes.get(removedNode.nextId).prevId = prevNode.id;
        fb.stats.pointerWrites += 1;
      }
      state.nodes.delete(removedNode.id);
      state.size -= 1;
    }

    fb.stats.releases += 1;
    fb.push({
      linkedState: state,
      deletedNodes: [removedNode],
      pointerLabels: baseHeadTailPtrs(state),
      intermediate: true,
      memoryChanges: [{ type: 'free', nodeId: removedNode.id, address: removedNode.address, detail: `value=${removedNode.value}` }],
      description: `Release removed node ${removedNode.id} (${removedNode.address}) with value ${removedNode.value}.`,
      activeLine: 11,
    });

    return commit(
      createOperationResult({ ok: true, value: removedNode.value, position: targetPos }),
      `Deleted ${removedNode.value} from position ${targetPos}.`,
      12
    );
  }

  // --- REVERSAL (Singly & Doubly) ---
  if (operation === DSOperationType.REVERSE) {
    if (state.size <= 1) {
      return commit(createOperationResult({ ok: true }), 'List has <= 1 node; reversal is a no-op.', 3);
    }

    if (mode === DSMode.DOUBLY) {
      let currId = state.headId;
      while (currId) {
        const curr = state.nodes.get(currId);
        fb.stats.nodeVisits += 1;
        const origNext = curr.nextId;
        curr.nextId = curr.prevId;
        curr.prevId = origNext;
        fb.stats.pointerWrites += 2;
        const ptrs = baseHeadTailPtrs(state);
        addPtr(ptrs, currId, 'curr');
        fb.push({
          linkedState: state,
          highlights: { [currId]: 'active' },
          pointerLabels: ptrs,
          intermediate: true,
          description: `Swap next and prev pointers on ${curr.id} (${curr.value}).`,
          activeLine: 7,
        });
        currId = origNext;
      }
      const oldHead = state.headId;
      state.headId = state.tailId;
      state.tailId = oldHead;
      return commit(createOperationResult({ ok: true }), 'Swapped head and tail; doubly linked list reversed.', 11);
    }

    // Iterative 3-pointer Singly Linked List Reversal
    let prevId = null;
    let currId = state.headId;
    const oldHead = state.headId;
    while (currId) {
      const curr = state.nodes.get(currId);
      const nextId = curr.nextId;
      fb.stats.nodeVisits += 1;
      fb.stats.pointerReads += 1;
      curr.nextId = prevId;
      fb.stats.pointerWrites += 1;

      const ptrs = {};
      if (prevId) addPtr(ptrs, prevId, 'prev');
      addPtr(ptrs, currId, 'curr');
      if (nextId) addPtr(ptrs, nextId, 'next');

      fb.push({
        linkedState: state,
        highlights: { [currId]: 'active' },
        pointerLabels: ptrs,
        intermediate: true,
        description: `Reverse ${curr.id}.next -> ${prevId ?? 'NULL'}; advance prev and curr.`,
        activeLine: 8,
      });

      prevId = currId;
      currId = nextId;
    }
    state.headId = prevId;
    state.tailId = oldHead;
    return commit(createOperationResult({ ok: true }), 'Singly linked list reversed iteratively.', 12);
  }

  // --- FLOYD'S CYCLE DETECTION ---
  if (operation === DSOperationType.DETECT_CYCLE) {
    if (!state.headId) {
      return commit(
        createOperationResult({ ok: true, hasCycle: false, cycleEntry: -1, cycleLength: 0 }),
        'Empty list has no cycle.',
        3
      );
    }
    let slowId = state.headId;
    let fastId = state.headId;
    let met = false;
    let guard = 0;
    const maxGuard = state.size * 3 + 10;

    while (fastId && state.nodes.get(fastId)?.nextId && guard < maxGuard) {
      slowId = state.nodes.get(slowId).nextId;
      const fastStep1 = state.nodes.get(fastId).nextId;
      fastId = fastStep1 ? state.nodes.get(fastStep1).nextId : null;
      fb.stats.pointerReads += 3;
      fb.stats.nodeVisits += 2;
      fb.stats.comparisons += 1;

      const ptrs = baseHeadTailPtrs(state);
      if (slowId) addPtr(ptrs, slowId, 'slow');
      if (fastId) addPtr(ptrs, fastId, 'fast');
      const isMatch = slowId !== null && slowId === fastId;

      fb.push({
        linkedState: state,
        highlights: {
          ...(slowId ? { [slowId]: isMatch ? 'matched' : 'active' } : {}),
          ...(fastId && fastId !== slowId ? { [fastId]: 'visited' } : {}),
        },
        pointerLabels: ptrs,
        description: isMatch
          ? `Slow and fast met at ${slowId} (node identity match!).`
          : `Advance slow (1 step) to ${slowId ?? 'NULL'} and fast (2 steps) to ${fastId ?? 'NULL'}.`,
        activeLine: isMatch ? 9 : 7,
      });

      if (isMatch) {
        met = true;
        break;
      }
      guard += 1;
    }

    if (!met) {
      return commit(
        createOperationResult({ ok: true, hasCycle: false, cycleEntry: -1, cycleLength: 0 }),
        'Fast pointer reached NULL; no cycle detected.',
        11
      );
    }

    // Find cycle entry position
    let entryId = state.headId;
    let meetPtr = slowId;
    let entryPos = 0;
    while (entryId !== meetPtr && entryPos <= state.size) {
      entryId = state.nodes.get(entryId).nextId;
      meetPtr = state.nodes.get(meetPtr).nextId;
      fb.stats.pointerReads += 2;
      entryPos += 1;
    }

    // Measure cycle length
    let cycleLength = 1;
    let walker = state.nodes.get(entryId).nextId;
    while (walker !== entryId && cycleLength <= state.size) {
      walker = state.nodes.get(walker).nextId;
      cycleLength += 1;
    }

    return commit(
      createOperationResult({ ok: true, hasCycle: true, cycleEntry: entryPos, cycleLength }),
      `Cycle detected! Entry at index ${entryPos} (${entryId}), cycle length ${cycleLength}.`,
      16
    );
  }

  return fail(`Unsupported linked operation "${operation}".`);
}
