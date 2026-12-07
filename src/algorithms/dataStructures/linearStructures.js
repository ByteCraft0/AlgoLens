/**
 * @file linearStructures.js
 * Implementations for Stacks, Queues, Deques, Balanced Parentheses, and Postfix Evaluation.
 */

import {
  DSMode,
  DSOperationType,
  DS_LIMITS,
  createOperationResult,
  isValidInt32,
} from './contracts.js';
import { createNodeRecord } from './nodeModel.js';
import { DSFrameBuilder } from './frameBuilder.js';
import { validateStateInvariants } from './invariants.js';

export function buildArrayState(capacity = DS_LIMITS.DEFAULT_ARRAY_CAPACITY, initialValues = [], mode = DSMode.ARRAY_STACK) {
  const cap = Math.max(1, Math.min(DS_LIMITS.MAX_ARRAY_CAPACITY, Number(capacity) || DS_LIMITS.DEFAULT_ARRAY_CAPACITY));
  const slots = Array.from({ length: cap }, (_, index) => ({
    index,
    value: null,
    occupied: false,
    state: 'empty',
  }));
  let size = 0;
  let topIndex = -1;
  let frontIndex = -1;
  let rearIndex = -1;

  const count = Math.min(initialValues.length, cap);
  for (let i = 0; i < count; i += 1) {
    slots[i] = { index: i, value: initialValues[i], occupied: true, state: 'occupied' };
    size += 1;
  }
  if (mode === DSMode.ARRAY_STACK) {
    topIndex = size - 1;
  } else if (size > 0) {
    frontIndex = 0;
    rearIndex = size - 1;
  }
  return { capacity: cap, size, topIndex, frontIndex, rearIndex, slots };
}

function cloneArrayState(s) {
  return {
    capacity: s.capacity,
    size: s.size,
    topIndex: s.topIndex,
    frontIndex: s.frontIndex,
    rearIndex: s.rearIndex,
    slots: s.slots.map((slot) => ({ ...slot })),
  };
}

function cloneLinkedState(state) {
  const nodes = new Map();
  for (const [k, v] of state.nodes.entries()) nodes.set(k, { ...v });
  return {
    nodes,
    headId: state.headId,
    tailId: state.tailId,
    size: state.size,
    nextNumericId: state.nextNumericId,
    circular: false,
  };
}

