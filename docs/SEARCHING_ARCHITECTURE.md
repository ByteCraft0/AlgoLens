# AlgoLens — Unified Searching Architecture (Phase 02.1)

**Version:** `1.1.0`
**Scope:** Reusable architecture, result normalization contracts, domain validators, lazy-loading strategy, and visualizer orchestration for all 20 searching algorithms in AlgoLens.

---

## 1. Core Architectural Modules

| Module | Location | Responsibility |
|---|---|---|
| **Contract & Domain Validators** | `src/engine/searchingContract.js` | Defines `SearchResultType`, `DEFAULT_SEARCHING_CAPABILITIES`, `DEFAULT_SEARCHING_INPUT_CONSTRAINTS`, `resolveSearchingCapabilities()`, `resolveSearchingInputConstraints()`, `buildSearchResult()`, `isSortedAscending()`, `isRotatedSortedArray()`, `isNearlySortedArray()`, `validateSortedMatrixDomain()`, and `validateSearchingInput()`. |
| **Algorithm Catalogue** | `src/algorithms/searching/searchingCatalogue.js` | Metadata index for all 20 searching algorithms (`available`), documenting family groupings, base-vs-variant relationships, complexity bounds, constraints, and result types. |
| **Adapter Helpers** | `src/algorithms/searching/searchingAdapterHelpers.js` | Deterministic frame factories (`createSearchFrame`, `createEmptyArraySearchFrames`), range calculation, and preset generators. |
| **Boundary Helpers** | `src/algorithms/searching/boundarySearchHelpers.js` | Shared parameterized generators (`generateOccurrenceFrames` for first/last occurrence; `generateBoundFrames` for half-open lower/upper bound). |
| **Lazy Code-Split Loader** | `src/algorithms/searching/lazySearchingLoader.js` | Dynamically imports searching adapters (`loadSearchingAdapterById`, `getCachedSearchingAdapterById`, `loadAllSearchingAdapters`) into per-algorithm Vite chunks. |
| **Comparison Lab Engine** | `src/algorithms/searching/searchingComparisonLab.js` | Runs `compareSearchingAdaptersAsync()` across up to 3 compatible 1D searching adapters on shared input, surfacing incompatible domains and differing result semantics cleanly without mutating user inputs. |
| **Adapter Template** | `src/algorithms/searching/SEARCHING_ADAPTER_TEMPLATE.js` | Self-documented reference blueprint outside `ADAPTER_REGISTRY`. |

---

## 2. Normalized Searching Result Contract

Searching algorithms in AlgoLens do not collapse every outcome to a scalar `-1` or index. Every adapter returns normalized result metadata via `buildSearchResult()` (`src/engine/searchingContract.js`) with only applicable fields populated:

- `status`: `'found'` | `'not-found'` | `'boundary'`
- `found`: boolean
- `resultType`: `SearchResultType` (`'exact-match'`, `'first-occurrence'`, `'last-occurrence'`, `'insertion-boundary'`, `'matrix-coordinate'`, `'not-found'`)
- `target`: queried target value
- `matchedValue`: matched value when found (or element at `insertionIndex` when within bounds)
- `index`: matched index (`exact-match`, `first-occurrence`, `last-occurrence`)
- `insertionIndex`: half-open lower/upper insertion index in `[0..n]` (including empty array index `0` and tail index `n`)
- `row`, `column`: 0-based coordinates (`matrix-coordinate`)

---

## 3. Extended Engine Operations & Frame Metadata

`src/engine/types.js` extends `OperationType` and `OPERATION_SEMANTICS` backward-compatibly with:

- `probe`, `target-compare`, `range-update`, `block-jump`, `candidate-update`, `found`, `not-found`, `boundary-found`, `matrix-move`

`src/engine/frameValidator.js` preserves all Phase 00–01 invariants (`MAX_EXECUTION_FRAMES = 5000`, deep-frozen snapshots, contiguous `stepIndex`, monotonic counters) while validating 2D integer matrices in `frame.state` for `sorted-matrix-search`.

---

## 4. Capability-Driven Visualizers

`resolveSearchingCapabilities(adapter, currentFrame)` mounts specialized panels cleanly inside `AlgorithmWorkspace`:

1. **`ArrayVisualizer` (`src/visualizers/ArrayVisualizer.jsx`)**: Extended in both Bars and Cells modes with `metadata.search` active intervals (blue), active probes (amber), duplicate/boundary candidates (purple), verified matches (green), eliminated regions (muted), and insertion boundary markers (`ins=k`).
2. **`SearchRangePanel` (`src/visualizers/SearchRangePanel.jsx`)**: Displays `low`, `high`, `mid` (or `mid1` / `mid2`), active interval notation (`[low..high]` or `[low, high)`), remaining count, and eliminated count.
3. **`SearchResultPanel` (`src/visualizers/SearchResultPanel.jsx`)**: Displays semantic outcome badges (`Exact Match`, `First Occurrence`, `Last Occurrence`, `Insertion Boundary`, `Matrix Coordinate`, `Not Found`), matched value, index/coordinates, or half-open insertion index `[0..n]`.
4. **`SearchBlockVisualizer` (`src/visualizers/SearchBlockVisualizer.jsx`)**: Renders block boundaries, jump steps, exponential windows `[bound/2..bound]`, and galloping hint offsets (`startHint`).
5. **`SearchFormulaPanel` (`src/visualizers/SearchFormulaPanel.jsx`)**: Renders dynamic mathematical calculations (Interpolation probe ratio, Fibonacci `(F_{k-2}, F_{k-1}, F_k)` offsets, Uniform Binary delta schedule, Meta Binary bitwise index mask construction).
6. **`MatrixVisualizer` (`src/visualizers/MatrixVisualizer.jsx`)**: Renders interactive row/column sorted 2D grid with eliminated rows/columns and staircase `(row, col)` step movement.
7. **`CallStackPanel` & `RecursionTreeVisualizer`**: Reused cleanly for Recursive Binary Search.

---

## 5. Input Validation & Domain Integrity

`SearchingInputConfigPanel.jsx` enforces `validateSearchingInput()` before frame generation and never mutates invalid arrays silently:

- **Unsorted input on sorted-required searches:** Displays an explicit validation message and offers a user-controlled **`Sort Input Ascending`** button (`data-testid="explicit-sort-ascending-btn"`).
- **Specialized Domains:** Enforces rotated sorted invariants (`rotated-array-search`), k=1 nearly-sorted adjacent swap invariants (`nearly-sorted-array-search`), row & column monotonicity (`sorted-matrix-search`), plus configurable options (`startHint` for Galloping Search, `blockSize` for Jump/Block Search, rotation offset, matrix dimensions).

---

## 6. Taxonomy & Variant Provenance (20 Algorithms)

| Family / Batch | Algorithm | Variant / Relationship Notes |
|---|---|---|
| **Sequential (Batch A)** | Linear Search | Canonical baseline sequential scan on unsorted or sorted data. |
| **Sequential (Batch A)** | Sentinel Linear Search | Variant of Linear Search; places temporary sentinel at `arr[n - 1]` and guarantees full array restoration on exit. |
| **Logarithmic (Batch A)** | Iterative Binary Search | Canonical midpoint binary search with `O(1)` auxiliary space. |
| **Logarithmic (Batch A)** | Recursive Binary Search | Divide-and-conquer recursive variant tracking `O(log n)` stack depth. |
| **Block & Distribution (Batch B)** | Jump Search | Fixed/sqrt block stepping followed by backward/forward linear scan. |
| **Block & Distribution (Batch B)** | Interpolation Search | Distribution-aware probe formula `low + ((target - arr[low]) * (high - low)) / (arr[high] - arr[low])` with safe flat-segment/overflow handling. |
| **Block & Distribution (Batch B)** | Exponential Search | Doubling range discovery `1, 2, 4, ...` from index `0` followed by bounded binary search. |
| **Block & Distribution (Batch B)** | Fibonacci Search | Division-free Golden-ratio offset narrowing via precomputed Fibonacci numbers `(fibM2, fibM1, fibM)`. |
| **Block & Distribution (Batch B)** | Ternary Search | Two-midpoint (`mid1`, `mid2`) sorted array exact target lookup (`O(log3 n)` iterations). |
| **Specialized (Batch C)** | Uniform Binary Search | Precomputed midpoint delta table (`delta[k] = (n + 2^k) / 2^(k+1)`) avoiding repeated division. |
| **Specialized (Batch C)** | Meta Binary Search | One-sided bitwise index reconstruction testing bit positions from MSB down to `0`. |
| **Specialized (Batch C)** | Galloping Search | Generalized Exponential Search starting exponential probing from configurable `startHint`. |
| **Specialized (Batch C)** | Indexed Sequential Search | Block index table (`indices[]`, `elements[]`) coarse lookup followed by bounded linear scan inside target block. |
| **Boundary (Batch D)** | First Occurrence Search | Binary search continuing left on match (`high = mid - 1`) to find minimum matching index. |
| **Boundary (Batch D)** | Last Occurrence Search | Binary search continuing right on match (`low = mid + 1`) to find maximum matching index. |
| **Boundary (Batch D)** | Lower Bound | Half-open `[0, n)` search returning smallest `i` with `arr[i] >= target` (supports `0` and `n`). |
| **Boundary (Batch D)** | Upper Bound | Half-open `[0, n)` search returning smallest `i` with `arr[i] > target` (supports `0` and `n`). |
| **Modified & 2D (Batch E)** | Search in Rotated Sorted Array | Sorted half identification on circularly rotated arrays (`duplicates-free` precondition documented). |
| **Modified & 2D (Batch E)** | Search in Nearly Sorted Array | Checks `[mid - 1, mid, mid + 1]` on arrays displaced by at most 1 position. |
| **Modified & 2D (Batch E)** | Search in Sorted 2D Matrix | Top-right staircase elimination (`O(R + C)`) on row-and-column sorted integer matrices. |
