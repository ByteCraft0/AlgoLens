# AlgoLens Algorithm Integration Guide

This guide is designed for computer science students and contributors who want to implement and integrate a new algorithm into AlgoLens.

You do **not** need to touch React components, SVG rendering code, or CSS animations. You only implement an **Algorithm Adapter** that adheres to the contract defined in `src/engine/types.js`.

---

## 1. The Algorithm Adapter Interface

Every algorithm adapter is a plain JavaScript object with the following fields:

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique URL-friendly slug (e.g. `'bubble-sort'`). |
| `name` | `string` | Human-readable title (e.g. `'Bubble Sort'`). |
| `category` | `string` | Category name (`'Sorting'`, `'Searching'`, `'Fundamentals'`, etc.). |
| `dataStructureType` | `string` | Target visualizer (`'array'`, `'tree'`, `'linked-list'`). |
| `description` | `string` | Concise overview of how the algorithm functions. |
| `defaultInput` | `any` | Default demonstration input (e.g. `[64, 34, 25, 12, 22, 11, 90]`). |
| `validateInput` | `(input) => { isValid, error, sanitizedInput }` | Sanitizes and validates user input. |
| `generateInitialState` | `(input) => any` | Returns initial visual snapshot. |
| `generateFrames` | `(input) => ExecutionFrame[]` | Generates deterministic frame sequence. |
| `complexity` | `ComplexityMetadata` | Best, Average, Worst time & Auxiliary space. |
| `code` | `Record<string, string>` | Implementations in JavaScript, Python, C++, C, Java. |

---

## 2. Phase 01 Preview: How a Student Will Integrate Bubble Sort

During Phase 01 (Sorting Foundations), a student will create `src/algorithms/sorting/bubbleSortAdapter.js`.

Here is the blueprint showing how the generator loop captures execution frames:

```javascript
import { OperationType } from '../../engine/types.js';

export const bubbleSortAdapter = {
  id: 'bubble-sort',
  name: 'Bubble Sort',
  category: 'Sorting',
  dataStructureType: 'array',
  description: 'Repeatedly steps through the list, compares adjacent elements and swaps them if they are in the wrong order.',
  defaultInput: [64, 34, 25, 12, 22, 11, 90],

  validateInput(input) {
    if (!Array.isArray(input) || input.length < 2) {
      return { isValid: false, error: 'Input must have at least 2 numbers.' };
    }
    return { isValid: true, sanitizedInput: input.map(Number) };
  },

  generateInitialState(input) {
    return [...input];
  },

  generateFrames(input) {
    const arr = [...input];
    const frames = [];
    const finalized = [];
    let comparisons = 0;
    let swaps = 0;
    let reads = 0;
    let writes = 0;

    // 1. Initial State Frame
    frames.push({
      stepIndex: 0,
      operationType: OperationType.INIT,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [],
      explanation: 'Bubble Sort initialized with input array.',
      codeLine: 1,
      stats: { comparisons, swaps, reads, writes },
    });

    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;

      for (let j = 0; j < n - i - 1; j++) {
        // 2. Comparison Step
        comparisons += 1;
        reads += 2;
        const condition = arr[j] > arr[j + 1];

        frames.push({
          stepIndex: frames.length,
          operationType: OperationType.COMPARE,
          state: [...arr],
          activeIds: [],
          comparisonIds: [j, j + 1],
          modifiedIds: [],
          finalizedIds: [...finalized],
          explanation: `Comparing arr[${j}] (${arr[j]}) and arr[${j + 1}] (${arr[j + 1]}). Swap needed: ${condition}.`,
          codeLine: 4,
          stats: { comparisons, swaps, reads, writes },
        });

        // 3. Swap Step (if out of order)
        if (condition) {
          swaps += 1;
          writes += 2;
          const temp = arr[j];
          arr[j] = arr[j + 1];
          arr[j + 1] = temp;
          swapped = true;

          frames.push({
            stepIndex: frames.length,
            operationType: OperationType.SWAP,
            state: [...arr],
            activeIds: [],
            comparisonIds: [],
            modifiedIds: [j, j + 1],
            finalizedIds: [...finalized],
            explanation: `Swapped ${arr[j + 1]} and ${arr[j]} into correct relative order.`,
            codeLine: 6,
            stats: { comparisons, swaps, reads, writes },
          });
        }
      }

      // Mark the largest element bubbled to the end as finalized
      finalized.push(n - i - 1);

      // Early termination optimization if no swaps occurred in pass
      if (!swapped) break;
    }

    // Mark remaining elements finalized
    for (let k = 0; k < n; k++) {
      if (!finalized.includes(k)) finalized.push(k);
    }

    // Final Completion Frame
    frames.push({
      stepIndex: frames.length,
      operationType: OperationType.COMPLETE,
      state: [...arr],
      activeIds: [],
      comparisonIds: [],
      modifiedIds: [],
      finalizedIds: [...finalized],
      explanation: 'Array is completely sorted.',
      codeLine: 10,
      stats: { comparisons, swaps, reads, writes },
    });

    return frames;
  },

  complexity: {
    time: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
    space: { auxiliary: 'O(1)' },
    explanation: 'Best-case occurs when the array is already sorted, requiring only one linear pass. Worst-case requires n*(n-1)/2 comparisons when reverse-sorted.',
  },

  code: {
    javascript: jsSourceRaw,
    python: pythonSourceRaw,
    cpp: cppSourceRaw,
    c: cSourceRaw,
    java: javaSourceRaw,
  },
};
```
*(Import all 5 native files via Vite `?raw` from `implementations/{c,cpp,javascript,python,java}/`, and register the algorithm tuple in `src/algorithms/sourceRegistry.js` — see [NATIVE_MULTILINGUAL_ARCHITECTURE.md](NATIVE_MULTILINGUAL_ARCHITECTURE.md).)*

