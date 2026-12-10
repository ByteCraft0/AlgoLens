/**
 * @file frameValidator.js
 * Frame verification, sanitization, immutability, and safety bounds.
 */

import { OperationType, OPERATION_SEMANTICS } from './types.js';

export const MAX_EXECUTION_FRAMES = 5000;
export const VALID_OPERATION_TYPES = new Set(Object.values(OperationType));

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

/**
 * Recursively deep freeze an object to guarantee immutable historical execution frames.
 * @template T
 * @param {T} obj
 * @returns {Readonly<T>}
 */
export function deepFreeze(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  Object.freeze(obj);
  for (const key of Object.getOwnPropertyNames(obj)) {
    const value = obj[key];
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
  return obj;
}

/**
 * Validates and sanitizes a single execution frame.
 * @param {any} frame
 * @param {number} expectedIndex
 * @returns {import('./types.js').ExecutionFrame}
 */
export function sanitizeFrame(frame, expectedIndex) {
  if (!frame || typeof frame !== 'object') {
    return deepFreeze({
      stepIndex: expectedIndex,
      operationType: OperationType.INIT,
      state: [],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [],
      candidateIds: [],
      explanation: 'Empty or malformed execution frame recovered safely.',
      codeLine: null,
      stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0 },
      metadata: {},
    });
  }

  const sanitized = {
    stepIndex: typeof frame.stepIndex === 'number' ? frame.stepIndex : expectedIndex,
    operationType: frame.operationType || OperationType.INIT,
    state: frame.state !== undefined ? frame.state : EMPTY_ARRAY,
    activeIds: Array.isArray(frame.activeIds) && frame.activeIds.length > 0 ? [...frame.activeIds] : EMPTY_ARRAY,
    comparisonIds:
      Array.isArray(frame.comparisonIds) && frame.comparisonIds.length > 0
        ? [...frame.comparisonIds]
        : EMPTY_ARRAY,
    modifiedIds:
      Array.isArray(frame.modifiedIds) && frame.modifiedIds.length > 0
        ? [...frame.modifiedIds]
        : EMPTY_ARRAY,
    finalizedIds:
      Array.isArray(frame.finalizedIds) && frame.finalizedIds.length > 0
        ? [...frame.finalizedIds]
        : EMPTY_ARRAY,
    candidateIds:
      Array.isArray(frame.candidateIds) && frame.candidateIds.length > 0
        ? [...frame.candidateIds]
        : EMPTY_ARRAY,
    explanation: typeof frame.explanation === 'string' ? frame.explanation : 'Step executed.',
    codeLine: typeof frame.codeLine === 'number' ? frame.codeLine : null,
    stats: {
      comparisons: Number(frame.stats?.comparisons) || 0,
      swaps: Number(frame.stats?.swaps) || 0,
      reads: Number(frame.stats?.reads) || 0,
      writes: Number(frame.stats?.writes) || 0,
      ...(frame.stats?.custom ? { custom: { ...frame.stats.custom } } : {}),
    },
    metadata:
      frame.metadata && typeof frame.metadata === 'object' && Object.keys(frame.metadata).length > 0
        ? { ...frame.metadata }
        : EMPTY_OBJECT,
  };

  return deepFreeze(sanitized);
}

/**
 * Validates a generated list of frames from an algorithm adapter.
 * @param {any[]} rawFrames
 * @returns {import('./types.js').ExecutionFrame[]}
 */
export function validateFrames(rawFrames) {
  if (!Array.isArray(rawFrames) || rawFrames.length === 0) {
    // Generate a default initial frame
    return [
      deepFreeze({
        stepIndex: 0,
        operationType: OperationType.INIT,
        state: [],
        activeIds: [],
        comparisonIds: [],
        modifiedIds: [],
        finalizedIds: [],
        candidateIds: [],
        explanation: 'Initial idle state (no frames provided).',
        codeLine: 1,
        stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0 },
        metadata: {},
      }),
    ];
  }

  // Cap frames to MAX_EXECUTION_FRAMES for safety
  const safeFrames = rawFrames.slice(0, MAX_EXECUTION_FRAMES);
  if (rawFrames.length > MAX_EXECUTION_FRAMES) {
    console.warn(`[AlgoLens Engine] Frame list capped from ${rawFrames.length} to ${MAX_EXECUTION_FRAMES} frames.`);
  }

  return safeFrames.map((f, idx) => sanitizeFrame(f, idx));
}

