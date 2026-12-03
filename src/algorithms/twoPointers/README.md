# AlgoLens Two-Pointer Module (`src/algorithms/twoPointers`)

All 14 Two-Pointer algorithm adapters for AlgoLens **Phase 02.2 (v1.2.0)**.

## Structure

- `twoPointerIndex.js` — Lightweight 14-entry index used by router registry, search modal, and workspace selectors without pulling adapters into the initial bundle.
- `twoPointerCatalogue.js` — Detailed educational catalogue, complexity bounds, capabilities, and input domain constraints.
- `twoPointerAdapterHelpers.js` — Shared deterministic frame builder, dataset generator (`generateTwoPointerDataset`), and explicit Stage 1 Insertion Sort preprocessing helper (`runSortPreprocessingWithFrames`).
- `lazyTwoPointerLoader.js` — Vite code-splitting dynamic `import()` registry for all 14 adapters.
- `twoPointerComparisonLab.js` — Technique Exploration + Comparable Execution cohorts.
- `<algorithmName>Adapter.js` — Individual adapters mirroring canonical C99 implementations under `implementations/c/`.
