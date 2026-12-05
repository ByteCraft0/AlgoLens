/**
 * @file types.js
 * Contract definitions and JSDoc specifications for the AlgoLens Visualization Engine.
 */

/**
 * Standard operation types for execution frames.
 * @readonly
 * @enum {string}
 */
export const OperationType = {
  INIT: 'init',
  WINDOW_UPDATE: 'window-update',
  READ: 'read',
  WRITE: 'write',
  COMPARE: 'compare',
  SWAP: 'swap',
  SHIFT: 'shift',
  HIGHLIGHT: 'highlight',
  PIVOT: 'pivot',
  TRAVERSE: 'traverse',
  INSERT: 'insert',
  DELETE: 'delete',
  CALL: 'call',
  RETURN: 'return',
  DIVIDE: 'divide',
  ALLOCATE: 'allocate',
  COPY: 'copy',
  MERGE: 'merge',
  FREE: 'free',
  EXTRACT: 'extract',
  COUNT: 'count',
  DISTRIBUTE: 'distribute',
  COLLECT: 'collect',
  REVERSE: 'reverse',
  GAP_CHANGE: 'gap-change',
  BOUNDARY_UPDATE: 'boundary-update',
  STAGE_TRANSITION: 'stage-transition',
  FINALIZE: 'finalize',
  COMPLETE: 'complete',
  // Searching-specific operations (Phase 02.1)
  PROBE: 'probe',
  TARGET_COMPARE: 'target-compare',
  RANGE_UPDATE: 'range-update',
  BLOCK_JUMP: 'block-jump',
  CANDIDATE_UPDATE: 'candidate-update',
  FOUND: 'found',
  NOT_FOUND: 'not-found',
  BOUNDARY_FOUND: 'boundary-found',
  MATRIX_MOVE: 'matrix-move',
  // Two-Pointer-specific operations (Phase 02.2)
  POINTER_INIT: 'pointer-init',
  POINTER_MOVE: 'pointer-move',
  SUM_EVAL: 'sum-eval',
  AREA_EVAL: 'area-eval',
  WATER_CALC: 'water-calc',
  COMPACT_WRITE: 'compact-write',
  ZERO_FILL: 'zero-fill',
  PARTITION_STEP: 'partition-step',
  DUPLICATE_SKIP: 'duplicate-skip',
  MATCH_RECORD: 'match-record',
  SORT_STEP: 'sort-step',
};

/**
 * Unified Two-Pointer Taxonomy Tags (supports multi-tag algorithm classification).
 * @readonly
 * @enum {string}
 */
export const TwoPointerCategoryTag = Object.freeze({
  OPPOSITE_DIRECTION: 'opposite-direction',
  SLOW_FAST: 'slow-fast',
  PARALLEL_POINTERS: 'parallel-pointers',
  MULTI_POINTER: 'multi-pointer',
  PARTITIONING: 'partitioning',
});

/**
 * Unified Searching Taxonomy Tags (supports multi-tag algorithm classification).
 * @readonly
 * @enum {string}
 */
export const SearchingCategoryTag = {
  UNSORTED: 'unsorted',
  SORTED_REQUIRED: 'sorted-required',
  ITERATIVE: 'iterative',
  RECURSIVE: 'recursive',
  EXACT_MATCH: 'exact-match',
  BOUNDARY_SEARCH: 'boundary-search',
  RANGE_DISTRIBUTION: 'range-distribution',
  SPECIALIZED_BINARY: 'specialized-binary',
  MODIFIED_ARRAY: 'modified-array',
  MATRIX_2D: 'matrix-2d',
  PREPROCESSING: 'preprocessing',
  VARIANT: 'variant',
};

/**
 * Unified Sorting Taxonomy Tags (supports multi-tag algorithm classification).
 * @readonly
 * @enum {string}
 */
export const SortingCategoryTag = {
  COMPARISON_BASED: 'comparison-based',
  NON_COMPARISON_BASED: 'non-comparison-based',
  DISTRIBUTION_BASED: 'distribution-based',
  HYBRID: 'hybrid',
  ADAPTIVE: 'adaptive',
  SORTING_NETWORK: 'sorting-network',
  RECURSIVE: 'recursive',
  IN_PLACE: 'in-place',
  STABLE: 'stable',
};

