/**
 * @file operations.js
 * Unified Data Structure Session & Operation Sequence Runner.
 */

import { DSMode, DS_LIMITS } from './contracts.js';
import { buildLinkedState, createVisualSnapshot } from './nodeModel.js';
import { executeLinkedOperation } from './linkedOperations.js';
import { buildArrayState, executeLinearOperation } from './linearStructures.js';
import { getDataStructureById } from './catalogue.js';

const LINKED_MODES = new Set([DSMode.SINGLY, DSMode.DOUBLY, DSMode.CIRCULAR]);

export function createInitialStructureState(id, { values = [10, 20, 30, 40], capacity = DS_LIMITS.DEFAULT_ARRAY_CAPACITY, cycleEntryIndex = -1 } = {}) {
  const entry = getDataStructureById(id);
  if (!entry) throw new Error(`Unknown data structure id: ${id}`);
  const mode = entry.mode;

  if (LINKED_MODES.has(mode) || mode === DSMode.LINKED_STACK || mode === DSMode.LINKED_QUEUE || mode === DSMode.LINKED_DEQUE) {
    return buildLinkedState(values, {
      circular: mode === DSMode.CIRCULAR,
      cycleEntryIndex: id === 'floyd-cycle-detection' ? cycleEntryIndex : -1,
    });
  }
  if (mode === DSMode.TWO_STACK_QUEUE) {
    return { inStack: [...values], outStack: [] };
  }
  if (mode === DSMode.EXPRESSION_STACK || mode === DSMode.POSTFIX_EVAL) {
    return { expression: '' };
  }
  return buildArrayState(capacity, values, mode);
}

export function buildIdleFrame(id, state, description = 'Ready.') {
  const entry = getDataStructureById(id);
  const mode = entry.mode;
  let snapshot;
  if (LINKED_MODES.has(mode) || mode === DSMode.LINKED_STACK || mode === DSMode.LINKED_QUEUE || mode === DSMode.LINKED_DEQUE) {
    const ptrs = {};
    if (state.headId) ptrs[state.headId] = [mode === DSMode.LINKED_STACK ? 'top' : mode === DSMode.LINKED_QUEUE || mode === DSMode.LINKED_DEQUE ? 'front' : 'head'];
    if (state.tailId) {
      if (!ptrs[state.tailId]) ptrs[state.tailId] = [];
      if (mode !== DSMode.LINKED_STACK) {
        ptrs[state.tailId].push(mode === DSMode.LINKED_QUEUE || mode === DSMode.LINKED_DEQUE ? 'rear' : 'tail');
      }
    }
    snapshot = createVisualSnapshot({ mode, linkedState: state, pointerLabels: ptrs });
  } else if (mode === DSMode.TWO_STACK_QUEUE) {
    snapshot = createVisualSnapshot({ mode, twoStackState: state });
  } else if (mode === DSMode.EXPRESSION_STACK || mode === DSMode.POSTFIX_EVAL) {
    snapshot = createVisualSnapshot({
      mode,
      expressionState: { tokens: [], activeIndex: -1, stack: [], status: 'idle' },
    });
  } else {
    snapshot = createVisualSnapshot({ mode, arrayState: state });
  }

  return Object.freeze({
    stepIndex: 0,
    description,
    activeLine: null,
    intermediate: false,
    stats: Object.freeze({}),
    snapshot,
    result: null,
  });
}

export function executeStructureOperation(id, currentState, operation, payload = {}) {
  const entry = getDataStructureById(id);
  if (!entry) throw new Error(`Unknown data structure id: ${id}`);
  const mode = entry.mode;

  if (LINKED_MODES.has(mode)) {
    return executeLinkedOperation(mode, currentState, operation, payload);
  }
  return executeLinearOperation(mode, currentState, operation, payload);
}

/**
 * Execute a deterministic sequence of operations for testing & laboratory comparison.
 */
export function runOperationSequence(id, operations = [], initOptions = {}) {
  let state = createInitialStructureState(id, initOptions);
  const results = [];
  let totalStats = {};
  for (const op of operations) {
    const outcome = executeStructureOperation(id, state, op.type, op);
    state = outcome.nextState;
    results.push(outcome.result);
    const lastFrame = outcome.frames[outcome.frames.length - 1];
    if (lastFrame?.stats) {
      for (const [k, v] of Object.entries(lastFrame.stats)) {
        totalStats[k] = (totalStats[k] || 0) + v;
      }
    }
  }
  return { finalState: state, results, totalStats };
}
