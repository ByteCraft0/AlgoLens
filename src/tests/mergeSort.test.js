import { describe, it, expect } from 'vitest';
import { mergeSortAdapter, sortWithIdentityTags } from '../algorithms/sorting/mergeSortAdapter.js';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { validateAdapter, validateFrames } from '../engine/frameValidator.js';
import { getAdapterById, searchRegistry } from '../algorithms/registry.js';
import { OperationType } from '../engine/types.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

/**
 * Deterministic pseudo-random generator (Mulberry32) for reproducible property tests.
 */
function createSeededRng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Merge Sort Algorithm Adapter & Recursive Metadata', () => {
  describe('Adapter Contract & Registry Integration', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(mergeSortAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has accurate identification, complexity, and educational metadata', () => {
      expect(mergeSortAdapter.id).toBe('merge-sort');
      expect(mergeSortAdapter.name).toBe('Merge Sort');
      expect(mergeSortAdapter.category).toBe('Sorting');
      expect(mergeSortAdapter.subCategory).toBe('Divide & Conquer Sorts');
      expect(mergeSortAdapter.dataStructureType).toBe('array');
      expect(mergeSortAdapter.isDemonstration).toBe(false);
      expect(mergeSortAdapter.supportsOrder).toBe(true);
      expect(mergeSortAdapter.defaultInput).toEqual([38, 27, 43, 3, 9, 82, 10]);

      expect(mergeSortAdapter.complexity.time.best).toBe('O(n log n)');
      expect(mergeSortAdapter.complexity.time.average).toContain('n log n');
      expect(mergeSortAdapter.complexity.time.worst).toBe('O(n log n)');
      expect(mergeSortAdapter.complexity.space.auxiliary).toBe('O(n)');

      expect(mergeSortAdapter.educational.stability.isStable).toBe(true);
      expect(mergeSortAdapter.educational.invariant).toBeDefined();
      expect(mergeSortAdapter.educational.pseudocode).toBeDefined();
      expect(mergeSortAdapter.educational.dryRunTable).toBeDefined();
      expect(mergeSortAdapter.educational.advantages.length).toBeGreaterThan(0);
      expect(mergeSortAdapter.educational.limitations.length).toBeGreaterThan(0);
      expect(mergeSortAdapter.educational.useCases.length).toBeGreaterThan(0);
    });

    it('is registered in ADAPTER_REGISTRY and discoverable via searchRegistry', () => {
      const retrieved = getAdapterById('merge-sort');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('merge-sort');

      const results = searchRegistry('merge');
      expect(results.some((r) => r.id === 'merge-sort')).toBe(true);
    });

    it('preserves human-authored C implementation verbatim and provides aligned C++/JS/Python/Java', () => {
      expect(mergeSortAdapter.code.c).toContain('void merge(int arr[], int left, int mid, int right)');
      expect(mergeSortAdapter.code.c).toContain('int *L = malloc(n1 * sizeof(int));');
      expect(mergeSortAdapter.code.c).toContain('if (L[i] <= R[j])');
      expect(mergeSortAdapter.code.c).toContain('int mid = left + (right - left) / 2;');
      expect(mergeSortAdapter.code.c).toContain('free(L);');
      expect(mergeSortAdapter.code.c).toContain('int arr[] = {38, 27, 43, 3, 9, 82, 10};');

      for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
        expect(typeof mergeSortAdapter.code[lang]).toBe('string');
        expect(mergeSortAdapter.code[lang].length).toBeGreaterThan(100);
      }

      // Ensure garbage-collected languages do not pretend to call free()
      expect(mergeSortAdapter.code.javascript).not.toContain('free(');
      expect(mergeSortAdapter.code.python).not.toContain('free(');
      expect(mergeSortAdapter.code.java).not.toContain('free(');
    });
  });

  describe('Input Validation & Sanitization', () => {
    it('accepts arrays, comma-separated strings, and config objects', () => {
      expect(mergeSortAdapter.validateInput([38, 27, 43])).toEqual({
        isValid: true,
        sanitizedInput: [38, 27, 43],
      });
      expect(mergeSortAdapter.validateInput('38, 27, 43')).toEqual({
        isValid: true,
        sanitizedInput: [38, 27, 43],
      });
      expect(mergeSortAdapter.validateInput({ array: [5, 2, 8], order: 'desc' })).toEqual({
        isValid: true,
        sanitizedInput: { array: [5, 2, 8], order: 'desc' },
      });
      expect(mergeSortAdapter.validateInput([])).toEqual({
        isValid: true,
        sanitizedInput: [],
      });
    });

    it('rejects non-numeric, out-of-range, and oversized (>50) inputs safely', () => {
      expect(mergeSortAdapter.validateInput('1, abc, 3').isValid).toBe(false);
      expect(mergeSortAdapter.validateInput([1000]).isValid).toBe(false);
      expect(mergeSortAdapter.validateInput([-1000]).isValid).toBe(false);
      expect(
        mergeSortAdapter.validateInput(Array.from({ length: 51 }, (_, i) => i)).isValid
      ).toBe(false);
    });
  });

  describe('Default Input Reference Invariants ([38, 27, 43, 3, 9, 82, 10])', () => {
    it('produces exact sorted output and satisfies all reference invariants', () => {
      const input = [38, 27, 43, 3, 9, 82, 10];
      const snapshot = [...input];
      const frames = validateFrames(mergeSortAdapter.generateFrames(input));

      // Input immutability
      expect(input).toEqual(snapshot);

      const last = frames[frames.length - 1];
      expect(last.operationType).toBe(OperationType.COMPLETE);
      expect(last.state).toEqual([3, 9, 10, 27, 38, 43, 82]);
      expect(last.finalizedIds).toEqual([0, 1, 2, 3, 4, 5, 6]);

      // Reference invariants from Section 11
      expect(last.stats.custom.mergeSortCalls).toBe(13);
      expect(last.stats.custom.mergeOperations).toBe(6);
      expect(last.stats.custom.mergeCalls).toBe(6);
      expect(last.stats.custom.baseCases).toBe(7);
      expect(last.stats.custom.maxActiveMergeSortFrames).toBe(4);
      expect(last.stats.custom.mainArrayWrites).toBe(20);
      expect(last.stats.custom.auxArrayWrites).toBe(20);
      expect(last.stats.custom.tempAllocations).toBe(12);
      expect(last.stats.custom.tempDeallocations).toBe(12);
      expect(last.stats.custom.peakAuxElements).toBe(7);
      expect(last.stats.custom.activeTempAllocations).toBe(0);
      expect(last.stats.custom.currentAuxElements).toBe(0);
      expect(last.stats.swaps).toBe(0);

      // Independently verified exact comparison & read counts
      expect(last.stats.comparisons).toBe(14);
      expect(last.stats.custom.mainArrayReads).toBe(20);
      expect(last.stats.custom.auxArrayReads).toBe(48);
      expect(last.stats.custom.totalLogicalReads).toBe(68);
      expect(last.stats.custom.totalLogicalWrites).toBe(40);
      expect(last.stats.reads).toBe(68);
      expect(last.stats.writes).toBe(40);
    });

    it('is deterministic and immutable across repeated runs', () => {
      const framesA = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10]));
      const framesB = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10]));

      expect(framesA).toEqual(framesB);
      expect(framesA.some((f) => f.operationType === OperationType.SWAP)).toBe(false);

      // Frozen frames cannot be mutated
      expect(Object.isFrozen(framesA[0])).toBe(true);
      expect(Object.isFrozen(framesA[0].metadata.recursion)).toBe(true);
      expect(Object.isFrozen(framesA[0].metadata.recursion.tree.nodes)).toBe(true);
      expect(() => {
        framesA[0].state[0] = 999;
      }).toThrow();
    });
  });

  describe('Call Stack, Recursion Tree & Auxiliary Buffer Lifecycle', () => {
    it('pushes and pops call stack frames accurately with valid parent-child relationships and boundaries', () => {
      const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10]));

      // Initial and final call stacks are empty
      expect(frames[0].metadata.recursion.callStack).toHaveLength(0);
      expect(frames[frames.length - 1].metadata.recursion.callStack).toHaveLength(0);

      // Verify stack transitions (each step changes stack length by at most 1)
      for (let idx = 1; idx < frames.length; idx++) {
        const prevStack = frames[idx - 1].metadata.recursion.callStack;
        const currStack = frames[idx].metadata.recursion.callStack;
        expect(Math.abs(currStack.length - prevStack.length)).toBeLessThanOrEqual(1);

        // Verify contiguous depth and parent linkage inside stack
        for (let s = 0; s < currStack.length; s++) {
          expect(currStack[s].left).toBeLessThanOrEqual(currStack[s].right);
          if (s > 0) {
            expect(currStack[s].parentCallId).toBe(currStack[s - 1].callId);
            expect(currStack[s].depth).toBe(currStack[s - 1].depth + 1);
          } else {
            expect(currStack[s].parentCallId).toBeNull();
            expect(currStack[s].depth).toBe(0);
          }
        }
      }

      // Peak mergeSort depth reaches 4 frames ([0..6] -> [0..3] -> [0..1] -> [0..0])
      const maxStackFrame = frames.find(
        (f) =>
          f.metadata.recursion.callStack.filter((c) => c.functionName === 'mergeSort').length === 4
      );
      expect(maxStackFrame).toBeDefined();
    });

    it('tracks recursion tree node statuses from pending through base-case/merging to completed', () => {
      const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3]));
      const initNodes = frames[0].metadata.recursion.tree.nodes;
      expect(initNodes.length).toBe(7); // 2*4 - 1 = 7 nodes
      expect(initNodes.every((n) => n.status === 'pending')).toBe(true);

      // Should observe base-case and merging node statuses during execution
      const hasBaseCaseNode = frames.some((f) =>
        f.metadata.recursion.tree.nodes.some((n) => n.status === 'base-case')
      );
      const hasMergingNode = frames.some((f) =>
        f.metadata.recursion.tree.nodes.some((n) => n.status === 'merging')
      );
      expect(hasBaseCaseNode).toBe(true);
      expect(hasMergingNode).toBe(true);

      // Final tree has all nodes completed and root holding final sorted array
      const finalTree = frames[frames.length - 1].metadata.recursion.tree;
      expect(finalTree.nodes.every((n) => n.status === 'completed')).toBe(true);
      const rootNode = finalTree.nodes.find((n) => n.id === finalTree.rootId);
      expect(rootNode.values).toEqual([3, 27, 38, 43]);
    });

    it('allocates temporary arrays L and R during merge, copies elements, and frees them cleanly', () => {
      const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27]));

      const allocFrame = frames.find((f) => f.operationType === OperationType.ALLOCATE);
      expect(allocFrame).toBeDefined();
      expect(allocFrame.metadata.recursion.auxiliary).not.toBeNull();
      expect(allocFrame.metadata.recursion.auxiliary.n1).toBe(1);
      expect(allocFrame.metadata.recursion.auxiliary.n2).toBe(1);
      expect(allocFrame.metadata.recursion.auxiliary.isFreed).toBe(false);

      const copyFrames = frames.filter((f) => f.operationType === OperationType.COPY);
      expect(copyFrames).toHaveLength(2);

      const freeFrame = frames.find((f) => f.operationType === OperationType.FREE);
      expect(freeFrame).toBeDefined();
      expect(freeFrame.metadata.recursion.auxiliary.isFreed).toBe(true);

      // Immediately after FREE, RETURN from merge removes auxiliary buffers
      const freeIdx = frames.indexOf(freeFrame);
      expect(frames[freeIdx + 1].operationType).toBe(OperationType.RETURN);
      expect(frames[freeIdx + 1].metadata.recursion.auxiliary).toBeNull();
    });
  });

  describe('Source Line Synchronization', () => {
    it('emits valid 1-based line numbers for all languages and omits free() for GC languages', () => {
      const frames = validateFrames(mergeSortAdapter.generateFrames([38, 27, 43, 3]));
      const lineCounts = Object.fromEntries(
        Object.entries(mergeSortAdapter.code).map(([lang, src]) => [lang, src.split('\n').length])
      );

      for (const frame of frames) {
        const codeLines = frame.metadata.codeLines;
        expect(codeLines).toBeDefined();
        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          const ln = codeLines[lang];
          if (frame.operationType === OperationType.FREE && ['javascript', 'python', 'java'].includes(lang)) {
            expect(ln).toBeNull();
          } else {
            expect(typeof ln).toBe('number');
            expect(ln).toBeGreaterThanOrEqual(1);
            expect(ln).toBeLessThanOrEqual(lineCounts[lang]);
          }
        }
      }
    });
  });

  describe('Edge Cases, Directions & Identity-Aware Stability', () => {
    it('handles empty, single-element, two-element, odd, even, sorted, reverse, negatives, zero, and equal arrays', () => {
      const emptyLast = mergeSortAdapter.generateFrames([]).at(-1);
      expect(emptyLast.state).toEqual([]);
      expect(emptyLast.stats.comparisons).toBe(0);
      expect(emptyLast.stats.custom.mergeSortCalls).toBe(0);

      const singleLast = mergeSortAdapter.generateFrames([42]).at(-1);
      expect(singleLast.state).toEqual([42]);
      expect(singleLast.stats.custom.mergeSortCalls).toBe(1);
      expect(singleLast.stats.custom.baseCases).toBe(1);
      expect(singleLast.stats.custom.mergeOperations).toBe(0);

      const cases = [
        [27, 10],
        [10, 27],
        [1, 2, 3, 4, 5],
        [5, 4, 3, 2, 1],
        [-10, 0, 5, -3, 0, 12],
        [7, 7, 7, 7, 7, 7],
        [9, 1, 8, 2, 7, 3],
      ];

      for (const arr of cases) {
        const asc = mergeSortAdapter.generateFrames(arr, { order: 'asc' }).at(-1);
        expect(asc.state).toEqual([...arr].sort((a, b) => a - b));
        expect(asc.stats.swaps).toBe(0);

        const desc = mergeSortAdapter.generateFrames(arr, { order: 'desc' }).at(-1);
        expect(desc.state).toEqual([...arr].sort((a, b) => b - a));
        expect(desc.stats.swaps).toBe(0);
      }
    });

    it('preserves strict identity-aware stability on [4A, 2A, 4B, 1, 2B] in both ascending and descending orders', () => {
      const input = [4, 2, 4, 1, 2];
      const tagged = [
        { value: 4, id: '4A' },
        { value: 2, id: '2A' },
        { value: 4, id: '4B' },
        { value: 1, id: '1' },
        { value: 2, id: '2B' },
      ];

      // Ascending stability
      const ascHelper = sortWithIdentityTags(tagged, 'asc');
      expect(ascHelper.map((x) => x.id)).toEqual(['1', '2A', '2B', '4A', '4B']);

      const ascFrame = validateFrames(
        mergeSortAdapter.generateFrames(input, { order: 'asc' })
      ).at(-1);
      expect(ascFrame.state).toEqual([1, 2, 2, 4, 4]);
      expect(ascFrame.metadata.originIndices).toEqual([3, 1, 4, 0, 2]);
      expect(ascFrame.metadata.elementTags).toEqual(['', 'A', 'B', 'A', 'B']);

      // Descending stability (left element still preferred on equality)
      const descHelper = sortWithIdentityTags(tagged, 'desc');
      expect(descHelper.map((x) => x.id)).toEqual(['4A', '4B', '2A', '2B', '1']);

      const descFrame = validateFrames(
        mergeSortAdapter.generateFrames(input, { order: 'desc' })
      ).at(-1);
      expect(descFrame.state).toEqual([4, 4, 2, 2, 1]);
      expect(descFrame.metadata.originIndices).toEqual([0, 2, 1, 4, 3]);
      expect(descFrame.metadata.elementTags).toEqual(['A', 'B', 'A', 'B', '']);
    });

    it('passes deterministic seeded randomized property tests for sorting correctness and identity preservation', () => {
      const rng = createSeededRng(20261202);
      for (let trial = 0; trial < 20; trial++) {
        const len = Math.floor(rng() * 18) + 2;
        const arr = Array.from({ length: len }, () => Math.floor(rng() * 41) - 20);
        const order = trial % 2 === 0 ? 'asc' : 'desc';

        const tagged = arr.map((value, idx) => ({ value, id: idx }));
        const expected = sortWithIdentityTags(tagged, order);

        const last = validateFrames(mergeSortAdapter.generateFrames(arr, { order })).at(-1);
        expect(last.state).toEqual(expected.map((x) => x.value));
        expect(last.metadata.originIndices).toEqual(expected.map((x) => x.id));
        expect(last.stats.swaps).toBe(0);
        expect(last.stats.custom.activeTempAllocations).toBe(0);
      }
    });

    it('supports max allowed size (50 elements) well within frame bounds', () => {
      const large = Array.from({ length: 50 }, (_, i) => 50 - i);
      const rawFrames = mergeSortAdapter.generateFrames(large);
      expect(rawFrames.length).toBeLessThan(2500);
      const validated = validateFrames(rawFrames);
      expect(validated.at(-1).state).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    });
  });

  describe('Playback Engine Integration (Forward, Backward, Seek, Restart, Switch)', () => {
    it('restores exact historical recursive state when stepping forward, backward, seeking, restarting, and switching', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(mergeSortAdapter);

      const total = engine.getState().totalSteps;
      expect(total).toBeGreaterThan(20);

      // Step forward into a merge frame with active auxiliary buffers
      const frames = engine.frames;
      const compareIdx = frames.findIndex((f) => f.operationType === OperationType.COMPARE);
      engine.goToStep(compareIdx);

      const midState = engine.getState();
      expect(midState.currentFrame.operationType).toBe(OperationType.COMPARE);
      expect(midState.currentFrame.metadata.recursion.auxiliary).not.toBeNull();
      expect(midState.currentFrame.metadata.recursion.callStack.length).toBeGreaterThan(1);

      // Step backward and forward again — must reconstruct identical snapshot
      engine.prevStep();
      expect(engine.getState().stepIndex).toBe(compareIdx - 1);
      engine.nextStep();
      expect(engine.getState().currentFrame).toEqual(frames[compareIdx]);

      // Seek to end, then restart — must clear call stack and reset metrics
      engine.goToStep(total - 1);
      expect(engine.getState().isCompleted).toBe(true);
      expect(engine.getState().currentFrame.state).toEqual([3, 9, 10, 27, 38, 43, 82]);

      engine.restart();
      const resetState = engine.getState();
      expect(resetState.stepIndex).toBe(0);
      expect(resetState.currentFrame.state).toEqual([38, 27, 43, 3, 9, 82, 10]);
      expect(resetState.currentFrame.metadata.recursion.callStack).toHaveLength(0);
      expect(resetState.currentFrame.metadata.recursion.auxiliary).toBeNull();

      // Switch to Bubble Sort — no recursive metadata leakage
      engine.loadAdapter(bubbleSortAdapter);
      expect(engine.getState().adapterId).toBe('bubble-sort');
      expect(engine.getState().currentFrame.metadata.recursion).toBeUndefined();

      engine.destroy();
    });
  });
});