/**
 * Semantic metadata for every OperationType to drive consistent badges, legends, and assertions.
 * @type {Record<string, { label: string, group: string, symbol: string, description: string }>}
 */
export const OPERATION_SEMANTICS = {
  [OperationType.WINDOW_UPDATE]: {
    label: 'Update window', group: 'window', symbol: 'W',
    description: 'A boundary, candidate, frequency, rolling sum or result changed.',
  },
  [OperationType.INIT]: {
    label: 'Initialize',
    group: 'lifecycle',
    symbol: '○',
    description: 'Initial state before algorithm execution begins.',
  },
  [OperationType.READ]: {
    label: 'Read',
    group: 'memory',
    symbol: '→',
    description: 'Reads an element or auxiliary entry without mutating state.',
  },
  [OperationType.WRITE]: {
    label: 'Write',
    group: 'memory',
    symbol: '✎',
    description: 'Writes a value into an array index or buffer slot.',
  },
  [OperationType.COMPARE]: {
    label: 'Compare',
    group: 'comparison',
    symbol: '?',
    description: 'Evaluates ordering or predicate between target elements.',
  },
  [OperationType.SWAP]: {
    label: 'Swap',
    group: 'mutation',
    symbol: '⇄',
    description: 'Exchanges two elements (or performs a self-swap diagnostic).',
  },
  [OperationType.SHIFT]: {
    label: 'Shift',
    group: 'mutation',
    symbol: '↦',
    description: 'Displaces an element one or gap positions to open an insertion slot.',
  },
  [OperationType.HIGHLIGHT]: {
    label: 'Highlight',
    group: 'focus',
    symbol: '●',
    description: 'Highlights active candidates, boundaries, or inspected targets.',
  },
  [OperationType.PIVOT]: {
    label: 'Pivot',
    group: 'partition',
    symbol: '★',
    description: 'Selects or updates a partition pivot or key reference.',
  },
  [OperationType.TRAVERSE]: {
    label: 'Traverse',
    group: 'navigation',
    symbol: '↷',
    description: 'Advances a pointer, iterator, or tree traversal cursor.',
  },
  [OperationType.INSERT]: {
    label: 'Insert',
    group: 'mutation',
    symbol: '↓',
    description: 'Inserts a held key or node into its target position.',
  },
  [OperationType.DELETE]: {
    label: 'Delete',
    group: 'mutation',
    symbol: '✕',
    description: 'Removes an element from a logical container or heap boundary.',
  },
  [OperationType.CALL]: {
    label: 'Recursive Call',
    group: 'recursion',
    symbol: '↘',
    description: 'Pushes a new stack frame onto the execution call stack.',
  },
  [OperationType.RETURN]: {
    label: 'Return',
    group: 'recursion',
    symbol: '↖',
    description: 'Unwinds and pops a completed recursive stack frame.',
  },
  [OperationType.DIVIDE]: {
    label: 'Divide',
    group: 'recursion',
    symbol: '÷',
    description: 'Splits a subarray or problem interval into smaller ranges.',
  },
  [OperationType.ALLOCATE]: {
    label: 'Allocate Buffer',
    group: 'memory',
    symbol: '+',
    description: 'Allocates temporary auxiliary buffers (e.g., L/R, count, output, buckets).',
  },
  [OperationType.COPY]: {
    label: 'Copy',
    group: 'memory',
    symbol: '⎘',
    description: 'Copies elements between primary array and auxiliary storage.',
  },
  [OperationType.MERGE]: {
    label: 'Merge',
    group: 'combine',
    symbol: '⊕',
    description: 'Combines sorted runs or auxiliary buffers back into target order.',
  },
  [OperationType.FREE]: {
    label: 'Free Buffer',
    group: 'memory',
    symbol: '−',
    description: 'Releases temporary auxiliary storage upon scope completion.',
  },
  [OperationType.EXTRACT]: {
    label: 'Extract',
    group: 'structure',
    symbol: '↑',
    description: 'Extracts root/extremum or subsequence strand (Heap Sort / Strand Sort).',
  },
  [OperationType.COUNT]: {
    label: 'Count / Accumulate',
    group: 'non-comparison',
    symbol: '#',
    description: 'Increments frequency counts or computes prefix-sum offsets.',
  },
  [OperationType.DISTRIBUTE]: {
    label: 'Distribute',
    group: 'distribution',
    symbol: '⇶',
    description: 'Scatters items into buckets or digit bins based on key/radix.',
  },
  [OperationType.COLLECT]: {
    label: 'Collect',
    group: 'distribution',
    symbol: '⇷',
    description: 'Gathers elements sequentially from buckets or bins back into array.',
  },
  [OperationType.REVERSE]: {
    label: 'Reverse Prefix / Range',
    group: 'mutation',
    symbol: '↺',
    description: 'Reverses an index prefix [0..k] or subsequence range (e.g., Pancake/TimSort).',
  },
  [OperationType.GAP_CHANGE]: {
    label: 'Gap Transition',
    group: 'parameter',
    symbol: '↔',
    description: 'Updates the active stride/gap interval (e.g., Shell Sort / Comb Sort).',
  },
  [OperationType.BOUNDARY_UPDATE]: {
    label: 'Boundary Update',
    group: 'focus',
    symbol: '[ ]',
    description: 'Tightens sorted/unsorted, heap-size, or bidirectional scan boundaries.',
  },
  [OperationType.STAGE_TRANSITION]: {
    label: 'Network Stage Transition',
    group: 'network',
    symbol: '⊞',
    description: 'Advances sorting-network phase or parallel comparator stage.',
  },
  [OperationType.FINALIZE]: {
    label: 'Finalize Position',
    group: 'completion',
    symbol: '✓',
    description: 'Locks element(s) into their verified final sorted positions.',
  },
  [OperationType.COMPLETE]: {
    label: 'Complete',
    group: 'lifecycle',
    symbol: '✔',
    description: 'Algorithm execution finished; array is verified sorted.',
  },
  [OperationType.PROBE]: {
    label: 'Probe',
    group: 'searching',
    symbol: '◎',
    description: 'Selects and reads a candidate probe position in the search space.',
  },
  [OperationType.TARGET_COMPARE]: {
    label: 'Target Compare',
    group: 'searching',
    symbol: '≟',
    description: 'Compares the probed element value against the search target.',
  },
  [OperationType.RANGE_UPDATE]: {
    label: 'Range Update',
    group: 'searching',
    symbol: '↔',
    description: 'Narrows or expands the active search interval [low..high].',
  },
  [OperationType.BLOCK_JUMP]: {
    label: 'Block Jump',
    group: 'searching',
    symbol: '↷',
    description: 'Advances across block boundaries, jump steps, or exponential strides.',
  },
  [OperationType.CANDIDATE_UPDATE]: {
    label: 'Candidate Update',
    group: 'searching',
    symbol: '★',
    description: 'Records or refines the best matching boundary candidate index.',
  },
  [OperationType.FOUND]: {
    label: 'Target Found',
    group: 'searching',
    symbol: '✓',
    description: 'Confirms target element match at the verified index or coordinate.',
  },
  [OperationType.NOT_FOUND]: {
    label: 'Target Not Found',
    group: 'searching',
    symbol: '∅',
    description: 'Search interval exhausted without locating the target element.',
  },
  [OperationType.BOUNDARY_FOUND]: {
    label: 'Boundary Found',
    group: 'searching',
    symbol: '⊢',
    description: 'Locates the exact insertion boundary index in [0..n].',
  },
  [OperationType.MATRIX_MOVE]: {
    label: 'Matrix Move',
    group: 'searching',
    symbol: '↙',
    description: 'Advances staircase cursor across sorted 2D matrix rows or columns.',
  },
  [OperationType.POINTER_INIT]: {
    label: 'Initialize Pointers',
    group: 'two-pointers',
    symbol: '⊢',
    description: 'Initializes two-pointer or multi-pointer cursors for scan traversal.',
  },
  [OperationType.POINTER_MOVE]: {
    label: 'Move Pointer',
    group: 'two-pointers',
    symbol: '⇄',
    description: 'Advances or retreats one or more pointer cursors based on condition evaluation.',
  },
  [OperationType.SUM_EVAL]: {
    label: 'Evaluate Sum',
    group: 'two-pointers',
    symbol: 'Σ',
    description: 'Evaluates pairwise, triplet, or quadruplet sum against the target value.',
  },
  [OperationType.AREA_EVAL]: {
    label: 'Evaluate Area',
    group: 'two-pointers',
    symbol: '▭',
    description: 'Computes bounded container width, limiting height, and enclosed rectangular area.',
  },
  [OperationType.WATER_CALC]: {
    label: 'Accumulate Water',
    group: 'two-pointers',
    symbol: '≈',
    description: 'Updates prefix/suffix elevation envelope and accumulates trapped rainwater.',
  },
  [OperationType.COMPACT_WRITE]: {
    label: 'Compact Write',
    group: 'two-pointers',
    symbol: '↦',
    description: 'Writes a retained element at the logical write boundary cursor.',
  },
  [OperationType.ZERO_FILL]: {
    label: 'Zero Tail Fill',
    group: 'two-pointers',
    symbol: '0',
    description: 'Fills trailing compacted positions with zeroes.',
  },
  [OperationType.PARTITION_STEP]: {
    label: 'Partition Step',
    group: 'two-pointers',
    symbol: '⫼',
    description: 'Classifies an element into its invariant partition region.',
  },
  [OperationType.DUPLICATE_SKIP]: {
    label: 'Skip Duplicates',
    group: 'two-pointers',
    symbol: '⏭',
    description: 'Advances past equal adjacent values to avoid duplicate tuple results.',
  },
  [OperationType.MATCH_RECORD]: {
    label: 'Record Match',
    group: 'two-pointers',
    symbol: '✦',
    description: 'Records a valid result tuple, pair, or intersection element.',
  },
  [OperationType.SORT_STEP]: {
    label: 'Preprocessing Sort',
    group: 'two-pointers',
    symbol: '⇅',
    description: 'Executes an explicit sorting preprocessing step prior to multi-pointer scan.',
  },
};

