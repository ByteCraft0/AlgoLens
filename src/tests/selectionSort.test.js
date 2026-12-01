import { describe, it, expect } from 'vitest';
import { selectionSortAdapter } from '../algorithms/sorting/selectionSortAdapter.js';
import { validateAdapter, validateFrames } from '../engine/frameValidator.js';
import { getAdapterById, searchRegistry } from '../algorithms/registry.js';
import { OperationType } from '../engine/types.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

describe('Selection Sort Algorithm Adapter', () => {
  describe('Adapter Contract Validation', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(selectionSortAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has correct identification and metadata', () => {
      expect(selectionSortAdapter.id).toBe('selection-sort');
      expect(selectionSortAdapter.name).toBe('Selection Sort');
      expect(selectionSortAdapter.category).toBe('Sorting');
      expect(selectionSortAdapter.subCategory).toBe('Comparison Sorts');
      expect(selectionSortAdapter.dataStructureType).toBe('array');
      expect(selectionSortAdapter.isDemonstration).toBe(false);
      expect(selectionSortAdapter.supportsOrder).toBe(true);
    });

    it('is registered in central ADAPTER_REGISTRY', () => {
      const retrieved = getAdapterById('selection-sort');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('selection-sort');
    });

    it('is discoverable via searchRegistry', () => {
      const results = searchRegistry('selection');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((r) => r.id === 'selection-sort')).toBe(true);
    });

    it('provides multi-language code implementations preserving C reference', () => {
      expect(selectionSortAdapter.code).toHaveProperty('c');
      expect(selectionSortAdapter.code).toHaveProperty('javascript');
      expect(selectionSortAdapter.code).toHaveProperty('python');
      expect(selectionSortAdapter.code).toHaveProperty('cpp');
      expect(selectionSortAdapter.code).toHaveProperty('java');

      // Verify C code matches implementations/c/selection_sort.c verbatim
      expect(selectionSortAdapter.code.c).toContain('void selectionSort(int arr[], int n)');
      expect(selectionSortAdapter.code.c).toContain('int min_idx = i;');
      expect(selectionSortAdapter.code.c).toContain('if (arr[j] < arr[min_idx])');
      expect(selectionSortAdapter.code.c).toContain('if (min_idx != i)');
      expect(selectionSortAdapter.code.c).toContain('int arr[] = {64, 25, 12, 22, 11};');
    });

    it('exposes rich educational and complexity metadata', () => {
      expect(selectionSortAdapter.complexity.time.best).toContain('n²');
      expect(selectionSortAdapter.complexity.time.average).toContain('n²');
      expect(selectionSortAdapter.complexity.time.worst).toContain('n²');
      expect(selectionSortAdapter.complexity.space.worst).toBe('O(1)');

      expect(selectionSortAdapter.educational.invariant).toBeDefined();
      expect(selectionSortAdapter.educational.stability).toBeDefined();
      expect(selectionSortAdapter.educational.stability.isStable).toBe(false);
      expect(selectionSortAdapter.educational.pseudocode).toBeDefined();
      expect(selectionSortAdapter.educational.dryRunTable).toBeDefined();
      expect(selectionSortAdapter.educational.advantages.length).toBeGreaterThan(0);
      expect(selectionSortAdapter.educational.limitations.length).toBeGreaterThan(0);
    });
  });

  describe('Input Validation & Sanitization', () => {
    it('accepts valid array of numbers', () => {
      const res = selectionSortAdapter.validateInput([64, 25, 12, 22, 11]);
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([64, 25, 12, 22, 11]);
    });

    it('accepts comma-separated numeric string', () => {
      const res = selectionSortAdapter.validateInput('64, 25, 12, 22, 11');
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([64, 25, 12, 22, 11]);
    });

    it('accepts input configuration object with order', () => {
      const res = selectionSortAdapter.validateInput({
        array: [5, 4, 3, 2, 1],
        order: 'desc',
      });
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual({
        array: [5, 4, 3, 2, 1],
        order: 'desc',
      });
    });

    it('handles negative values and zero properly', () => {
      const res = selectionSortAdapter.validateInput([-10, 0, 15, -3]);
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([-10, 0, 15, -3]);
    });

    it('rejects non-numeric characters', () => {
      const res = selectionSortAdapter.validateInput('10, abc, 30');
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/Invalid number/i);
    });

    it('rejects numbers exceeding bounds', () => {
      const res = selectionSortAdapter.validateInput([10, 1500]);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/between -999 and 999/i);
    });

    it('rejects input exceeding 50 elements', () => {
      const largeArray = Array.from({ length: 51 }, (_, i) => i);
      const res = selectionSortAdapter.validateInput(largeArray);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/capped at 50/i);
    });
  });

  describe('C Reference Verification (arr = [64, 25, 12, 22, 11])', () => {
    it('produces exact sorted output and verified C reference metrics', () => {
      const input = [64, 25, 12, 22, 11];
      const initialCopy = [...input];

      const rawFrames = selectionSortAdapter.generateFrames(input);
      const frames = validateFrames(rawFrames);

      // Verify input immutability
      expect(input).toEqual(initialCopy);

      // Verify final frame
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([11, 12, 22, 25, 64]);

      // Verify exact metric counts matching the compiled C reference
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(3);
      expect(lastFrame.stats.custom?.passes).toBe(4);
      expect(lastFrame.stats.custom?.candidateUpdates).toBe(5);
      expect(lastFrame.finalizedIds).toHaveLength(5);
    });

    it('generates frame sequences with required operation types, candidate IDs, and line mappings', () => {
      const frames = selectionSortAdapter.generateFrames([64, 25, 12, 22, 11]);

      // Step 0 must be INIT
      expect(frames[0].operationType).toBe(OperationType.INIT);
      expect(frames[0].state).toEqual([64, 25, 12, 22, 11]);

      // Contains compare, candidate update, swap, and finalize frames
      const compareFrames = frames.filter((f) => f.operationType === OperationType.COMPARE);
      const candidateUpdateFrames = frames.filter((f) => f.metadata?.isCandidateUpdate);
      const swapFrames = frames.filter((f) => f.operationType === OperationType.SWAP);
      const finalizeFrames = frames.filter((f) => f.operationType === OperationType.FINALIZE);

      expect(compareFrames).toHaveLength(10);
      expect(candidateUpdateFrames).toHaveLength(5);
      expect(swapFrames).toHaveLength(3);
      expect(finalizeFrames).toHaveLength(4);
      expect(frames[frames.length - 1].finalizedIds).toHaveLength(5);

      // Every frame must have valid codeLine and metadata.codeLines
      for (const frame of frames) {
        expect(frame.codeLine).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines).toBeDefined();
        expect(frame.metadata?.codeLines.c).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines.javascript).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines.python).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines.cpp).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines.java).toBeGreaterThan(0);
        expect(frame.explanation).toBeTruthy();
      }
    });
  });

  describe('Mathematical Invariant: Comparisons strictly n(n - 1) / 2', () => {
    it('verifies that comparisons strictly equal n(n - 1) / 2 for all input distributions', () => {
      const testCases = [
        { name: 'Reference', arr: [64, 25, 12, 22, 11] },
        { name: 'Already Sorted', arr: [1, 2, 3, 4, 5] },
        { name: 'Reverse Sorted', arr: [5, 4, 3, 2, 1] },
        { name: 'Duplicates', arr: [4, 2, 4, 1, 2] },
        { name: 'All Equal', arr: [5, 5, 5, 5, 5] },
        { name: 'Seven Elements', arr: [64, -12, 25, -34, 0, 22, -5] },
        { name: 'Eight Arbitrary', arr: [9, 1, 8, 2, 7, 3, 6, 4] },
      ];

      for (const { arr } of testCases) {
        const n = arr.length;
        const expectedComparisons = (n * (n - 1)) / 2;
        const frames = selectionSortAdapter.generateFrames(arr);
        const lastFrame = frames[frames.length - 1];

        expect(lastFrame.stats.comparisons).toBe(expectedComparisons);
        expect(lastFrame.stats.custom?.passes).toBe(n - 1);
        expect(lastFrame.stats.swaps).toBeLessThanOrEqual(n - 1);
      }
    });

    it('verifies self-swap avoidance: when min_idx == i, swaps counter does NOT increment', () => {
      // In [1, 2, 3, 4, 5], each element is already at min_idx == i
      const input = [1, 2, 3, 4, 5];
      const frames = selectionSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([1, 2, 3, 4, 5]);
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(4);

      // Verify that no SWAP frames exist
      const swapFrames = frames.filter((f) => f.operationType === OperationType.SWAP);
      expect(swapFrames).toHaveLength(0);

      // Verify self-swap avoidance frames exist
      const avoidedFrames = frames.filter((f) => f.metadata?.swapAvoided);
      expect(avoidedFrames).toHaveLength(4);
    });

    it('verifies worst-case swaps <= n - 1 on reverse sorted array [5, 4, 3, 2, 1]', () => {
      const input = [5, 4, 3, 2, 1];
      const frames = selectionSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([1, 2, 3, 4, 5]);
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(2); // 5 swaps with 1, 4 swaps with 2, 3 already in place
      expect(lastFrame.stats.custom?.passes).toBe(4);
    });

    it('verifies swap count behavior across [1,2,3,4,5] (0 swaps), [5,4,3,2,1] (2 swaps), and [2,3,4,5,1] (4 swaps)', () => {
      // Case 1: [1, 2, 3, 4, 5] -> 10 comparisons, 0 swaps
      const sortedFrames = selectionSortAdapter.generateFrames([1, 2, 3, 4, 5]);
      const lastSorted = sortedFrames[sortedFrames.length - 1];
      expect(lastSorted.stats.comparisons).toBe(10);
      expect(lastSorted.stats.swaps).toBe(0);

      // Case 2: [5, 4, 3, 2, 1] -> 10 comparisons, 2 swaps (reverse sorted does not maximize swaps)
      const reverseFrames = selectionSortAdapter.generateFrames([5, 4, 3, 2, 1]);
      const lastReverse = reverseFrames[reverseFrames.length - 1];
      expect(lastReverse.stats.comparisons).toBe(10);
      expect(lastReverse.stats.swaps).toBe(2);

      // Case 3: [2, 3, 4, 5, 1] -> 10 comparisons, 4 swaps (achieves theoretical maximum of n - 1 swaps)
      const cyclicFrames = selectionSortAdapter.generateFrames([2, 3, 4, 5, 1]);
      const lastCyclic = cyclicFrames[cyclicFrames.length - 1];
      expect(lastCyclic.stats.comparisons).toBe(10);
      expect(lastCyclic.stats.swaps).toBe(4);
      expect(lastCyclic.state).toEqual([1, 2, 3, 4, 5]);
    });

    it('verifies duplicate array [4, 2, 4, 1, 2] metrics', () => {
      const input = [4, 2, 4, 1, 2];
      const frames = selectionSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([1, 2, 2, 4, 4]);
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(2);
      expect(lastFrame.stats.custom?.passes).toBe(4);
    });

    it('verifies all equal array [5, 5, 5, 5, 5] metrics', () => {
      const input = [5, 5, 5, 5, 5];
      const frames = selectionSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([5, 5, 5, 5, 5]);
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(4);
      expect(lastFrame.stats.custom?.candidateUpdates).toBe(0);
    });
  });

  describe('Stability Verification (Selection Sort Instability Demonstration)', () => {
    it('demonstrates instability using distinguishable elements [2_A, 2_B, 1]', () => {
      // Simulate Selection Sort with tagged identities
      const tagged = [
        { id: '2_A', val: 2 },
        { id: '2_B', val: 2 },
        { id: '1_A', val: 1 },
      ];

      const n = tagged.length;
      for (let i = 0; i < n - 1; i++) {
        let min_idx = i;
        for (let j = i + 1; j < n; j++) {
          if (tagged[j].val < tagged[min_idx].val) {
            min_idx = j;
          }
        }
        if (min_idx !== i) {
          const temp = tagged[i];
          tagged[i] = tagged[min_idx];
          tagged[min_idx] = temp;
        }
      }

      // Check sorted values
      expect(tagged.map((t) => t.val)).toEqual([1, 2, 2]);

      // Instability proved: 2_B now precedes 2_A because 2_A was swapped with 1_A in pass 0
      const idsOf2 = tagged.filter((t) => t.val === 2).map((t) => t.id);
      expect(idsOf2).toEqual(['2_B', '2_A']);
    });
  });

  describe('Playback Statistics Consistency (Forward and Backward Scrubbing)', () => {
    it('preserves exact statistical immutability when scrubbing backward and forward', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(selectionSortAdapter, [64, 25, 12, 22, 11]);

      // Advance 8 steps and record snapshot
      for (let s = 0; s < 8; s++) engine.nextStep();
      const step8Stats = { ...engine.getState().currentFrame.stats };

      // Advance another 8 steps to step 16
      for (let s = 0; s < 8; s++) engine.nextStep();
      expect(engine.getState().stepIndex).toBe(16);

      // Step backward 8 steps to step 8
      for (let s = 0; s < 8; s++) engine.prevStep();
      expect(engine.getState().stepIndex).toBe(8);
      expect(engine.getState().currentFrame.stats).toEqual(step8Stats);

      // Scrub directly to step 4 and back
      engine.goToStep(4);
      const step4Stats = { ...engine.getState().currentFrame.stats };
      engine.goToStep(20);
      engine.goToStep(4);
      expect(engine.getState().currentFrame.stats).toEqual(step4Stats);

      engine.destroy();
    });
  });

  describe('Descending Sorting Visualization Option', () => {
    it('sorts in descending order when option is passed', () => {
      const input = [11, 22, 33, 44, 55];
      const frames = selectionSortAdapter.generateFrames(input, { order: 'desc' });
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([55, 44, 33, 22, 11]);
      expect(lastFrame.stats.comparisons).toBe(10);
    });

    it('sorts in descending order when config object input is provided', () => {
      const inputConfig = { array: [1, 5, 2, 4, 3], order: 'desc' };
      const frames = selectionSortAdapter.generateFrames(inputConfig);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([5, 4, 3, 2, 1]);
      expect(lastFrame.stats.comparisons).toBe(10);
    });
  });

  describe('Edge Case Resilience', () => {
    it('handles empty array cleanly', () => {
      const frames = selectionSortAdapter.generateFrames([]);
      expect(frames.length).toBeGreaterThanOrEqual(1);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([]);
      expect(lastFrame.stats.comparisons).toBe(0);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(0);
    });

    it('handles single-element array cleanly', () => {
      const frames = selectionSortAdapter.generateFrames([42]);
      expect(frames.length).toBeGreaterThanOrEqual(1);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([42]);
      expect(lastFrame.finalizedIds).toContain(0);
      expect(lastFrame.stats.comparisons).toBe(0);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(0);
    });

    it('handles two elements already in order [10, 20]', () => {
      const frames = selectionSortAdapter.generateFrames([10, 20]);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.state).toEqual([10, 20]);
      expect(lastFrame.stats.comparisons).toBe(1);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(1);
    });

    it('handles two elements requiring swap [20, 10]', () => {
      const frames = selectionSortAdapter.generateFrames([20, 10]);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.state).toEqual([10, 20]);
      expect(lastFrame.stats.comparisons).toBe(1);
      expect(lastFrame.stats.swaps).toBe(1);
      expect(lastFrame.stats.custom?.passes).toBe(1);
    });

    it('generates initial state correctly', () => {
      expect(selectionSortAdapter.generateInitialState([3, 2, 1])).toEqual([3, 2, 1]);
      expect(selectionSortAdapter.generateInitialState({ array: [5, 4] })).toEqual([5, 4]);
      expect(selectionSortAdapter.generateInitialState(null)).toEqual([]);
    });
  });
});
