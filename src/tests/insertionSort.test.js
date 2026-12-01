import { describe, it, expect } from 'vitest';
import { insertionSortAdapter, sortWithIdentityTags } from '../algorithms/sorting/insertionSortAdapter.js';
import { validateAdapter, validateFrames } from '../engine/frameValidator.js';
import { getAdapterById, searchRegistry } from '../algorithms/registry.js';
import { OperationType } from '../engine/types.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

function countInversions(arr) {
  let inv = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) inv += 1;
    }
  }
  return inv;
}

describe('Insertion Sort Algorithm Adapter', () => {
  describe('Adapter Contract Validation', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(insertionSortAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has correct identification and metadata', () => {
      expect(insertionSortAdapter.id).toBe('insertion-sort');
      expect(insertionSortAdapter.name).toBe('Insertion Sort');
      expect(insertionSortAdapter.category).toBe('Sorting');
      expect(insertionSortAdapter.subCategory).toBe('Comparison Sorts');
      expect(insertionSortAdapter.dataStructureType).toBe('array');
      expect(insertionSortAdapter.isDemonstration).toBe(false);
      expect(insertionSortAdapter.supportsOrder).toBe(true);
      expect(insertionSortAdapter.defaultInput).toEqual([12, 11, 13, 5, 6]);
    });

    it('is registered in central ADAPTER_REGISTRY and discoverable via searchRegistry', () => {
      const retrieved = getAdapterById('insertion-sort');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('insertion-sort');

      const results = searchRegistry('insertion');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((r) => r.id === 'insertion-sort')).toBe(true);
    });

    it('provides multi-language code implementations preserving C reference verbatim', () => {
      expect(insertionSortAdapter.code).toHaveProperty('c');
      expect(insertionSortAdapter.code).toHaveProperty('cpp');
      expect(insertionSortAdapter.code).toHaveProperty('javascript');
      expect(insertionSortAdapter.code).toHaveProperty('python');
      expect(insertionSortAdapter.code).toHaveProperty('java');

      expect(insertionSortAdapter.code.c).toContain('void insertionSort(int arr[], int n)');
      expect(insertionSortAdapter.code.c).toContain('int key = arr[i];');
      expect(insertionSortAdapter.code.c).toContain('while (j >= 0 && arr[j] > key)');
      expect(insertionSortAdapter.code.c).toContain('arr[j + 1] = arr[j];');
      expect(insertionSortAdapter.code.c).toContain('arr[j + 1] = key;');
      expect(insertionSortAdapter.code.c).toContain('int arr[] = {12, 11, 13, 5, 6};');
    });

    it('exposes accurate complexity and educational metadata', () => {
      expect(insertionSortAdapter.complexity.time.best).toBe('O(n)');
      expect(insertionSortAdapter.complexity.time.average).toContain('n²');
      expect(insertionSortAdapter.complexity.time.worst).toContain('n²');
      expect(insertionSortAdapter.complexity.space.auxiliary).toBe('O(1)');

      expect(insertionSortAdapter.educational.invariant).toBeDefined();
      expect(insertionSortAdapter.educational.stability.isStable).toBe(true);
      expect(insertionSortAdapter.educational.pseudocode).toBeDefined();
      expect(insertionSortAdapter.educational.dryRunTable).toBeDefined();
      expect(insertionSortAdapter.educational.advantages.length).toBeGreaterThan(0);
      expect(insertionSortAdapter.educational.limitations.length).toBeGreaterThan(0);
      expect(insertionSortAdapter.educational.useCases.length).toBeGreaterThan(0);
      expect(insertionSortAdapter.educational.comparisonWithOthers).toMatch(/Bubble Sort/i);
      expect(insertionSortAdapter.educational.comparisonWithOthers).toMatch(/Selection Sort/i);
    });
  });

  describe('Input Validation & Sanitization', () => {
    it('accepts valid arrays, comma-separated strings, and configuration objects', () => {
      expect(insertionSortAdapter.validateInput([12, 11, 13, 5, 6])).toEqual({
        isValid: true,
        sanitizedInput: [12, 11, 13, 5, 6],
      });
      expect(insertionSortAdapter.validateInput('12, 11, 13, 5, 6')).toEqual({
        isValid: true,
        sanitizedInput: [12, 11, 13, 5, 6],
      });
      expect(insertionSortAdapter.validateInput({ array: [5, 4, 3], order: 'desc' })).toEqual({
        isValid: true,
        sanitizedInput: { array: [5, 4, 3], order: 'desc' },
      });
    });

    it('handles negative values, zero, and empty arrays at algorithm layer', () => {
      expect(insertionSortAdapter.validateInput([])).toEqual({
        isValid: true,
        sanitizedInput: [],
      });
      expect(insertionSortAdapter.validateInput([-15, 0, 22, -3])).toEqual({
        isValid: true,
        sanitizedInput: [-15, 0, 22, -3],
      });
    });

    it('rejects invalid numbers, out-of-range values, and oversized arrays', () => {
      const nanRes = insertionSortAdapter.validateInput('10, xyz, 30');
      expect(nanRes.isValid).toBe(false);
      expect(nanRes.error).toMatch(/Invalid number/i);

      const boundsRes = insertionSortAdapter.validateInput([10, 1000]);
      expect(boundsRes.isValid).toBe(false);
      expect(boundsRes.error).toMatch(/between -999 and 999/i);

      const largeRes = insertionSortAdapter.validateInput(Array.from({ length: 51 }, (_, i) => i));
      expect(largeRes.isValid).toBe(false);
      expect(largeRes.error).toMatch(/capped at 50/i);
    });
  });

  describe('C Reference Default Input Regression ([12, 11, 13, 5, 6])', () => {
    it('produces exact sorted array and verified C reference metrics', () => {
      const input = [12, 11, 13, 5, 6];
      const snapshot = [...input];

      const frames = validateFrames(insertionSortAdapter.generateFrames(input));

      // Input immutability
      expect(input).toEqual(snapshot);

      const last = frames[frames.length - 1];
      expect(last.operationType).toBe(OperationType.COMPLETE);
      expect(last.state).toEqual([5, 6, 11, 12, 13]);
      expect(last.stats.comparisons).toBe(9);
      expect(last.stats.custom?.shifts).toBe(7);
      expect(last.stats.writes).toBe(11);
      expect(last.stats.custom?.passes).toBe(4);
      expect(last.stats.custom?.keyInsertions).toBe(4);
      expect(last.stats.swaps).toBe(0);
      expect(last.finalizedIds).toEqual([0, 1, 2, 3, 4]);
    });

    it('never emits SWAP operation frames and preserves deterministic output', () => {
      const firstRun = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));
      const secondRun = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));

      expect(firstRun).toEqual(secondRun);
      expect(firstRun.some((f) => f.operationType === OperationType.SWAP)).toBe(false);

      for (const frame of firstRun) {
        expect(frame.stats.swaps).toBe(0);
      }
    });
  });

  describe('Edge Cases & Input Distributions', () => {
    it('handles empty array with all operation counters strictly zero', () => {
      const frames = validateFrames(insertionSortAdapter.generateFrames([]));
      const last = frames[frames.length - 1];

      expect(last.operationType).toBe(OperationType.COMPLETE);
      expect(last.state).toEqual([]);
      expect(last.stats.comparisons).toBe(0);
      expect(last.stats.swaps).toBe(0);
      expect(last.stats.reads).toBe(0);
      expect(last.stats.writes).toBe(0);
      expect(last.stats.custom?.shifts).toBe(0);
      expect(last.stats.custom?.passes).toBe(0);
      expect(last.stats.custom?.keyInsertions).toBe(0);
    });

    it('handles single-element and two-element arrays correctly', () => {
      const single = validateFrames(insertionSortAdapter.generateFrames([42]));
      const singleLast = single[single.length - 1];
      expect(singleLast.state).toEqual([42]);
      expect(singleLast.stats.comparisons).toBe(0);
      expect(singleLast.stats.custom?.shifts).toBe(0);
      expect(singleLast.stats.writes).toBe(0);
      expect(singleLast.stats.custom?.passes).toBe(0);

      const twoSorted = validateFrames(insertionSortAdapter.generateFrames([1, 2]));
      const twoSortedLast = twoSorted[twoSorted.length - 1];
      expect(twoSortedLast.state).toEqual([1, 2]);
      expect(twoSortedLast.stats.comparisons).toBe(1);
      expect(twoSortedLast.stats.custom?.shifts).toBe(0);
      expect(twoSortedLast.stats.writes).toBe(1);
      expect(twoSortedLast.stats.custom?.passes).toBe(1);

      const twoUnsorted = validateFrames(insertionSortAdapter.generateFrames([2, 1]));
      const twoUnsortedLast = twoUnsorted[twoUnsorted.length - 1];
      expect(twoUnsortedLast.state).toEqual([1, 2]);
      expect(twoUnsortedLast.stats.comparisons).toBe(1);
      expect(twoUnsortedLast.stats.custom?.shifts).toBe(1);
      expect(twoUnsortedLast.stats.writes).toBe(2);
      expect(twoUnsortedLast.stats.custom?.passes).toBe(1);
    });

    it('handles all equal values, duplicates, negative values, and mixed values', () => {
      const equalLast = insertionSortAdapter.generateFrames([5, 5, 5, 5, 5]).at(-1);
      expect(equalLast.state).toEqual([5, 5, 5, 5, 5]);
      expect(equalLast.stats.comparisons).toBe(4);
      expect(equalLast.stats.custom.shifts).toBe(0);
      expect(equalLast.stats.writes).toBe(4);
      expect(equalLast.stats.swaps).toBe(0);

      const dupLast = insertionSortAdapter.generateFrames([4, 2, 4, 1, 2]).at(-1);
      expect(dupLast.state).toEqual([1, 2, 2, 4, 4]);
      expect(dupLast.stats.swaps).toBe(0);

      const negLast = insertionSortAdapter.generateFrames([-9, -1, -20, -5]).at(-1);
      expect(negLast.state).toEqual([-20, -9, -5, -1]);

      const mixedLast = insertionSortAdapter.generateFrames([12, -11, 13, 0, -5, 6, -2]).at(-1);
      expect(mixedLast.state).toEqual([-11, -5, -2, 0, 6, 12, 13]);
    });

    it('supports descending sorting accurately', () => {
      const descLast = insertionSortAdapter
        .generateFrames({ array: [12, 11, 13, 5, 6], order: 'desc' })
        .at(-1);
      expect(descLast.state).toEqual([13, 12, 11, 6, 5]);
      expect(descLast.stats.swaps).toBe(0);
      expect(descLast.stats.custom.passes).toBe(4);

      // Already descending input achieves best-case O(n) in descending mode
      const bestDescLast = insertionSortAdapter
        .generateFrames([5, 4, 3, 2, 1], { order: 'desc' })
        .at(-1);
      expect(bestDescLast.state).toEqual([5, 4, 3, 2, 1]);
      expect(bestDescLast.stats.comparisons).toBe(4);
      expect(bestDescLast.stats.custom.shifts).toBe(0);
      expect(bestDescLast.stats.writes).toBe(4);
    });
  });

  describe('Mathematical Invariants & Frame Immutability', () => {
    it('satisfies exact best-case formulas for n >= 1', () => {
      for (const n of [1, 2, 5, 8, 12]) {
        const sorted = Array.from({ length: n }, (_, i) => i + 1);
        const last = insertionSortAdapter.generateFrames(sorted).at(-1);

        expect(last.stats.custom.passes).toBe(n - 1);
        expect(last.stats.comparisons).toBe(n - 1);
        expect(last.stats.custom.shifts).toBe(0);
        expect(last.stats.writes).toBe(n - 1);
        expect(last.stats.custom.keyInsertions).toBe(n - 1);
        expect(last.stats.swaps).toBe(0);
      }
    });

    it('satisfies exact worst-case formulas for n >= 1', () => {
      for (const n of [1, 2, 5, 8, 10]) {
        const reverse = Array.from({ length: n }, (_, i) => n - i);
        const last = insertionSortAdapter.generateFrames(reverse).at(-1);
        const expectedPairs = (n * (n - 1)) / 2;

        expect(last.stats.custom.passes).toBe(n - 1);
        expect(last.stats.comparisons).toBe(expectedPairs);
        expect(last.stats.custom.shifts).toBe(expectedPairs);
        expect(last.stats.writes).toBe(expectedPairs + (n - 1));
        expect(last.stats.custom.keyInsertions).toBe(n - 1);
        expect(last.stats.swaps).toBe(0);
      }
    });

    it('matches shift count to original inversion count and writes = shifts + passes', () => {
      const samples = [
        [12, 11, 13, 5, 6],
        [4, 2, 4, 1, 2],
        [30, -5, 10, 0, 25, -12, 7],
        [1, 2, 3, 4, 5],
        [5, 4, 3, 2, 1],
      ];

      for (const sample of samples) {
        const expectedInversions = countInversions(sample);
        const last = insertionSortAdapter.generateFrames(sample).at(-1);

        expect(last.stats.custom.shifts).toBe(expectedInversions);
        expect(last.stats.writes).toBe(last.stats.custom.shifts + last.stats.custom.passes);
        expect(last.stats.swaps).toBe(0);
      }
    });

    it('preserves sorted-prefix invariant at every pass completion', () => {
      const frames = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));
      const finalizeFrames = frames.filter((f) => f.operationType === OperationType.FINALIZE);

      expect(finalizeFrames).toHaveLength(4);
      finalizeFrames.forEach((frame, idx) => {
        const expectedPrefixEnd = idx + 1;
        expect(frame.metadata.insertion.sortedPrefixEnd).toBe(expectedPrefixEnd);
        expect(frame.finalizedIds).toEqual(
          Array.from({ length: expectedPrefixEnd + 1 }, (_, k) => k)
        );
        for (let k = 0; k < expectedPrefixEnd; k++) {
          expect(frame.state[k]).toBeLessThanOrEqual(frame.state[k + 1]);
        }
      });
    });

    it('deep-freezes all historical frames so mutations throw in strict mode', () => {
      const frames = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));

      for (const frame of frames) {
        expect(Object.isFrozen(frame)).toBe(true);
        expect(Object.isFrozen(frame.state)).toBe(true);
        expect(Object.isFrozen(frame.stats)).toBe(true);
        expect(Object.isFrozen(frame.metadata)).toBe(true);
        expect(Object.isFrozen(frame.metadata.insertion)).toBe(true);

        expect(() => {
          frame.state[0] = 999;
        }).toThrow();
        expect(() => {
          frame.metadata.insertion.keyValue = 999;
        }).toThrow();
      }
    });
  });

  describe('Key Extraction, Logical Hole & Source Line Sync', () => {
    it('tracks key extraction, logical hole migration, and insertion accurately', () => {
      const frames = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));

      // Pass 1 extracts key=11 at index 1
      const firstExtract = frames.find(
        (f) => f.operationType === OperationType.READ && f.metadata.insertion.keyOriginIndex === 1
      );
      expect(firstExtract).toBeDefined();
      expect(firstExtract.metadata.insertion.keyValue).toBe(11);
      expect(firstExtract.metadata.insertion.holeIndex).toBe(1);
      expect(firstExtract.metadata.insertion.insertionIndex).toBe(1);

      // Pass 1 shifts arr[0]=12 to index 1, moving hole to 0
      const firstShift = frames.find((f) => f.operationType === OperationType.SHIFT);
      expect(firstShift).toBeDefined();
      expect(firstShift.metadata.insertion.shiftedFromIndex).toBe(0);
      expect(firstShift.metadata.insertion.shiftedToIndex).toBe(1);
      expect(firstShift.metadata.insertion.holeIndex).toBe(0);
      expect(firstShift.metadata.insertion.keyValue).toBe(11);

      // Pass 1 inserts key=11 at index 0, clearing hole
      const firstInsert = frames.find((f) => f.operationType === OperationType.INSERT);
      expect(firstInsert).toBeDefined();
      expect(firstInsert.metadata.insertion.insertedIndex).toBe(0);
      expect(firstInsert.metadata.insertion.holeIndex).toBeNull();
      expect(firstInsert.state[0]).toBe(11);
    });

    it('synchronizes valid 1-based line numbers across all 5 languages on every frame', () => {
      const frames = validateFrames(insertionSortAdapter.generateFrames([12, 11, 13, 5, 6]));
      const lineCounts = Object.fromEntries(
        Object.entries(insertionSortAdapter.code).map(([lang, src]) => [lang, src.split('\n').length])
      );

      for (const frame of frames) {
        expect(frame.codeLine).toBeGreaterThan(0);
        for (const [lang, maxLines] of Object.entries(lineCounts)) {
          const mappedLine = frame.metadata.codeLines?.[lang];
          expect(mappedLine).toBeTypeOf('number');
          expect(mappedLine).toBeGreaterThanOrEqual(1);
          expect(mappedLine).toBeLessThanOrEqual(maxLines);
        }
      }
    });
  });

  describe('Identity-Aware Stability Verification', () => {
    it('preserves original identity order for [4A, 2A, 4B, 1, 2B] in ascending sort', () => {
      const taggedInput = [
        { value: 4, id: '4A' },
        { value: 2, id: '2A' },
        { value: 4, id: '4B' },
        { value: 1, id: '1' },
        { value: 2, id: '2B' },
      ];

      const sorted = sortWithIdentityTags(taggedInput, 'asc');
      expect(sorted.map((item) => item.id)).toEqual(['1', '2A', '2B', '4A', '4B']);

      // Also verify frame-level origin tracking on [4, 2, 4, 1, 2]
      const frames = validateFrames(insertionSortAdapter.generateFrames([4, 2, 4, 1, 2]));
      const last = frames[frames.length - 1];
      expect(last.state).toEqual([1, 2, 2, 4, 4]);
      expect(last.metadata.originIndices).toEqual([3, 1, 4, 0, 2]);
      expect(last.metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);
    });

    it('preserves original identity order in descending sort using strict < comparison', () => {
      const taggedInput = [
        { value: 4, id: '4A' },
        { value: 2, id: '2A' },
        { value: 4, id: '4B' },
        { value: 1, id: '1' },
        { value: 2, id: '2B' },
      ];

      const sortedDesc = sortWithIdentityTags(taggedInput, 'desc');
      expect(sortedDesc.map((item) => item.id)).toEqual(['4A', '4B', '2A', '2B', '1']);
    });
  });

  describe('Engine Backward Stepping Integration', () => {
    it('restores extracted key and logical hole identically when stepping backward', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(insertionSortAdapter, [12, 11, 13, 5, 6]);

      const snapshots = [];
      const total = engine.getState().totalSteps;
      for (let i = 0; i < total; i++) {
        snapshots.push(engine.getState().currentFrame);
        if (i < total - 1) engine.nextStep();
      }

      for (let i = total - 1; i >= 0; i--) {
        expect(engine.getState().currentFrame).toEqual(snapshots[i]);
        if (i > 0) engine.prevStep();
      }

      engine.destroy();
    });
  });
});