/**
 * Capability flags declared by an algorithm adapter to drive modular workspace mounting.
 * @typedef {Object} SortingCapabilities
 * @property {boolean} [arrayView] - Renders primary array SVG visualizer (default true for sorting).
 * @property {boolean} [cellViewToggle] - Allows switching between Bar Chart and Indexed Cell view.
 * @property {boolean} [orderToggle] - Supports ascending/descending order selection.
 * @property {boolean} [treeHeap] - Mounts TreeHeapVisualizer (Heap Sort / Tree Sort).
 * @property {boolean} [auxiliaryArrays] - Mounts AuxiliaryArraysPanel (Merge, Counting, Radix, TimSort).
 * @property {boolean} [buckets] - Mounts BucketVisualizer (Bucket Sort, Radix Sort, Pigeonhole Sort).
 * @property {boolean} [sortingNetwork] - Mounts SortingNetworkVisualizer (Bitonic Sort, Odd-Even Sort).
 * @property {boolean} [recursionTree] - Mounts RecursionTreeVisualizer (Merge Sort, Quick Sort, IntroSort).
 * @property {boolean} [callStack] - Mounts CallStackPanel (recursive algorithms).
 * @property {boolean} [partitionInfo] - Mounts PartitionInfoPanel (Quick Sort variants).
 * @property {boolean} [comparisonLab] - Mounts QuickSort / Sorting Comparison Panel.
 */