export function executeLinearOperation(mode, currentState, operation, payload = {}) {
  const fb = new DSFrameBuilder(mode);

  // =========================================================================
  // 1. ARRAY-BASED STACK
  // =========================================================================
  if (mode === DSMode.ARRAY_STACK) {
    const state = cloneArrayState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ arrayState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      const inv = validateStateInvariants(mode, { arrayState: state });
      if (!inv.valid) return fail(inv.errors.join('; '), line);
      fb.push({ arrayState: state, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.PUSH) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.', 2);
      if (state.size >= state.capacity) {
        return fail(`Stack overflow: capacity (${state.capacity}) reached.`, 3);
      }
      state.topIndex += 1;
      state.slots[state.topIndex] = { index: state.topIndex, value, occupied: true, state: 'new' };
      state.size += 1;
      fb.stats.pushes += 1;
      fb.stats.arrayWrites += 1;
      return commit(createOperationResult({ ok: true, value, position: state.topIndex }), `Pushed ${value} at top index ${state.topIndex}.`, 6);
    }
    if (operation === DSOperationType.POP) {
      if (state.size === 0) return fail('Stack underflow: stack is empty.', 9);
      const value = state.slots[state.topIndex].value;
      fb.stats.arrayReads += 1;
      fb.stats.pops += 1;
      state.slots[state.topIndex] = { index: state.topIndex, value: null, occupied: false, state: 'empty' };
      state.topIndex -= 1;
      state.size -= 1;
      return commit(createOperationResult({ ok: true, value }), `Popped ${value}; new top index is ${state.topIndex}.`, 11);
    }
    if (operation === DSOperationType.PEEK) {
      if (state.size === 0) return fail('Stack is empty; cannot peek.', 14);
      const value = state.slots[state.topIndex].value;
      fb.stats.arrayReads += 1;
      state.slots[state.topIndex].state = 'active';
      return commit(createOperationResult({ ok: true, value }), `Peeked top element ${value} at index ${state.topIndex}.`, 15);
    }
    return fail(`Unsupported array-stack operation "${operation}".`);
  }

  // =========================================================================
  // 2. LINKED STACK
  // =========================================================================
  if (mode === DSMode.LINKED_STACK) {
    const state = cloneLinkedState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ linkedState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      const ptrs = {};
      if (state.headId) ptrs[state.headId] = ['top'];
      fb.push({ linkedState: state, pointerLabels: ptrs, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.PUSH) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.size >= DS_LIMITS.MAX_LINKED_NODES) {
        return fail(`Browser visualization limit (${DS_LIMITS.MAX_LINKED_NODES} nodes) reached.`);
      }
      const node = createNodeRecord(state.nextNumericId++, value, state.headId, null);
      fb.stats.allocations += 1;
      fb.stats.pointerWrites += 1;
      fb.stats.pushes += 1;
      state.nodes.set(node.id, node);
      state.headId = node.id;
      if (!state.tailId) state.tailId = node.id;
      state.size += 1;
      return commit(createOperationResult({ ok: true, value }), `Allocated ${node.id} (${value}) and updated top.`, 5);
    }
    if (operation === DSOperationType.POP) {
      if (state.size === 0) return fail('Stack underflow: linked stack is empty.', 8);
      const topNode = state.nodes.get(state.headId);
      state.headId = topNode.nextId;
      if (!state.headId) state.tailId = null;
      state.nodes.delete(topNode.id);
      state.size -= 1;
      fb.stats.releases += 1;
      fb.stats.pops += 1;
      fb.push({
        linkedState: state,
        deletedNodes: [topNode],
        intermediate: true,
        memoryChanges: [{ type: 'free', nodeId: topNode.id, address: topNode.address, detail: `value=${topNode.value}` }],
        description: `Popped and released ${topNode.id} (${topNode.value}).`,
        activeLine: 11,
      });
      return commit(createOperationResult({ ok: true, value: topNode.value }), `Popped ${topNode.value} from linked stack.`, 12);
    }
    if (operation === DSOperationType.PEEK) {
      if (state.size === 0) return fail('Linked stack is empty.', 15);
      const topNode = state.nodes.get(state.headId);
      fb.stats.pointerReads += 1;
      return commit(createOperationResult({ ok: true, value: topNode.value }), `Top element is ${topNode.value}.`, 16);
    }
    return fail(`Unsupported linked-stack operation "${operation}".`);
  }

  // =========================================================================
  // 3. BALANCED PARENTHESES
  // =========================================================================
  if (mode === DSMode.EXPRESSION_STACK) {
    const expr = typeof payload.expression === 'string' ? payload.expression : '';
    if (expr.length > DS_LIMITS.MAX_PARENTHESES_LENGTH) {
      const res = createOperationResult({ ok: false, error: `Expression exceeds maximum length of ${DS_LIMITS.MAX_PARENTHESES_LENGTH} characters.` });
      fb.push({ expressionState: { tokens: [], activeIndex: -1, stack: [], status: 'error' }, description: res.error, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    }

    const chars = expr.split('');
    const stack = [];
    const pairs = { ')': '(', ']': '[', '}': '{' };
    const openers = new Set(['(', '[', '{']);

    for (let i = 0; i < chars.length; i += 1) {
      const ch = chars[i];
      if (openers.has(ch)) {
        stack.push(ch);
        fb.stats.pushes += 1;
        fb.push({
          expressionState: { tokens: chars, activeIndex: i, stack: [...stack], status: 'running' },
          description: `Index ${i}: push opening '${ch}' onto stack.`,
          activeLine: 5,
        });
      } else if (pairs[ch]) {
        fb.stats.comparisons += 1;
        if (stack.length === 0) {
          const res = createOperationResult({ ok: true, valid: false, error: `Premature closing '${ch}' at index ${i}.` });
          fb.push({
            expressionState: { tokens: chars, activeIndex: i, stack: [...stack], output: false, status: 'invalid' },
            description: `Index ${i}: premature closing '${ch}' with empty stack.`,
            activeLine: 8,
            result: res,
          });
          return { committed: true, nextState: currentState, frames: fb.getFrames(), result: res };
        }
        const top = stack.pop();
        fb.stats.pops += 1;
        if (top !== pairs[ch]) {
          const res = createOperationResult({ ok: true, valid: false, error: `Mismatched '${top}' and '${ch}' at index ${i}.` });
          fb.push({
            expressionState: { tokens: chars, activeIndex: i, stack: [...stack], output: false, status: 'invalid' },
            description: `Index ${i}: mismatched '${top}' vs '${ch}'.`,
            activeLine: 10,
            result: res,
          });
          return { committed: true, nextState: currentState, frames: fb.getFrames(), result: res };
        }
        fb.push({
          expressionState: { tokens: chars, activeIndex: i, stack: [...stack], status: 'running' },
          description: `Index ${i}: matched '${top}' with '${ch}' and popped.`,
          activeLine: 11,
        });
      } else {
        fb.push({
          expressionState: { tokens: chars, activeIndex: i, stack: [...stack], status: 'running' },
          description: `Index ${i}: ignore non-bracket character '${ch}'.`,
          activeLine: 4,
        });
      }
    }

    const isValid = stack.length === 0;
    const res = createOperationResult({
      ok: true,
      valid: isValid,
      ...(isValid ? {} : { error: `Unclosed opening bracket(s): ${stack.join('')}` }),
    });
    fb.push({
      expressionState: { tokens: chars, activeIndex: chars.length, stack: [...stack], output: isValid, status: isValid ? 'valid' : 'invalid' },
      description: isValid ? 'Expression is balanced (stack empty).' : `Unclosed brackets remain: [${stack.join(', ')}].`,
      activeLine: 14,
      result: res,
    });
    return { committed: true, nextState: currentState, frames: fb.getFrames(), result: res };
  }

  // =========================================================================
  // 4. POSTFIX EVALUATION
  // =========================================================================
  if (mode === DSMode.POSTFIX_EVAL) {
    const expr = typeof payload.expression === 'string' ? payload.expression.trim() : '';
    if (!expr) {
      const res = createOperationResult({ ok: false, error: 'Postfix expression cannot be empty.' });
      fb.push({ expressionState: { tokens: [], activeIndex: -1, stack: [], status: 'error' }, description: res.error, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    }
    const tokens = expr.split(/\s+/);
    if (tokens.length > DS_LIMITS.MAX_POSTFIX_TOKENS) {
      const res = createOperationResult({ ok: false, error: `Expression exceeds maximum of ${DS_LIMITS.MAX_POSTFIX_TOKENS} tokens.` });
      fb.push({ expressionState: { tokens, activeIndex: -1, stack: [], status: 'error' }, description: res.error, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    }

    const stack = [];
    const ops = new Set(['+', '-', '*', '/']);
    const failEval = (idx, err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({
        expressionState: { tokens, activeIndex: idx, stack: [...stack], status: 'error' },
        description: `Error: ${err}`,
        activeLine: line,
        result: res,
      });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };

    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i];
      if (/^-?\d+$/.test(tok)) {
        const val = Number(tok);
        if (!isValidInt32(val)) return failEval(i, `Operand "${tok}" out of 32-bit signed integer range.`, 4);
        stack.push(val);
        fb.stats.pushes += 1;
        fb.push({
          expressionState: { tokens, activeIndex: i, stack: [...stack], status: 'running' },
          description: `Token '${tok}': push operand ${val} onto stack.`,
          activeLine: 6,
        });
      } else if (ops.has(tok)) {
        if (stack.length < 2) {
          return failEval(i, `Insufficient operands for operator '${tok}'.`, 8);
        }
        const right = stack.pop();
        const left = stack.pop();
        fb.stats.pops += 2;
        if (tok === '/' && right === 0) {
          return failEval(i, 'Division by zero.', 10);
        }
        let val;
        if (tok === '+') val = left + right;
        else if (tok === '-') val = left - right;
        else if (tok === '*') val = left * right;
        else val = Math.trunc(left / right);

        if (!isValidInt32(val)) {
          return failEval(i, `Arithmetic overflow evaluating ${left} ${tok} ${right}.`, 12);
        }
        stack.push(val);
        fb.stats.pushes += 1;
        fb.push({
          expressionState: { tokens, activeIndex: i, stack: [...stack], status: 'running' },
          description: `Evaluate ${left} ${tok} ${right} = ${val}; push ${val}.`,
          activeLine: 13,
        });
      } else {
        return failEval(i, `Invalid or unsupported token "${tok}".`, 15);
      }
    }

    if (stack.length !== 1) {
      return failEval(tokens.length - 1, `Extra operands remain on stack (${stack.length} values).`, 17);
    }

    const finalVal = stack[0];
    const res = createOperationResult({ ok: true, result: finalVal });
    fb.push({
      expressionState: { tokens, activeIndex: tokens.length, stack: [...stack], output: finalVal, status: 'valid' },
      description: `Postfix evaluation complete: result = ${finalVal}.`,
      activeLine: 18,
      result: res,
    });
    return { committed: true, nextState: currentState, frames: fb.getFrames(), result: res };
  }

  // =========================================================================
  // 5. LINEAR ARRAY QUEUE (non-circular)
  // =========================================================================
  if (mode === DSMode.LINEAR_QUEUE) {
    const state = cloneArrayState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ arrayState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      fb.push({ arrayState: state, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.ENQUEUE) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.rearIndex >= state.capacity - 1) {
        return fail('Linear queue overflow: rear reached end of fixed array (freed front slots cannot be reused without reset).', 3);
      }
      if (state.size === 0) state.frontIndex = 0;
      state.rearIndex += 1;
      state.slots[state.rearIndex] = { index: state.rearIndex, value, occupied: true, state: 'new' };
      state.size += 1;
      fb.stats.enqueues += 1;
      fb.stats.arrayWrites += 1;
      return commit(createOperationResult({ ok: true, value, position: state.rearIndex }), `Enqueued ${value} at rear index ${state.rearIndex}.`, 6);
    }
    if (operation === DSOperationType.DEQUEUE) {
      if (state.size === 0) return fail('Queue underflow: linear queue is empty.', 9);
      const value = state.slots[state.frontIndex].value;
      fb.stats.arrayReads += 1;
      fb.stats.dequeues += 1;
      state.slots[state.frontIndex] = { index: state.frontIndex, value: null, occupied: false, state: 'consumed' };
      state.size -= 1;
      if (state.size === 0) {
        state.frontIndex = -1;
        state.rearIndex = -1;
      } else {
        state.frontIndex += 1;
      }
      return commit(createOperationResult({ ok: true, value }), `Dequeued ${value}; front is now ${state.frontIndex}.`, 12);
    }
    if (operation === DSOperationType.PEEK) {
      if (state.size === 0) return fail('Linear queue is empty.', 15);
      const value = state.slots[state.frontIndex].value;
      fb.stats.arrayReads += 1;
      return commit(createOperationResult({ ok: true, value }), `Front element is ${value} at index ${state.frontIndex}.`, 16);
    }
    return fail(`Unsupported linear-queue operation "${operation}".`);
  }

  // =========================================================================
  // 6. LINKED QUEUE
  // =========================================================================
  if (mode === DSMode.LINKED_QUEUE) {
    const state = cloneLinkedState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ linkedState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      const ptrs = {};
      if (state.headId) ptrs[state.headId] = ['front'];
      if (state.tailId) {
        if (!ptrs[state.tailId]) ptrs[state.tailId] = [];
        ptrs[state.tailId].push('rear');
      }
      fb.push({ linkedState: state, pointerLabels: ptrs, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.ENQUEUE) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.size >= DS_LIMITS.MAX_LINKED_NODES) {
        return fail(`Browser visualization limit (${DS_LIMITS.MAX_LINKED_NODES} nodes) reached.`);
      }
      const node = createNodeRecord(state.nextNumericId++, value, null, null);
      fb.stats.allocations += 1;
      fb.stats.enqueues += 1;
      state.nodes.set(node.id, node);
      if (state.size === 0) {
        state.headId = node.id;
        state.tailId = node.id;
      } else {
        state.nodes.get(state.tailId).nextId = node.id;
        state.tailId = node.id;
        fb.stats.pointerWrites += 1;
      }
      state.size += 1;
      return commit(createOperationResult({ ok: true, value }), `Enqueued ${value} at rear (${node.id}).`, 6);
    }
    if (operation === DSOperationType.DEQUEUE) {
      if (state.size === 0) return fail('Queue underflow: linked queue is empty.', 9);
      const frontNode = state.nodes.get(state.headId);
      state.headId = frontNode.nextId;
      if (!state.headId) state.tailId = null;
      state.nodes.delete(frontNode.id);
      state.size -= 1;
      fb.stats.releases += 1;
      fb.stats.dequeues += 1;
      fb.push({
        linkedState: state,
        deletedNodes: [frontNode],
        intermediate: true,
        memoryChanges: [{ type: 'free', nodeId: frontNode.id, address: frontNode.address, detail: `value=${frontNode.value}` }],
        description: `Dequeued and released front node ${frontNode.id} (${frontNode.value}).`,
        activeLine: 12,
      });
      return commit(createOperationResult({ ok: true, value: frontNode.value }), `Dequeued ${frontNode.value}.`, 13);
    }
    if (operation === DSOperationType.PEEK) {
      if (state.size === 0) return fail('Linked queue is empty.', 16);
      const frontNode = state.nodes.get(state.headId);
      fb.stats.pointerReads += 1;
      return commit(createOperationResult({ ok: true, value: frontNode.value }), `Front element is ${frontNode.value}.`, 17);
    }
    return fail(`Unsupported linked-queue operation "${operation}".`);
  }

  // =========================================================================
  // 7. CIRCULAR QUEUE
  // =========================================================================
  if (mode === DSMode.CIRCULAR_QUEUE) {
    const state = cloneArrayState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ arrayState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      fb.push({ arrayState: state, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.ENQUEUE) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.size >= state.capacity) return fail(`Circular queue overflow: capacity (${state.capacity}) reached.`, 3);
      if (state.size === 0) {
        state.frontIndex = 0;
        state.rearIndex = 0;
      } else {
        state.rearIndex = (state.rearIndex + 1) % state.capacity;
      }
      state.slots[state.rearIndex] = { index: state.rearIndex, value, occupied: true, state: 'new' };
      state.size += 1;
      fb.stats.enqueues += 1;
      fb.stats.arrayWrites += 1;
      return commit(createOperationResult({ ok: true, value, position: state.rearIndex }), `Enqueued ${value} at slot ${state.rearIndex} (modular wrap).`, 7);
    }
    if (operation === DSOperationType.DEQUEUE) {
      if (state.size === 0) return fail('Circular queue underflow: empty.', 10);
      const value = state.slots[state.frontIndex].value;
      fb.stats.arrayReads += 1;
      fb.stats.dequeues += 1;
      state.slots[state.frontIndex] = { index: state.frontIndex, value: null, occupied: false, state: 'empty' };
      state.size -= 1;
      if (state.size === 0) {
        state.frontIndex = -1;
        state.rearIndex = -1;
      } else {
        state.frontIndex = (state.frontIndex + 1) % state.capacity;
      }
      return commit(createOperationResult({ ok: true, value }), `Dequeued ${value}; front wrapped to ${state.frontIndex}.`, 14);
    }
    if (operation === DSOperationType.PEEK) {
      if (state.size === 0) return fail('Circular queue is empty.', 17);
      const value = state.slots[state.frontIndex].value;
      fb.stats.arrayReads += 1;
      return commit(createOperationResult({ ok: true, value }), `Front element is ${value} at slot ${state.frontIndex}.`, 18);
    }
    return fail(`Unsupported circular-queue operation "${operation}".`);
  }

  // =========================================================================
  // 8. QUEUE USING TWO STACKS
  // =========================================================================
  if (mode === DSMode.TWO_STACK_QUEUE) {
    const state = {
      inStack: [...currentState.inStack],
      outStack: [...currentState.outStack],
    };
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ twoStackState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.ENQUEUE) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.inStack.length + state.outStack.length >= DS_LIMITS.MAX_LINKED_NODES) {
        return fail(`Browser limit (${DS_LIMITS.MAX_LINKED_NODES} items) reached.`);
      }
      state.inStack.push(value);
      fb.stats.pushes += 1;
      fb.stats.enqueues += 1;
      const res = createOperationResult({ ok: true, value });
      fb.push({ twoStackState: state, description: `Enqueued ${value} onto inStack.`, activeLine: 4, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    }

    if (operation === DSOperationType.DEQUEUE || operation === DSOperationType.PEEK) {
      if (state.inStack.length === 0 && state.outStack.length === 0) {
        return fail('Queue is empty.', 7);
      }
      if (state.outStack.length === 0) {
        while (state.inStack.length > 0) {
          const moved = state.inStack.pop();
          state.outStack.push(moved);
          fb.stats.pops += 1;
          fb.stats.pushes += 1;
          fb.stats.transfers += 1;
          fb.push({
            twoStackState: { inStack: state.inStack, outStack: state.outStack, transferringValue: moved },
            intermediate: true,
            description: `Transfer ${moved} from inStack to outStack.`,
            activeLine: 10,
          });
        }
      }
      if (operation === DSOperationType.PEEK) {
        const val = state.outStack[state.outStack.length - 1];
        const res = createOperationResult({ ok: true, value: val });
        fb.push({ twoStackState: state, description: `Peeked front element ${val} from outStack.`, activeLine: 13, result: res });
        return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
      }
      const val = state.outStack.pop();
      fb.stats.pops += 1;
      fb.stats.dequeues += 1;
      const res = createOperationResult({ ok: true, value: val });
      fb.push({ twoStackState: state, description: `Dequeued ${val} from outStack.`, activeLine: 15, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    }
    return fail(`Unsupported two-stack-queue operation "${operation}".`);
  }

  // =========================================================================
  // 9. ARRAY DEQUE (Circular)
  // =========================================================================
  if (mode === DSMode.ARRAY_DEQUE) {
    const state = cloneArrayState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ arrayState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      fb.push({ arrayState: state, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.INSERT_FRONT || operation === DSOperationType.INSERT_REAR) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.size >= state.capacity) return fail(`Deque overflow: capacity (${state.capacity}) reached.`, 3);
      if (state.size === 0) {
        state.frontIndex = 0;
        state.rearIndex = 0;
      } else if (operation === DSOperationType.INSERT_FRONT) {
        state.frontIndex = (state.frontIndex - 1 + state.capacity) % state.capacity;
      } else {
        state.rearIndex = (state.rearIndex + 1) % state.capacity;
      }
      const targetIdx = operation === DSOperationType.INSERT_FRONT ? state.frontIndex : state.rearIndex;
      state.slots[targetIdx] = { index: targetIdx, value, occupied: true, state: 'new' };
      state.size += 1;
      fb.stats.arrayWrites += 1;
      return commit(createOperationResult({ ok: true, value, position: targetIdx }), `Inserted ${value} at ${operation === DSOperationType.INSERT_FRONT ? 'front' : 'rear'} slot ${targetIdx}.`, 7);
    }
    if (operation === DSOperationType.DELETE_FRONT || operation === DSOperationType.DELETE_REAR) {
      if (state.size === 0) return fail('Deque underflow: empty.', 10);
      const isFront = operation === DSOperationType.DELETE_FRONT;
      const targetIdx = isFront ? state.frontIndex : state.rearIndex;
      const value = state.slots[targetIdx].value;
      fb.stats.arrayReads += 1;
      state.slots[targetIdx] = { index: targetIdx, value: null, occupied: false, state: 'empty' };
      state.size -= 1;
      if (state.size === 0) {
        state.frontIndex = -1;
        state.rearIndex = -1;
      } else if (isFront) {
        state.frontIndex = (state.frontIndex + 1) % state.capacity;
      } else {
        state.rearIndex = (state.rearIndex - 1 + state.capacity) % state.capacity;
      }
      return commit(createOperationResult({ ok: true, value }), `Deleted ${value} from ${isFront ? 'front' : 'rear'}.`, 14);
    }
    if (operation === DSOperationType.PEEK_FRONT || operation === DSOperationType.PEEK_REAR) {
      if (state.size === 0) return fail('Deque is empty.', 17);
      const idx = operation === DSOperationType.PEEK_FRONT ? state.frontIndex : state.rearIndex;
      const value = state.slots[idx].value;
      fb.stats.arrayReads += 1;
      return commit(createOperationResult({ ok: true, value }), `Peeked ${operation === DSOperationType.PEEK_FRONT ? 'front' : 'rear'}: ${value}.`, 18);
    }
    return fail(`Unsupported array-deque operation "${operation}".`);
  }

  // =========================================================================
  // 10. LINKED DEQUE (Doubly Linked)
  // =========================================================================
  if (mode === DSMode.LINKED_DEQUE) {
    const state = cloneLinkedState(currentState);
    const fail = (err, line) => {
      const res = createOperationResult({ ok: false, error: err });
      fb.push({ linkedState: currentState, description: `Rejected: ${err}`, activeLine: line, result: res });
      return { committed: false, nextState: currentState, frames: fb.getFrames(), result: res };
    };
    const commit = (res, desc, line) => {
      const inv = validateStateInvariants(DSMode.DOUBLY, { linkedState: state });
      if (!inv.valid) return fail(inv.errors.join('; '), line);
      const ptrs = {};
      if (state.headId) ptrs[state.headId] = ['front'];
      if (state.tailId) {
        if (!ptrs[state.tailId]) ptrs[state.tailId] = [];
        ptrs[state.tailId].push('rear');
      }
      fb.push({ linkedState: state, pointerLabels: ptrs, description: desc, activeLine: line, result: res });
      return { committed: true, nextState: state, frames: fb.getFrames(), result: res };
    };

    if (operation === DSOperationType.INSERT_FRONT || operation === DSOperationType.INSERT_REAR) {
      const value = Number(payload.value);
      if (!isValidInt32(value)) return fail('Value must be a valid 32-bit integer.');
      if (state.size >= DS_LIMITS.MAX_LINKED_NODES) {
        return fail(`Browser visualization limit (${DS_LIMITS.MAX_LINKED_NODES} nodes) reached.`);
      }
      const node = createNodeRecord(state.nextNumericId++, value, null, null);
      fb.stats.allocations += 1;
      state.nodes.set(node.id, node);
      if (state.size === 0) {
        state.headId = node.id;
        state.tailId = node.id;
      } else if (operation === DSOperationType.INSERT_FRONT) {
        node.nextId = state.headId;
        state.nodes.get(state.headId).prevId = node.id;
        state.headId = node.id;
        fb.stats.pointerWrites += 2;
      } else {
        node.prevId = state.tailId;
        state.nodes.get(state.tailId).nextId = node.id;
        state.tailId = node.id;
        fb.stats.pointerWrites += 2;
      }
      state.size += 1;
      return commit(createOperationResult({ ok: true, value }), `Inserted ${value} at ${operation === DSOperationType.INSERT_FRONT ? 'front' : 'rear'} (${node.id}).`, 7);
    }
    if (operation === DSOperationType.DELETE_FRONT || operation === DSOperationType.DELETE_REAR) {
      if (state.size === 0) return fail('Deque underflow: empty.', 10);
      const isFront = operation === DSOperationType.DELETE_FRONT;
      const target = isFront ? state.nodes.get(state.headId) : state.nodes.get(state.tailId);
      if (state.size === 1) {
        state.headId = null;
        state.tailId = null;
      } else if (isFront) {
        state.headId = target.nextId;
        state.nodes.get(state.headId).prevId = null;
        fb.stats.pointerWrites += 1;
      } else {
        state.tailId = target.prevId;
        state.nodes.get(state.tailId).nextId = null;
        fb.stats.pointerWrites += 1;
      }
      state.nodes.delete(target.id);
      state.size -= 1;
      fb.stats.releases += 1;
      fb.push({
        linkedState: state,
        deletedNodes: [target],
        intermediate: true,
        memoryChanges: [{ type: 'free', nodeId: target.id, address: target.address, detail: `value=${target.value}` }],
        description: `Released ${target.id} (${target.value}) from ${isFront ? 'front' : 'rear'}.`,
        activeLine: 14,
      });
      return commit(createOperationResult({ ok: true, value: target.value }), `Deleted ${target.value} from ${isFront ? 'front' : 'rear'}.`, 15);
    }
    if (operation === DSOperationType.PEEK_FRONT || operation === DSOperationType.PEEK_REAR) {
      if (state.size === 0) return fail('Deque is empty.', 18);
      const target = operation === DSOperationType.PEEK_FRONT
        ? state.nodes.get(state.headId)
        : state.nodes.get(state.tailId);
      fb.stats.pointerReads += 1;
      return commit(createOperationResult({ ok: true, value: target.value }), `Peeked ${operation === DSOperationType.PEEK_FRONT ? 'front' : 'rear'}: ${target.value}.`, 19);
    }
    return fail(`Unsupported linked-deque operation "${operation}".`);
  }

  return {
    committed: false,
    nextState: currentState,
    frames: [],
    result: createOperationResult({ ok: false, error: `Unsupported mode "${mode}".` }),
  };
}
