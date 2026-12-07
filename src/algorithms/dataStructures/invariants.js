/**
 * @file invariants.js
 * Reusable structural invariant validators for Phase 03 data structures.
 * Guards against infinite loops on malformed/cyclic structures.
 */

import { DSMode } from './contracts.js';

export function validateSinglyLinkedInvariants(state) {
  const errors = [];
  if (!state || !(state.nodes instanceof Map)) {
    return { valid: false, errors: ['Missing node map.'] };
  }
  if (state.size === 0) {
    if (state.headId !== null) errors.push('Empty list must have null head.');
    if (state.tailId !== null) errors.push('Empty list must have null tail.');
    return { valid: errors.length === 0, errors };
  }
  if (!state.headId || !state.nodes.has(state.headId)) {
    errors.push('Non-empty list must have a valid head node.');
  }
  const visited = new Set();
  let curr = state.headId;
  let last = null;
  let count = 0;
  const limit = state.nodes.size + 5;
  while (curr !== null && count <= limit) {
    if (visited.has(curr)) {
      errors.push(`Unintended cycle detected at ${curr}.`);
      break;
    }
    const node = state.nodes.get(curr);
    if (!node) {
      errors.push(`Dangling next reference to ${curr}.`);
      break;
    }
    visited.add(curr);
    last = curr;
    curr = node.nextId;
    count += 1;
  }
  if (count !== state.size) {
    errors.push(`Reachable node count (${count}) does not match logical size (${state.size}).`);
  }
  if (state.tailId !== undefined && state.tailId !== null && last !== state.tailId) {
    errors.push(`Tail (${state.tailId}) does not match last reachable node (${last}).`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateDoublyLinkedInvariants(state) {
  const base = validateSinglyLinkedInvariants(state);
  const errors = [...base.errors];
  if (state.size > 0 && state.headId && state.nodes.has(state.headId)) {
    const head = state.nodes.get(state.headId);
    if (head.prevId !== null) errors.push('Doubly linked list head.prev must be null.');
    if (state.tailId && state.nodes.has(state.tailId)) {
      const tail = state.nodes.get(state.tailId);
      if (tail.nextId !== null) errors.push('Doubly linked list tail.next must be null.');
    }
    const visited = new Set();
    let curr = state.headId;
    while (curr && !visited.has(curr)) {
      visited.add(curr);
      const node = state.nodes.get(curr);
      if (!node) break;
      if (node.nextId) {
        const nextNode = state.nodes.get(node.nextId);
        if (!nextNode) {
          errors.push(`Missing next node ${node.nextId}.`);
        } else if (nextNode.prevId !== node.id) {
          errors.push(`Broken reciprocal link between ${node.id} and ${nextNode.id}.`);
        }
      }
      curr = node.nextId;
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateCircularLinkedInvariants(state) {
  const errors = [];
  if (!state || !(state.nodes instanceof Map)) {
    return { valid: false, errors: ['Missing node map.'] };
  }
  if (state.size === 0) {
    if (state.headId !== null) errors.push('Empty circular list must have null head.');
    if (state.tailId !== null) errors.push('Empty circular list must have null tail.');
    return { valid: errors.length === 0, errors };
  }
  if (!state.headId || !state.nodes.has(state.headId)) {
    errors.push('Non-empty circular list must have a valid head.');
    return { valid: false, errors };
  }
  if (!state.tailId || !state.nodes.has(state.tailId)) {
    errors.push('Non-empty circular list must have a valid tail.');
    return { valid: false, errors };
  }
  const tail = state.nodes.get(state.tailId);
  if (tail.nextId !== state.headId) {
    errors.push('Circular list tail.next must point to head.');
  }
  const visited = new Set();
  let curr = state.headId;
  let count = 0;
  const limit = state.nodes.size + 5;
  while (curr && count < limit) {
    if (visited.has(curr)) break;
    const node = state.nodes.get(curr);
    if (!node) {
      errors.push(`Dangling next reference ${curr}.`);
      break;
    }
    visited.add(curr);
    curr = node.nextId;
    count += 1;
  }
  if (curr !== state.headId) {
    errors.push('Circular traversal did not return to head.');
  }
  if (count !== state.size) {
    errors.push(`Circular cycle length (${count}) does not match logical size (${state.size}).`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateArrayStackInvariants(arrayState) {
  const errors = [];
  if (!arrayState) return { valid: false, errors: ['Missing array state.'] };
  if (arrayState.size < 0 || arrayState.size > arrayState.capacity) {
    errors.push('Stack size out of bounds.');
  }
  if (arrayState.topIndex !== arrayState.size - 1) {
    errors.push(`topIndex (${arrayState.topIndex}) must equal size - 1 (${arrayState.size - 1}).`);
  }
  return { valid: errors.length === 0, errors };
}

export function validateLinearQueueInvariants(arrayState) {
  const errors = [];
  if (!arrayState) return { valid: false, errors: ['Missing queue state.'] };
  if (arrayState.size === 0) {
    if (arrayState.frontIndex !== -1 || arrayState.rearIndex !== -1) {
      errors.push('Empty linear queue must have front = -1 and rear = -1.');
    }
  } else {
    if (arrayState.frontIndex < 0 || arrayState.rearIndex >= arrayState.capacity || arrayState.frontIndex > arrayState.rearIndex) {
      errors.push('Linear queue front/rear indices out of range.');
    }
    if (arrayState.rearIndex - arrayState.frontIndex + 1 !== arrayState.size) {
      errors.push('Linear queue size does not match rear - front + 1.');
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateCircularBufferInvariants(arrayState) {
  const errors = [];
  if (!arrayState) return { valid: false, errors: ['Missing circular buffer state.'] };
  if (arrayState.size < 0 || arrayState.size > arrayState.capacity) {
    errors.push('Circular buffer size out of bounds.');
  }
  if (arrayState.size === 0) {
    if (arrayState.frontIndex !== -1 || arrayState.rearIndex !== -1) {
      errors.push('Empty circular buffer must have front = -1 and rear = -1.');
    }
  } else {
    const expectedRear = (arrayState.frontIndex + arrayState.size - 1) % arrayState.capacity;
    if (arrayState.rearIndex !== expectedRear) {
      errors.push(`Circular rear (${arrayState.rearIndex}) does not match expected (${expectedRear}).`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateStateInvariants(mode, { linkedState = null, arrayState = null } = {}) {
  switch (mode) {
    case DSMode.SINGLY:
    case DSMode.LINKED_STACK:
    case DSMode.LINKED_QUEUE:
      return validateSinglyLinkedInvariants(linkedState);
    case DSMode.DOUBLY:
    case DSMode.LINKED_DEQUE:
      return validateDoublyLinkedInvariants(linkedState);
    case DSMode.CIRCULAR:
      return validateCircularLinkedInvariants(linkedState);
    case DSMode.ARRAY_STACK:
      return validateArrayStackInvariants(arrayState);
    case DSMode.LINEAR_QUEUE:
      return validateLinearQueueInvariants(arrayState);
    case DSMode.CIRCULAR_QUEUE:
    case DSMode.ARRAY_DEQUE:
      return validateCircularBufferInvariants(arrayState);
    default:
      return { valid: true, errors: [] };
  }
}