/**
 * Reusable adapter input constraints and optional algorithm parameters.
 * @typedef {Object} InputConstraints
 * @property {number} [minSize] - Adapter minimum element count (e.g. 0 or 2).
 * @property {number} [maxSize] - Maximum element count (capped at 50 for visualizer legibility).
 * @property {number} [minValue] - Minimum allowed integer value (null/undefined for unbounded).
 * @property {number} [maxValue] - Maximum allowed integer value (null/undefined for unbounded).
 * @property {boolean} [allowNegative] - Whether negative numbers are accepted (default true).
 * @property {boolean} [integersOnly] - Whether finite integers are required (default true).
 * @property {boolean} [requirePowerOfTwo] - True for algorithms like Bitonic Sort requiring 2^k length.
 * @property {boolean} [supportsGapSequence] - Enables gap-sequence selector in config UI (Shell Sort).
 * @property {string[]} [gapSequences] - Available named gap schedules (e.g. ['shell', 'hibbard', 'knuth']).
 * @property {boolean} [supportsRadixBase] - Enables radix base selector (Radix Sort).
 * @property {number[]} [radixBases] - Supported radix bases (e.g. [2, 8, 10, 16]).
 * @property {boolean} [supportsBucketCount] - Enables bucket count selector (Bucket Sort).
 * @property {boolean} [supportsRandomSeed] - Enables deterministic seed selector (Randomized Quick Sort).
 * @property {string} [restrictionNote] - Clear explanation shown to students when input bounds apply.
 */

