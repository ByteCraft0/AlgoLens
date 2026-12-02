import { describe, it, expect } from 'vitest';
import { bitonicSortAdapter } from '../algorithms/sorting/bitonicSortAdapter.js';
import { oddEvenSortAdapter } from '../algorithms/sorting/oddEvenSortAdapter.js';
import { pancakeSortAdapter } from '../algorithms/sorting/pancakeSortAdapter.js';
import { strandSortAdapter } from '../algorithms/sorting/strandSortAdapter.js';
import { treeSortAdapter } from '../algorithms/sorting/treeSortAdapter.js';
import { timSortAdapter } from '../algorithms/sorting/timSortAdapter.js';
import { introSortAdapter } from '../algorithms/sorting/introSortAdapter.js';
import {
  assertAdapterContract,
  assertBoundedExecutionAtMaxSize,
  assertFrameContract,
  assertStandardSortingEdgeCases,
} from './helpers/sortingContractHelpers.js';

describe('Internal Batches D & E — Network, Specialized, and Hybrid Sorting Algorithms', () => {
  it('Bitonic Sort validates power-of-two lengths strictly and sorts ascending/descending', () => {
    assertAdapterContract(bitonicSortAdapter);
    expect(bitonicSortAdapter.validateInput([3, 1, 2]).isValid).toBe(false);
    expect(bitonicSortAdapter.validateInput([3, 1, 4, 2]).isValid).toBe(true);

    for (const sample of [
      [38, 27, 43, 3, 9, 82, 10, 19],
      [8, 7, 6, 5, 4, 3, 2, 1],
      Array.from({ length: 16 }, (_, i) => 16 - i),
    ]) {
      const fAsc = bitonicSortAdapter.generateFrames(sample, { order: 'asc' });
      assertFrameContract(fAsc, sample, { order: 'asc' });
      const fDesc = bitonicSortAdapter.generateFrames(sample, { order: 'desc' });
      assertFrameContract(fDesc, sample, { order: 'desc' });
    }
  });

  it('Odd-Even, Pancake, Strand, TimSort satisfy full contracts, bounds, and stability semantics', { timeout: 15000 }, () => {
    for (const adapter of [
      oddEvenSortAdapter,
      pancakeSortAdapter,
      strandSortAdapter,
      timSortAdapter,
    ]) {
      assertAdapterContract(adapter);
      assertStandardSortingEdgeCases(adapter);
      assertBoundedExecutionAtMaxSize(adapter);
    }

    // Verify stable duplicate preservation on Odd-Even, Strand, TimSort
    for (const stableAdapter of [oddEvenSortAdapter, strandSortAdapter, timSortAdapter]) {
      const f = stableAdapter.generateFrames([4, 2, 4, 1, 2]);
      expect(f.at(-1).metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);
    }

    // Pancake tracks prefixReversals separately from swaps
    const pf = pancakeSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10]);
    expect(pf.at(-1).stats.custom.prefixReversals).toBeGreaterThan(0);
    expect(pf.at(-1).stats.swaps).toBeGreaterThanOrEqual(pf.at(-1).stats.custom.prefixReversals);
  });

  it('Tree Sort handles duplicates stably and honors n <= 31 cap cleanly', () => {
    assertAdapterContract(treeSortAdapter);
    expect(treeSortAdapter.validateInput(Array.from({ length: 32 }, (_, i) => i)).isValid).toBe(false);

    const dup = [4, 2, 4, 1, 2];
    const tf = treeSortAdapter.generateFrames(dup);
    assertFrameContract(tf, dup, { skipPermutationCheckOnIntermediate: true });
    expect(tf.at(-1).state).toEqual([1, 2, 2, 4, 4]);
    expect(tf.at(-1).metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);

    const max31 = Array.from({ length: 31 }, (_, i) => 31 - i);
    const tf31 = treeSortAdapter.generateFrames(max31);
    assertFrameContract(tf31, max31, { skipPermutationCheckOnIntermediate: true });
  });

  it('IntroSort executes QuickSort, Insertion cutoff, and genuinely triggers Heap Sort fallback when depth budget hits 0', () => {
    assertAdapterContract(introSortAdapter);
    assertStandardSortingEdgeCases(introSortAdapter);
    assertBoundedExecutionAtMaxSize(introSortAdapter);

    // Strictly ascending array of length 16 forces Lomuto right-pivot to recurse 1-by-1 until depthLimit=8 hits 0 on subarray len=8 (>4) -> triggers Heap Sort fallback!
    const adversarial16 = Array.from({ length: 16 }, (_, i) => i + 1);
    const frames = introSortAdapter.generateFrames(adversarial16);
    assertFrameContract(frames, adversarial16);
    expect(frames.at(-1).stats.custom.fallbackActivations).toBeGreaterThanOrEqual(1);
    expect(frames.some((f) => f.metadata?.treeHeap && f.metadata.treeHeap.heapSize > 0)).toBe(true);
  });
});
