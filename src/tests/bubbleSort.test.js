import { describe, it, expect } from 'vitest';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { validateAdapter, validateFrames } from '../engine/frameValidator.js';
import { getAdapterById, searchRegistry } from '../algorithms/registry.js';
import { OperationType } from '../engine/types.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

/**
 * Computes exact inversion count of an array: pairs (i < j) where arr[i] > arr[j].
 * @param {number[]} arr
 * @returns {number}
 */
function countInversions(arr) {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) {
        count++;
      }
    }
  }
  return count;
}

describe('Bubble Sort Algorithm Adapter', () => {
  describe('Adapter Contract Validation', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(bubbleSortAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has correct identification and metadata', () => {
      expect(bubbleSortAdapter.id).toBe('bubble-sort');
      expect(bubbleSortAdapter.name).toBe('Bubble Sort');
      expect(bubbleSortAdapter.category).toBe('Sorting');
      expect(bubbleSortAdapter.subCategory).toBe('Comparison Sorts');
      expect(bubbleSortAdapter.dataStructureType).toBe('array');
      expect(bubbleSortAdapter.isDemonstration).toBe(false);
      expect(bubbleSortAdapter.supportsOrder).toBe(true);
    });

    it('is registered in central ADAPTER_REGISTRY', () => {
      const retrieved = getAdapterById('bubble-sort');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('bubble-sort');
    });

    it('is discoverable via searchRegistry', () => {
      const results = searchRegistry('bubble');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((r) => r.id === 'sorting')).toBe(true);
    });

    it('provides multi-language code implementations preserving C reference', () => {
      expect(bubbleSortAdapter.code).toHaveProperty('c');
      expect(bubbleSortAdapter.code).toHaveProperty('javascript');
      expect(bubbleSortAdapter.code).toHaveProperty('python');
      expect(bubbleSortAdapter.code).toHaveProperty('cpp');
      expect(bubbleSortAdapter.code).toHaveProperty('java');

      // Verify C code matches implementations/c/bubble_sort.c
      expect(bubbleSortAdapter.code.c).toContain('void bubbleSort(int arr[], int n)');
      expect(bubbleSortAdapter.code.c).toContain('bool swapped = false;');
      expect(bubbleSortAdapter.code.c).toContain('if (!swapped) {');
      expect(bubbleSortAdapter.code.c).toContain('int arr[] = {64, 34, 25, 12, 22, 11, 90};');
    });
  });

  describe('Input Validation & Sanitization', () => {
    it('accepts valid array of numbers', () => {
      const res = bubbleSortAdapter.validateInput([64, 34, 25, 12, 22, 11, 90]);
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([64, 34, 25, 12, 22, 11, 90]);
    });

    it('accepts comma-separated numeric string', () => {
      const res = bubbleSortAdapter.validateInput('64, 34, 25, 12');
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([64, 34, 25, 12]);
    });

    it('accepts input configuration object with order', () => {
      const res = bubbleSortAdapter.validateInput({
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
      const res = bubbleSortAdapter.validateInput([-10, 0, 15, -3]);
      expect(res.isValid).toBe(true);
      expect(res.sanitizedInput).toEqual([-10, 0, 15, -3]);
    });

    it('rejects non-numeric characters', () => {
      const res = bubbleSortAdapter.validateInput('10, abc, 30');
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/Invalid number/i);
    });

    it('rejects numbers exceeding bounds', () => {
      const res = bubbleSortAdapter.validateInput([10, 1500]);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/between -999 and 999/i);
    });

    it('rejects input exceeding 50 elements', () => {
      const largeArray = Array.from({ length: 51 }, (_, i) => i);
      const res = bubbleSortAdapter.validateInput(largeArray);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/capped at 50/i);
    });
  });

  describe('C Reference Verification (arr = [64, 34, 25, 12, 22, 11, 90])', () => {
    it('produces exact sorted output and expected metric counts', () => {
      const input = [64, 34, 25, 12, 22, 11, 90];
      const initialCopy = [...input];

      const rawFrames = bubbleSortAdapter.generateFrames(input);
      const frames = validateFrames(rawFrames);

      // Verify input immutability
      expect(input).toEqual(initialCopy);

      // Verify final frame
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([11, 12, 22, 25, 34, 64, 90]);

      // Verify exact metric counts matching the C reference
      expect(lastFrame.stats.comparisons).toBe(21);
      expect(lastFrame.stats.swaps).toBe(14);
      expect(lastFrame.stats.custom?.passes).toBe(6);
      expect(lastFrame.finalizedIds).toHaveLength(7);
    });

    it('generates frame sequences with required operation types and metadata', () => {
      const frames = bubbleSortAdapter.generateFrames([64, 34, 25, 12, 22, 11, 90]);

      // Step 0 must be INIT
      expect(frames[0].operationType).toBe(OperationType.INIT);
      expect(frames[0].state).toEqual([64, 34, 25, 12, 22, 11, 90]);

      // Contains compare, swap, finalize frames
      const compareFrames = frames.filter((f) => f.operationType === OperationType.COMPARE);
      const swapFrames = frames.filter((f) => f.operationType === OperationType.SWAP);
      const finalizeFrames = frames.filter((f) => f.operationType === OperationType.FINALIZE);

      expect(compareFrames).toHaveLength(21);
      expect(swapFrames).toHaveLength(14);
      expect(finalizeFrames.length).toBeGreaterThanOrEqual(6);

      // Every frame must have valid codeLine and metadata.codeLines
      for (const frame of frames) {
        expect(frame.codeLine).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines).toBeDefined();
        expect(frame.metadata?.codeLines.c).toBeGreaterThan(0);
        expect(frame.metadata?.codeLines.javascript).toBeGreaterThan(0);
        expect(frame.explanation).toBeTruthy();
      }
    });
  });

  describe('Early Termination & Complexity Scenarios', () => {
    it('terminates early after 1 pass on already sorted array [1, 2, 3, 4, 5]', () => {
      const input = [1, 2, 3, 4, 5];
      const frames = bubbleSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([1, 2, 3, 4, 5]);
      expect(lastFrame.stats.comparisons).toBe(4);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(1);

      // Early termination frame should exist
      const earlyTermFrame = frames.find((f) => f.metadata?.earlyTermination);
      expect(earlyTermFrame).toBeDefined();
      expect(earlyTermFrame?.explanation).toMatch(/Early termination optimization triggered/i);
    });

    it('executes worst-case comparisons and swaps on reverse sorted array [5, 4, 3, 2, 1]', () => {
      const input = [5, 4, 3, 2, 1];
      const frames = bubbleSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([1, 2, 3, 4, 5]);
      expect(lastFrame.stats.comparisons).toBe(10);
      expect(lastFrame.stats.swaps).toBe(10);
      expect(lastFrame.stats.custom?.passes).toBe(4);
    });

    it('maintains stability with duplicate values [25, 12, 25, 34, 12, 22, 11] and matches C metrics', () => {
      const input = [25, 12, 25, 34, 12, 22, 11];
      const frames = bubbleSortAdapter.generateFrames(input);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([11, 12, 12, 22, 25, 25, 34]);
      // Exact verified C metrics: 21 comparisons, 13 swaps, 6 passes
      expect(lastFrame.stats.comparisons).toBe(21);
      expect(lastFrame.stats.swaps).toBe(13);
      expect(lastFrame.stats.custom?.passes).toBe(6);
    });
  });

  describe('Inversion Count Invariant & Algorithm Correctness', () => {
    it('verifies that total swaps strictly equals initial inversion count for arbitrary arrays', () => {
      const testCases = [
        [64, 34, 25, 12, 22, 11, 90],
        [25, 12, 25, 34, 12, 22, 11],
        [5, 4, 3, 2, 1],
        [1, 2, 3, 4, 5],
        [9, 1, 8, 2, 7, 3, 6, 4, 5],
        [-5, 10, -3, 0, 8, -12, 4],
        [42, 42, 42, 42],
        [100, -50],
      ];

      for (const arr of testCases) {
        const expectedInversions = countInversions(arr);
        const frames = bubbleSortAdapter.generateFrames(arr);
        const lastFrame = frames[frames.length - 1];

        expect(lastFrame.stats.swaps).toBe(expectedInversions);
      }
    });

    it('verifies that each swap operation decreases the inversion count by exactly 1', () => {
      const input = [64, 34, 25, 12, 22, 11, 90];
      const frames = bubbleSortAdapter.generateFrames(input);

      let prevInversions = countInversions(input);

      for (let i = 1; i < frames.length; i++) {
        const frame = frames[i];
        const currentInversions = countInversions(frame.state);

        if (frame.operationType === OperationType.SWAP) {
          expect(currentInversions).toBe(prevInversions - 1);
          prevInversions = currentInversions;
        } else {
          expect(currentInversions).toBe(prevInversions);
        }
      }

      expect(prevInversions).toBe(0);
    });
  });

  describe('Stability Verification (Distinguishable Element Identities)', () => {
    it('preserves the relative order of duplicate elements using tagged identities', () => {
      // Simulate Bubble Sort logic on distinguishable objects with equal keys
      const tagged = [
        { id: '25_A', val: 25 },
        { id: '12_A', val: 12 },
        { id: '25_B', val: 25 },
        { id: '34_A', val: 34 },
        { id: '12_B', val: 12 },
        { id: '22_A', val: 22 },
        { id: '11_A', val: 11 },
      ];

      const n = tagged.length;
      for (let i = 0; i < n - 1; i++) {
        let swapped = false;
        for (let j = 0; j < n - i - 1; j++) {
          // Strict comparison condition: only swap if strictly greater
          if (tagged[j].val > tagged[j + 1].val) {
            const temp = tagged[j];
            tagged[j] = tagged[j + 1];
            tagged[j + 1] = temp;
            swapped = true;
          }
        }
        if (!swapped) break;
      }

      // Check sorted values
      expect(tagged.map((t) => t.val)).toEqual([11, 12, 12, 22, 25, 25, 34]);

      // Check stability: 12_A must precede 12_B, and 25_A must precede 25_B
      const idsOf12 = tagged.filter((t) => t.val === 12).map((t) => t.id);
      expect(idsOf12).toEqual(['12_A', '12_B']);

      const idsOf25 = tagged.filter((t) => t.val === 25).map((t) => t.id);
      expect(idsOf25).toEqual(['25_A', '25_B']);
    });
  });

  describe('Playback Statistics Consistency (Forward and Backward Scrubbing)', () => {
    it('preserves exact statistical immutability when scrubbing backward and forward', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(bubbleSortAdapter, [64, 34, 25, 12, 22, 11, 90]);

      // Advance 10 steps and record snapshot
      for (let s = 0; s < 10; s++) engine.nextStep();
      const step10Stats = { ...engine.getState().currentFrame.stats };

      // Advance another 10 steps to step 20
      for (let s = 0; s < 10; s++) engine.nextStep();
      expect(engine.getState().stepIndex).toBe(20);

      // Step backward 10 steps to step 10
      for (let s = 0; s < 10; s++) engine.prevStep();
      expect(engine.getState().stepIndex).toBe(10);
      expect(engine.getState().currentFrame.stats).toEqual(step10Stats);

      // Scrub directly to step 5 and back
      engine.goToStep(5);
      const step5Stats = { ...engine.getState().currentFrame.stats };
      engine.goToStep(25);
      engine.goToStep(5);
      expect(engine.getState().currentFrame.stats).toEqual(step5Stats);

      engine.destroy();
    });
  });

  describe('Descending Sorting Visualization Option', () => {
    it('sorts in descending order when option is passed', () => {
      const input = [11, 22, 33, 44, 55];
      const frames = bubbleSortAdapter.generateFrames(input, { order: 'desc' });
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([55, 44, 33, 22, 11]);
    });

    it('sorts in descending order when config object input is provided', () => {
      const inputConfig = { array: [1, 5, 2, 4, 3], order: 'desc' };
      const frames = bubbleSortAdapter.generateFrames(inputConfig);
      const lastFrame = frames[frames.length - 1];

      expect(lastFrame.state).toEqual([5, 4, 3, 2, 1]);
    });
  });

  describe('Edge Case Resilience', () => {
    it('handles empty array cleanly', () => {
      const frames = bubbleSortAdapter.generateFrames([]);
      expect(frames.length).toBeGreaterThanOrEqual(1);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([]);
      expect(lastFrame.stats.comparisons).toBe(0);
      expect(lastFrame.stats.swaps).toBe(0);
    });

    it('handles single-element array cleanly', () => {
      const frames = bubbleSortAdapter.generateFrames([42]);
      expect(frames.length).toBeGreaterThanOrEqual(1);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.operationType).toBe(OperationType.COMPLETE);
      expect(lastFrame.state).toEqual([42]);
      expect(lastFrame.finalizedIds).toContain(0);
      expect(lastFrame.stats.comparisons).toBe(0);
      expect(lastFrame.stats.swaps).toBe(0);
    });

    it('handles two elements already in order [10, 20]', () => {
      const frames = bubbleSortAdapter.generateFrames([10, 20]);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.state).toEqual([10, 20]);
      expect(lastFrame.stats.comparisons).toBe(1);
      expect(lastFrame.stats.swaps).toBe(0);
      expect(lastFrame.stats.custom?.passes).toBe(1);
    });

    it('handles two elements requiring swap [20, 10]', () => {
      const frames = bubbleSortAdapter.generateFrames([20, 10]);
      const lastFrame = frames[frames.length - 1];
      expect(lastFrame.state).toEqual([10, 20]);
      expect(lastFrame.stats.comparisons).toBe(1);
      expect(lastFrame.stats.swaps).toBe(1);
      expect(lastFrame.stats.custom?.passes).toBe(1);
    });

    it('generates initial state correctly', () => {
      expect(bubbleSortAdapter.generateInitialState([3, 2, 1])).toEqual([3, 2, 1]);
      expect(bubbleSortAdapter.generateInitialState({ array: [5, 4] })).toEqual([5, 4]);
      expect(bubbleSortAdapter.generateInitialState(null)).toEqual([]);
    });
  });
});