/**
 * Binary tree / heap node snapshot for TreeHeapVisualizer.
 * @typedef {Object} TreeHeapNode
 * @property {string|number} id - Stable node identifier across frames (e.g. 'node-0' or item id).
 * @property {number|string} value - Value stored in node.
 * @property {number|null} [arrayIndex] - Mapped index in the primary array (for Heap Sort sync).
 * @property {string|number|null} [leftId] - Left child node ID.
 * @property {string|number|null} [rightId] - Right child node ID.
 * @property {string|number|null} [parentId] - Parent node ID.
 * @property {string} [tag] - Duplicate-identity tag ('A', 'B', etc.).
 * @property {'idle'|'active'|'comparing'|'swapping'|'finalized'|'extracted'|'inactive'} [status] - Visual node state.
 */

/**
 * Tree/Heap metadata payload attached to `frame.metadata.treeHeap`.
 * @typedef {Object} TreeHeapState
 * @property {'heap'|'bst'} [mode] - Complete array-backed binary heap or linked BST view.
 * @property {'max'|'min'|'bst'} [variant] - Heap polarity or BST indicator.
 * @property {string|number|null} [rootId] - Root node identifier.
 * @property {TreeHeapNode[]} nodes - Nodes included in the tree/heap snapshot.
 * @property {Array<{ fromId: string|number, toId: string|number, active?: boolean, comparing?: boolean }>} [edges] - Optional explicit edge highlights.
 * @property {number|null} [heapSize] - Logical active heap boundary (nodes >= heapSize are sorted/extracted).
 * @property {string|null} [activeStepLabel] - Current operation banner (e.g. 'siftDown(0)', 'extractMax').
 * @property {Array<string|number>} [traversalOrder] - Optional in-order traversal output IDs (Tree Sort).
 */

/**
 * Generic auxiliary array descriptor for extended AuxiliaryArraysPanel.
 * @typedef {Object} GenericAuxiliaryBuffer
 * @property {string} id - Unique buffer identifier (e.g. 'count', 'prefix', 'output', 'runBuffer').
 * @property {string} label - Student-friendly title (e.g. 'Frequency Array count[]').
 * @property {string} [role] - Buffer semantic role ('frequency'|'cumulative'|'output'|'buffer'|'merge-run').
 * @property {Array<{ index?: number|string, key?: number|string, value: number|string|null, tag?: string, status?: string, originIndex?: number|null }>} items
 * @property {Record<string, number|string|null>} [pointers] - Named index markers (e.g. { r: 2, outIdx: 5 }).
 * @property {Array<number|string>} [readIndices] - Buffer indices currently being read.
 * @property {Array<number|string>} [writeIndices] - Buffer indices written in this frame.
 * @property {boolean} [isFreed] - True when buffer has been released.
 */

