/**
 * @file nodeModel.js
 * Deterministic node identity, simulated memory addressing, and immutable snapshot helpers.
 *
 * Simulated memory addresses (0x1010, 0x1020, ...) are strictly educational identifiers
 * and never expose actual process memory addresses.
 */

export function formatSimAddress(numericId) {
  if (numericId === null || numericId === undefined) return 'NULL';
  const offset = 0x1000 + numericId * 0x10;
  return `0x${offset.toString(16).toUpperCase().padStart(4, '0')}`;
}

export function createNodeRecord(numericId, value, nextId = null, prevId = null) {
  return {
    numericId,
    id: `node-${numericId}`,
    address: formatSimAddress(numericId),
    value,
    nextId,
    prevId,
  };
}

/**
 * Build a mutable internal linked-structure state from an array of values.
 * Supports singly, doubly, circular, and optional Floyd cycle wiring.
 */
export function buildLinkedState(values = [], { circular = false, cycleEntryIndex = -1 } = {}) {
  const nodes = new Map();
  let nextNumericId = 1;
  let headId = null;
  let tailId = null;
  let prevRecord = null;

  for (let i = 0; i < values.length; i += 1) {
    const rec = createNodeRecord(nextNumericId++, values[i], null, prevRecord ? prevRecord.id : null);
    nodes.set(rec.id, rec);
    if (!headId) headId = rec.id;
    if (prevRecord) prevRecord.nextId = rec.id;
    prevRecord = rec;
    tailId = rec.id;
  }

  if (circular && headId && tailId) {
    nodes.get(tailId).nextId = headId;
  } else if (cycleEntryIndex >= 0 && cycleEntryIndex < values.length && tailId) {
    const orderedIds = Array.from(nodes.keys());
    nodes.get(tailId).nextId = orderedIds[cycleEntryIndex];
  }

  return {
    nodes,
    headId,
    tailId,
    size: values.length,
    nextNumericId,
    circular,
    cycleEntryIndex,
  };
}

/**
 * Collect reachable nodes in order without infinite looping.
 */
export function collectOrderedNodes(state, maxSteps = 200) {
  const result = [];
  const seen = new Set();
  let currId = state.headId;
  let steps = 0;
  while (currId && !seen.has(currId) && steps < maxSteps) {
    const node = state.nodes.get(currId);
    if (!node) break;
    seen.add(currId);
    result.push(node);
    currId = node.nextId;
    steps += 1;
  }
  return result;
}

/**
 * Create an immutable visual snapshot of a linked or array-backed structure.
 */
export function createVisualSnapshot({
  mode,
  linkedState = null,
  arrayState = null,
  twoStackState = null,
  expressionState = null,
  highlights = {},
  pointerLabels = {},
  intermediate = false,
  memoryChanges = [],
  detachedNodes = [],
  deletedNodes = [],
}) {
  const nodes = [];
  if (linkedState) {
    const ordered = collectOrderedNodes(linkedState);
    const seenIds = new Set(ordered.map((n) => n.id));
    for (const node of ordered) {
      nodes.push({
        id: node.id,
        address: node.address,
        value: node.value,
        nextId: node.nextId,
        nextAddress: node.nextId && linkedState.nodes.has(node.nextId)
          ? linkedState.nodes.get(node.nextId).address
          : 'NULL',
        prevId: node.prevId,
        prevAddress: node.prevId && linkedState.nodes.has(node.prevId)
          ? linkedState.nodes.get(node.prevId).address
          : 'NULL',
        state: highlights[node.id] || 'normal',
        pointers: pointerLabels[node.id] ? [...pointerLabels[node.id]] : [],
      });
    }
    for (const extra of detachedNodes) {
      if (!seenIds.has(extra.id)) {
        nodes.push({
          id: extra.id,
          address: extra.address,
          value: extra.value,
          nextId: extra.nextId ?? null,
          nextAddress: extra.nextId && linkedState.nodes.has(extra.nextId)
            ? linkedState.nodes.get(extra.nextId).address
            : 'NULL',
          prevId: extra.prevId ?? null,
          prevAddress: extra.prevId && linkedState.nodes.has(extra.prevId)
            ? linkedState.nodes.get(extra.prevId).address
            : 'NULL',
          state: highlights[extra.id] || 'new',
          pointers: pointerLabels[extra.id] ? [...pointerLabels[extra.id]] : [],
          detached: true,
        });
      }
    }
    for (const del of deletedNodes) {
      nodes.push({
        id: del.id,
        address: del.address,
        value: del.value,
        nextId: null,
        nextAddress: 'NULL',
        prevId: null,
        prevAddress: 'NULL',
        state: 'deleted',
        pointers: pointerLabels[del.id] ? [...pointerLabels[del.id]] : [],
        deleted: true,
      });
    }
  }

  return Object.freeze({
    mode,
    nodes: Object.freeze(nodes),
    headId: linkedState?.headId ?? null,
    tailId: linkedState?.tailId ?? null,
    headAddress: linkedState?.headId && linkedState.nodes.has(linkedState.headId)
      ? linkedState.nodes.get(linkedState.headId).address
      : 'NULL',
    tailAddress: linkedState?.tailId && linkedState.nodes.has(linkedState.tailId)
      ? linkedState.nodes.get(linkedState.tailId).address
      : 'NULL',
    size: linkedState ? linkedState.size : (arrayState?.size ?? (twoStackState ? twoStackState.inStack.length + twoStackState.outStack.length : 0)),
    arrayState: arrayState
      ? Object.freeze({
          capacity: arrayState.capacity,
          size: arrayState.size,
          topIndex: arrayState.topIndex ?? -1,
          frontIndex: arrayState.frontIndex ?? -1,
          rearIndex: arrayState.rearIndex ?? -1,
          slots: Object.freeze(arrayState.slots.map((s) => Object.freeze({ ...s }))),
        })
      : null,
    twoStackState: twoStackState
      ? Object.freeze({
          inStack: Object.freeze([...twoStackState.inStack]),
          outStack: Object.freeze([...twoStackState.outStack]),
          transferringValue: twoStackState.transferringValue ?? null,
        })
      : null,
    expressionState: expressionState
      ? Object.freeze({
          tokens: Object.freeze([...expressionState.tokens]),
          activeIndex: expressionState.activeIndex ?? -1,
          stack: Object.freeze([...expressionState.stack]),
          output: expressionState.output ?? null,
          status: expressionState.status ?? 'running',
        })
      : null,
    intermediate,
    memoryChanges: Object.freeze([...memoryChanges]),
  });
}
