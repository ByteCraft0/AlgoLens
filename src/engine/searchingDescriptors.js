/**
 * @file searchingDescriptors.js
 * Lightweight capability resolvers, normalized result enum, and metric descriptors
 * shared by the workspace UI without pulling heavy domain validators into the main bundle.
 */

export const MAX_SEARCH_ARRAY_SIZE = 50;
export const MAX_SEARCH_MATRIX_ROWS = 10;
export const MAX_SEARCH_MATRIX_COLS = 10;
export const SAFE_INT_MIN = -1000000000;
export const SAFE_INT_MAX = 1000000000;

/**
 * Search result semantic types (Section 7).
 * @readonly
 * @enum {string}
 */
export const SearchResultType = Object.freeze({
  EXACT_MATCH: 'exact-match',
  FIRST_OCCURRENCE: 'first-occurrence',
  LAST_OCCURRENCE: 'last-occurrence',
  INSERTION_BOUNDARY: 'insertion-boundary',
  MATRIX_COORDINATE: 'matrix-coordinate',
  NOT_FOUND: 'not-found',
});

/**
 * Default capability descriptor for searching adapters.
 */
export const DEFAULT_SEARCHING_CAPABILITIES = Object.freeze({
  arrayView: true,
  cellViewToggle: true,
  matrixView: false,
  searchRange: true,
  searchResult: true,
  searchBlocks: false,
  searchFormula: false,
  recursionTree: false,
  callStack: false,
  isSearching: true,
});

/**
 * Default input constraint descriptor for searching adapters.
 */
export const DEFAULT_SEARCHING_INPUT_CONSTRAINTS = Object.freeze({
  minSize: 0,
  uiMinSize: 0,
  maxSize: MAX_SEARCH_ARRAY_SIZE,
  minValue: SAFE_INT_MIN,
  maxValue: SAFE_INT_MAX,
  allowNegative: true,
  integersOnly: true,
  requiresSorted: false,
  requiresRotatedSorted: false,
  requiresNearlySorted: false,
  requiresMatrix: false,
  maxRows: MAX_SEARCH_MATRIX_ROWS,
  maxCols: MAX_SEARCH_MATRIX_COLS,
  supportsBlockSize: false,
  supportsStartHint: false,
  supportsRotation: false,
  restrictionNote: null,
});

/**
 * Custom searching operation stat descriptors for ExecutionStatsPanel and Comparison Lab.
 */
export const SEARCHING_STAT_DESCRIPTORS = Object.freeze({
  targetComparisons: { label: 'Target Comparisons', tone: 'amber' },
  probes: { label: 'Probes', tone: 'indigo' },
  iterations: { label: 'Search Iterations', tone: 'cyan' },
  rangeReductions: { label: 'Range Reductions', tone: 'purple' },
  eliminatedElements: { label: 'Eliminated Elements', tone: 'slate' },
  candidateUpdates: { label: 'Candidate Updates', tone: 'amber' },
  resultIndex: { label: 'Result Index', tone: 'emerald' },
  sentinelWrites: { label: 'Sentinel Writes', tone: 'pink' },
  blockJumps: { label: 'Block Jumps', tone: 'cyan' },
  indexTableComparisons: { label: 'Index-Table Comparisons', tone: 'amber' },
  indexTableConstructionOps: { label: 'Index-Table Construction Ops', tone: 'indigo' },
  fibonacciUpdates: { label: 'Fibonacci Updates', tone: 'purple' },
  recursiveCalls: { label: 'Recursive Calls', tone: 'indigo' },
  maxRecursionDepth: { label: 'Max Recursion Depth', tone: 'cyan' },
  bitwiseDecisions: { label: 'Bitwise Decisions', tone: 'purple' },
  matrixRowMoves: { label: 'Matrix Row Moves', tone: 'cyan' },
  matrixColMoves: { label: 'Matrix Col Moves', tone: 'amber' },
});

/**
 * Resolves effective UI & visualizer capabilities for a searching adapter.
 * @param {Record<string, any>|null} adapter
 * @param {Record<string, any>|null} [currentFrame]
 */
export function resolveSearchingCapabilities(adapter, currentFrame = null) {
  if (!adapter) {
    return { ...DEFAULT_SEARCHING_CAPABILITIES };
  }
  const declared = adapter.capabilities || {};
  const meta = currentFrame?.metadata || {};
  const recursionMeta = meta.recursion || null;

  return {
    arrayView: declared.arrayView !== undefined ? Boolean(declared.arrayView) : !declared.matrixView,
    cellViewToggle:
      declared.cellViewToggle !== undefined
        ? Boolean(declared.cellViewToggle)
        : !declared.matrixView,
    matrixView: Boolean(declared.matrixView ?? meta.matrix),
    searchRange:
      declared.searchRange !== undefined
        ? Boolean(declared.searchRange)
        : !declared.matrixView,
    searchResult: declared.searchResult !== undefined ? Boolean(declared.searchResult) : true,
    searchBlocks: Boolean(declared.searchBlocks ?? meta.searchBlocks),
    searchFormula: Boolean(declared.searchFormula ?? meta.searchFormula),
    recursionTree: Boolean(
      declared.recursionTree ?? (adapter.recursion?.hasRecursionTree || recursionMeta?.tree)
    ),
    callStack: Boolean(
      declared.callStack ?? (adapter.recursion?.hasCallStack || recursionMeta?.callStack)
    ),
    isSearching: true,
  };
}

/**
 * Resolves normalized input constraints for a searching adapter or catalogue entry.
 */
export function resolveSearchingInputConstraints(adapterOrEntry) {
  const raw = adapterOrEntry?.inputConstraints || {};
  return {
    ...DEFAULT_SEARCHING_INPUT_CONSTRAINTS,
    ...raw,
    uiMinSize: typeof raw.uiMinSize === 'number' ? raw.uiMinSize : 0,
    maxSize:
      typeof raw.maxSize === 'number'
        ? Math.min(MAX_SEARCH_ARRAY_SIZE, raw.maxSize)
        : MAX_SEARCH_ARRAY_SIZE,
  };
}