/**
 * Bucket metadata payload attached to `frame.metadata.buckets`.
 * @typedef {Object} BucketDistributionState
 * @property {'distribute'|'sort-bucket'|'collect'|'idle'} [phase] - Current bucket pipeline phase.
 * @property {string} [phaseLabel] - Human-readable banner label.
 * @property {number|string|null} [activeBucketId] - Highlighted bucket id.
 * @property {number|null} [activePass] - Current pass index (e.g. digit place in Radix Sort).
 * @property {Array<{ id: string|number, label: string, rangeLabel?: string, capacity?: number|null, items: Array<{ id: string|number, value: number|string, tag?: string, originIndex?: number, status?: string }> }>} buckets
 */

/**
 * Sorting network metadata payload attached to `frame.metadata.sortingNetwork`.
 * @typedef {Object} SortingNetworkState
 * @property {number} wireCount - Number of horizontal wires (n).
 * @property {'sequential'|'grouped'} [executionMode] - Whether comparators fire one-by-one or as a parallel stage.
 * @property {number} [activeStageIndex] - Zero-based active stage index.
 * @property {Array<{ stageIndex: number, label?: string, pairs: Array<{ i: number, j: number, direction?: 'asc'|'desc', status?: 'pending'|'active'|'comparing'|'swapped'|'done' }> }>} stages
 */

/**
 * Extended array overlay hints attached to `frame.metadata.array`.
 * @typedef {Object} ArrayOverlayMetadata
 * @property {'bars'|'cells'} [displayMode] - Preferred presentation mode.
 * @property {number|null} [gap] - Active stride/gap (Shell Sort / Comb Sort).
 * @property {Array<{ groupId: number, indices: number[], label?: string }>} [gapGroups] - Non-contiguous gap residue classes.
 * @property {Array<{ name: string, index: number, role?: string }>} [pointers] - Multi-pointer markers rendered cleanly.
 * @property {{ start: number, end: number, label?: string }|null} [reversalRange] - Highlighted prefix/subarray reversal range (Pancake Sort).
 * @property {Array<{ label: string, start: number, end: number, tone?: string }>} [regions] - Named regions (sorted prefix/suffix, heap region).
 * @property {Array<{ index: number, value: number|string, tag?: string, initialIndex?: number }>} [identities] - Explicit stability identity items.
 */


/**
 * Call stack frame snapshot for recursive algorithms.
 * Designed for reuse across Merge Sort, Quick Sort, tree traversals, and backtracking.
 * @typedef {Object} RecursiveCallFrame
 * @property {string} callId - Unique deterministic identifier for this function invocation.
 * @property {string|null} parentCallId - Identifier of the parent call frame, or null for root.
 * @property {string} functionName - Function name (e.g., 'mergeSort', 'merge', 'quickSort').
 * @property {number} left - Inclusive left array boundary (or primary range start).
 * @property {number|null} mid - Computed midpoint index when applicable, otherwise null.
 * @property {number} right - Inclusive right array boundary (or primary range end).
 * @property {number} depth - Zero-based recursion depth of this frame.
 * @property {string} stage - Current execution stage within the function.
 * @property {boolean} isBaseCase - Whether this invocation represents a recursive base case.
 * @property {Record<string, any>} [locals] - Snapshot of local variables in this stack frame.
 */

/**
 * Node snapshot within a reusable recursion tree visualization.
 * @typedef {Object} RecursionTreeNode
 * @property {string} id - Unique call identifier matching the corresponding RecursiveCallFrame.
 * @property {string|null} parentId - Parent node identifier, or null for root.
 * @property {string[]} childIds - Ordered child node identifiers.
 * @property {'root'|'left'|'right'|string} branch - Branch role relative to parent.
 * @property {string} functionName - Function name associated with this node.
 * @property {number} left - Inclusive left boundary.
 * @property {number|null} mid - Midpoint index if split, otherwise null.
 * @property {number} right - Inclusive right boundary.
 * @property {number} depth - Zero-based tree depth.
 * @property {'pending'|'active'|'base-case'|'merging'|'partitioning'|'completed'} status - Node execution status.
 * @property {boolean} isBaseCase - Whether this node is a base case leaf.
 * @property {boolean} [isEmptyRange] - Whether this node represents an empty range (left > right).
 * @property {number|null} [pivotValue] - Selected pivot value for partition-based nodes.
 * @property {string} [pivotTag] - Optional duplicate identity tag for the pivot.
 * @property {number|null} [partitionIndex] - Returned partition index or boundary once known.
 * @property {'lomuto'|'hoare'} [partitionScheme] - Partition scheme identifier when applicable.
 * @property {number[]} values - Current subarray values represented by this node.
 * @property {string[]|null} [tags] - Optional duplicate identity tags for elements in this subarray.
 */

