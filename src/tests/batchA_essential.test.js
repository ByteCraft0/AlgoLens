import { describe, it, expect } from 'vitest';
import { shellSortAdapter } from '../algorithms/sorting/shellSortAdapter.js';
import { countingSortAdapter } from '../algorithms/sorting/countingSortAdapter.js';
import { radixSortAdapter } from '../algorithms/sorting/radixSortAdapter.js';
import { bucketSortAdapter } from '../algorithms/sorting/bucketSortAdapter.js';
import {
  assertAdapterContract,
  assertBoundedExecutionAtMaxSize,
  assertFrameContract,
  assertStandardSortingEdgeCases,
} from './helpers/sortingContractHelpers.js';

describe('Internal Batch A — Essential Sorting Algorithms (Shell, Counting, Radix, Bucket)', () => {
  it('Shell Sort satisfies contract, Knuth/Ciura gap schedules, ascending/descending, and exact default output', () => {
    assertAdapterContract(shellSortAdapter);
    assertStandardSortingEdgeCases(shellSortAdapter);
    assertBoundedExecutionAtMaxSize(shellSortAdapter);

    const knuthFrames = shellSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10], { gapSequence: 'knuth' });
    assertFrameContract(knuthFrames, [38, 27, 43, 3, 9, 82, 10], { skipPermutationCheckOnIntermediate: true });

    const ciuraFrames = shellSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10], { gapSequence: 'ciura' });
    assertFrameContract(ciuraFrames, [38, 27, 43, 3, 9, 82, 10], { skipPermutationCheckOnIntermediate: true });
    expect(ciuraFrames.at(-1).state).toEqual([3, 9, 10, 27, 38, 43, 82]);
  });

  it('Counting Sort handles negatives, rejects oversized ranges cleanly, and preserves stability tags', () => {
    assertAdapterContract(countingSortAdapter);
    expect(countingSortAdapter.validateInput([10, 999]).isValid).toBe(false);
    expect(countingSortAdapter.validateInput([-125, 125]).isValid).toBe(false); // k = 251 > 250

    const input = [4, 2, 4, 1, 2, -2];
    const frames = countingSortAdapter.generateFrames(input);
    assertFrameContract(frames, input, { skipPermutationCheckOnIntermediate: true });
    expect(frames.at(-1).state).toEqual([-2, 1, 2, 2, 4, 4]);
    expect(frames.at(-1).stats.comparisons).toBe(0);
    expect(frames.at(-1).metadata.elementTags).toEqual(['', '', 'A', 'B', 'A', 'B']);
  });

  it('Radix Sort sorts cleanly across base 2, 8, 10, 16, rejects negatives, and fits n=50 within frame cap', () => {
    assertAdapterContract(radixSortAdapter);
    expect(radixSortAdapter.validateInput([10, -5, 2]).isValid).toBe(false);
    expect(radixSortAdapter.validateInput({ array: [10, 5], radixBase: 7 }).isValid).toBe(false);

    for (const radixBase of [2, 8, 10, 16]) {
      const frames = radixSortAdapter.generateFrames([170, 45, 75, 90, 802, 24, 2, 66], { radixBase });
      assertFrameContract(frames, [170, 45, 75, 90, 802, 24, 2, 66]);
      expect(frames.at(-1).state).toEqual([2, 24, 45, 66, 75, 90, 170, 802]);
    }

    assertBoundedExecutionAtMaxSize(radixSortAdapter);
  });

  it('Bucket Sort handles equal arrays safely, negatives, configurable buckets, and asc/desc modes', () => {
    assertAdapterContract(bucketSortAdapter);
    assertStandardSortingEdgeCases(bucketSortAdapter);
    assertBoundedExecutionAtMaxSize(bucketSortAdapter);

    const equalFrames = bucketSortAdapter.generateFrames([7, 7, 7, 7]);
    assertFrameContract(equalFrames, [7, 7, 7, 7]);

    const frames = bucketSortAdapter.generateFrames({ array: [4, 2, 4, 1, 2], bucketCount: 3 });
    assertFrameContract(frames, [4, 2, 4, 1, 2], { skipPermutationCheckOnIntermediate: true });
    expect(frames.at(-1).metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);
  });
});
