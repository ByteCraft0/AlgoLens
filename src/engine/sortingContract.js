/**
 * @file sortingContract.js
 * Unified Sorting Adapter Contract, Capability Resolver, and Reusable Input Validation Utilities.
 * Phase 01.F: Enables future sorting algorithms to declare modular UI capabilities and input bounds
 * without duplicating conditional logic across workspace components.
 */

/**
 * Default capability descriptor for sorting adapters.
 * Workspace panels mount selectively based on resolved capabilities rather than algorithm-ID switch statements.
 */
export const DEFAULT_SORTING_CAPABILITIES = Object.freeze({
  arrayView: true,
  cellViewToggle: true,
  orderToggle: false,
  treeHeap: false,
  auxiliaryArrays: false,
  buckets: false,
  sortingNetwork: false,
  recursionTree: false,
  callStack: false,
  partitionInfo: false,
  comparisonLab: false,
});

/**
 * Default input constraint descriptor for sorting adapters.
 */
export const DEFAULT_SORTING_INPUT_CONSTRAINTS = Object.freeze({
  minSize: 0,
  uiMinSize: 2,
  maxSize: 50,
  minValue: null,
  maxValue: null,
  allowNegative: true,
  integersOnly: true,
  requirePowerOfTwo: false,
  supportsGapSequence: false,
  gapSequences: [],
  supportsRadixBase: false,
  radixBases: [],
  supportsBucketCount: false,
  supportsRandomSeed: false,
  restrictionNote: null,
});

/**
 * Resolves effective UI & visualizer capabilities for an adapter and optional current execution frame.
 * Maintains 100% backward compatibility with all existing Phase 01.1–01.4.3 adapters that predate explicit `capabilities`.
 *
 * @param {import('./types.js').AlgorithmAdapter|null} adapter
 * @param {import('./types.js').ExecutionFrame|null} [currentFrame]
 * @returns {Required<import('./types.js').SortingCapabilities>}
 */
export function resolveAdapterCapabilities(adapter, currentFrame = null) {
  if (!adapter) {
    return { ...DEFAULT_SORTING_CAPABILITIES };
  }

  const declared = adapter.capabilities || {};
  const meta = currentFrame?.metadata || {};
  const recursionMeta = meta.recursion || null;
  const partitionMeta = meta.partition || null;

  const hasDeclaredRecursion = Boolean(adapter.recursion?.hasRecursionTree || adapter.recursion?.hasCallStack);
  const hasPartition = Boolean(declared.partitionInfo ?? (adapter.partitionScheme || partitionMeta));
  const hasRecursionTree = Boolean(declared.recursionTree ?? (adapter.recursion?.hasRecursionTree || recursionMeta?.tree));
  const hasCallStack = Boolean(declared.callStack ?? (adapter.recursion?.hasCallStack || recursionMeta?.callStack));

  // Merge-style or generic auxiliary buffers mount when auxiliary capability is declared or auxiliary metadata / non-partition recursion exists
  const hasAuxiliary = Boolean(
    declared.auxiliaryArrays ??
      ((hasDeclaredRecursion && !hasPartition) ||
        meta.auxiliary ||
        (recursionMeta && !hasPartition))
  );

  const hasTreeHeap = Boolean(declared.treeHeap ?? meta.treeHeap);
  const hasBuckets = Boolean(declared.buckets ?? meta.buckets);
  const hasSortingNetwork = Boolean(declared.sortingNetwork ?? meta.sortingNetwork);
  const hasComparisonLab = Boolean(
    declared.comparisonLab ??
      (adapter.id === 'quick-sort-lomuto' || adapter.id === 'quick-sort-hoare')
  );

  return {
    arrayView: declared.arrayView !== undefined ? Boolean(declared.arrayView) : true,
    cellViewToggle:
      declared.cellViewToggle !== undefined
        ? Boolean(declared.cellViewToggle)
        : String(adapter.category || '').toLowerCase() === 'sorting',
    orderToggle: Boolean(declared.orderToggle ?? adapter.supportsOrder),
    treeHeap: hasTreeHeap,
    auxiliaryArrays: hasAuxiliary,
    buckets: hasBuckets,
    sortingNetwork: hasSortingNetwork,
    recursionTree: hasRecursionTree,
    callStack: hasCallStack,
    partitionInfo: hasPartition,
    comparisonLab: hasComparisonLab,
  };
}

/**
 * Resolves normalized input constraints for an algorithm adapter or catalogue entry.
 * Preserves existing InputConfigPanel UI behavior (uiMinSize: 2, maxSize: 50) when not overridden.
 *
 * @param {Record<string, any>|null} adapterOrEntry
 * @returns {import('./types.js').InputConstraints & { uiMinSize: number }}
 */
export function resolveInputConstraints(adapterOrEntry) {
  const raw = adapterOrEntry?.inputConstraints || {};
  return {
    ...DEFAULT_SORTING_INPUT_CONSTRAINTS,
    ...raw,
    uiMinSize:
      typeof raw.uiMinSize === 'number'
        ? raw.uiMinSize
        : typeof raw.minSize === 'number' && raw.minSize > 2
          ? raw.minSize
          : 2,
    maxSize: typeof raw.maxSize === 'number' ? Math.min(50, raw.maxSize) : 50,
  };
}