/**
 * Partition state snapshot for in-place partition algorithms (e.g., Quick Sort Lomuto / Hoare).
 * @typedef {Object} PartitionState
 * @property {'lomuto'|'hoare'} scheme - Partition scheme identifier.
 * @property {number|null} low - Inclusive active partition start index.
 * @property {number|null} high - Inclusive active partition end index.
 * @property {number|null} i - Left/boundary pointer index (may equal low - 1 initially).
 * @property {number|null} j - Right/scan pointer index (may equal high + 1 initially in Hoare).
 * @property {number|null} pivotValue - Stored value of the active pivot.
 * @property {string} [pivotTag] - Optional duplicate identity tag of the active pivot.
 * @property {number|null} pivotOriginIndex - Index where pivot was originally captured.
 * @property {number|null} pivotCurrentIndex - Current index of the original pivot element (tracks identity during swaps).
 * @property {number|null} partitionIndex - Returned pivot index (Lomuto) or split boundary j (Hoare).
 * @property {'left'|'right'|'crossing'|'swap'|null} [scanDirection] - Active scan direction in bidirectional partitioning.
 * @property {number|null} [leftEstablishedEnd] - Inclusive end index of established left partition region.
 * @property {number|null} [rightEstablishedStart] - Inclusive start index of established right partition region.
 * @property {{ i: number, j: number, crossed: boolean }|null} [crossingCheck] - Latest Hoare pointer-crossing evaluation.
 * @property {string} stage - Current partition stage.
 * @property {'asc'|'desc'} order - Active sorting direction.
 * @property {{ index: number, value: number, tag: string, satisfied: boolean, operator: string, side?: 'left'|'right' }|null} comparison - Latest comparison evaluation.
 * @property {{ leftIndex: number, rightIndex: number, leftValue: number, rightValue: number, leftTag?: string, rightTag?: string, isSelfSwap: boolean, isFinalPlacement: boolean }|null} activeSwap - Active swap operands.
 * @property {number[]} finalizedPivotIndices - Indices of finalized pivots (always empty in Hoare).
 * @property {string} invariantNote - Concise synchronized explanation of the partition invariant.
 */

/**
 * Auxiliary temporary array buffer snapshot (e.g., L and R in Merge Sort).
 * @typedef {Object} AuxiliaryBufferState
 * @property {string} callId - Call identifier that owns these temporary buffers.
 * @property {[number, number]} leftBounds - Main array [left, mid] range copied to L.
 * @property {[number, number]} rightBounds - Main array [mid+1, right] range copied to R.
 * @property {number} n1 - Element capacity of L.
 * @property {number} n2 - Element capacity of R.
 * @property {Array<{ value: number|null, originIndex: number|null, tag: string, status: string }>} leftArray
 * @property {Array<{ value: number|null, originIndex: number|null, tag: string, status: string }>} rightArray
 * @property {{ i: number|null, j: number|null, k: number|null, left: number, mid: number, right: number }} pointers
 * @property {boolean} isFreed - True on memory release frame prior to buffer removal.
 */

