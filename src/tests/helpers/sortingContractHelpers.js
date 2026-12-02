/**
 * @file sortingContractHelpers.js
 * Shared Sorting Framework Contract Test Utilities (Phase 01.F).
 * Provides deterministic seeded generators and reusable contract assertions
 * for existing and future human-authored sorting adapters.
 */

import { expect } from 'vitest';
import {
  MAX_EXECUTION_FRAMES,
  validateAdapter,
  validateFrames,
  validateFrameSemantics,
} from '../../engine/frameValidator.js';
import {
  createTrackedElements,
  checkPermutationInvariant,
  checkStabilityWithIdentities,
  isSortedArray,
} from '../../engine/identityUtils.js';

/**
 * Deterministic 32-bit PRNG (Mulberry32) for reproducible test suites.
 * @param {number} [seed=1337]
 * @returns {() => number}
 */
export function createSeededRng(seed = 1337) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic sorting test datasets using an explicit seed.
 * @param {number} size
 * @param {{ seed?: number, min?: number, max?: number }} [options]
 * @returns {number[]}
 */
export function generateSeededArray(size, options = {}) {
  const { seed = 2026, min = -50, max = 100 } = options;
  const rand = createSeededRng(seed);
  const span = max - min + 1;
  return Array.from({ length: size }, () => min + Math.floor(rand() * span));
}

/**
 * Verifies core adapter structural and metadata contract.
 * @param {import('../../engine/types.js').AlgorithmAdapter} adapter
 */
export function assertAdapterContract(adapter) {
  const validation = validateAdapter(adapter);
  expect(validation.valid, `Adapter ${adapter?.id} errors: ${validation.errors.join('; ')}`).toBe(true);
  expect(Array.isArray(adapter.defaultInput)).toBe(true);
  expect(typeof adapter.generateInitialState).toBe('function');
  expect(typeof adapter.description).toBe('string');
  expect(adapter.code).toHaveProperty('c');
}

/**
 * Verifies frame sequence immutability, semantic validity, permutation invariance,
 * frame bounds, and final sorted order.
 * @param {any[]} rawFrames
 * @param {number[]} initialInput
 * @param {{ order?: 'asc'|'desc', skipPermutationCheckOnIntermediate?: boolean }} [options]
 */
export function assertFrameContract(rawFrames, initialInput, options = {}) {
  const order = options.order === 'desc' ? 'desc' : 'asc';
  expect(Array.isArray(rawFrames)).toBe(true);
  expect(rawFrames.length).toBeGreaterThanOrEqual(1);
  expect(rawFrames.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);

  const frames = validateFrames(rawFrames);
  const semanticCheck = validateFrameSemantics(frames);
  expect(
    semanticCheck.valid,
    `Frame semantic violations: ${semanticCheck.errors.join(' | ')}`
  ).toBe(true);

  if (!options.skipPermutationCheckOnIntermediate) {
    for (const frame of frames) {
      const perm = checkPermutationInvariant(initialInput, frame.state);
      expect(
        perm.isPermutation,
        `Step ${frame.stepIndex} (${frame.operationType}) broke permutation invariant: ${perm.reason}`
      ).toBe(true);
    }
  }

  const finalState = frames[frames.length - 1].state;
  const finalPerm = checkPermutationInvariant(initialInput, finalState);
  expect(finalPerm.isPermutation).toBe(true);
  expect(isSortedArray(finalState, order)).toBe(true);

  return frames;
}

/**
 * Verifies sorting correctness across edge cases cleanly for any sorting adapter.
 * @param {import('../../engine/types.js').AlgorithmAdapter} adapter
 */
export function assertStandardSortingEdgeCases(adapter) {
  const cases = [
    [],
    [42],
    [7, 7, 7, 7],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [-12, 0, 15, -12, 8, -3],
    generateSeededArray(15, { seed: 4242, min: -40, max: 60 }),
  ];

  for (const sample of cases) {
    const check = adapter.validateInput(sample);
    expect(check.isValid, `Expected valid input [${sample.join(', ')}]: ${check.error}`).toBe(true);
    const frames = adapter.generateFrames(sample);
    assertFrameContract(frames, sample, {
      order: 'asc',
      skipPermutationCheckOnIntermediate: true,
    });
  }

  if (adapter.supportsOrder) {
    const descSample = [12, -5, 40, 12, 0, 27];
    const descFrames = adapter.generateFrames(descSample, { order: 'desc' });
    assertFrameContract(descFrames, descSample, {
      order: 'desc',
      skipPermutationCheckOnIntermediate: true,
    });
  }
}

/**
 * Verifies that max input n = 50 generates bounded execution within MAX_EXECUTION_FRAMES.
 * @param {import('../../engine/types.js').AlgorithmAdapter} adapter
 */
export function assertBoundedExecutionAtMaxSize(adapter) {
  const input50 = generateSeededArray(50, { seed: 9001, min: 1, max: 500 });
  const check = adapter.validateInput(input50);
  expect(check.isValid).toBe(true);

  const frames = adapter.generateFrames(input50);
  expect(frames.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
  assertFrameContract(frames, input50, {
    order: 'asc',
    skipPermutationCheckOnIntermediate: true,
  });
}

/**
 * Verifies identity-preserving stability behavior via explicit object tracking.
 * @param {(items: Array<{ id: string, value: number, initialIndex: number }>) => Array<{ id: string, value: number, initialIndex: number }>} sortItemsFn
 * @param {number[]} values
 * @param {boolean} expectedStable
 */
export function assertIdentityStabilityBehavior(sortItemsFn, values, expectedStable) {
  const initialItems = createTrackedElements(values);
  const finalItems = sortItemsFn(initialItems);
  const stability = checkStabilityWithIdentities(initialItems, finalItems);
  expect(stability.isStableObserved).toBe(expectedStable);
}
