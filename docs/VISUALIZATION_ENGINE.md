# AlgoLens Visualization Engine Specification

## 1. Overview

The AlgoLens Visualization Engine is a framework-independent, deterministic state generator and playback controller. It isolates algorithmic logic from React components, animation hooks, and the DOM.

A student or educator can implement an algorithm adapter in pure JavaScript without touching React or canvas rendering code.

---

## 2. The Execution Frame Contract

An `ExecutionFrame` is an immutable, comprehensive snapshot representing the data structure state at step $i$.

### Schema Definition (JSDoc)

```javascript
/**
 * @typedef {Object} ExecutionFrame
 * @property {number} stepIndex - Zero-based index of this step.
 * @property {string} operationType - Operation category ('init' | 'read' | 'write' | 'compare' | 'swap' | 'shift' | 'insert' | 'highlight' | 'finalize' | 'complete').
 * @property {any} state - Immutable snapshot of the data structure (e.g. array of numbers, tree node graph).
 * @property {Array<string|number>} activeIds - Identifiers of elements actively inspected.
 * @property {Array<string|number>} comparisonIds - Identifiers of elements being compared.
 * @property {Array<string|number>} modifiedIds - Identifiers of elements modified or swapped in this step.
 * @property {Array<string|number>} finalizedIds - Identifiers of elements in their final sorted/locked position.
 * @property {string} explanation - Clear, human-readable student explanation of what occurred.
 * @property {number|null} [codeLine] - Relevant 1-based source code line for the current operation.
 * @property {ExecutionStats} stats - Cumulative execution metrics up to this step.
 * @property {Record<string, any>} [metadata] - Optional algorithm-specific context.
 */
```

### Cumulative Statistics Contract
```javascript
/**
 * @typedef {Object} ExecutionStats
 * @property {number} comparisons - Total comparison operations performed up to this frame.
 * @property {number} swaps - Total swap operations performed up to this frame.
 * @property {number} reads - Total read operations performed up to this frame.
 * @property {number} writes - Total write operations performed up to this frame.
 * @property {Record<string, any>} [custom] - Algorithm-specific metrics (e.g. recursion depth, tree height).
 */
```

---

## 3. Frame Immutability & Safety Bounds

To ensure historical scrub safety (allowing the student to move backward and forward without mutating earlier array snapshots):
1. **Recursive Freezing:** Every generated frame is deep-frozen with `deepFreeze(frame)` in `src/engine/frameValidator.js`. Attempting to modify properties at runtime will throw an error in strict mode.
2. **Cap on Frame Count:** The frame list is strictly capped at `MAX_EXECUTION_FRAMES = 5000` to prevent memory leaks or browser crashes caused by infinite loops in student adapters.
3. **Malformed Frame Fallbacks:** If an adapter yields `null`, `undefined`, or non-conforming objects, `sanitizeFrame()` generates a valid fallback frame with zeroed statistics and an informative diagnostic message.

---

## 4. Playback Controller Lifecycle

The `VisualizationEngine` class handles all timing and navigation:

### Speed Multipliers
Allowed speeds:
- `0.25x` (3200ms per step)
- `0.5x` (1600ms per step)
- `1x` (800ms per step — default)
- `1.5x` (533ms per step)
- `2x` (400ms per step)
- `4x` (200ms per step)

The step interval is calculated as:
$$\text{Interval (ms)} = \max\left(50, \text{round}\left(\frac{\text{baseInterval}}{\text{speed}}\right)\right)$$

### Dynamic Speed Recalculation
When the student alters playback speed while playback is running:
- Any existing timeout is cleared via `_clearTimer()`.
- The next step is rescheduled immediately using the new interval.
- No steps are dropped, and no duplicate timer loops are created.

### Bounds Clamping
`goToStep(targetIndex)` calculates:
$$\text{Clamped Index} = \max\left(0, \min\left(\text{round}(\text{targetIndex}), \text{totalSteps} - 1\right)\right)$$
This prevents `index out of bounds` errors when scrubbing the timeline slider.

### Clean Termination
Calling `engine.destroy()` cleans up:
- Cancels any scheduled `setTimeout`.
- Unsubscribes all event listeners.
- Sets internal flag `_isDestroyed = true`, blocking any future callbacks.

---

## 5. Phase 01.COMPLETE Unified Sorting Contract & Extended Visual Primitives

- **Extended `OperationType` (`src/engine/types.js`):** Retains all iterative, memory, and recursive operations (`init`, `read`, `write`, `compare`, `swap`, `shift`, `highlight`, `pivot`, `traverse`, `insert`, `delete`, `call`, `return`, `divide`, `allocate`, `copy`, `merge`, `free`, `finalize`, `complete`), sorting-framework operations (`extract`, `count`, `distribute`, `collect`, `reverse`, `gap-change`, `boundary-update`, `stage-transition`), and Phase 02.1 searching operations (`probe`, `target-compare`, `range-update`, `block-jump`, `candidate-update`, `found`, `not-found`, `boundary-found`, `matrix-move`), each described in `OPERATION_SEMANTICS`.
- **Semantic Contract Validation (`src/engine/frameValidator.js`):** `validateFrameSemantics(frames)` verifies contiguous `stepIndex`, deep-frozen immutability, recognized `OperationType` keys, finite numeric state values (supporting both 1D arrays and 2D matrices), and non-negative monotonic core counters.
- **Identity & Stability Helpers (`src/engine/identityUtils.js`):** Provides duplicate-tag tracking (`4A`, `4B`), order-independent multiset permutation verification (`checkPermutationInvariant`), and equal-key identity order verification (`checkStabilityWithIdentities`).
- **Capability & Metadata Payloads:** Sorting and searching adapters declare `capabilities` and `inputConstraints` cleanly while emitting structured metadata (`metadata.array`, `metadata.treeHeap`, `metadata.auxiliary` / `auxiliary.buffers`, `metadata.buckets`, `metadata.sortingNetwork`, `metadata.recursion`, `metadata.partition`, plus searching payloads `metadata.search`, `metadata.searchResult`, `metadata.searchBlocks`, `metadata.searchFormula`, `metadata.matrix`) mounted dynamically inside `AlgorithmWorkspace`. All 45 implemented algorithms enforce `MAX_EXECUTION_FRAMES = 5000`.
