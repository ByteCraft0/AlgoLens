/**
 * @file twoPointerDescriptors.js
 * Lightweight capability resolvers, normalized result enum, and metric descriptors
 * shared by the workspace UI without pulling heavy domain validators into the main bundle.
 */

export const MAX_TWO_POINTER_ARRAY_SIZE = 50;
export const SAFE_INT_MIN = -1000000000;
export const SAFE_INT_MAX = 1000000000;
export const SAFE_SQUARE_MIN = -10000000;
export const SAFE_SQUARE_MAX = 10000000;

/**
 * Normalized result semantic types for Two-Pointer algorithms.
 * @readonly
 * @enum {string}
 */
export const TwoPointerResultType = Object.freeze({
  TARGET_PAIR: 'target-pair',
  MAX_AREA: 'max-area',
  TRAPPED_WATER: 'trapped-water',
  IN_PLACE_MUTATION: 'in-place-mutation',
  LOGICAL_COMPACTION: 'logical-compaction',
  MERGED_OUTPUT: 'merged-output',
  INTERSECTION_OUTPUT: 'intersection-output',
  UNIQUE_TRIPLETS: 'unique-triplets',
  UNIQUE_QUADRUPLETS: 'unique-quadruplets',
  PARTITION_REGIONS: 'partition-regions',
});

/**
 * Default capability descriptor for Two-Pointer adapters.
 */
export const DEFAULT_TWO_POINTER_CAPABILITIES = Object.freeze({
  arrayView: true,
  cellViewToggle: true,
  containerView: false,
  rainWaterView: false,
  dualArrayView: false,
  compactionView: false,
  combinationResultsView: false,
  partitionRegionView: false,
  twoPointerResult: true,
  isTwoPointer: true,
});

/**
 * Default input constraint descriptor for Two-Pointer adapters.
 */
export const DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS = Object.freeze({
  minSize: 0,
  uiMinSize: 0,
  maxSize: MAX_TWO_POINTER_ARRAY_SIZE,
  minValue: SAFE_INT_MIN,
  maxValue: SAFE_INT_MAX,
  allowNegative: true,
  integersOnly: true,
  requiresSorted: false,
  requiresNonNegative: false,
  requiresDutchFlagValues: false,
  supportsDualArrays: false,
  supportsTarget: false,
  supportsPivot: false,
  supportsAllPairsMode: false,
  supportsMoveZeroesStrategy: false,
  supportsDutchFlagPreset: false,
  restrictionNote: null,
});

/**
 * Two-Pointer operation counters, preprocessing metrics, and current/best state values.
 * Entries with `isStateValue: true` represent state snapshots rather than monotonic counters.
 */
export const TWO_POINTER_STAT_DESCRIPTORS = Object.freeze({
  pointerAdvances: { label: 'Pointer Advances', tone: 'indigo' },
  sumEvaluations: { label: 'Sum Evaluations', tone: 'amber' },
  areaEvaluations: { label: 'Area Evaluations', tone: 'cyan' },
  waterSteps: { label: 'Water Steps', tone: 'cyan' },
  compactionWrites: { label: 'Compaction Writes', tone: 'purple' },
  zeroFills: { label: 'Zero Tail Fills', tone: 'slate' },
  duplicatesSkipped: { label: 'Duplicates Skipped', tone: 'pink' },
  matchesFound: { label: 'Matches Recorded', tone: 'emerald' },
  partitionSwaps: { label: 'Partition Swaps', tone: 'rose' },
  preprocessingComparisons: {
    label: 'Preprocessing Comparisons',
    tone: 'slate',
    isPreprocessing: true,
  },
  preprocessingSwaps: {
    label: 'Preprocessing Swaps',
    tone: 'slate',
    isPreprocessing: true,
  },
  preprocessingReads: {
    label: 'Preprocessing Reads',
    tone: 'slate',
    isPreprocessing: true,
  },
  preprocessingWrites: {
    label: 'Preprocessing Writes',
    tone: 'slate',
    isPreprocessing: true,
  },
  currentSum: { label: 'Current Sum', tone: 'amber', isStateValue: true },
  currentArea: { label: 'Current Area', tone: 'cyan', isStateValue: true },
  maxArea: { label: 'Max Area', tone: 'emerald', isStateValue: true },
  waterAccumulated: { label: 'Trapped Water', tone: 'cyan', isStateValue: true },
  logicalLength: { label: 'Logical Length (k)', tone: 'emerald', isStateValue: true },
  partitionBoundary: { label: 'Partition Boundary', tone: 'purple', isStateValue: true },
  matchesRecorded: { label: 'Matches Stored', tone: 'emerald', isStateValue: true },
});

/**
 * Resolves effective UI and visualizer capabilities for a Two-Pointer adapter.
 * @param {Record<string, any>|null} adapter
 * @param {Record<string, any>|null} [currentFrame]
 */
export function resolveTwoPointerCapabilities(adapter, currentFrame = null) {
  if (!adapter) {
    return { ...DEFAULT_TWO_POINTER_CAPABILITIES };
  }
  const declared = adapter.capabilities || {};
  const meta = currentFrame?.metadata?.twoPointer || {};

  return {
    arrayView: declared.arrayView !== undefined ? Boolean(declared.arrayView) : true,
    cellViewToggle:
      declared.cellViewToggle !== undefined ? Boolean(declared.cellViewToggle) : true,
    containerView: Boolean(declared.containerView ?? meta.visualizerKind === 'container'),
    rainWaterView: Boolean(declared.rainWaterView ?? meta.visualizerKind === 'rain-water'),
    dualArrayView: Boolean(declared.dualArrayView ?? meta.visualizerKind === 'dual-array'),
    compactionView: Boolean(declared.compactionView ?? meta.visualizerKind === 'compaction'),
    combinationResultsView: Boolean(
      declared.combinationResultsView ?? meta.visualizerKind === 'combination-results'
    ),
    partitionRegionView: Boolean(
      declared.partitionRegionView ?? meta.visualizerKind === 'partition-regions'
    ),
    twoPointerResult:
      declared.twoPointerResult !== undefined ? Boolean(declared.twoPointerResult) : true,
    isTwoPointer: true,
  };
}

/**
 * Resolves normalized input constraints for a Two-Pointer adapter or catalogue entry.
 * @param {Record<string, any>|null} adapterOrEntry
 */
export function resolveTwoPointerInputConstraints(adapterOrEntry) {
  const raw = adapterOrEntry?.inputConstraints || {};
  const maxSize =
    typeof raw.maxSize === 'number'
      ? Math.min(MAX_TWO_POINTER_ARRAY_SIZE, raw.maxSize)
      : MAX_TWO_POINTER_ARRAY_SIZE;

  return {
    ...DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS,
    ...raw,
    uiMinSize: typeof raw.uiMinSize === 'number' ? raw.uiMinSize : 0,
    maxSize,
  };
}
