import { describe, it, expect } from 'vitest';
import {
  quickSortHoareAdapter,
  sortWithIdentityTags,
} from '../algorithms/sorting/quickSortHoareAdapter.js';
import { quickSortLomutoAdapter } from '../algorithms/sorting/quickSortLomutoAdapter.js';
import { mergeSortAdapter } from '../algorithms/sorting/mergeSortAdapter.js';
import { bubbleSortAdapter } from '../algorithms/sorting/bubbleSortAdapter.js';
import { validateAdapter, validateFrames } from '../engine/frameValidator.js';
import { getAdapterById, searchRegistry } from '../algorithms/registry.js';
import { OperationType } from '../engine/types.js';
import { VisualizationEngine } from '../engine/VisualizationEngine.js';

function createSeededRng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Quick Sort (Hoare Partition) Algorithm Adapter & Visualization', () => {
  describe('Adapter Contract & Registry Integration', () => {
    it('satisfies the AlgoLens AlgorithmAdapter contract', () => {
      const validation = validateAdapter(quickSortHoareAdapter);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('has accurate identification, complexity, and educational metadata', () => {
      expect(quickSortHoareAdapter.id).toBe('quick-sort-hoare');
      expect(quickSortHoareAdapter.name).toBe('Quick Sort (Hoare Partition)');
      expect(quickSortHoareAdapter.category).toBe('Sorting');
      expect(quickSortHoareAdapter.subCategory).toBe('Divide & Conquer Sorts');
      expect(quickSortHoareAdapter.dataStructureType).toBe('array');
      expect(quickSortHoareAdapter.isDemonstration).toBe(false);
      expect(quickSortHoareAdapter.supportsOrder).toBe(true);
      expect(quickSortHoareAdapter.defaultInput).toEqual([38, 27, 43, 3, 9, 82, 10]);

      expect(quickSortHoareAdapter.complexity.time.best).toBe('O(n log n)');
      expect(quickSortHoareAdapter.complexity.time.average).toContain('n log n');
      expect(quickSortHoareAdapter.complexity.time.worst).toBe('O(n²)');
      expect(quickSortHoareAdapter.complexity.space.auxiliary).toContain('O(log n)');
      expect(quickSortHoareAdapter.complexity.space.worst).toBe('O(n)');

      expect(quickSortHoareAdapter.educational.stability.isStable).toBe(false);
      expect(quickSortHoareAdapter.educational.invariant).toBeDefined();
      expect(quickSortHoareAdapter.educational.pseudocode).toBeDefined();
      expect(quickSortHoareAdapter.educational.dryRunTable).toBeDefined();
      expect(quickSortHoareAdapter.educational.advantages.length).toBeGreaterThan(0);
      expect(quickSortHoareAdapter.educational.limitations.length).toBeGreaterThan(0);
      expect(quickSortHoareAdapter.educational.useCases.length).toBeGreaterThan(0);
    });

    it('is registered in ADAPTER_REGISTRY and discoverable via searchRegistry', () => {
      const retrieved = getAdapterById('quick-sort-hoare');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe('quick-sort-hoare');

      const results = searchRegistry('hoare');
      expect(results.some((r) => r.id === 'quick-sort-hoare')).toBe(true);
      expect(results.find((r) => r.id === 'quick-sort-hoare')?.path).toBe(
        '/workspace/sorting/quick-sort-hoare'
      );
    });

    it('preserves canonical C implementation verbatim and provides aligned C++/JS/Python/Java', () => {
      expect(quickSortHoareAdapter.code.c).toContain('void swap(int *a, int *b)');
      expect(quickSortHoareAdapter.code.c).toContain('int partition(int arr[], int low, int high)');
      expect(quickSortHoareAdapter.code.c).toContain('int pivot = arr[low];');
      expect(quickSortHoareAdapter.code.c).toContain('int i = low - 1;');
      expect(quickSortHoareAdapter.code.c).toContain('int j = high + 1;');
      expect(quickSortHoareAdapter.code.c).toContain('} while (arr[i] < pivot);');
      expect(quickSortHoareAdapter.code.c).toContain('} while (arr[j] > pivot);');
      expect(quickSortHoareAdapter.code.c).toContain('if (i >= j)');
      expect(quickSortHoareAdapter.code.c).toContain('quickSort(arr, low, pi);');
      expect(quickSortHoareAdapter.code.c).toContain('quickSort(arr, pi + 1, high);');

      for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
        expect(typeof quickSortHoareAdapter.code[lang]).toBe('string');
        expect(quickSortHoareAdapter.code[lang].length).toBeGreaterThan(100);
      }
    });
  });

  describe('Default Execution Statistics & Exact Partition Trace', () => {
    it('produces exact sorted output and all exact Section 10 default metrics', () => {
      const input = [38, 27, 43, 3, 9, 82, 10];
      const snapshot = [...input];
      const frames = validateFrames(quickSortHoareAdapter.generateFrames(input));

      expect(input).toEqual(snapshot);

      const last = frames.at(-1);
      expect(last.operationType).toBe(OperationType.COMPLETE);
      expect(last.state).toEqual([3, 9, 10, 27, 38, 43, 82]);
      expect(last.finalizedIds).toEqual([0, 1, 2, 3, 4, 5, 6]);

      expect(last.stats.comparisons).toBe(31);
      expect(last.stats.custom.leftComparisons).toBe(15);
      expect(last.stats.custom.rightComparisons).toBe(16);
      expect(last.stats.custom.crossingChecks).toBe(13);
      expect(last.stats.swaps).toBe(7);
      expect(last.stats.custom.swapCalls).toBe(7);
      expect(last.stats.custom.distinctSwaps).toBe(7);
      expect(last.stats.custom.selfSwaps).toBe(0);
      expect(last.stats.reads).toBe(51);
      expect(last.stats.writes).toBe(14);
      expect(last.stats.custom.pivotReads).toBe(6);
      expect(last.stats.custom.scanComparisonReads).toBe(31);
      expect(last.stats.custom.swapReads).toBe(14);
      expect(last.stats.custom.swapWrites).toBe(14);
      expect(last.stats.custom.quickSortCalls).toBe(13);
      expect(last.stats.custom.partitionCalls).toBe(6);
      expect(last.stats.custom.baseCases).toBe(7);
      expect(last.stats.custom.singletonBaseCases).toBe(7);
      expect(last.stats.custom.emptyBaseCases).toBe(0);
      expect(last.stats.custom.maxActiveQuickSortFrames).toBe(4);
      expect(last.stats.custom.maxRecursionDepth).toBe(3);
      expect(last.stats.custom.auxiliaryAllocations).toBe(0);
    });

    it('matches the exact 6-partition depth-first trace and first-partition output [10, 27, 9, 3, 43, 82, 38]', () => {
      const frames = validateFrames(
        quickSortHoareAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );

      const partReturns = [];
      for (let idx = 0; idx < frames.length; idx++) {
        const f = frames[idx];
        if (f.operationType === OperationType.RETURN && f.metadata.partition.stage === 'partition-return') {
          // Find corresponding partition entry before this return
          let entryIdx = idx - 1;
          while (
            entryIdx >= 0 &&
            !(
              frames[entryIdx].operationType === OperationType.CALL &&
              frames[entryIdx].metadata.recursion.callStack.at(-1)?.functionName === 'partition' &&
              frames[entryIdx].metadata.partition.low === f.metadata.partition.low &&
              frames[entryIdx].metadata.partition.high === f.metadata.partition.high
            )
          ) {
            entryIdx--;
          }
          const prevStats = frames[entryIdx].stats;
          partReturns.push({
            low: f.metadata.partition.low,
            high: f.metadata.partition.high,
            pivot: f.metadata.partition.pivotValue,
            boundary: f.metadata.partition.partitionIndex,
            leftCmps: f.stats.custom.leftComparisons - prevStats.custom.leftComparisons,
            rightCmps: f.stats.custom.rightComparisons - prevStats.custom.rightComparisons,
            swaps: f.stats.swaps - prevStats.swaps,
            state: f.state,
            finalizedIds: f.finalizedIds,
            pivotCurrentIndex: f.metadata.partition.pivotCurrentIndex,
          });
        }
      }

      expect(partReturns).toHaveLength(6);
      expect(partReturns.map(({ low, high, pivot, boundary, leftCmps, rightCmps, swaps }) => ({
        low,
        high,
        pivot,
        boundary,
        leftCmps,
        rightCmps,
        swaps,
      }))).toEqual([
        { low: 0, high: 6, pivot: 38, boundary: 3, leftCmps: 5, rightCmps: 4, swaps: 2 },
        { low: 0, high: 3, pivot: 10, boundary: 1, leftCmps: 3, rightCmps: 3, swaps: 2 },
        { low: 0, high: 1, pivot: 3, boundary: 0, leftCmps: 1, rightCmps: 2, swaps: 0 },
        { low: 2, high: 3, pivot: 27, boundary: 2, leftCmps: 2, rightCmps: 2, swaps: 1 },
        { low: 4, high: 6, pivot: 43, boundary: 4, leftCmps: 2, rightCmps: 3, swaps: 1 },
        { low: 5, high: 6, pivot: 82, boundary: 5, leftCmps: 2, rightCmps: 2, swaps: 1 },
      ]);

      // First partition array and boundary semantics
      expect(partReturns[0].state).toEqual([10, 27, 9, 3, 43, 82, 38]);
      expect(partReturns[0].boundary).toBe(3);
      expect(partReturns[0].pivotCurrentIndex).toBe(6); // 38 moved to [6], NOT at boundary 3!
      expect(partReturns[0].finalizedIds).toEqual([]); // Never mark boundary as finalized pivot!
    });
  });

  describe('Partition Invariants, Pointer Safety & Constant Stored Pivot', () => {
    it('enforces strict shrinking recursive ranges, valid pointer bounds, and ascending/descending partition invariants', () => {
      for (const order of ['asc', 'desc']) {
        const frames = validateFrames(
          quickSortHoareAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10], { order })
        );

        let activePivotCheck = null;
        for (const frame of frames) {
          const p = frame.metadata.partition;
          expect(p.finalizedPivotIndices).toEqual([]);

          if (p.stage === 'pivot-capture') {
            activePivotCheck = p.pivotValue;
          } else if (p.low !== null && p.pivotValue !== null) {
            expect(p.pivotValue).toBe(activePivotCheck);
          }

          // Never index outside [low..high] on compare or swap frames
          if (p.stage === 'left-compare' || p.stage === 'right-compare') {
            expect(frame.comparisonIds).toHaveLength(1);
            expect(frame.comparisonIds[0]).toBeGreaterThanOrEqual(p.low);
            expect(frame.comparisonIds[0]).toBeLessThanOrEqual(p.high);
          }

          if (p.stage === 'swap') {
            expect(p.activeSwap.isSelfSwap).toBe(false);
            expect(p.activeSwap.leftIndex).toBeLessThan(p.activeSwap.rightIndex);
          }

          // On established regions & partition return, verify Hoare invariants
          if (p.low !== null && p.leftEstablishedEnd >= p.low) {
            for (let k = p.low; k <= p.leftEstablishedEnd; k++) {
              if (order === 'asc') {
                expect(frame.state[k]).toBeLessThanOrEqual(p.pivotValue);
              } else {
                expect(frame.state[k]).toBeGreaterThanOrEqual(p.pivotValue);
              }
            }
          }
          if (p.high !== null && p.rightEstablishedStart <= p.high) {
            for (let k = p.rightEstablishedStart; k <= p.high; k++) {
              if (order === 'asc') {
                expect(frame.state[k]).toBeGreaterThanOrEqual(p.pivotValue);
              } else {
                expect(frame.state[k]).toBeLessThanOrEqual(p.pivotValue);
              }
            }
          }

          if (p.stage === 'partition-return') {
            const j = p.partitionIndex;
            expect(j).toBeGreaterThanOrEqual(p.low);
            expect(j).toBeLessThan(p.high); // Strictly smaller subranges [low..j] and [j+1..high]
            for (let k = p.low; k <= j; k++) {
              expect(order === 'asc' ? frame.state[k] <= p.pivotValue : frame.state[k] >= p.pivotValue).toBe(true);
            }
            for (let k = j + 1; k <= p.high; k++) {
              expect(order === 'asc' ? frame.state[k] >= p.pivotValue : frame.state[k] <= p.pivotValue).toBe(true);
            }
          }
        }
      }
    });

    it('supports edge cases, duplicates, all-equal balanced splits, negatives, and seeded randomized arrays', () => {
      const emptyLast = validateFrames(quickSortHoareAdapter.generateFrames([])).at(-1);
      expect(emptyLast.state).toEqual([]);
      expect(emptyLast.stats.custom.quickSortCalls).toBe(0);

      const singleLast = validateFrames(quickSortHoareAdapter.generateFrames([42])).at(-1);
      expect(singleLast.state).toEqual([42]);
      expect(singleLast.stats.custom.singletonBaseCases).toBe(1);
      expect(singleLast.stats.custom.emptyBaseCases).toBe(0);

      // All-equal [5, 5, 5, 5, 5] splits cleanly with O(log n) depth and 0 self-swaps
      const eqFrames = validateFrames(quickSortHoareAdapter.generateFrames([5, 5, 5, 5, 5]));
      expect(eqFrames.at(-1).state).toEqual([5, 5, 5, 5, 5]);
      expect(eqFrames.at(-1).stats.custom.selfSwaps).toBe(0);
      expect(eqFrames.at(-1).stats.custom.maxRecursionDepth).toBeLessThanOrEqual(3);

      const cases = [
        [27, 10],
        [10, 27],
        [1, 2, 3, 4, 5],
        [5, 4, 3, 2, 1],
        [-10, 0, 5, -3, 0, 12],
        [9, 1, 8, 2, 7, 3],
      ];

      for (const arr of cases) {
        const asc = validateFrames(quickSortHoareAdapter.generateFrames(arr, { order: 'asc' })).at(-1);
        expect(asc.state).toEqual([...arr].sort((a, b) => a - b));
        expect(asc.stats.custom.selfSwaps).toBe(0);

        const desc = validateFrames(quickSortHoareAdapter.generateFrames(arr, { order: 'desc' })).at(-1);
        expect(desc.state).toEqual([...arr].sort((a, b) => b - a));
        expect(desc.stats.custom.selfSwaps).toBe(0);
      }

      // Deterministic seeded randomized correctness + identity preservation
      const rng = createSeededRng(20261202);
      for (let trial = 0; trial < 25; trial++) {
        const len = Math.floor(rng() * 18) + 2;
        const arr = Array.from({ length: len }, () => Math.floor(rng() * 41) - 20);
        const order = trial % 2 === 0 ? 'asc' : 'desc';

        const tagged = arr.map((value, idx) => ({ value, id: idx }));
        const expected = sortWithIdentityTags(tagged, order);

        const last = validateFrames(quickSortHoareAdapter.generateFrames(arr, { order })).at(-1);
        expect(last.state).toEqual(expected.map((x) => x.value));
        expect(last.metadata.originIndices).toEqual(expected.map((x) => x.id));
        expect(last.stats.custom.selfSwaps).toBe(0);
        expect(last.stats.custom.emptyBaseCases).toBe(0);
      }
    });
  });

  describe('Identity Preservation & Instability Demonstration', () => {
    it('preserves original element identities across equal-valued swaps and demonstrates instability on [2A, 2B, 1]', () => {
      // [2A, 2B, 1] -> [1, 2B, 2A]
      const ascTagged = [
        { value: 2, id: '2A' },
        { value: 2, id: '2B' },
        { value: 1, id: '1' },
      ];
      expect(sortWithIdentityTags(ascTagged, 'asc').map((x) => x.id)).toEqual(['1', '2B', '2A']);

      const ascFrame = validateFrames(
        quickSortHoareAdapter.generateFrames([2, 2, 1], { order: 'asc' })
      ).at(-1);
      expect(ascFrame.state).toEqual([1, 2, 2]);
      expect(ascFrame.metadata.originIndices).toEqual([2, 1, 0]);
      expect(ascFrame.metadata.elementTags).toEqual(['', 'B', 'A']);

      // Equal-valued exchange preserving distinct identities: [2A, 1, 2B] -> swap(0, 2) swaps 2A and 2B!
      const eqSwapFrames = validateFrames(quickSortHoareAdapter.generateFrames([2, 1, 2], { order: 'asc' }));
      const swapFrame = eqSwapFrames.find((f) => f.operationType === OperationType.SWAP);
      expect(swapFrame).toBeDefined();
      expect(swapFrame.state).toEqual([2, 1, 2]);
      expect(swapFrame.metadata.originIndices).toEqual([2, 1, 0]);
      expect(swapFrame.metadata.elementTags).toEqual(['B', '', 'A']);
    });
  });

  describe('Call Stack, Recursion Tree, Source Mappings & Engine Reversibility', () => {
    it('maintains valid LIFO call stack, singleton-leaf tree, valid 5-language lines, and deterministic reversibility', () => {
      const frames = validateFrames(
        quickSortHoareAdapter.generateFrames([38, 27, 43, 3, 9, 82, 10])
      );
      expect(frames[0].metadata.recursion.callStack).toHaveLength(0);
      expect(frames.at(-1).metadata.recursion.callStack).toHaveLength(0);

      for (let idx = 1; idx < frames.length; idx++) {
        const prev = frames[idx - 1].metadata.recursion.callStack;
        const curr = frames[idx].metadata.recursion.callStack;
        expect(Math.abs(curr.length - prev.length)).toBeLessThanOrEqual(1);
        for (let s = 0; s < curr.length; s++) {
          if (s > 0) {
            expect(curr[s].parentCallId).toBe(curr[s - 1].callId);
            expect(curr[s].depth).toBe(curr[s - 1].depth + 1);
          } else {
            expect(curr[s].parentCallId).toBeNull();
            expect(curr[s].depth).toBe(0);
          }
        }
      }

      // Recursion tree terminates with singleton leaves and [low..j], [j+1..high] children
      const finalTree = frames.at(-1).metadata.recursion.tree;
      expect(finalTree.nodes.every((n) => n.status === 'completed')).toBe(true);
      const leaves = finalTree.nodes.filter((n) => n.childIds.length === 0);
      expect(leaves).toHaveLength(7);
      expect(leaves.every((leaf) => leaf.left === leaf.right && !leaf.isEmptyRange)).toBe(true);

      // Valid 1-based line numbers across all 5 languages
      const linesByLang = Object.fromEntries(
        Object.entries(quickSortHoareAdapter.code).map(([lang, src]) => [lang, src.split('\n')])
      );
      for (const frame of frames) {
        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          const ln = frame.metadata.codeLines[lang];
          expect(typeof ln).toBe('number');
          expect(ln).toBeGreaterThanOrEqual(1);
          expect(ln).toBeLessThanOrEqual(linesByLang[lang].length);
        }
      }

      // Engine reversibility, seeking, restart, and switching
      const engine = new VisualizationEngine();
      engine.loadAdapter(quickSortHoareAdapter);
      const swapIdx = engine.frames.findIndex((f) => f.operationType === OperationType.SWAP);
      engine.goToStep(swapIdx);
      expect(engine.getState().currentFrame.metadata.recursion.callStack.at(-1).functionName).toBe('swap');
      engine.prevStep();
      expect(engine.getState().currentFrame).toEqual(engine.frames[swapIdx - 1]);
      engine.nextStep();
      expect(engine.getState().currentFrame).toEqual(engine.frames[swapIdx]);
      engine.goToStep(engine.frames.length - 1);
      expect(engine.getState().isCompleted).toBe(true);
      engine.restart();
      expect(engine.getState().stepIndex).toBe(0);
      expect(engine.getState().currentFrame.metadata.recursion.callStack).toHaveLength(0);

      engine.loadAdapter(quickSortLomutoAdapter);
      expect(engine.getState().currentFrame.metadata.partition.scheme).toBe('lomuto');
      engine.loadAdapter(mergeSortAdapter);
      expect(engine.getState().currentFrame.metadata.partition).toBeUndefined();
      engine.loadAdapter(bubbleSortAdapter);
      expect(engine.getState().currentFrame.metadata.recursion).toBeUndefined();
      engine.destroy();
    });
  });

  describe('Max-Size (50 Elements) Frame-Budget & Worst-Case Compliance', () => {
    it(
      'stays within MAX_EXECUTION_FRAMES = 5000 for sorted, reverse-sorted, all-equal, and randomized n = 50 inputs',
      () => {
        const sorted50 = Array.from({ length: 50 }, (_, i) => i + 1);
        const rev50 = Array.from({ length: 50 }, (_, i) => 50 - i);
        const eq50 = Array.from({ length: 50 }, () => 7);
        const rng = createSeededRng(20261203);
        const rand50 = Array.from({ length: 50 }, () => Math.floor(rng() * 100) - 50);

        for (const [arr, expected] of [
          [sorted50, sorted50],
          [rev50, sorted50],
          [eq50, eq50],
          [rand50, [...rand50].sort((a, b) => a - b)],
        ]) {
          const raw = quickSortHoareAdapter.generateFrames(arr, { order: 'asc' });
          expect(raw.length).toBeLessThanOrEqual(5000);
          const validated = validateFrames(raw);
          expect(validated).toHaveLength(raw.length);
          expect(validated.at(-1).state).toEqual(expected);
          expect(validated.at(-1).stats.custom.selfSwaps).toBe(0);
        }
      },
      15000
    );
  });
});
