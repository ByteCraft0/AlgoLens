# Searching Algorithm Adapters (`src/algorithms/searching`)

This directory implements the **Phase 02.1 Complete Searching Curriculum** (20 algorithms, 100 multi-language implementations across C, C++, JavaScript, Python, and Java), built atop `src/engine/searchingContract.js`.

## Core Modules

- `searchingCatalogue.js` — Metadata catalogue of all 20 searching algorithms (families, variant relationships, input constraints, result semantics, complexity metadata).
- `searchingAdapterHelpers.js` — Shared deterministic frame construction (`createSearchFrame`, `createEmptyArraySearchFrames`), range helpers, and preset input generators.
- `boundarySearchHelpers.js` — Parameterized helpers for duplicate-aware occurrence searches (`first` / `last`) and insertion-boundary searches (`lower-bound` / `upper-bound`).
- `lazySearchingLoader.js` — On-demand dynamic Vite loader (`loadSearchingAdapterById`, `getCachedSearchingAdapterById`, `loadAllSearchingAdapters`).
- `searchingComparisonLab.js` — Multi-adapter comparison engine with domain compatibility filtering, empty/null guardrails, mixed result semantic comparison, and zero input mutation.
- `SEARCHING_ADAPTER_TEMPLATE.js` — Reference template for authoring future searching adapters.

## Implemented Algorithms (20 / 20)

- **Batch A — Fundamental:** `linearSearchAdapter.js`, `sentinelLinearSearchAdapter.js`, `binarySearchIterativeAdapter.js`, `binarySearchRecursiveAdapter.js`
- **Batch B — Range & Distribution:** `jumpSearchAdapter.js`, `interpolationSearchAdapter.js`, `exponentialSearchAdapter.js`, `fibonacciSearchAdapter.js`, `ternarySearchAdapter.js`
- **Batch C — Specialized:** `uniformBinarySearchAdapter.js`, `metaBinarySearchAdapter.js`, `gallopingSearchAdapter.js`, `blockSearchAdapter.js`
- **Batch D — Boundary:** `firstOccurrenceSearchAdapter.js`, `lastOccurrenceSearchAdapter.js`, `lowerBoundAdapter.js`, `upperBoundAdapter.js`
- **Batch E — Modified & 2D:** `rotatedArraySearchAdapter.js`, `nearlySortedArraySearchAdapter.js`, `sortedMatrixSearchAdapter.js`
