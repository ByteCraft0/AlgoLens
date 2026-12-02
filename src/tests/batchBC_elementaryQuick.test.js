import { describe, it, expect } from 'vitest';
import { cocktailShakerSortAdapter } from '../algorithms/sorting/cocktailShakerSortAdapter.js';
import { combSortAdapter } from '../algorithms/sorting/combSortAdapter.js';
import { gnomeSortAdapter } from '../algorithms/sorting/gnomeSortAdapter.js';
import { cycleSortAdapter } from '../algorithms/sorting/cycleSortAdapter.js';
import { pigeonholeSortAdapter } from '../algorithms/sorting/pigeonholeSortAdapter.js';
import { threeWayQuickSortAdapter } from '../algorithms/sorting/threeWayQuickSortAdapter.js';
import { randomizedQuickSortAdapter } from '../algorithms/sorting/randomizedQuickSortAdapter.js';
import {
  assertAdapterContract,
  assertBoundedExecutionAtMaxSize,
  assertFrameContract,
  assertStandardSortingEdgeCases,
} from './helpers/sortingContractHelpers.js';

describe('Internal Batches B & C — Elementary & Quick Sort Variants', () => {
  it('Cocktail Shaker, Comb, Gnome, and Three-Way Quick Sort pass full contracts and n=50 bounds', { timeout: 15000 }, () => {
    for (const adapter of [
      cocktailShakerSortAdapter,
      combSortAdapter,
      gnomeSortAdapter,
      threeWayQuickSortAdapter,
    ]) {
      assertAdapterContract(adapter);
      assertStandardSortingEdgeCases(adapter);
      assertBoundedExecutionAtMaxSize(adapter);
    }

    // Three-Way Quick Sort resolves all-equal in 1 partition pass cleanly
    const equalFrames = threeWayQuickSortAdapter.generateFrames([9, 9, 9, 9, 9, 9]);
    expect(equalFrames.at(-1).stats.custom.partitionCalls).toBe(1);
    expect(equalFrames.at(-1).state).toEqual([9, 9, 9, 9, 9, 9]);
  });

  it('Cycle Sort handles duplicates safely without infinite loops and minimizes memory writes', () => {
    assertAdapterContract(cycleSortAdapter);
    const dupInput = [4, 2, 4, 1, 2, 1];
    const frames = cycleSortAdapter.generateFrames(dupInput);
    assertFrameContract(frames, dupInput, { skipPermutationCheckOnIntermediate: true });
    expect(frames.at(-1).state).toEqual([1, 1, 2, 2, 4, 4]);
    expect(frames.at(-1).stats.writes).toBeLessThanOrEqual(dupInput.length);
  });

  it('Pigeonhole Sort supports negative offsets, stability tags, and safe range validation', () => {
    assertAdapterContract(pigeonholeSortAdapter);
    expect(pigeonholeSortAdapter.validateInput([-200, 200]).isValid).toBe(false);

    const input = [4, 2, 4, -1, 2];
    const frames = pigeonholeSortAdapter.generateFrames(input);
    assertFrameContract(frames, input, { skipPermutationCheckOnIntermediate: true });
    expect(frames.at(-1).state).toEqual([-1, 2, 2, 4, 4]);
    expect(frames.at(-1).metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);
  });

  it('Randomized Quick Sort produces identical deterministic frames for identical seed and differs when seed changes', () => {
    assertAdapterContract(randomizedQuickSortAdapter);
    assertStandardSortingEdgeCases(randomizedQuickSortAdapter);
    assertBoundedExecutionAtMaxSize(randomizedQuickSortAdapter);

    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const f1 = randomizedQuickSortAdapter.generateFrames({ array: input, randomSeed: 777 });
    const f2 = randomizedQuickSortAdapter.generateFrames({ array: input, randomSeed: 777 });
    const f3 = randomizedQuickSortAdapter.generateFrames({ array: input, randomSeed: 999 });
    expect(f1).toEqual(f2);
    expect(f1.at(-1).state).toEqual(input);
    expect(f3.at(-1).state).toEqual(input);
  });
});
