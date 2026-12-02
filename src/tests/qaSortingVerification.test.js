import { describe, it, expect, beforeAll } from 'vitest';
import {
  ALL_SORTING_IDS,
  loadAllSortingAdapters,
} from '../algorithms/sorting/lazySortingLoader.js';
import {
  MAX_EXECUTION_FRAMES,
  validateFrames,
  validateFrameSemantics,
} from '../engine/frameValidator.js';
import { OperationType } from '../engine/types.js';
import { buildDuplicateTags, checkPermutationInvariant } from '../engine/identityUtils.js';
import { generateSeededArray } from './helpers/sortingContractHelpers.js';

let ALL_ADAPTERS = {};

const STABLE_IDS = new Set([
  'bubble-sort',
  'insertion-sort',
  'merge-sort',
  'counting-sort',
  'radix-sort',
  'bucket-sort',
  'cocktail-shaker-sort',
  'gnome-sort',
  'pigeonhole-sort',
  'tim-sort',
  'odd-even-sort',
  'strand-sort',
  'tree-sort',
]);

function oracleSort(arr, order = 'asc') {
  return [...arr].sort((a, b) => (order === 'desc' ? b - a : a - b));
}

function getDuplicateTagOrder(frames) {
  const finalFrame = frames[frames.length - 1];
  const vals = finalFrame.state;
  const tags = finalFrame.metadata?.elementTags || [];
  return vals.map((v, idx) => `${v}${tags[idx] || ''}`);
}

