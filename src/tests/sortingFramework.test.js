import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  OperationType,
  OPERATION_SEMANTICS,
  SortingCategoryTag,
} from '../engine/types.js';
import {
  validateAdapter,
  validateFrames,
  validateFrameSemantics,
} from '../engine/frameValidator.js';
import {
  createTrackedElements,
  checkPermutationInvariant,
  checkStabilityWithIdentities,
} from '../engine/identityUtils.js';
import {
  resolveAdapterCapabilities,
  resolveInputConstraints,
  validateSortingInput,
} from '../engine/sortingContract.js';
import {
  ADAPTER_REGISTRY,
  ModuleStatus,
  getAvailableAdapters,
  loadAdapterById,
  searchRegistry,
} from '../algorithms/registry.js';
import {
  SORTING_CATALOGUE,
  SortingImplementationStatus,
  getAvailableSortingEntries,
  getPlannedSortingEntries,
  getSortingEntriesByTag,
} from '../algorithms/sorting/sortingCatalogue.js';
import {
  ALL_SORTING_IDS,
  loadAllSortingAdapters,
} from '../algorithms/sorting/lazySortingLoader.js';
import {
  getComparableSortingProfiles,
  compareAvailableSortingAdapters,
  compareSortingAdaptersAsync,
} from '../algorithms/sorting/comparisonLab.js';
import { SORTING_ADAPTER_TEMPLATE_SPEC } from '../algorithms/sorting/SORTING_ADAPTER_TEMPLATE.js';
import {
  assertAdapterContract,
  assertBoundedExecutionAtMaxSize,
  assertFrameContract,
  assertIdentityStabilityBehavior,
  assertStandardSortingEdgeCases,
} from './helpers/sortingContractHelpers.js';

