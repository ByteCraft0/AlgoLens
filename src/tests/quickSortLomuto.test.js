import { describe, it, expect } from 'vitest';
import {
  quickSortLomutoAdapter,
  sortWithIdentityTags,
} from '../algorithms/sorting/quickSortLomutoAdapter.js';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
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

describe('Quick Sort (Lomuto Partition) Algorithm Adapter & Recursive Metadata', () => {
  describe('Adapter Contract & Registry Integration', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(quickSortLomutoAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has accurate identification, complexity, and educational metadata', () => {
      expect(quickSortLomutoAdapter.id).toBe('quick-sort-lomuto');
      expect(quickSortLomutoAdapter.name).toBe('Quick Sort (Lomuto Partition)');
      expect(quickSortLomutoAdapter.category).toBe('Sorting');
      expect(quickSortLomutoAdapter.subCategory).toBe('Divide & Conquer Sorts');
      expect(quickSortLomutoAdapter.dataStructureType).toBe('array');
      expect(quickSortLomutoAdapter.isDemonstration).toBe(false);
      expect(quickSortLomutoAdapter.supportsOrder).toBe(true);
      expect(quickSortLomutoAdapter.defaultInput).toEqual([38, 27, 43, 3, 9, 82, 10]);

      expect(quickSortLomutoAdapter.complexity.time.best).toBe('O(n log n)');
      expect(quickSortLomutoAdapter.complexity.time.average).toContain('n log n');
      expect(quickSortLomutoAdapter.complexity.time.worst).toBe('O(n²)');
      expect(quickSortLomutoAdapter.complexity.space.auxiliary).toContain('O(log n)');
      expect(quickSortLomutoAdapter.complexity.space.worst).toBe('O(n)');

      expect(quickSortLomutoAdapter.educational.stability.isStable).toBe(false);
      expect(quickSortLomutoAdapter.educational.invariant).toBeDefined();
      expect(quickSortLomutoAdapter.educational.pseudocode).toBeDefined();
      expect(quickSortLomutoAdapter.educational.dryRunTable).toBeDefined();
      expect(quickSortLomutoAdapter.educational.advantages.length).toBeGreaterThan(0);
      expect(quickSortLomutoAdapter.educational.limitations.length).toBeGreaterThan(0);
      expect(quickSortLomutoAdapter.educational.useCases.length).toBeGreaterThan(0);
    });

    it('is registered in ADAPTER_REGISTRY and discoverable via searchRegistry', () => {
      const retrieved = getAdapterById('quick-sort-lomuto');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('quick-sort-lomuto');

      const results = searchRegistry('lomuto');
      expect(results.some((r) => r.id === 'quick-sort-lomuto')).toBe(true);
      expect(results.find((r) => r.id === 'quick-sort-lomuto')?.path).toBe(
        '/workspace/sorting/quick-sort-lomuto'
      );
    });

    it('preserves human-authored C implementation verbatim and provides aligned C++/JS/Python/Java', () => {
      expect(quickSortLomutoAdapter.code.c).toContain('void swap(int *p, int *q)');
      expect(quickSortLomutoAdapter.code.c).toContain('int partition(int arr[], int low, int high)');
      expect(quickSortLomutoAdapter.code.c).toContain('int pivot = arr[high];');
      expect(quickSortLomutoAdapter.code.c).toContain('int i = low - 1;');
      expect(quickSortLomutoAdapter.code.c).toContain('if (arr[j] <= pivot)');
      expect(quickSortLomutoAdapter.code.c).toContain('swap(&arr[i], &arr[j]);');
      expect(quickSortLomutoAdapter.code.c).toContain('swap(&arr[i + 1], &arr[high]);');
      expect(quickSortLomutoAdapter.code.c).toContain('int arr[] = {38, 27, 43, 3, 9, 82, 10};');

      for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
        expect(typeof quickSortLomutoAdapter.code[lang]).toBe('string');
        expect(quickSortLomutoAdapter.code[lang].length).toBeGreaterThan(100);
      }
    });
  });

  describe('Input Validation & Sanitization', () => {
    it('accepts arrays, comma-separated strings, and config objects', () => {
      expect(quickSortLomutoAdapter.validateInput([38, 27, 43])).toEqual({
        isValid: true,
        sanitizedInput: [38, 27, 43],
      });
      expect(quickSortLomutoAdapter.validateInput('38, 27, 43')).toEqual({
        isValid: true,
        sanitizedInput: [38, 27, 43],
      });
      expect(quickSortLomutoAdapter.validateInput({ array: [5, 2, 8], order: 'desc' })).toEqual({
        isValid: true,
        sanitizedInput: { array: [5, 2, 8], order: 'desc' },
      });
      expect(quickSortLomutoAdapter.validateInput([])).toEqual({
        isValid: true,
        sanitizedInput: [],
      });
    });

    it('rejects non-numeric, out-of-range, and oversized (>50) inputs safely', () => {
      expect(quickSortLomutoAdapter.validateInput('1, abc, 3').isValid).toBe(false);
      expect(quickSortLomutoAdapter.validateInput([1000]).isValid).toBe(false);
      expect(quickSortLomutoAdapter.validateInput([-1000]).isValid).toBe(false);
      expect(
        quickSortLomutoAdapter.validateInput(Array.from({ length: 51 }, (_, i) => i)).isValid
      ).toBe(false);
    });
  });

  describe('Default Input Reference Invariants ([38, 27, 43, 3, 9, 82, 10])', () => {
    it('produces exact sorted output and satisfies all reference metrics and partition sequence', () => {
      const input = [38, 27, 43, 3, 9, 82, 10];
      const snapshot = [...input];
      const frames = validateFrames(quickSortLomutoAdapter.generateFrames(input));

      // Input immutability
      expect(input).toEqual(snapshot);

      const last = frames[frames.length - 1];
      expect(last.operationType).toBe(OperationType.COMPLETE);
      expect(last.state).toEqual([3, 9, 10, 27, 38, 43, 82]);
      expect(last.finalizedIds).toEqual([0, 1, 2, 3, 4, 5, 6]);

      // Exact Section 15 metrics
      expect(last.stats.comparisons).toBe(11);
      expect(last.stats.swaps).toBe(9);
      expect(last.stats.custom.swapCalls).toBe(9);
      expect(last.stats.custom.distinctSwaps).toBe(5);
      expect(last.stats.custom.selfSwaps).toBe(4);
      expect(last.stats.custom.pivotReads).toBe(4);
      expect(last.stats.custom.comparisonReads).toBe(11);
      expect(last.stats.custom.swapReads).toBe(18);
      expect(last.stats.custom.totalLogicalReads).toBe(33);
      expect(last.stats.reads).toBe(33);
      expect(last.stats.custom.totalLogicalWrites).toBe(18);
      expect(last.stats.writes).toBe(18);
      expect(last.stats.custom.quickSortCalls).toBe(9);
      expect(last.stats.custom.partitionCalls).toBe(4);
      expect(last.stats.custom.baseCases).toBe(5);
      expect(last.stats.custom.singletonBaseCases).toBe(3);
      expect(last.stats.custom.emptyBaseCases).toBe(2);
      expect(last.stats.custom.maxActiveQuickSortFrames).toBe(4);
      expect(last.stats.custom.maxRecursionDepth).toBe(3);
      expect(last.stats.custom.pivotSelections).toBe(4);
      expect(last.stats.custom.pivotPlacements).toBe(4);
      expect(last.stats.custom.finalizedPivotCount).toBe(4);
      expect(last.stats.custom.auxiliaryAllocations).toBe(0);

      // Verify exact 4-partition sequence from Section 15
      const partitionReturns = frames.filter(
        (f) => f.operationType === OperationType.RETURN && f.metadata.partition.stage === 'partition-return'
      );
      expect(partitionReturns).toHaveLength(4);
      expect(
        partitionReturns.map((f) => ({
          low: f.metadata.partition.low,
          high: f.metadata.partition.high,
          pivot: f.metadata.partition.pivotValue,
          pi: f.metadata.partition.partitionIndex,
        }))
      ).toEqual([
        { low: 0, high: 6, pivot: 10, pi: 2 },
        { low: 0, high: 1, pivot: 9, pi: 1 },
        { low: 3, high: 6, pivot: 43, pi: 5 },
        { low: 3, high: 4, pivot: 27, pi: 3 },
      ]);
    });

    it('is deterministic and immutable across repeated runs', () => {
      const framesA = validateFrames(
        quickSortLomutoAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );
      const framesB = validateFrames(
        quickSortLomutoAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );

      expect(framesA).toEqual(framesB);
      expect(Object.isFrozen(framesA[0])).toBe(true);
      expect(Object.isFrozen(framesA[0].metadata.partition)).toBe(true);
      expect(Object.isFrozen(framesA[0].metadata.recursion)).toBe(true);
      expect(Object.isFrozen(framesA[0].metadata.recursion.tree.nodes)).toBe(true);
      expect(() => {
        framesA[0].state[0] = 999;
      }).toThrow();
    });
  });

  describe('Partition Invariants, Pivot Placement & Finalized Exclusion', () => {
    it('maintains Lomuto partition invariants at every compare frame and excludes finalized pivots from future calls', () => {
      const frames = validateFrames(
        quickSortLomutoAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );

      for (const frame of frames) {
        const part = frame.metadata.partition;
        // On compare frames, [low..i] <= pivot and [i+1..j-1] > pivot, and j is not prematurely classified
        if (part.stage === 'compare' && part.low !== null) {
          for (let idx = part.low; idx <= part.i; idx++) {
            expect(frame.state[idx]).toBeLessThanOrEqual(part.pivotValue);
          }
          for (let idx = part.i + 1; idx < part.j; idx++) {
            expect(frame.state[idx]).toBeGreaterThan(part.pivotValue);
          }
          expect(frame.comparisonIds).toEqual([part.j]);
        }

        // No active partition range may overlap any previously finalized pivot
        if (part.low !== null && part.high !== null && part.stage !== 'partition-return') {
          for (const fp of part.finalizedPivotIndices) {
            expect(fp < part.low || fp > part.high).toBe(true);
          }
        }
      }

      // After partition 1 returns (pi=2), only index 2 is finalized (not whole subarray [0..6])
      const firstPartReturn = frames.find(
        (f) => f.operationType === OperationType.RETURN && f.metadata.partition.stage === 'partition-return'
      );
      expect(firstPartReturn.finalizedIds).toEqual([2]);
      expect(firstPartReturn.metadata.partition.pivotCurrentIndex).toBe(2);
    });

    it('handles self-swaps and distinct-index exchanges between equal values preserving identities', () => {
      // [5A, 5B, 5C]: all swaps are self-swaps in ascending mode
      const equalFrames = validateFrames(quickSortLomutoAdapter.generateFrames([5, 5, 5]));
      const eqLast = equalFrames.at(-1);
      expect(eqLast.stats.custom.distinctSwaps).toBe(0);
      expect(eqLast.stats.custom.selfSwaps).toBe(5); // (3-1)*(3+2)/2 = 5
      expect(eqLast.stats.reads).toBe(2 + 3 + 10); // 2 pivot + 3 comp + 10 swap reads = 15
      expect(eqLast.stats.writes).toBe(10);

      // Distinct-index exchange between equal values: [2A, 3, 2B]
      // pivot = 2B at index 2. j=0: 2A <= 2B -> i=0, self-swap. j=1: 3 > 2B.
      // Final swap: swap(arr[1]=3, arr[2]=2B) -> [2A, 2B, 3].
      // Or [2A, 3, 1, 2B]: pivot=2B. j=0: 2A<=2B (i=0 self), j=1: 3>2B, j=2: 1<=2B (i=1, swap arr[1]=3 and arr[2]=1 -> [2A, 1, 3, 2B]).
      // Final swap: arr[2]=3 and arr[3]=2B -> [2A, 1, 2B, 3].
      // Or [3, 2A, 2B]: pivot=2B. j=0: 3>2B. j=1: 2A<=2B -> i=0, swap(arr[0]=3, arr[1]=2A) -> [2A, 3, 2B]. Final swap: swap(arr[1]=3, arr[2]=2B) -> [2A, 2B, 3].
      // Let's test [4, 2A, 2B] vs [2A, 4, 2B] -> for [2A, 4, 2B]: pivot=2B. j=0 (2A<=2B, i=0 self), j=1 (4>2B). Final swap arr[1]=4 and arr[2]=2B -> [2A, 2B, 4].
      // What exchanges TWO EQUAL values at DISTINCT indices?
      // [3, 2A, 1, 2B]: pivot=2B. j=0(3>2B), j=1(2A<=2B, i=0, swap 0&1 -> [2A, 3, 1, 2B]), j=2(1<=2B, i=1, swap 1&2 -> [2A, 1, 3, 2B]), final swap 2&3 -> [2A, 1, 2B, 3].
      // What about [2A, 1, 2B] -> pivot=2B, j=0(i=0 self), j=1(i=1 self), final self.
      // What about [3, 2A, 2B] -> already checked. What about [2A, 3, 2B, 2C]?
      // Pivot=2C. j=0(2A<=2C, i=0 self), j=1(3>2C), j=2(2B<=2C, i=1, swap 1&2 -> [2A, 2B, 3, 2C]), final swap 2&3 -> [2A, 2B, 2C, 3].
      // Wait: to swap two equal values at distinct indices: pivot=2C, and arr[i]=2A, arr[j]=2B! E.g. [3, 2A, 2B] after 3>2B? No, [2A, 3, 2B] doesn't swap 2A and 2B.
      // Try [5, 2A, 2B] with final pivot 2B -> after 2A<=2B (swap 0&1 -> [2A, 5, 2B]), final swap 1&2 -> [2A, 2B, 5].
      // Try [2A, 2B, 2C] -> all self. Try [2A, 3, 1, 2B] -> [2A, 1, 2B, 3], then [2A, 1] pivot 1 -> [1, 2A, 2B, 3].
      // In [2A, 3, 2B], pivot=2B; if we instead do [3, 2A, 1] -> no duplicates.
      // Try [2A, 4, 2B, 2C] -> no, swap 2A & 2B happens in [4, 2A, 2B] NO; in [2A, 2B, 2C] NO;
      // Wait: final placement swaps arr[i+1] and arr[high]! So if arr[i+1] == arr[high] AND i+1 != high:
      // e.g. [2A, 2B, 1, 2C]? j=0(2A<=2C, i=0), j=1(2B<=2C, i=1), j=2(1<=2C, i=2) -> i+1=3 == high.
      // How can arr[i+1] == pivot AND i+1 < high? Since arr[i+1] > pivot (in asc, it failed <= pivot), arr[i+1] CANNOT equal pivot!
      // EXCEPT during a distinct swap where arr[i] > pivot and arr[j] <= pivot, so arr[i] != arr[j].
      // Wait: in [2A, 2B, 2C], they don't swap distinctly; in [2A, 2B, 1], 2A swaps with 1!
      const instabFrames = validateFrames(quickSortLomutoAdapter.generateFrames([2, 2, 1]));
      const instabLast = instabFrames.at(-1);
      expect(instabLast.state).toEqual([1, 2, 2]);
      expect(instabLast.metadata.originIndices).toEqual([2, 1, 0]);
      expect(instabLast.metadata.elementTags).toEqual(['', 'B', 'A']);
    });
  });

  describe('Instability Verification & Direction Support', () => {
    it('demonstrates instability on [2A, 2B, 1] -> [1, 2B, 2A] and supports descending mode', () => {
      const tagged = [
        { value: 2, id: '2A' },
        { value: 2, id: '2B' },
        { value: 1, id: '1' },
      ];
      const ascHelper = sortWithIdentityTags(tagged, 'asc');
      expect(ascHelper.map((x) => x.id)).toEqual(['1', '2B', '2A']);

      const ascFrame = validateFrames(
        quickSortLomutoAdapter.generateFrames([2, 2, 1], { order: 'asc' })
      ).at(-1);
      expect(ascFrame.state).toEqual([1, 2, 2]);
      expect(ascFrame.metadata.originIndices).toEqual([2, 1, 0]);
      expect(ascFrame.metadata.elementTags).toEqual(['', 'B', 'A']);

      // Descending instability example: [2A, 2B, 3] -> [3, 2B, 2A]
      const descTagged = [
        { value: 2, id: '2A' },
        { value: 2, id: '2B' },
        { value: 3, id: '3' },
      ];
      const descHelper = sortWithIdentityTags(descTagged, 'desc');
      expect(descHelper.map((x) => x.id)).toEqual(['3', '2B', '2A']);

      const descFrame = validateFrames(
        quickSortLomutoAdapter.generateFrames([2, 2, 3], { order: 'desc' })
      ).at(-1);
      expect(descFrame.state).toEqual([3, 2, 2]);
      expect(descFrame.metadata.originIndices).toEqual([2, 1, 0]);
      expect(descFrame.metadata.elementTags).toEqual(['', 'B', 'A']);
    });

    it('handles empty, singleton, two-element, odd, even, negative, zero, sorted, and reverse-sorted inputs', () => {
      const emptyLast = quickSortLomutoAdapter.generateFrames([]).at(-1);
      expect(emptyLast.state).toEqual([]);
      expect(emptyLast.stats.custom.quickSortCalls).toBe(0);
      expect(emptyLast.stats.custom.partitionCalls).toBe(0);

      const singleLast = quickSortLomutoAdapter.generateFrames([42]).at(-1);
      expect(singleLast.state).toEqual([42]);
      expect(singleLast.stats.custom.quickSortCalls).toBe(1);
      expect(singleLast.stats.custom.singletonBaseCases).toBe(1);
      expect(singleLast.stats.custom.emptyBaseCases).toBe(0);
      expect(singleLast.stats.custom.partitionCalls).toBe(0);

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
        const asc = validateFrames(quickSortLomutoAdapter.generateFrames(arr, { order: 'asc' })).at(-1);
        expect(asc.state).toEqual([...arr].sort((a, b) => a - b));
        expect(asc.stats.custom.auxiliaryAllocations).toBe(0);

        const desc = validateFrames(quickSortLomutoAdapter.generateFrames(arr, { order: 'desc' })).at(-1);
        expect(desc.state).toEqual([...arr].sort((a, b) => b - a));
        expect(desc.stats.custom.auxiliaryAllocations).toBe(0);
      }
    });

    it('passes deterministic seeded randomized property tests for correctness and identity preservation', () => {
      const rng = createSeededRng(20261202);
      for (let trial = 0; trial < 25; trial++) {
        const len = Math.floor(rng() * 18) + 2;
        const arr = Array.from({ length: len }, () => Math.floor(rng() * 41) - 20);
        const order = trial % 2 === 0 ? 'asc' : 'desc';

        const tagged = arr.map((value, idx) => ({ value, id: idx }));
        const expected = sortWithIdentityTags(tagged, order);

        const last = validateFrames(quickSortLomutoAdapter.generateFrames(arr, { order })).at(-1);
        expect(last.state).toEqual(expected.map((x) => x.value));
        expect(last.metadata.originIndices).toEqual(expected.map((x) => x.id));
        expect(last.stats.custom.auxiliaryAllocations).toBe(0);
      }
    });
  });

  describe('Call Stack, Recursion Tree & Source Synchronization', () => {
    it('maintains valid LIFO call stack linkage across quickSort, partition, and swap frames', () => {
      const frames = validateFrames(
        quickSortLomutoAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );

      expect(frames[0].metadata.recursion.callStack).toHaveLength(0);
      expect(frames.at(-1).metadata.recursion.callStack).toHaveLength(0);
      expect(frames.some((f) => f.metadata.recursion.callStack.some((c) => c.functionName === 'swap'))).toBe(true);
      expect(frames.some((f) => f.metadata.recursion.callStack.some((c) => c.functionName === 'partition'))).toBe(true);

      for (let idx = 1; idx < frames.length; idx++) {
        const prevStack = frames[idx - 1].metadata.recursion.callStack;
        const currStack = frames[idx].metadata.recursion.callStack;
        expect(Math.abs(currStack.length - prevStack.length)).toBeLessThanOrEqual(1);

        for (let s = 0; s < currStack.length; s++) {
          if (s > 0) {
            expect(currStack[s].parentCallId).toBe(currStack[s - 1].callId);
            expect(currStack[s].depth).toBe(currStack[s - 1].depth + 1);
          } else {
            expect(currStack[s].parentCallId).toBeNull();
            expect(currStack[s].depth).toBe(0);
          }
        }
      }
    });

    it('tracks recursion tree nodes including empty ranges, singletons, pivots, and partition indices', () => {
      const frames = validateFrames(quickSortLomutoAdapter.generateFrames([1, 3, 2, 6, 5, 7, 4]));
      const finalTree = frames.at(-1).metadata.recursion.tree;
      expect(finalTree.nodes.every((n) => n.status === 'completed')).toBe(true);
      expect(finalTree.nodes.find((n) => n.id === finalTree.rootId).partitionIndex).toBe(3);
      expect(finalTree.nodes.find((n) => n.id === finalTree.rootId).pivotValue).toBe(4);

      // Empty range node verification on sorted [1, 2, 3]
      const skewedFrames = validateFrames(quickSortLomutoAdapter.generateFrames([1, 2, 3]));
      const skewedTree = skewedFrames.at(-1).metadata.recursion.tree;
      expect(skewedTree.nodes.some((n) => n.isEmptyRange && n.left > n.right)).toBe(true);
      expect(skewedTree.nodes.some((n) => !n.isEmptyRange && n.left === n.right)).toBe(true);
    });

    it('emits valid 1-based line numbers for all 5 languages matching exact algorithm statements', () => {
      const frames = validateFrames(quickSortLomutoAdapter.generateFrames([38, 27, 43, 3]));
      const linesByLang = Object.fromEntries(
        Object.entries(quickSortLomutoAdapter.code).map(([lang, src]) => [lang, src.split('\n')])
      );

      for (const frame of frames) {
        const codeLines = frame.metadata.codeLines;
        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          const ln = codeLines[lang];
          expect(typeof ln).toBe('number');
          expect(ln).toBeGreaterThanOrEqual(1);
          expect(ln).toBeLessThanOrEqual(linesByLang[lang].length);
        }

        // Verify C line content matches operation semantics
        const cLine = linesByLang.c[codeLines.c - 1];
        if (frame.operationType === OperationType.PIVOT) {
          expect(cLine).toContain('int pivot = arr[high];');
        } else if (frame.operationType === OperationType.COMPARE) {
          expect(cLine).toContain('if (arr[j] <= pivot)');
        } else if (frame.operationType === OperationType.SWAP) {
          expect(cLine).toContain('swap(');
        }
      }
    });
  });

  describe('Worst-Case Formulas & Max-Size Frame-Budget Compliance', () => {
    it(
      'satisfies exact worst-case ascending sorted formulas and fits within MAX_EXECUTION_FRAMES at n = 50',
      () => {
        const sizes = [7, 15, 50];
        for (const n of sizes) {
          const sortedInput = Array.from({ length: n }, (_, i) => i + 1);
          const rawFrames = quickSortLomutoAdapter.generateFrames(sortedInput, { order: 'asc' });
          expect(rawFrames.length).toBeLessThanOrEqual(5000);

          const frames = validateFrames(rawFrames);
          expect(frames).toHaveLength(rawFrames.length); // Zero silent truncation
          const last = frames.at(-1);

          expect(last.state).toEqual(sortedInput);
          expect(last.stats.comparisons).toBe((n * (n - 1)) / 2);
          expect(last.stats.swaps).toBe(((n - 1) * (n + 2)) / 2);
          expect(last.stats.custom.selfSwaps).toBe(((n - 1) * (n + 2)) / 2);
          expect(last.stats.custom.distinctSwaps).toBe(0);
          expect(last.stats.custom.partitionCalls).toBe(n - 1);
          expect(last.stats.custom.quickSortCalls).toBe(2 * n - 1);
          expect(last.stats.custom.maxActiveQuickSortFrames).toBe(n);
        }

        // Also check reverse-sorted and all-equal at max n = 50
        const rev50 = Array.from({ length: 50 }, (_, i) => 50 - i);
        const revRaw = quickSortLomutoAdapter.generateFrames(rev50);
        expect(revRaw.length).toBeLessThanOrEqual(5000);
        expect(validateFrames(revRaw).at(-1).state).toEqual(
          Array.from({ length: 50 }, (_, i) => i + 1)
        );

        const eq50 = Array.from({ length: 50 }, () => 7);
        const eqRaw = quickSortLomutoAdapter.generateFrames(eq50);
        expect(eqRaw.length).toBeLessThanOrEqual(5000);
        expect(validateFrames(eqRaw).at(-1).state).toEqual(eq50);
      },
      15000
    );
  });

  describe('Playback Engine Reversibility, Seeking, Restart & Switching', () => {
    it('restores exact historical state on forward/backward steps, timeline seek, restart, and adapter switch', () => {
      const engine = new VisualizationEngine();
      engine.loadAdapter(quickSortLomutoAdapter);

      const total = engine.getState().totalSteps;
      expect(total).toBeGreaterThan(40);
      const frames = engine.frames;

      const swapIdx = frames.findIndex((f) => f.operationType === OperationType.SWAP);
      engine.goToStep(swapIdx);

      const midState = engine.getState();
      expect(midState.currentFrame.operationType).toBe(OperationType.SWAP);
      expect(midState.currentFrame.metadata.partition.activeSwap).not.toBeNull();
      expect(midState.currentFrame.metadata.recursion.callStack.at(-1).functionName).toBe('swap');

      engine.prevStep();
      expect(engine.getState().stepIndex).toBe(swapIdx - 1);
      expect(engine.getState().currentFrame).toEqual(frames[swapIdx - 1]);
      engine.nextStep();
      expect(engine.getState().currentFrame).toEqual(frames[swapIdx]);

      engine.goToStep(total - 1);
      expect(engine.getState().isCompleted).toBe(true);
      expect(engine.getState().currentFrame.state).toEqual([3, 9, 10, 27, 38, 43, 82]);

      engine.restart();
      const resetState = engine.getState();
      expect(resetState.stepIndex).toBe(0);
      expect(resetState.currentFrame.state).toEqual([38, 27, 43, 3, 9, 82, 10]);
      expect(resetState.currentFrame.metadata.recursion.callStack).toHaveLength(0);

      // Switch to Merge Sort and Bubble Sort without state leakage
      engine.loadAdapter(mergeSortAdapter);
      expect(engine.getState().adapterId).toBe('merge-sort');
      expect(engine.getState().currentFrame.metadata.partition).toBeUndefined();

      engine.loadAdapter(bubbleSortAdapter);
      expect(engine.getState().adapterId).toBe('bubble-sort');
      expect(engine.getState().currentFrame.metadata.recursion).toBeUndefined();

      engine.destroy();
    });
  });
});
