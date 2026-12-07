/**
 * @file contracts.js
 * Shared Data Structure Contracts, Resource Limits, and Operation Schemas for Phase 03.
 */

export const DS_LIMITS = Object.freeze({
  MAX_LINKED_NODES: 30,
  MAX_ARRAY_CAPACITY: 32,
  DEFAULT_ARRAY_CAPACITY: 8,
  MAX_OPERATION_SEQUENCE: 100,
  MAX_PARENTHESES_LENGTH: 100,
  MAX_POSTFIX_TOKENS: 50,
  MAX_FRAMES_PER_OP: 250,
  INT32_MIN: -2147483648,
  INT32_MAX: 2147483647,
});

export const DSMode = Object.freeze({
  SINGLY: 'singly',
  DOUBLY: 'doubly',
  CIRCULAR: 'circular',
  ARRAY_STACK: 'array-stack',
  LINKED_STACK: 'linked-stack',
  LINEAR_QUEUE: 'linear-queue',
  LINKED_QUEUE: 'linked-queue',
  CIRCULAR_QUEUE: 'circular-queue',
  TWO_STACK_QUEUE: 'two-stack-queue',
  ARRAY_DEQUE: 'array-deque',
  LINKED_DEQUE: 'linked-deque',
  EXPRESSION_STACK: 'expression-stack',
  POSTFIX_EVAL: 'postfix-eval',
});

export const DSCategory = Object.freeze({
  SINGLY_LINKED_LISTS: 'Singly Linked Lists',
  DOUBLY_LINKED_LISTS: 'Doubly Linked Lists',
  CIRCULAR_LINKED_LISTS: 'Circular Linked Lists',
  STACKS: 'Stacks',
  QUEUES: 'Queues',
  DEQUES: 'Deques',
  ADVANCED_LINKED_LISTS: 'Advanced Linked Lists',
});

export const DSOperationType = Object.freeze({
  INIT: 'init',
  TRAVERSE: 'traverse',
  TRAVERSE_FORWARD: 'traverse-forward',
  TRAVERSE_BACKWARD: 'traverse-backward',
  INSERT_BEGINNING: 'insert-beginning',
  INSERT_END: 'insert-end',
  INSERT_POSITION: 'insert-position',
  DELETE_BEGINNING: 'delete-beginning',
  DELETE_END: 'delete-end',
  DELETE_POSITION: 'delete-position',
  DELETE_VALUE: 'delete-value',
  SEARCH: 'search',
  REVERSE: 'reverse',
  DETECT_CYCLE: 'detect-cycle',
  PUSH: 'push',
  POP: 'pop',
  PEEK: 'peek',
  ENQUEUE: 'enqueue',
  DEQUEUE: 'dequeue',
  INSERT_FRONT: 'insert-front',
  INSERT_REAR: 'insert-rear',
  DELETE_FRONT: 'delete-front',
  DELETE_REAR: 'delete-rear',
  PEEK_FRONT: 'peek-front',
  PEEK_REAR: 'peek-rear',
  VALIDATE_PARENS: 'validate-parens',
  EVALUATE_POSTFIX: 'evaluate-postfix',
});

/**
 * Create a fresh, zeroed execution statistics object.
 * @returns {Record<string, number>}
 */
export function createEmptyDSStats() {
  return {
    comparisons: 0,
    pointerReads: 0,
    pointerWrites: 0,
    nodeVisits: 0,
    allocations: 0,
    releases: 0,
    pushes: 0,
    pops: 0,
    enqueues: 0,
    dequeues: 0,
    arrayReads: 0,
    arrayWrites: 0,
    transfers: 0,
  };
}

/**
 * Normalize an operation result across all modules.
 */
export function createOperationResult({
  ok = true,
  error = null,
  value = undefined,
  position = undefined,
  traversed = undefined,
  found = undefined,
  hasCycle = undefined,
  cycleEntry = undefined,
  cycleLength = undefined,
  valid = undefined,
  result = undefined,
} = {}) {
  const out = { ok };
  if (error !== null && error !== undefined) out.error = error;
  if (value !== undefined) out.value = value;
  if (position !== undefined) out.position = position;
  if (traversed !== undefined) out.traversed = traversed;
  if (found !== undefined) out.found = found;
  if (hasCycle !== undefined) out.hasCycle = hasCycle;
  if (cycleEntry !== undefined) out.cycleEntry = cycleEntry;
  if (cycleLength !== undefined) out.cycleLength = cycleLength;
  if (valid !== undefined) out.valid = valid;
  if (result !== undefined) out.result = result;
  return out;
}

/**
 * Validate a 32-bit signed integer value.
 */
export function isValidInt32(n) {
  return typeof n === 'number' && Number.isInteger(n) && n >= DS_LIMITS.INT32_MIN && n <= DS_LIMITS.INT32_MAX;
}

/**
 * Parse a comma-separated list of integers for linked/sequence initialization.
 */
export function parseIntegerList(raw, maxLen = DS_LIMITS.MAX_LINKED_NODES) {
  if (typeof raw !== 'string') return { ok: false, error: 'Input must be a string.' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, values: [] };
  const parts = trimmed.split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  if (parts.length > maxLen) {
    return { ok: false, error: `Input exceeds maximum of ${maxLen} elements.` };
  }
  const values = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) {
      return { ok: false, error: `Invalid integer value "${part}".` };
    }
    const num = Number(part);
    if (!isValidInt32(num)) {
      return { ok: false, error: `Value "${part}" is outside 32-bit signed integer range.` };
    }
    values.push(num);
  }
  return { ok: true, values };
}
