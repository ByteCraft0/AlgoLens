# AlgoLens Phase 06 — Advanced Algorithmic Paradigms Architecture

**Version:** v5.0.0
**Scope:** 25 Advanced Algorithms (Recursion: 3, Backtracking: 6, Greedy: 6, Dynamic Programming: 10)
**Cumulative Curriculum:** 184 entries, 920 educational source files, 920 public native library APIs across 5 languages.

## 1. Engine Architecture (`src/algorithms/advanced/`)

- `contracts.js`: Shared paradigm constants, frame schema, invariants, and bounded input policies.
- `frameBuilder.js`: Immutable step-frame generator supporting recursion call-tree nodes, backtracking board/grid states, greedy choice timelines, and 1D/2D DP recurrence tables.
- `invariants.js`: Runtime invariant checks (tree acyclicity, valid non-conflicting queen placements, Sudoku uniqueness, greedy feasibility, DP recurrence consistency).
- `recursionOps.js`, `backtrackingOps.js`, `greedyOps.js`, `dynamicProgrammingOps.js`, `operations.js`: Pure deterministic JS tracers for all 25 algorithms.
- `advancedCatalogue.js`, `advancedIndex.js`, `advancedSourceAdapter.js`: Metadata, preset inputs, and lazy source-adapter bindings.

## 2. Unified Interactive Studio & Labs

- **Context:** `src/context/AdvancedStudioContext.jsx` manages paradigm/algorithm selection, editable inputs, playback state, and invariant status.
- **Visualizer:** `src/components/visualizers/AdvancedStudioVisualizer.jsx` renders paradigm-specific animated views (recursion call tree & pegs, N-Queens/Sudoku/Maze/Word grids, interval/knapsack/Huffman greedy timelines, and DP cell dependency tables).
- **Pages:** `AdvancedWorkspacePage.jsx`, `AdvancedExplorerPage.jsx`, `AdvancedLaboratoryPage.jsx` mounted under `/workspace/advanced`, `/workspace/advanced/explorer`, `/workspace/advanced/compare`, and `/workspace/{recursion,backtracking,greedy,dp}`.

## 3. Native Implementations & Standalone Libraries

- **Educational Sources (`implementations/{c,cpp,python,javascript,java}/`):** 125 new files (25 per language).
- **Standalone Libraries (`libraries/`):**
  - C99: `libraries/c/include/algolens/advanced.h`, `libraries/c/src/advanced/advanced.c` (`algolens_*`)
  - C++17: `libraries/cpp/include/algolens/advanced.hpp`, `libraries/cpp/src/advanced/advanced.cpp` (`algolens::advanced::*`)
  - Python 3: `libraries/python/algolens/advanced/__init__.py` (`algolens.advanced.*`)
  - JavaScript ESM: `libraries/javascript/src/advanced.js`
  - Java 17: `libraries/java/src/org/algolens/advanced/AdvancedAlgorithms.java`
- **Contracts & Fixtures:** `libraries/contracts/algorithms.json`, `libraries/contracts/fixtures.json`, and `scripts/advanced-fixtures.py` (25 cases per language across educational and standalone library modes).