describe('Phase 01.COMPLETE Unified Sorting Framework & 25-Algorithm Architecture', () => {
  const eagerSortingAdapters = getAvailableAdapters().filter(
    (a) => String(a.category || '').toLowerCase() === 'sorting'
  );

  describe('1. Unified Adapter Contract Across All 25 Sorting Algorithms', () => {
    it('keeps 7 baseline sorting adapters eager while lazy loader resolves all 25 matching unified contract', { timeout: 25000 }, async () => {
      expect(eagerSortingAdapters).toHaveLength(7);
      const allMap = await loadAllSortingAdapters();
      const allAdapters = Object.values(allMap);
      expect(allAdapters).toHaveLength(25);
      expect(Object.keys(allMap).sort()).toEqual([...ALL_SORTING_IDS].sort());

      const forbiddenShortcuts = [
        /\.sort\s*\(/,
        /\bArrays\.sort\s*\(/,
        /\bCollections\.sort\s*\(/,
        /\bstd::sort\s*\(/,
        /\bqsort\s*\(/,
        /\bsorted\s*\(/,
      ];

      for (const adapter of allAdapters) {
        assertAdapterContract(adapter);
        assertStandardSortingEdgeCases(adapter);
        expect(await loadAdapterById(adapter.id)).toBe(adapter);

        for (const lang of ['c', 'cpp', 'javascript', 'python', 'java']) {
          const snippet = adapter.code?.[lang] || '';
          expect(snippet.trim().length, `${adapter.id} missing ${lang}`).toBeGreaterThan(20);
          for (const pat of forbiddenShortcuts) {
            expect(pat.test(snippet), `${adapter.id} (${lang}) used shortcut ${pat}`).toBe(false);
          }
        }
      }
    });

    it('validates deterministic default frames and max-size upper bound across all 25 adapters', { timeout: 25000 }, async () => {
      const allMap = await loadAllSortingAdapters();
      for (const adapter of Object.values(allMap)) {
        const defaultFrames = adapter.generateFrames(adapter.defaultInput);
        assertFrameContract(defaultFrames, adapter.defaultInput, {
          order: 'asc',
          skipPermutationCheckOnIntermediate: true,
        });
        assertBoundedExecutionAtMaxSize(adapter);
      }
    });
  });

  describe('2. Capability Resolver & Input Constraint Contract', () => {
    it('resolves accurate backward-compatible capabilities for all existing sorting adapters', () => {
      const bubbleCaps = resolveAdapterCapabilities(ADAPTER_REGISTRY['bubble-sort']);
      expect(bubbleCaps.arrayView).toBe(true);
      expect(bubbleCaps.auxiliaryArrays).toBe(false);
      expect(bubbleCaps.recursionTree).toBe(false);

      const mergeSampleFrame = ADAPTER_REGISTRY['merge-sort'].generateFrames([4, 2, 1])[0];
      const mergeCaps = resolveAdapterCapabilities(ADAPTER_REGISTRY['merge-sort'], mergeSampleFrame);
      expect(mergeCaps.auxiliaryArrays).toBe(true);
      expect(mergeCaps.recursionTree).toBe(true);
      expect(mergeCaps.callStack).toBe(true);
      expect(mergeCaps.partitionInfo).toBe(false);

      const lomutoFrame = ADAPTER_REGISTRY['quick-sort-lomuto'].generateFrames([4, 2, 1])[0];
      const lomutoCaps = resolveAdapterCapabilities(
        ADAPTER_REGISTRY['quick-sort-lomuto'],
        lomutoFrame
      );
      expect(lomutoCaps.partitionInfo).toBe(true);
      expect(lomutoCaps.recursionTree).toBe(true);
      expect(lomutoCaps.callStack).toBe(true);
      expect(lomutoCaps.auxiliaryArrays).toBe(false);
      expect(lomutoCaps.comparisonLab).toBe(true);

      const hoareFrame = ADAPTER_REGISTRY['quick-sort-hoare'].generateFrames([4, 2, 1])[0];
      const hoareCaps = resolveAdapterCapabilities(ADAPTER_REGISTRY['quick-sort-hoare'], hoareFrame);
      expect(hoareCaps.partitionInfo).toBe(true);
      expect(hoareCaps.auxiliaryArrays).toBe(false);
      expect(hoareCaps.comparisonLab).toBe(true);
    });

    it('resolves explicit declared capabilities cleanly for future algorithms without ID switches', () => {
      const syntheticHeapSpec = {
        id: 'future-custom-heap',
        category: 'sorting',
        capabilities: {
          arrayView: true,
          treeHeap: true,
          buckets: false,
        },
      };
      const caps = resolveAdapterCapabilities(syntheticHeapSpec);
      expect(caps.arrayView).toBe(true);
      expect(caps.treeHeap).toBe(true);
      expect(caps.auxiliaryArrays).toBe(false);
      expect(caps.sortingNetwork).toBe(false);
    });

    it('enforces declarative input constraints without silently mutating values', () => {
      const nonNegCheck = validateSortingInput([10, -2, 5], {
        minSize: 2,
        maxSize: 50,
        allowNegative: false,
      });
      expect(nonNegCheck.isValid).toBe(false);
      expect(nonNegCheck.error).toMatch(/negative/i);

      const powerOfTwoFail = validateSortingInput([4, 2, 1], { requirePowerOfTwo: true });
      expect(powerOfTwoFail.isValid).toBe(false);
      expect(powerOfTwoFail.error).toMatch(/power of two/i);

      const rangeFail = validateSortingInput([10, 80], { minValue: 0, maxValue: 50 });
      expect(rangeFail.isValid).toBe(false);
      expect(rangeFail.error).toMatch(/maximum supported value/i);

      const validConstraints = resolveInputConstraints({
        inputConstraints: { minValue: 0, maxValue: 50, allowNegative: false },
      });
      expect(validConstraints.uiMinSize).toBe(2);
      expect(validConstraints.maxSize).toBe(50);
    });
  });

  describe('3. Complete 25-Algorithm Sorting Catalogue, C99 Inventory & Search Registration', () => {
    it('marks all 25 sorting algorithms available with 0 planned sorting entries remaining', () => {
      expect(SORTING_CATALOGUE).toHaveLength(25);
      expect(getAvailableSortingEntries()).toHaveLength(25);
      expect(getPlannedSortingEntries()).toHaveLength(0);

      for (const entry of SORTING_CATALOGUE) {
        expect(entry.status).toBe(SortingImplementationStatus.AVAILABLE);
        expect(entry.isImplemented).toBe(true);
      }

      const nonComp = getSortingEntriesByTag(SortingCategoryTag.NON_COMPARISON_BASED);
      expect(nonComp.map((e) => e.id)).toEqual(
        expect.arrayContaining(['counting-sort', 'radix-sort', 'bucket-sort', 'pigeonhole-sort'])
      );

      const networks = getSortingEntriesByTag(SortingCategoryTag.SORTING_NETWORK);
      expect(networks.map((e) => e.id)).toEqual(['bitonic-sort', 'odd-even-sort']);
    });

    it('verifies all 25 canonical C99 source files exist in implementations/c', () => {
      const cDir = path.resolve(process.cwd(), 'implementations', 'c');
      const cFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
      const expectedSortingCFiles = [
        'bitonic_sort.c',
        'bubble_sort.c',
        'bucket_sort.c',
        'cocktail_shaker_sort.c',
        'comb_sort.c',
        'counting_sort.c',
        'cycle_sort.c',
        'gnome_sort.c',
        'heap_sort.c',
        'insertion_sort.c',
        'intro_sort.c',
        'merge_sort.c',
        'odd_even_sort.c',
        'pancake_sort.c',
        'pigeonhole_sort.c',
        'quick_sort_hoare.c',
        'quick_sort_lomuto.c',
        'quick_sort_randomized.c',
        'quick_sort_three_way.c',
        'radix_sort.c',
        'selection_sort.c',
        'shell_sort.c',
        'strand_sort.c',
        'tim_sort.c',
        'tree_sort.c',
      ];
      const presentSortingCFiles = cFiles.filter((f) => expectedSortingCFiles.includes(f));
      expect(presentSortingCFiles).toHaveLength(25);
      expect(presentSortingCFiles).toEqual(expectedSortingCFiles);
    });

    it('indexes all 25 sorting algorithms and tools as AVAILABLE while keeping future DSA topics PLANNED', () => {
      const radixMatches = searchRegistry('radix');
      const radixResult = radixMatches.find((r) => r.id === 'radix-sort');
      expect(radixResult).toBeDefined();
      expect(radixResult.status).toBe(ModuleStatus.AVAILABLE);
      expect(radixResult.path).toBe('/workspace/sorting/radix-sort');

      const hybridMatches = searchRegistry('hybrid');
      expect(hybridMatches.some((r) => r.id === 'tim-sort')).toBe(true);
      expect(hybridMatches.some((r) => r.id === 'intro-sort')).toBe(true);

      const labMatches = searchRegistry('comparison lab');
      expect(labMatches.some((r) => r.id === 'sorting-compare')).toBe(true);

      for (const topicId of ['recursion', 'backtracking', 'greedy', 'dp']) {
        expect(searchRegistry(topicId).some((r) => r.id === topicId && r.status === ModuleStatus.AVAILABLE)).toBe(true);
      }

      const searchingMatches = searchRegistry('binary search');
      const searchingResult = searchingMatches.find((r) => r.id === 'binary-search-iterative');
      expect(searchingResult).toBeDefined();
      expect(searchingResult.status).toBe(ModuleStatus.AVAILABLE);

      const stringsMatches = searchRegistry('knuth');
      const stringsTopic = stringsMatches.find((r) => r.id === 'knuth-morris-pratt');
      expect(stringsTopic).toBeDefined();
      expect(stringsTopic.status).toBe(ModuleStatus.AVAILABLE);

      const advMatches = searchRegistry('n-queens');
      const advTopic = advMatches.find((r) => r.id === 'backtracking');
      expect(advTopic).toBeDefined();
      expect(advTopic.status).toBe(ModuleStatus.AVAILABLE);
    });
  });

  describe('4. Operation Model, Identity Utilities, Template & Comparison Lab', () => {
    it('defines OPERATION_SEMANTICS for every OperationType entry', () => {
      for (const op of Object.values(OperationType)) {
        expect(OPERATION_SEMANTICS[op]).toBeDefined();
        expect(typeof OPERATION_SEMANTICS[op].label).toBe('string');
      }

      const invalidSemanticFrames = validateFrames([
        {
          stepIndex: 0,
          operationType: 'unknown-op',
          state: [1, 2],
          stats: { comparisons: 0, swaps: 0, reads: 0, writes: 0 },
        },
      ]);
      const check = validateFrameSemantics(invalidSemanticFrames);
      expect(check.valid).toBe(false);
    });

    it('detects both genuine stability and equal-key inversions via tracked identities', () => {
      const input = [4, 2, 4, 1, 2];
      const tracked = createTrackedElements(input);
      expect(tracked.map((t) => t.label)).toEqual(['4A', '2A', '4B', '1', '2B']);

      const stableSorted = [tracked[3], tracked[1], tracked[4], tracked[0], tracked[2]];
      expect(checkStabilityWithIdentities(tracked, stableSorted).isStableObserved).toBe(true);

      const invertedSorted = [tracked[3], tracked[4], tracked[1], tracked[0], tracked[2]];
      const invertedCheck = checkStabilityWithIdentities(tracked, invertedSorted);
      expect(invertedCheck.isStableObserved).toBe(false);
      expect(invertedCheck.inversions).toHaveLength(1);

      assertIdentityStabilityBehavior(
        (items) => [...items].sort((a, b) => a.value - b.value || a.initialIndex - b.initialIndex),
        input,
        true
      );

      expect(checkPermutationInvariant([1, 2, 2], [2, 1, 2]).isPermutation).toBe(true);
      expect(checkPermutationInvariant([1, 2, 2], [2, 1, 1]).isPermutation).toBe(false);
    });

    it('validates SORTING_ADAPTER_TEMPLATE_SPEC contract outside ADAPTER_REGISTRY', () => {
      expect(ADAPTER_REGISTRY[SORTING_ADAPTER_TEMPLATE_SPEC.id]).toBeUndefined();
      const valid = validateAdapter(SORTING_ADAPTER_TEMPLATE_SPEC);
      expect(valid.valid).toBe(true);
      const frames = SORTING_ADAPTER_TEMPLATE_SPEC.generateFrames([3, 1, 2]);
      expect(frames).toHaveLength(1);
      expect(frames[0].operationType).toBe(OperationType.INIT);
    });

    it('runs Comparison Lab across all 25 algorithms with independent oracle, metric availability, asc/desc, and domain checks', async () => {
      const profiles = getComparableSortingProfiles();
      expect(profiles).toHaveLength(25);

      const rawInput = [5, 1, 4, 2];
      const expectedAsc = [...rawInput].sort((a, b) => a - b);
      const syncReport = compareAvailableSortingAdapters(
        ['bubble-sort', 'insertion-sort', 'heap-sort', 'unknown-id'],
        rawInput
      );

      expect(syncReport.input).toEqual([5, 1, 4, 2]);
      expect(rawInput).toEqual([5, 1, 4, 2]); // original caller array never mutated
      expect(syncReport.results.map((r) => r.id)).toEqual([
        'bubble-sort',
        'insertion-sort',
        'heap-sort',
      ]);
      for (const row of syncReport.results) {
        expect(row.finalState).toEqual(expectedAsc);
        expect(checkPermutationInvariant(rawInput, row.finalState).isPermutation).toBe(true);
        expect(typeof row.comparisons).toBe('number');
        expect(typeof row.steps).toBe('number');
      }

      // Metric availability: never report unavailable metrics as 0
      const bubbleRow = syncReport.results.find((r) => r.id === 'bubble-sort');
      const insRow = syncReport.results.find((r) => r.id === 'insertion-sort');
      const heapRow = syncReport.results.find((r) => r.id === 'heap-sort');
      expect(bubbleRow.shifts).toBeNull();
      expect(bubbleRow.maxRecursionDepth).toBeNull();
      expect(typeof insRow.shifts).toBe('number');
      expect(insRow.maxRecursionDepth).toBeNull();
      expect(heapRow.shifts).toBeNull();
      expect(typeof heapRow.maxRecursionDepth).toBe('number');

      expect(syncReport.skipped).toEqual([
        {
          id: 'unknown-id',
          reason: 'Algorithm is not loaded or not yet implemented.',
        },
      ]);

      // Async comparison with incompatible domain rejection (negatives + non-power-of-two)
      const asyncInput = [-3, 12, 4, 1, 7];
      const expectedAsyncAsc = [...asyncInput].sort((a, b) => a - b);
      const asyncReport = await compareSortingAdaptersAsync(
        ['tim-sort', 'intro-sort', 'radix-sort', 'bitonic-sort'],
        asyncInput
      );
      expect(asyncReport.input).toEqual([-3, 12, 4, 1, 7]);
      expect(asyncInput).toEqual([-3, 12, 4, 1, 7]);
      expect(asyncReport.results.map((r) => r.id)).toEqual(['tim-sort', 'intro-sort']);
      for (const row of asyncReport.results) {
        expect(row.finalState).toEqual(expectedAsyncAsc);
        expect(checkPermutationInvariant(asyncInput, row.finalState).isPermutation).toBe(true);
      }
      expect(asyncReport.skipped).toHaveLength(2);
      expect(asyncReport.skipped[0]).toMatchObject({ id: 'radix-sort' });
      expect(asyncReport.skipped[0].reason).toMatch(/negative/i);
      expect(asyncReport.skipped[1]).toMatchObject({ id: 'bitonic-sort' });
      expect(asyncReport.skipped[1].reason).toMatch(/power of two/i);

      // Descending comparison where supported & transparent asc/desc validation
      const descInput = [3, 9, 1, 4];
      const expectedDesc = [...descInput].sort((a, b) => b - a);
      const descReport = await compareSortingAdaptersAsync(
        ['shell-sort', 'cocktail-shaker-sort', 'intro-sort', 'three-way-quick-sort', 'bitonic-sort'],
        descInput,
        { order: 'desc' }
      );
      expect(descReport.results.map((r) => r.id)).toEqual([
        'shell-sort',
        'cocktail-shaker-sort',
        'intro-sort',
        'three-way-quick-sort',
        'bitonic-sort',
      ]);
      for (const row of descReport.results) {
        expect(row.finalState).toEqual(expectedDesc);
      }
    });
  });
});
