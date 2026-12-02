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
  FINALIZE: 'finalize',
  COMPLETE: 'complete',
};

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