/**
 * Reusable deterministic input validation utility for sorting adapters.
 * Never silently alters user values; enforces structural and range constraints explicitly.
 *
 * @param {any} input
 * @param {import('./types.js').InputConstraints} [constraints]
 * @returns {{ isValid: boolean, error?: string, sanitizedInput?: number[] }}
 */
export function validateSortingInput(input, constraints = {}) {
  const resolved = { ...DEFAULT_SORTING_INPUT_CONSTRAINTS, ...constraints };

  if (!Array.isArray(input)) {
    return { isValid: false, error: 'Input must be an array of numbers.' };
  }

  if (input.length < resolved.minSize) {
    return {
      isValid: false,
      error: `Input must contain at least ${resolved.minSize} elements.`,
    };
  }

  if (input.length > resolved.maxSize) {
    return {
      isValid: false,
      error: `Input cannot exceed ${resolved.maxSize} elements for smooth visualization.`,
    };
  }

  if (resolved.requirePowerOfTwo && input.length > 0 && (input.length & (input.length - 1)) !== 0) {
    return {
      isValid: false,
      error: `Input length must be a power of two (got ${input.length}).`,
    };
  }

  const sanitized = [];
  for (let i = 0; i < input.length; i++) {
    const val = Number(input[i]);
    if (!Number.isFinite(val)) {
      return {
        isValid: false,
        error: `Element at index ${i} must be a finite number.`,
      };
    }
    if (resolved.integersOnly && !Number.isInteger(val)) {
      return {
        isValid: false,
        error: `Element at index ${i} (${val}) must be an integer.`,
      };
    }
    if (resolved.allowNegative === false && val < 0) {
      return {
        isValid: false,
        error: `Negative values are not supported for this algorithm (found ${val} at index ${i}).`,
      };
    }
    if (resolved.minValue !== null && resolved.minValue !== undefined && val < resolved.minValue) {
      return {
        isValid: false,
        error: `Value ${val} at index ${i} is below the minimum supported value (${resolved.minValue}).`,
      };
    }
    if (resolved.maxValue !== null && resolved.maxValue !== undefined && val > resolved.maxValue) {
      return {
        isValid: false,
        error: `Value ${val} at index ${i} exceeds the maximum supported value (${resolved.maxValue}).`,
      };
    }
    sanitized.push(val);
  }

  return { isValid: true, sanitizedInput: sanitized };
}

/**
 * Stat metric registry metadata used by ExecutionStatsPanel to render capability-appropriate cards cleanly.
 */
export const CUSTOM_STAT_DESCRIPTORS = Object.freeze({
  passes: { label: 'Outer Passes', tone: 'indigo' },
  shifts: { label: 'Element Shifts', tone: 'cyan' },
  keyInsertions: { label: 'Key Insertions', tone: 'emerald' },
  candidateUpdates: { label: 'Candidate Updates', tone: 'amber' },
  sortedCount: { label: 'Sorted / Locked', tone: 'emerald' },
  unsortedCount: { label: 'Remaining Unsorted', tone: 'slate' },
  mergeSortCalls: { label: 'mergeSort() Calls', tone: 'indigo' },
  mergeCalls: { label: 'merge() Calls', tone: 'amber' },
  quickSortCalls: { label: 'quickSort() Calls', tone: 'indigo' },
  partitionCalls: { label: 'partition() Calls', tone: 'amber' },
  distinctSwaps: { label: 'Distinct-Index Swaps', tone: 'cyan' },
  selfSwaps: { label: 'Self-Swaps (i == j)', tone: 'purple' },
  heapifyOps: { label: 'Heapify Operations', tone: 'amber' },
  extractOps: { label: 'Root Extractions', tone: 'emerald' },
  bucketDistributions: { label: 'Bucket Distributions', tone: 'cyan' },
  digitPasses: { label: 'Digit Passes', tone: 'indigo' },
  gapPasses: { label: 'Gap Passes', tone: 'amber' },
  prefixReversals: { label: 'Prefix Reversals', tone: 'purple' },
  networkStages: { label: 'Network Stages', tone: 'cyan' },
  cycleRotations: { label: 'Cycle Placements', tone: 'pink' },
  frequencyUpdates: { label: 'Frequency Updates', tone: 'amber' },
  prefixSumUpdates: { label: 'Prefix Sum Steps', tone: 'cyan' },
  treeInsertions: { label: 'BST Insertions', tone: 'indigo' },
  treeTraversals: { label: 'Inorder Visits', tone: 'emerald' },
  naturalRuns: { label: 'Natural Runs', tone: 'cyan' },
  mergeOperations: { label: 'Merge Ops', tone: 'amber' },
  fallbackActivations: { label: 'Heap Fallbacks', tone: 'rose' },
  insertionRanges: { label: 'Insertion Cutoffs', tone: 'emerald' },
});