/**
 * Reusable recursive execution metadata attached to ExecutionFrame.metadata.recursion.
 * @typedef {Object} RecursiveExecutionMetadata
 * @property {string} algorithmType - Paradigm label (e.g., 'divide-and-conquer', 'backtracking').
 * @property {string|null} activeCallId - Currently executing call identifier (top of call stack).
 * @property {number} currentDepth - Current recursion depth (0 when idle or at root).
 * @property {number} maxDepthReached - Maximum zero-based recursion depth reached up to this frame.
 * @property {number} maxActiveFrames - Peak concurrent call stack frame count up to this frame.
 * @property {{ left: number, mid: number|null, right: number }|null} activeBoundaries - Active subarray bounds.
 * @property {RecursiveCallFrame[]} callStack - Ordered active call stack frames (bottom to top).
 * @property {{ rootId: string|null, nodes: RecursionTreeNode[] }} tree - Static/progressive recursion tree state.
 * @property {AuxiliaryBufferState|null} auxiliary - Active temporary buffers, or null if none allocated.
 * @property {Record<string, any>} locals - Local variable snapshot of the active call frame.
 */

/**
 * Operation statistics tracked across execution.
 * @typedef {Object} ExecutionStats
 * @property {number} comparisons - Total comparison operations performed up to this frame.
 * @property {number} swaps - Total swap operations performed up to this frame.
 * @property {number} reads - Total read operations performed up to this frame.
 * @property {number} writes - Total write operations performed up to this frame.
 * @property {Record<string, any>} [custom] - Algorithm-specific metrics (e.g. tree height, recursion depth).
 */

/**
 * Deterministic Execution Frame.
 * Represents an immutable snapshot of visual and conceptual state at step N.
 * @typedef {Object} ExecutionFrame
 * @property {number} stepIndex - Zero-based index of this step in the total execution.
 * @property {string} operationType - Type of operation performed (e.g., 'compare', 'swap').
 * @property {any} state - Immutable data structure state snapshot (e.g., array, graph nodes, tree).
 * @property {Array<string|number>} activeIds - Identifiers of elements currently actively inspected.
 * @property {Array<string|number>} comparisonIds - Identifiers of elements undergoing comparison.
 * @property {Array<string|number>} modifiedIds - Identifiers of elements modified or swapped in this step.
 * @property {Array<string|number>} finalizedIds - Identifiers of elements locked into their final position.
 * @property {string} explanation - Human-readable student-friendly description of what occurred.
 * @property {number|null} [codeLine] - Relevant 1-based source code line for the current language.
 * @property {ExecutionStats} stats - Cumulative execution metrics at this step.
 * @property {Record<string, any>} [metadata] - Algorithm-specific additional context.
 */

/**
 * Asymptotic & Auxiliary Space Complexity.
 * @typedef {Object} ComplexityMetadata
 * @property {Object} time - Time complexity details.
 * @property {string} time.best - Best-case Big O / Big Omega notation (e.g., "O(n)").
 * @property {string} time.average - Average-case notation (e.g., "O(n log n)").
 * @property {string} time.worst - Worst-case Big O notation (e.g., "O(n^2)").
 * @property {Object} space - Space complexity details.
 * @property {string} space.auxiliary - Auxiliary memory requirements (e.g., "O(1)").
 * @property {string} explanation - Educational explanation of why these complexities occur.
 */

/**
 * Algorithm Adapter Contract.
 * Every algorithm plug-in must implement this interface to run in the AlgoLens engine.
 * @typedef {Object} AlgorithmAdapter
 * @property {string} id - Unique slug (e.g., 'array-engine-demo').
 * @property {string} name - Friendly display name (e.g., 'Array Engine Demonstration').
 * @property {string} category - Category slug ('sorting' | 'searching' | 'arrays' | etc.).
 * @property {string} dataStructureType - Visualizer type ('array' | 'linked-list' | 'tree' | 'graph').
 * @property {string} description - Comprehensive summary of the algorithm.
 * @property {any} defaultInput - Default valid input used for initial demonstration.
 * @property {(input: any) => { isValid: boolean, error?: string, sanitizedInput?: any }} validateInput - Input validator.
 * @property {(input: any) => any} generateInitialState - Initial visual state builder.
 * @property {(input: any) => ExecutionFrame[]} generateFrames - Deterministic frame generator.
 * @property {ComplexityMetadata} complexity - Theoretical complexity breakdown.
 * @property {Record<string, string>} code - Source code implementations across C, C++, JS, Python, Java.
 * @property {Record<string, Record<string, number>>} [codeLineMap] - Mapping from step/operation to line numbers.
 */
