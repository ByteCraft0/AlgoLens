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
  FINALIZE: 'finalize',
  COMPLETE: 'complete',
};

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
