# AlgoLens Two-Pointer Architecture (Phase 02.2 — v1.2.0)

**Tagline:** Visualize. Understand. Implement.

## 1. Overview

Phase 02.2 implements all **14 Two-Pointer Techniques** across 5 pedagogical groups atop a unified, lazy-loaded contract framework without increasing the eager bundle beyond `521.47 kB` (`+4.68%` raw vs `498.14 kB` baseline).

| Group | Algorithms | Primary Pattern |
|---|---|---|
| **A — Opposite-Direction** | `pair-with-target-sum`, `container-with-most-water`, `trapping-rain-water`, `reverse-array`, `sorted-squares` | Inward convergence (`L`, `R`) & monotonic envelope |
| **B — Slow / Fast & Read / Write** | `remove-duplicates-sorted-array`, `remove-element`, `move-zeroes` | Logical prefix compaction (`[0..k-1]`) & tail zero fill |
| **C — Parallel Pointers** | `merge-two-sorted-arrays`, `intersection-sorted-arrays` | Synchronized dual cursors (`i`, `j`) over sorted inputs |
| **D — Multi-Pointer Sum** | `three-sum`, `four-sum` | Explicit Stage 1 sort preprocessing + outer anchor(s) + inward `(L, R)` scan |
| **E — Partitioning** | `dutch-national-flag`, `partition-array` | Multi-region in-place invariants (`low`/`mid`/`high` & `< pivot` / `>= pivot`) |

---

## 2. Core Modules

- **`src/engine/twoPointerDescriptors.js`**: Lightweight descriptor module holding `TwoPointerResultType`, `DEFAULT_TWO_POINTER_CAPABILITIES`, `DEFAULT_TWO_POINTER_INPUT_CONSTRAINTS`, `TWO_POINTER_STAT_DESCRIPTORS` (distinguishing operation counters from `isStateValue` metrics and Stage 1 preprocessing costs), and resolvers (`resolveTwoPointerCapabilities()`, `resolveTwoPointerInputConstraints()`).
- **`src/engine/twoPointerContract.js`**: Re-exports descriptors and provides `validateSingleTwoPointerInput()`, `validateDualTwoPointerInput()`, `isSortedAscending()`, and `buildTwoPointerResult()`. Rejects unsorted or out-of-domain inputs with `{ valid: false, isValid: false, requiresSortedAction: true }` rather than silently mutating inputs.
- **`src/algorithms/twoPointers/twoPointerIndex.js`**: Minimal 14-entry index used eagerly by `registry.js` and `searchRegistry()` without pulling validators or adapters.
- **`src/algorithms/twoPointers/twoPointerCatalogue.js`**: Full educational catalogue with domain constraints, complexity metadata, and canonical C references.
- **`src/algorithms/twoPointers/twoPointerAdapterHelpers.js`**: Shared `createTwoPointerFrame()`, deterministic `generateTwoPointerDataset()`, and `runSortPreprocessingWithFrames()` (explicit Insertion Sort preprocessing tracking original element identities and separate `preprocessingComparisons` / `preprocessingSwaps` stats).
- **`src/algorithms/twoPointers/lazyTwoPointerLoader.js`**: Dynamic `import()` loader splitting all 14 adapters into individual Vite chunks (`8–18 kB`).

---

## 3. Specialized Visualizers & UI Separation

- **`ArrayVisualizer.jsx`**: Extended to support collision-free vertically stacked multi-pointer pills (`cell-pointer-stack-<idx>` in Cell view and vertical SVG offset labels in Bar view) and dimmed eliminated tails (`metadata.twoPointer.eliminatedIds`).
- **`TwoPointerWorkspaceAddon.jsx`** (lazy-loaded & preloaded cleanly alongside `LazyTwoPointerWorkspace.jsx`):
  - `ContainerVisualizer.jsx`: Enclosed area rectangle `min(h[L], h[R]) * (R - L)` and best area markers.
  - `RainWaterVisualizer.jsx`: Column-wise trapped water overlays, `leftMax`, `rightMax`, and accumulated total.
  - `DualArrayVisualizer.jsx`: Array A (`i`), Array B (`j`), consumed prefixes, and live merged/intersection buffer.
  - `CompactionVisualizer.jsx`: Retained logical prefix vs stale/zero tail, or right-to-left output fill for Sorted Squares.
  - `CombinationResultsPanel.jsx`: Stage 1 vs Stage 2 banner, active sum vs target, and recorded unique tuples.
  - `PartitionRegionVisualizer.jsx`: Four-zone 3-way `{0, 1, 2}` bands and pivot `< pivot` / `>= pivot` bands.
  - `TwoPointerResultPanel.jsx`: Unified output contract display.
- **`TwoPointerExplorerPage.jsx`** (`/workspace/two-pointers/explorer`) & **`TwoPointerComparisonPage.jsx`** (`/workspace/two-pointers/compare`): Separates Technique Exploration (all 14 pattern invariants) from Comparable Execution (running genuinely comparable cohorts on shared inputs).

---

## 4. Numeric Precision & Worst-Case Safety

- `sorted-squares` restricts inputs to `[-10,000,000, 10,000,000]` so $x^2 \le 10^{14} \ll 2^{53} - 1$ remains exact across C99 `long long`, C++ `long long`, Java `long`, Python `int`, and JS `Number`.
- Canonical C99/C++/Java implementations widen integers with `(long long)` before arithmetic (`+`, `-`, `*`) on `pair_with_target_sum`, `container_with_most_water`, `trapping_rain_water`, `sorted_squares`, `three_sum`, and `four_sum`.
- `three-sum` is capped at `maxSize: 20` (`<= 515` worst-case frames observed) and `four-sum` at `maxSize: 14` (`<= 664` worst-case frames observed), safely inside `MAX_EXECUTION_FRAMES = 5000`.