/**
 * Validates an algorithm adapter contract.
 * @param {any} adapter
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateAdapter(adapter) {
  const errors = [];
  if (!adapter || typeof adapter !== 'object') {
    return { valid: false, errors: ['Adapter must be a non-null object.'] };
  }

  if (typeof adapter.id !== 'string' || !adapter.id.trim()) {
    errors.push('Adapter requires a valid string id.');
  }
  if (typeof adapter.name !== 'string' || !adapter.name.trim()) {
    errors.push('Adapter requires a valid string name.');
  }
  if (typeof adapter.category !== 'string') {
    errors.push('Adapter requires a category string.');
  }
  if (typeof adapter.validateInput !== 'function') {
    errors.push('Adapter requires a validateInput(input) function.');
  }
  if (typeof adapter.generateFrames !== 'function') {
    errors.push('Adapter requires a generateFrames(input) function.');
  }
  if (!adapter.complexity || typeof adapter.complexity !== 'object') {
    errors.push('Adapter requires a complexity metadata object.');
  }
  if (!adapter.code || typeof adapter.code !== 'object') {
    errors.push('Adapter requires source code representations.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates semantic correctness of a validated ExecutionFrame list for contract verification.
 * Checks stepIndex contiguity, known OperationType values, non-negative monotonic core stats,
 * frozen immutability, and absence of non-finite numeric state elements.
 * @param {import('./types.js').ExecutionFrame[]} frames
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateFrameSemantics(frames) {
  const errors = [];
  if (!Array.isArray(frames) || frames.length === 0) {
    return { valid: false, errors: ['Frame sequence must be a non-empty array.'] };
  }

  let prevStats = { comparisons: 0, swaps: 0, reads: 0, writes: 0 };

  frames.forEach((frame, idx) => {
    if (!frame || typeof frame !== 'object') {
      errors.push(`Frame[${idx}] is not a valid object.`);
      return;
    }
    if (!Object.isFrozen(frame)) {
      errors.push(`Frame[${idx}] must be immutable (frozen).`);
    }
    if (frame.stepIndex !== idx) {
      errors.push(`Frame[${idx}] has non-contiguous stepIndex ${frame.stepIndex}.`);
    }
    if (!VALID_OPERATION_TYPES.has(frame.operationType) || !OPERATION_SEMANTICS[frame.operationType]) {
      errors.push(`Frame[${idx}] has unrecognized operationType "${frame.operationType}".`);
    }
    if (Array.isArray(frame.state)) {
      for (let i = 0; i < frame.state.length; i++) {
        const val = frame.state[i];
        if (typeof val === 'number' && !Number.isFinite(val)) {
          errors.push(`Frame[${idx}].state[${i}] is non-finite (${val}).`);
        } else if (Array.isArray(val)) {
          for (let j = 0; j < val.length; j++) {
            if (typeof val[j] === 'number' && !Number.isFinite(val[j])) {
              errors.push(`Frame[${idx}].state[${i}][${j}] is non-finite (${val[j]}).`);
            }
          }
        }
      }
    }
    const tpMeta = frame.metadata?.twoPointer;
    if (frame.operationType === OperationType.WINDOW_UPDATE) {
      const { start, end, panel } = frame.metadata;
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start ||
          end > frame.state.length || panel?.length !== end - start) {
        errors.push(`Frame[${idx}] contains invalid sliding-window boundaries.`);
      }
      for (const [name, value] of Object.entries(frame.stats.custom || {})) {
        if (!Number.isInteger(value) || value < (frames[idx - 1]?.stats.custom?.[name] ?? 0)) {
          errors.push(`Frame[${idx}] contains an invalid cumulative ${name} counter.`);
        }
      }
    }
    if (tpMeta && typeof tpMeta === 'object') {
      for (const arrayKey of ['outputArray', 'arrayA', 'arrayB', 'waterLevels']) {
        const arr = tpMeta[arrayKey];
        if (Array.isArray(arr)) {
          for (let j = 0; j < arr.length; j++) {
            if (typeof arr[j] === 'number' && !Number.isFinite(arr[j])) {
              errors.push(`Frame[${idx}].metadata.twoPointer.${arrayKey}[${j}] is non-finite (${arr[j]}).`);
            }
          }
        }
      }
    }
    const s = frame.stats || {};
    for (const metric of ['comparisons', 'swaps', 'reads', 'writes']) {
      const val = Number(s[metric]);
      if (!Number.isFinite(val) || val < 0) {
        errors.push(`Frame[${idx}].stats.${metric} must be finite and >= 0 (got ${s[metric]}).`);
      } else if (val < prevStats[metric]) {
        errors.push(`Frame[${idx}].stats.${metric} decreased from ${prevStats[metric]} to ${val}.`);
      }
    }
    prevStats = {
      comparisons: Number(s.comparisons) || 0,
      swaps: Number(s.swaps) || 0,
      reads: Number(s.reads) || 0,
      writes: Number(s.writes) || 0,
    };
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