---

## 3. Registering the Adapter

Once the adapter file is created:
1. Open `src/algorithms/registry.js`.
2. Import `bubbleSortAdapter`.
3. Add it to `ADAPTER_REGISTRY`:
   ```javascript
   export const ADAPTER_REGISTRY = {
     [engineDemoAdapter.id]: engineDemoAdapter,
     [bubbleSortAdapter.id]: bubbleSortAdapter,
   };
   ```
4. Update the Sorting category in `CATEGORIES`:
   ```javascript
   {
     id: 'sorting',
     name: 'Sorting',
     status: ModuleStatus.AVAILABLE,
     availableAlgorithms: ['bubble-sort'],
   }
   ```
5. In `src/App.jsx`, replace the planned route placeholder with the workspace component:
   ```javascript
   <Route
     path="/workspace/sorting"
     element={<AlgorithmWorkspace adapter={bubbleSortAdapter} />}
   />
   ```

No changes to canvas renderers, playback controllers, or application shells are required!

---

## 4. Unified Sorting Framework (Phase 01.F Blueprint)

For new sorting modules across comparison, heap, gap, non-comparison, distribution, hybrid, and sorting-network paradigms:

1. **Author Standalone Native Implementations First:** Save standalone implementations under `implementations/{c,cpp,python,java,javascript}/`, register the algorithm tuple in `src/algorithms/sourceRegistry.js`, and import all 5 files via `?raw` inside `src/algorithms/sorting/<algorithmSlug>Adapter.js` (keeping `metadata.codeLines` aligned to exact lines in each native file).
2. **Start from the Template:** Copy `src/algorithms/sorting/SORTING_ADAPTER_TEMPLATE.js` (outside `implementations/c/`). Declare:
   - `capabilities` (`arrayView`, `cellViewToggle`, `orderToggle`, `treeHeap`, `auxiliaryArrays`, `buckets`, `sortingNetwork`, `recursionTree`, `callStack`, `partitionInfo`) so `AlgorithmWorkspace` mounts only the required panels via `resolveAdapterCapabilities()`.
   - `inputConstraints` (`minSize`, `maxSize`, `minValue`, `maxValue`, `allowNegative`, `integersOnly`, `requirePowerOfTwo`, `supportsGapSequence`, `supportsRadixBase`, `supportsBucketCount`, `supportsRandomSeed`, `restrictionNote`) enforced with `validateSortingInput()`.
3. **Reuse Engine Helpers:** Use `buildDuplicateTags()` (`src/engine/identityUtils.js`), `OperationType` (`src/engine/types.js`), and `recursionUtils.js` rather than duplicating frame validators or stability checkers.
4. **Update Catalogue & Loader:** Mark the algorithm entry `'available'` in `src/algorithms/sorting/sortingCatalogue.js`, expose it via `ADAPTER_REGISTRY` (`src/algorithms/registry.js`) or code-split via `lazySortingLoader.js`, and wire its route in `src/App.jsx` (`LazySortingWorkspace`). All 25 sorting algorithms are completed as of v1.0.0; follow the same pattern for Phase 02+ DSA modules.
5. **Run Contract Tests:** Import `assertAdapterContract`, `assertFrameContract`, `assertStandardSortingEdgeCases`, and `assertBoundedExecutionAtMaxSize` from `src/tests/helpers/sortingContractHelpers.js`.

---

## 5. Unified Searching Framework (Phase 02.1 Blueprint)

Searching algorithms use `src/engine/searchingContract.js`, `src/algorithms/searching/SEARCHING_ADAPTER_TEMPLATE.js`, and `src/algorithms/searching/searchingAdapterHelpers.js` / `boundarySearchHelpers.js`:

1. **Canonical C99 Reference:** Place strict C99 source (`gcc -std=c99 -Wall -Wextra -Werror -pedantic`) under `implementations/c/<searching_slug>.c` (Phase 02.1 implementations are documented as AI-authored for this educational milestone) and import it via `?raw`.
2. **Searching Contract & Result Normalization:** Declare `resultSemantics` (`SearchResultType`: `'exact-match'`, `'first-occurrence'`, `'last-occurrence'`, `'insertion-boundary'`, `'matrix-coordinate'`, `'not-found'`), `inputConstraints` (`array` + `target` or `matrix` + `target`, `requiresSorted`, `requiresRotatedSorted`, `requiresNearlySorted`, `supportsStartHint`, `supportsBlockSize`), and `capabilities` (`searchRange`, `searchResult`, `searchBlocks`, `searchFormula`, `matrixView`, `recursionTree`, `callStack`). Return normalized results via `buildSearchResult()`.
3. **Never Silently Mutate Input:** `validateSearchingInput()` rejects unsorted/invalid domain inputs and enables the UI's explicit `"Sort Input Ascending"` button rather than sorting user arrays behind the scenes.
4. **Register & Verify:** Add metadata to `src/algorithms/searching/searchingCatalogue.js`, dynamic import mapping in `src/algorithms/searching/lazySearchingLoader.js`, and run both Vitest (`npm test`) and `node scripts/verify-algorithms.mjs`. See [SEARCHING_ARCHITECTURE.md](SEARCHING_ARCHITECTURE.md) for details.

---

## 6. Unified Two-Pointer Framework (Phase 02.2 Blueprint)

Two-Pointer adapters follow `src/engine/twoPointerContract.js`, `src/engine/twoPointerDescriptors.js`, `src/algorithms/twoPointers/TWO_POINTER_ADAPTER_TEMPLATE.js`, and `src/algorithms/twoPointers/twoPointerAdapterHelpers.js`:

1. **Canonical C99 Reference:** Author strict C99 source under `implementations/c/<slug>.c`, use `(long long)` before arithmetic to avoid integer overflow, and import via `?raw`.
2. **Contract & Separation of Metrics:** Declare `resultType` (`TwoPointerResultType`), `inputConstraints`, and `capabilities` (`containerView`, `rainWaterView`, `dualArrayView`, `compactionView`, `combinationResultsView`, `partitionRegionView`). Keep presentation frames zero-cost and record Stage 1 sort preprocessing metrics inside `preprocessingComparisons` / `preprocessingSwaps`.
3. **Register & Verify:** Register in `twoPointerIndex.js`, `twoPointerCatalogue.js`, and `lazyTwoPointerLoader.js`, then verify across `npm test` and `node scripts/verify-algorithms.mjs`. See [TWO_POINTER_ARCHITECTURE.md](TWO_POINTER_ARCHITECTURE.md).

---

## 7. Future Algorithm Integration Contract (Phase 02.3 Sliding Window & Beyond)

Every new algorithm added to AlgoLens (starting with **Phase 02.3 — Sliding Window** and preparing cleanly for **Phase 02.W — WebAssembly Pilot** without introducing WebAssembly dependencies prematurely) must follow this 10-step end-to-end workflow:

1. **Canonical Educational Implementation:** Author the portable ISO C99 reference under `implementations/c/<slug>.c` (`-std=c99 -Wall -Wextra -Werror -pedantic`, zero global state, safe arithmetic).
2. **Native Representations (5 Languages):** Provide standalone native files in `implementations/cpp/<slug>.cpp`, `implementations/python/<slug>.py`, `implementations/java/<ClassName>.java`, and `implementations/javascript/<slug>.js`, and register the algorithm tuple in `src/algorithms/sourceRegistry.js`.
3. **Public Library API Integration:** Expose the algorithm across all five standalone libraries under `libraries/{c,cpp,python,java,javascript}/` reusing the `implementations/` file via thin wrapper / TU isolation (never duplicate algorithm bodies without documented justification) and register its contract in `libraries/contracts/algorithms.json`.
4. **Independent Correctness Fixtures:** Add valid, edge-case, boundary, and invalid-domain fixtures to `libraries/contracts/fixtures.json`.
5. **Native Verification:** Verify with both `node scripts/verify-algorithms.mjs` and `npm run test:libraries` (`node scripts/verify-native-libraries.mjs`).
6. **Visualization Adapter:** Implement `src/algorithms/<category>/<slug>Adapter.js` using `?raw` imports from `implementations/` and adhering to the category contract (`sortingContract.js`, `searchingContract.js`, `twoPointerContract.js`, or upcoming `slidingWindowContract.js`).
7. **Source-Line Mappings:** Populate exact 1-based `metadata.codeLines = { c, cpp, javascript, python, java }` on every emitted `ExecutionFrame` matching the non-blank semantic lines in `implementations/`.
8. **Browser Regression Tests:** Add adapter correctness, immutability, line-mapping, and UI/route tests under `src/tests/` and verify via `npm run lint`, `npm test`, and `npm run build`.
9. **Documentation:** Update [NATIVE_LIBRARY_API_REFERENCE.md](NATIVE_LIBRARY_API_REFERENCE.md), category architecture docs, and milestone reports.
10. **Benchmark Integration:** Register representative workloads in `libraries/*/benchmarks/` where computationally appropriate.

## Phase 02.3 sliding windows

For sliding windows, register the descriptor, coordinate its five native sources and source lines, add the five public symbols and independent fixtures, then verify both installed packages and both CTest configurations.
