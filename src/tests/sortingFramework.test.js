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
  getComparableSortingProfiles,
  compareAvailableSortingAdapters,
} from '../algorithms/sorting/comparisonLab.js';
import { SORTING_ADAPTER_TEMPLATE_SPEC } from '../algorithms/sorting/SORTING_ADAPTER_TEMPLATE.js';
import {
  assertAdapterContract,
  assertBoundedExecutionAtMaxSize,
  assertFrameContract,
  assertIdentityStabilityBehavior,
  assertStandardSortingEdgeCases,
} from './helpers/sortingContractHelpers.js';

describe('Phase 01.F Unified Sorting Framework & Extensibility Architecture', () => {
  const sortingAdapters = getAvailableAdapters().filter(
    (a) => String(a.category || '').toLowerCase() === 'sorting'
  );

  describe('1. Unified Adapter Contract Across All Available Sorting Algorithms', () => {
    it('registers all 7 implemented sorting adapters matching unified contract', () => {
      expect(sortingAdapters).toHaveLength(7);
      for (const adapter of sortingAdapters) {
        assertAdapterContract(adapter);
        assertStandardSortingEdgeCases(adapter);
      }
    });

    it('validates deterministic default frames and n=50 upper bound across all 7 adapters', { timeout: 15000 }, () => {
      for (const adapter of sortingAdapters) {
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

  describe('3. Expanded Sorting Catalogue, Integrity & Search Registration', () => {
    it('contains 7 available and 18 planned algorithms with multi-tag taxonomy', () => {
      expect(SORTING_CATALOGUE).toHaveLength(25);
      expect(getAvailableSortingEntries()).toHaveLength(7);
      expect(getPlannedSortingEntries()).toHaveLength(18);

      const nonComp = getSortingEntriesByTag(SortingCategoryTag.NON_COMPARISON_BASED);
      expect(nonComp.map((e) => e.id)).toEqual(
        expect.arrayContaining(['counting-sort', 'radix-sort', 'bucket-sort', 'pigeonhole-sort'])
      );

      const networks = getSortingEntriesByTag(SortingCategoryTag.SORTING_NETWORK);
      expect(networks.map((e) => e.id)).toEqual(['bitonic-sort', 'odd-even-sort']);
    });

    it('keeps planned algorithms strictly non-executable and keeps C sources limited to published files', () => {
      for (const entry of getPlannedSortingEntries()) {
        expect(entry.status).toBe(SortingImplementationStatus.PLANNED);
        expect(entry.isImplemented).toBe(false);
        expect(ADAPTER_REGISTRY[entry.id]).toBeUndefined();
      }

      const cDir = path.resolve(process.cwd(), 'implementations', 'c');
      const cFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
      expect(cFiles).toEqual([
        'bubble_sort.c',
        'heap_sort.c',
        'insertion_sort.c',
        'merge_sort.c',
        'quick_sort_hoare.c',
        'quick_sort_lomuto.c',
        'selection_sort.c',
      ]);
    });

    it('indexes planned sorting entries in searchRegistry cleanly with PLANNED status', () => {
      const radixMatches = searchRegistry('radix');
      const radixResult = radixMatches.find((r) => r.id === 'radix-sort');
      expect(radixResult).toBeDefined();
      expect(radixResult.status).toBe(ModuleStatus.PLANNED);
      expect(radixResult.path).toBe('/workspace/sorting/radix-sort');

      const hybridMatches = searchRegistry('hybrid');
      expect(hybridMatches.some((r) => r.id === 'tim-sort')).toBe(true);
      expect(hybridMatches.some((r) => r.id === 'intro-sort')).toBe(true);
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

    it('runs Comparison Lab explicitly only on available adapters and skips planned algorithms', () => {
      const profiles = getComparableSortingProfiles();
      expect(profiles).toHaveLength(25);

      const report = compareAvailableSortingAdapters(
        ['bubble-sort', 'insertion-sort', 'heap-sort', 'shell-sort'],
        [5, 1, 4, 2]
      );
      expect(report.results).toHaveLength(3);
      expect(report.skipped).toEqual([
        {
          id: 'shell-sort',
          reason: 'Algorithm is planned and has no executable adapter implemented yet.',
        },
      ]);
      expect(report.results[0].finalState).toEqual([1, 2, 4, 5]);
      expect(report.results[1].finalState).toEqual([1, 2, 4, 5]);
      expect(report.results[2].finalState).toEqual([1, 2, 4, 5]);
    });
  });
});