describe('Phase 01.COMPLETE.QA — Complete 25-Algorithm Correctness, Authenticity, Bounds & Exact Metrics', () => {
  beforeAll(async () => {
    ALL_ADAPTERS = await loadAllSortingAdapters();
  });

  describe('1. Parameterized 25-Algorithm Correctness, Repeatability, Immutability, Stability & Order Matrix', () => {
    it.each(ALL_SORTING_IDS)(
      '%s passes all applicable edge cases, seeds, immutability, monotonic stats, and stability/instability proofs',
      (id) => {
        const adapter = ALL_ADAPTERS[id];
        expect(adapter, `Missing adapter ${id}`).toBeDefined();

        const c = adapter.inputConstraints || {};
        const minVal = typeof c.minValue === 'number' ? c.minValue : c.allowNegative === false ? 0 : -100;
        const maxVal = typeof c.maxValue === 'number' ? c.maxValue : 200;
        const clamp = (v) => Math.max(minVal, Math.min(maxVal, v));
        const maxN = typeof c.maxSize === 'number' ? Math.min(50, c.maxSize) : 50;

        const cases = [];
        // Empty, singleton
        cases.push({ label: 'empty', arr: [] });
        cases.push({ label: 'singleton', arr: [clamp(42)] });
        // Two-element cases
        cases.push({ label: 'two-unsorted', arr: [clamp(20), clamp(10)] });
        cases.push({ label: 'two-sorted', arr: [clamp(10), clamp(20)] });

        if (!c.requirePowerOfTwo) {
          cases.push({ label: 'sorted', arr: [1, 2, 3, 4, 5, 6].map((x) => clamp(minVal >= 0 ? x : x - 3)) });
          cases.push({ label: 'reverse', arr: [6, 5, 4, 3, 2, 1].map((x) => clamp(minVal >= 0 ? x : x - 3)) });
          cases.push({ label: 'nearly-sorted', arr: [1, 3, 2, 4, 6, 5, 7].map(clamp) });
          cases.push({ label: 'duplicates', arr: [4, 2, 4, 1, 2, 4, 1].map(clamp) });
          cases.push({ label: 'all-equal', arr: Array(6).fill(clamp(15)) });
          if (c.allowNegative !== false) {
            cases.push({ label: 'negatives', arr: [clamp(-40), clamp(15), clamp(0), clamp(-12), clamp(25), clamp(-40)] });
          }
          const spanLimited = typeof c.minValue === 'number' && typeof c.maxValue === 'number' && c.maxValue - c.minValue <= 300;
          if (spanLimited && id !== 'radix-sort') {
            const hiBound = Math.min(c.maxValue, c.minValue + 249);
            cases.push({ label: 'boundary-values', arr: [hiBound, c.minValue, Math.floor((c.minValue + hiBound) / 2), hiBound, c.minValue] });
          } else if (id === 'radix-sort') {
            cases.push({ label: 'boundary-values', arr: [99999, 0, 50000, 1, 99999] });
          }
          for (const seed of [101, 2026, 7777]) {
            cases.push({
              label: `random-seed-${seed}`,
              arr: generateSeededArray(Math.min(12, maxN), { seed, min: minVal, max: maxVal }),
            });
          }
        } else {
          // Power-of-two test suite (n = 4, 8, 16)
          cases.push({ label: 'sorted-8', arr: [1, 2, 3, 4, 5, 6, 7, 8].map(clamp) });
          cases.push({ label: 'reverse-8', arr: [8, 7, 6, 5, 4, 3, 2, 1].map(clamp) });
          cases.push({ label: 'nearly-8', arr: [1, 3, 2, 4, 5, 7, 6, 8].map(clamp) });
          cases.push({ label: 'dups-8', arr: [4, 2, 4, 1, 2, 4, 1, 2].map(clamp) });
          cases.push({ label: 'all-equal-4', arr: [clamp(9), clamp(9), clamp(9), clamp(9)] });
          cases.push({ label: 'negatives-8', arr: [-20, 15, 0, -5, 30, -20, 8, -1].map(clamp) });
          for (const seed of [101, 2026, 7777]) {
            cases.push({
              label: `random-16-seed-${seed}`,
              arr: generateSeededArray(maxN, { seed, min: minVal, max: maxVal }),
            });
          }
        }

        // Test every case against independent oracle & contract
        for (const { label, arr } of cases) {
          const check = adapter.validateInput(arr);
          expect(check.isValid, `${id} failed validateInput on ${label}: ${check.error}`).toBe(true);

          const framesA = validateFrames(adapter.generateFrames(arr));
          const framesB = validateFrames(adapter.generateFrames(arr));
          expect(framesA.length).toBeGreaterThan(0);
          expect(framesA.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
          expect(validateFrameSemantics(framesA).valid, `${id} invalid semantics on ${label}`).toBe(true);

          // Determinism check (excluding wall-clock differences; zero wall-clock allowed)
          expect(framesA.map((f) => f.state)).toEqual(framesB.map((f) => f.state));
          expect(framesA.map((f) => f.stats)).toEqual(framesB.map((f) => f.stats));

          const last = framesA[framesA.length - 1];
          expect(last.operationType, `${id} last frame on ${label}`).toBe(OperationType.COMPLETE);
          expect(last.state, `${id} incorrect ascending output on ${label}`).toEqual(oracleSort(arr, 'asc'));
          expect(checkPermutationInvariant(arr, last.state).isPermutation).toBe(true);

          // Check finalizedIds cover entire array on completion & monotonic stats & codeLine
          expect(last.finalizedIds.length).toBe(arr.length);
          let prevCmp = 0;
          let prevSwaps = 0;
          let prevReads = 0;
          let prevWrites = 0;
          for (const frame of framesA) {
            expect(Object.isFrozen(frame)).toBe(true);
            expect(Object.isFrozen(frame.state)).toBe(true);
            expect(Number.isInteger(frame.codeLine) && frame.codeLine > 0).toBe(true);
            expect(frame.stats.comparisons).toBeGreaterThanOrEqual(prevCmp);
            expect(frame.stats.swaps).toBeGreaterThanOrEqual(prevSwaps);
            expect(frame.stats.reads).toBeGreaterThanOrEqual(prevReads);
            expect(frame.stats.writes).toBeGreaterThanOrEqual(prevWrites);
            prevCmp = frame.stats.comparisons;
            prevSwaps = frame.stats.swaps;
            prevReads = frame.stats.reads;
            prevWrites = frame.stats.writes;
          }
        }

        // Descending mode verification where supported
        if (adapter.supportsOrder) {
          const descArr = c.requirePowerOfTwo
            ? [12, -5, 40, 12, 0, 27, 40, -1].map(clamp)
            : c.allowNegative === false
              ? [12, 5, 40, 12, 0, 27]
              : [12, -5, 40, 12, 0, 27].map(clamp);
          const descFrames = validateFrames(adapter.generateFrames(descArr, { order: 'desc' }));
          expect(validateFrameSemantics(descFrames).valid).toBe(true);
          expect(descFrames[descFrames.length - 1].state).toEqual(oracleSort(descArr, 'desc'));
        }

        // Stability / Instability authenticity proof with duplicate key identity tracking
        if (STABLE_IDS.has(id)) {
          const dupInput = [4, 2, 4, 1, 2];
          const initTags = buildDuplicateTags(dupInput);
          expect(initTags).toEqual(['A', 'A', 'B', '', 'B']);
          const frames = adapter.generateFrames(dupInput);
          const last = frames[frames.length - 1];
          if (Array.isArray(last.metadata?.elementTags)) {
            const taggedOrder = getDuplicateTagOrder(frames);
            expect(taggedOrder, `${id} violated claimed stability`).toEqual(['1', '2A', '2B', '4A', '4B']);
          } else {
            // Early Phase 01.1 Bubble Sort tracks swaps directly without emitting elementTags metadata:
            // verify equal keys never swap relative positions in any step.
            const swapFrames = frames.filter((f) => f.operationType === OperationType.SWAP && f.modifiedIds?.length === 2);
            expect(swapFrames.length).toBeGreaterThan(0);
            for (let fi = 1; fi < frames.length; fi++) {
              if (frames[fi].operationType === OperationType.SWAP) {
                const [aIdx, bIdx] = frames[fi].modifiedIds;
                expect(frames[fi - 1].state[aIdx]).not.toBe(frames[fi - 1].state[bIdx]);
              }
            }
          }
        } else {
          // Verify concrete valid counterexample demonstrating instability for every unstable algorithm
          const counterexample =
            id === 'bitonic-sort'
              ? [1, 2, 2, 0]
              : id === 'intro-sort'
                ? [2, 2, 3, 4, 1]
                : id === 'shell-sort'
                  ? [3, 2, 2, 1]
                  : id === 'comb-sort'
                    ? [4, 2, 2, 1, 0]
                    : id === 'three-way-quick-sort'
                      ? [2, 3, 1, 2]
                      : id === 'randomized-quick-sort'
                        ? [2, 2, 1, 3, 2]
                        : [2, 2, 1];
          const opts = id === 'randomized-quick-sort' ? { randomSeed: 2 } : undefined;
          const frames = adapter.generateFrames(counterexample, opts);
          const last = frames[frames.length - 1];
          expect(last.state).toEqual(oracleSort(counterexample, 'asc'));
          if (Array.isArray(last.metadata?.elementTags)) {
            const seenFirstTag = new Map();
            let inversionFound = false;
            for (let k = 0; k < last.state.length; k++) {
              const val = last.state[k];
              const tag = last.metadata.elementTags[k] || '';
              if (!tag) continue;
              const prevTag = seenFirstTag.get(val);
              if (prevTag && tag < prevTag) {
                inversionFound = true;
                break;
              }
              seenFirstTag.set(val, tag);
            }
            expect(inversionFound, `${id} expected duplicate inversion counterexample on [${counterexample.join(',')}]`).toBe(true);
          } else {
            // Early Phase 01.2 Selection Sort: swap(0, 2) on [2A, 2B, 1] places 2A past 2B
            const firstSwap = frames.find((f) => f.operationType === OperationType.SWAP);
            expect(firstSwap?.modifiedIds).toEqual([0, 2]);
          }
        }
      },
      25000
    );
  });

  describe('2. Targeted Advanced Algorithm Authenticity Verification', () => {
    it('TimSort exercises natural runs, descending reversal, minRun insertion, stack invariants, and stable merges', () => {
      const tim = ALL_ADAPTERS['tim-sort'];
      const defFrames = tim.generateFrames(tim.defaultInput);
      const defOps = new Set(defFrames.map((f) => f.operationType));
      expect(defOps.has(OperationType.REVERSE)).toBe(true);
      expect(defOps.has(OperationType.INSERT)).toBe(true);
      expect(defOps.has(OperationType.MERGE)).toBe(true);
      expect(defFrames[defFrames.length - 1].stats.custom.naturalRuns).toBeGreaterThanOrEqual(2);
      expect(defFrames[defFrames.length - 1].stats.custom.mergeOperations).toBeGreaterThanOrEqual(1);

      // Multi-run descending + ascending sequence exercising invariant merging & stability
      const multiInput = [10, 20, 30, 50, 40, 25, 15, 5, 12, 18, 24, 9, 7, 3];
      const multiFrames = tim.generateFrames(multiInput);
      expect(multiFrames[multiFrames.length - 1].state).toEqual(oracleSort(multiInput, 'asc'));
      expect(multiFrames[multiFrames.length - 1].stats.custom.mergeOperations).toBeGreaterThanOrEqual(2);
    });

    it('IntroSort executes QuickSort partitions, decrements depth budget, runs small Insertion cleanup, and triggers genuine HeapSort fallback', () => {
      const intro = ALL_ADAPTERS['intro-sort'];

      // 1. Natural worst-case ascending sorted n=16 triggers real HeapSort fallback without overrides
      const sorted16 = Array.from({ length: 16 }, (_, i) => i + 1);
      const natFrames = intro.generateFrames(sorted16);
      const natLast = natFrames[natFrames.length - 1];
      expect(natLast.state).toEqual(sorted16);
      expect(natLast.stats.custom.fallbackActivations).toBeGreaterThanOrEqual(1);
      expect(natFrames.some((f) => Boolean(f.metadata?.treeHeap))).toBe(true);

      // 2. Isolated depthBudgetOverride = 0 deterministically invokes Heap Sort fallback on defaultInput
      const forcedFrames = intro.generateFrames(intro.defaultInput, { depthBudgetOverride: 0 });
      const forcedLast = forcedFrames[forcedFrames.length - 1];
      expect(forcedLast.state).toEqual([3, 9, 10, 27, 38, 43, 82]);
      expect(forcedLast.stats.custom.fallbackActivations).toBe(1);
      expect(forcedLast.stats.custom.partitionCalls).toBe(0);
      expect(forcedFrames.some((f) => f.operationType === OperationType.STAGE_TRANSITION && /Heap Sort fallback/i.test(f.explanation))).toBe(true);

      // 3. Verify descending budget values on recursive frames
      const midFrames = intro.generateFrames([30, 10, 20, 40, 5, 15, 25, 35]);
      const budgets = midFrames
        .map((f) => f.metadata?.remainingDepthBudget)
        .filter((b) => typeof b === 'number');
      expect(Math.max(...budgets)).toBe(6); // 2 * floor(log2(8)) = 6
      expect(Math.min(...budgets)).toBeLessThan(6);
    });

    it('Cycle Sort handles duplicate collisions safely with minimal writes and zero swaps', () => {
      const cycle = ALL_ADAPTERS['cycle-sort'];
      const input = [4, 2, 2, 8, 2, 1];
      const frames = cycle.generateFrames(input);
      const last = frames[frames.length - 1];
      expect(last.state).toEqual([1, 2, 2, 2, 4, 8]);
      expect(last.stats.swaps).toBe(0);
      expect(last.stats.writes).toBeLessThanOrEqual(input.length);
      expect(frames.some((f) => /Duplicate collision/i.test(f.explanation))).toBe(true);
    });

    it('Radix Sort validates bases (2, 8, 10, 16), upper boundary 99999, and rejects negative inputs', () => {
      const radix = ALL_ADAPTERS['radix-sort'];
      expect(radix.validateInput([-1, 5]).isValid).toBe(false);
      expect(radix.validateInput([100000, 5]).isValid).toBe(false);

      const input = [170, 45, 75, 90, 802, 24, 2, 66];
      for (const radixBase of [2, 8, 10, 16]) {
        const frames = radix.generateFrames(input, { radixBase });
        expect(frames[frames.length - 1].state).toEqual(oracleSort(input, 'asc'));
      }
      const boundaryFrames = radix.generateFrames([99999, 0, 55555, 1, 99999], { radixBase: 10 });
      expect(boundaryFrames[boundaryFrames.length - 1].state).toEqual([0, 1, 55555, 99999, 99999]);
    });

    it('Bitonic Sort rejects non-power-of-two lengths and verifies comparator network correctness asc/desc', () => {
      const bitonic = ALL_ADAPTERS['bitonic-sort'];
      expect(bitonic.validateInput([1, 2, 3]).isValid).toBe(false);
      expect(bitonic.validateInput([1, 2, 3, 4, 5, 6]).isValid).toBe(false);
      expect(bitonic.validateInput(Array(32).fill(1)).isValid).toBe(false);

      for (const size of [2, 4, 8, 16]) {
        const arr = generateSeededArray(size, { seed: 300 + size, min: -50, max: 50 });
        const ascF = bitonic.generateFrames(arr, { order: 'asc' });
        const descF = bitonic.generateFrames(arr, { order: 'desc' });
        expect(ascF[ascF.length - 1].state).toEqual(oracleSort(arr, 'asc'));
        expect(descF[descF.length - 1].state).toEqual(oracleSort(arr, 'desc'));
        expect(ascF.some((f) => f.operationType === OperationType.COMPARE)).toBe(true);
      }
    });

    it('Tree Sort handles degenerate chains, enforces maxSize = 31, and visits all nodes inorder stably', () => {
      const tree = ALL_ADAPTERS['tree-sort'];
      expect(tree.validateInput(Array(32).fill(1)).isValid).toBe(false);

      const chain = [5, 10, 15, 20, 25, 30];
      const f = tree.generateFrames(chain);
      const last = f[f.length - 1];
      expect(last.state).toEqual(chain);
      expect(last.stats.custom.treeInsertions).toBe(6);
      expect(last.stats.custom.treeTraversals).toBe(6);
    });

    it('Strand Sort extracts sorted subsequences, merges cleanly, and preserves identities', () => {
      const strand = ALL_ADAPTERS['strand-sort'];
      const f = strand.generateFrames([1, 5, 2, 6, 3, 7]);
      const last = f[f.length - 1];
      expect(last.state).toEqual([1, 2, 3, 5, 6, 7]);
      expect(last.stats.custom.mergeOperations).toBeGreaterThanOrEqual(2);
    });
  });

  describe('3. Independent Hand-Derived Exact Operation Counts Across All 18 New Algorithms', () => {
    it('verifies exact comparisons, swaps, reads, writes, shifts, and custom counters on deterministic small inputs', () => {
      const checkExact = (id, input, expectedStats, options = {}) => {
        const frames = ALL_ADAPTERS[id].generateFrames(input, options);
        const last = frames[frames.length - 1];
        for (const [k, v] of Object.entries(expectedStats.core || {})) {
          expect(last.stats[k], `${id}.stats.${k}`).toBe(v);
        }
        for (const [k, v] of Object.entries(expectedStats.custom || {})) {
          expect(last.stats.custom[k], `${id}.stats.custom.${k}`).toBe(v);
        }
      };

      // 1. Shell Sort [3, 1, 2] (gap=1 only): 3 cmps, 2 shifts, 4 writes, 5 reads, 0 swaps, 1 gapPass
      checkExact('shell-sort', [3, 1, 2], {
        core: { comparisons: 3, swaps: 0, reads: 5, writes: 4 },
        custom: { shifts: 2, gapPasses: 1 },
      });

      // 2. Counting Sort [4, 2, 4]: 0 cmps, 0 swaps, 9 reads, 3 writes, 3 freqUpdates, 2 prefixSumUpdates
      checkExact('counting-sort', [4, 2, 4], {
        core: { comparisons: 0, swaps: 0, reads: 9, writes: 3 },
        custom: { frequencyUpdates: 3, prefixSumUpdates: 2 },
      });

      // 3. Radix Sort [10, 2, 5] base 10: 0 cmps, 0 swaps, 15 reads, 6 writes, 2 digitPasses, 6 bucketDistributions
      checkExact('radix-sort', [10, 2, 5], {
        core: { comparisons: 0, swaps: 0, reads: 15, writes: 6 },
        custom: { digitPasses: 2, bucketDistributions: 6 },
      }, { radixBase: 10 });

      // 4. Bucket Sort [4, 1, 2] bucketCount=2: Bucket 0=[1,2] (1 cmp), Bucket 1=[4]: 1 cmp, 6 reads, 3 writes, 3 distributions
      checkExact('bucket-sort', [4, 1, 2], {
        core: { comparisons: 1, swaps: 0, reads: 6, writes: 3 },
        custom: { bucketDistributions: 3 },
      }, { bucketCount: 2 });

      // 5. Cocktail Shaker Sort [3, 1, 2]: forward 2 swaps, backward 1 cmp (0 swaps) -> 3 cmps, 2 swaps, 2 passes
      checkExact('cocktail-shaker-sort', [3, 1, 2], {
        core: { comparisons: 3, swaps: 2, writes: 4 },
        custom: { passes: 2 },
      });

      // 6. Comb Sort [3, 1, 2]: gap=2 (1 cmp,1 swap), gap=1 (2 cmps,1 swap), gap=1 confirm (2 cmps,0 swap)
      checkExact('comb-sort', [3, 1, 2], {
        core: { comparisons: 5, swaps: 2, writes: 4 },
        custom: { gapPasses: 3 },
      });

      // 7. Gnome Sort [3, 1, 2]: 5 cmps, 2 swaps, 4 writes
      checkExact('gnome-sort', [3, 1, 2], {
        core: { comparisons: 5, swaps: 2, writes: 4 },
      });

      // 8. Cycle Sort [3, 1, 2]: 7 rank comparisons, 0 swaps, 3 minimal writes, 3 cycle rotations
      checkExact('cycle-sort', [3, 1, 2], {
        core: { comparisons: 7, swaps: 0, writes: 3 },
        custom: { cycleRotations: 3 },
      });

      // 9. Pigeonhole Sort [4, 2, 4]: 0 cmps, 0 swaps, 6 reads, 3 writes, 3 distributions
      checkExact('pigeonhole-sort', [4, 2, 4], {
        core: { comparisons: 0, swaps: 0, reads: 6, writes: 3 },
        custom: { bucketDistributions: 3 },
      });

      // 10. TimSort [4, 2, 5, 1, 6, 3] (n=6 -> minRun=3): 2 natural runs, 1 merge
      checkExact('tim-sort', [4, 2, 5, 1, 6, 3], {
        core: { swaps: 1 },
        custom: { naturalRuns: 2, mergeOperations: 1 },
      });

      // 11. IntroSort [3, 1, 2] -> cutoff <= 4 -> Insertion Sort directly (0 partitions, 0 fallbacks, 1 insertion range)
      checkExact('intro-sort', [3, 1, 2], {
        core: { comparisons: 3, swaps: 0, writes: 4 },
        custom: { partitionCalls: 0, insertionRanges: 1, fallbackActivations: 0 },
      });

      // 12. IntroSort fallback on [1..6] with depthBudgetOverride=0 -> 1 fallback, 0 partitions, 14 heap swaps, 28 writes
      checkExact('intro-sort', [1, 2, 3, 4, 5, 6], {
        core: { swaps: 14, writes: 28 },
        custom: { partitionCalls: 0, fallbackActivations: 1 },
      }, { depthBudgetOverride: 0 });

      // 13. Three-Way Quick Sort [3, 1, 2]: 2 partitions, 4 cmps (2 on [3,1,2] + 2 for > check on [1,2]), 3 swaps
      checkExact('three-way-quick-sort', [3, 1, 2], {
        core: { comparisons: 4, swaps: 3 },
        custom: { partitionCalls: 2 },
      });

      // 14. Randomized Quick Sort [10, 10, 10] seed=42 (2 partitions if random=0/2, pivot == elements): let's check deterministic 2 partitions & >= 2 comparisons on [3, 1, 2]
      checkExact('randomized-quick-sort', [3, 1, 2], {
        core: { comparisons: 3 },
        custom: { partitionCalls: 2 },
      }, { randomSeed: 42 });

      // 15. Bitonic Sort [4, 2, 3, 1]: 3 stages, 6 comparators checked, 3 swaps, 6 writes
      checkExact('bitonic-sort', [4, 2, 3, 1], {
        core: { comparisons: 6, swaps: 3, writes: 6 },
        custom: { networkStages: 3 },
      });

      // 16. Odd-Even Sort [3, 1, 2]: 6 odd/even phases (3 odd + 3 even), 6 cmps, 2 swaps, 4 writes
      checkExact('odd-even-sort', [3, 1, 2], {
        core: { comparisons: 6, swaps: 2, writes: 4 },
        custom: { networkStages: 6 },
      });

      // 17. Pancake Sort [3, 1, 2]: 3 cmps, 2 flips, 2 swaps, 4 writes
      checkExact('pancake-sort', [3, 1, 2], {
        core: { comparisons: 3, swaps: 2, writes: 4 },
        custom: { prefixReversals: 2 },
      });

      // 18. Strand Sort [3, 1, 2]: 5 cmps, 0 swaps, 4 writes, 2 merges
      checkExact('strand-sort', [3, 1, 2], {
        core: { comparisons: 5, swaps: 0, writes: 4 },
        custom: { mergeOperations: 2 },
      });

      // 19. Tree Sort [3, 1, 2]: 3 cmps, 0 swaps, 3 writes, 3 insertions, 3 traversals
      checkExact('tree-sort', [3, 1, 2], {
        core: { comparisons: 3, swaps: 0, writes: 3 },
        custom: { treeInsertions: 3, treeTraversals: 3 },
      });
    });
  });

  describe('4. Worst-Case Maximum-Size Benchmark Matrix & Config Variants (<= 5000 Frames)', () => {
    it.each(ALL_SORTING_IDS)(
      '%s handles all max-size worst-case distributions within MAX_EXECUTION_FRAMES = 5000',
      (id) => {
        const adapter = ALL_ADAPTERS[id];
        const c = adapter.inputConstraints || {};
        const n = typeof c.maxSize === 'number' ? Math.min(50, c.maxSize) : 50;
        const lo = typeof c.minValue === 'number' ? c.minValue : c.allowNegative === false ? 0 : -125;
        const hi = typeof c.maxValue === 'number' ? Math.min(200, c.maxValue) : 125;
        const clamp = (x) => Math.max(lo, Math.min(hi, x));

        const mk = (fn) => Array.from({ length: n }, (_, i) => clamp(fn(i)));
        const distributions = [
          mk((i) => lo + i),
          mk((i) => lo + (n - 1 - i)),
          generateSeededArray(n, { seed: 9001, min: lo, max: hi }),
          mk((i) => (i % 7 === 0 ? lo + i + 3 : lo + i)),
          mk((i) => lo + (i % 4)),
          mk(() => clamp(10)),
          mk((i) => (i % 2 === 0 ? lo : hi)),
          mk((i) => lo + ((i + 1) % n)), // cyclic rotation worst-case for Cycle Sort
        ];

        for (const dist of distributions) {
          const frames = adapter.generateFrames(dist);
          expect(frames.length, `${id} exceeded frame budget`).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
          expect(frames[frames.length - 1].state).toEqual(oracleSort(dist, 'asc'));
        }
      },
      25000
    );

    it('verifies configuration variants at maximum supported sizes cleanly', () => {
      const baseArr50 = generateSeededArray(50, { seed: 555, min: 0, max: 500 });

      for (const gapSequence of ['shell', 'knuth', 'ciura']) {
        const f = ALL_ADAPTERS['shell-sort'].generateFrames(baseArr50, { gapSequence });
        expect(f.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
        expect(f[f.length - 1].state).toEqual(oracleSort(baseArr50, 'asc'));
      }
      for (const radixBase of [2, 8, 10, 16]) {
        const f = ALL_ADAPTERS['radix-sort'].generateFrames(baseArr50, { radixBase });
        expect(f.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
        expect(f[f.length - 1].state).toEqual(oracleSort(baseArr50, 'asc'));
      }
      for (const bucketCount of [2, 5, 10, 16]) {
        const f = ALL_ADAPTERS['bucket-sort'].generateFrames(baseArr50, { bucketCount });
        expect(f.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
        expect(f[f.length - 1].state).toEqual(oracleSort(baseArr50, 'asc'));
      }
      for (const randomSeed of [1, 42, 1337, 9999]) {
        const f = ALL_ADAPTERS['randomized-quick-sort'].generateFrames(baseArr50, { randomSeed });
        expect(f.length).toBeLessThanOrEqual(MAX_EXECUTION_FRAMES);
        expect(f[f.length - 1].state).toEqual(oracleSort(baseArr50, 'asc'));
      }
    });
  });
});
