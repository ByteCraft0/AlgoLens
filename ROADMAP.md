# AlgoLens Master Learning Roadmap

**Tagline:** Visualize. Understand. Implement.

This document outlines the phased milestone roadmap for AlgoLens from foundational infrastructure to advanced algorithmic paradigms.

---

## Progress Overview

| Phase | Description | Focus Area | Status |
|---|---|---|---|
| **Phase 00–04** | **Foundation through Trees & Hashing** | Core UI, Sorting (25), Searching (20), Two-Pointers (14), Sliding Window (15), Strings (15), WASM Pilot (10), Data Structures (25), Trees & Hashing (25) — **139 entries (v3.0.0)** | **MERGED** |
| **Phase 05** | **Graphs & Network Algorithms** | BFS, DFS, Connectivity, Bipartite, Cycles, Topo Sort, Shortest Paths, MST, SCC, Bridges, Articulation Points, DSU, Unified Graph Studio (20 / 20 — v4.0.0) | **IMPLEMENTATION COMPLETE** (Combined Phase 05 + 06 Publication Pending) |
| **Phase 06** | **Advanced Algorithmic Paradigms** | Recursion (3), Backtracking (6), Greedy (6), Dynamic Programming (10), Unified Advanced Studio & Comparison Lab (25 / 25 — v5.0.0) | **IMPLEMENTATION COMPLETE** (Combined Phase 05 + 06 Publication Pending) |
| **P01 / P01.1** | **Instrument Bench UI & Optional Authentication** | Bento Dashboard, Universal WorkspaceShell, Motion System, Optional Supabase Auth, Personalized Time-Aware Greeting, Saved Algorithms, Cloud Sync & Privacy Controls (`v5.0.0`) | **IMPLEMENTATION COMPLETE** (External Supabase setup pending owner configuration) |
| **P02** | **Architecture & Performance Engineering** | Bundle Splitting (`203.34 kB` entry JS), Deferred Monaco/Supabase, FLIP Batching, Bounded Caches, ES Web Worker Comparisons, Batched Sync & Local Perf Budgets (`v5.0.0`) | **IMPLEMENTATION COMPLETE** (24/24 Owner Checks Passed) |
| **P02.1** | **Authenticated Experience & Interface Refinement** | Mandatory Auth Guards, Email-Only Login, Restricted Public Signup, Fixed Shell & `#0D1117`/`#010409`/`#161B22` Tokens, 6-Section Dashboard, Dedicated Pages & Option F Contextual Loaders (`v5.0.0`) | **IMPLEMENTATION COMPLETE** (Awaiting Owner Review) |
| **P03** | **Memory & Hardware Intelligence** | Virtual Memory Inspector, Simulated Allocator, Pointer & Heap Explorer, Call Stack Visualizer, CPU Cache Simulator, Operation-Count Profiler, 36-Algorithm Capability Matrix & 3 Hardware Labs (`v5.0.0`) | **IMPLEMENTATION COMPLETE** (Awaiting Owner Review) |
| **P04** | **Interactive Learning Intelligence** | Practice Arena (`/practice`), Workspace Practice Tabs, Predict-the-Next-Step (28 algos), C Debugging (42), Concept Quizzes (552 across 184 algos), Complexity Engine, 4-Level Hints, Guided Sessions & Mastery/Revision (`v5.0.0`) | **IMPLEMENTATION COMPLETE** (Awaiting Owner Review) |
| **P05** | **Real-World Systems Laboratory** | 4 Systems Labs (Trie Autocomplete, Dijkstra & A* Route Planner, Consistent Hashing Ring, LRU Cache vs FIFO — 16 Total Labs) + 20 Integrated Systems Challenges (`v5.0.0`) | **MERGED** |
| **P06–P10 (incl. P07.1)** | **Race & Stress-Test Arena, Developer Studio & WebByte Mascot, Production Audit, Deployment & Release Prep** | `/race`, `/stress-test`, `/code-studio` multi-file IDE, 920 curriculum imports, WebByte inverted mascot & web-shooting transition, P08 audit fixes, GitHub Pages `workflow_dispatch` & v5.0.0 release prep | **IMPLEMENTATION COMPLETE (Gate A Ready)** |

---

## Detailed Phase Breakdown

### Phase 00 — Project Foundation, UI Architecture & Visualization Engine (Completed)
- Standalone React + Vite + Tailwind CSS repository.
- Framework-independent deterministic visualization engine.
- Developer Dark design system with accessible contrast tokens and geometric symbols.
- Responsive SVG array visualizer supporting positive, zero, and negative values.
- Multi-language source code panel (C, C++, JS, Python, Java) loaded via lazy Monaco Editor.
- Overview dashboard, learning roadmap preview, complexity reference with SVG growth chart.
- Versioned local storage with automatic corruption recovery.
- Automated test suite (43 tests passing) and GitHub Actions CI workflow.

### Phase 01 — Sorting Foundations (Completed — v1.0.0)
- **Phase 01.1 — Bubble Sort Implementation & Visualization (Completed - v0.2.0):**
  - Human-written C reference, early termination optimization, deterministic frame engine, inversion count invariant.
- **Phase 01.2 — Selection Sort Implementation & Visualization (Completed - v0.3.0):**
  - Human-written C reference verbatim, candidate tracking with distinct cyan styling and star symbol, self-swap avoidance, $n(n - 1) / 2$ comparison invariant, instability demonstration counterexample, and multi-algorithm workspace switching tabs.
- **Phase 01.3 — Insertion Sort Implementation & Visualization (Completed - v0.4.0):**
  - Human-authored C reference verbatim (`implementations/c/insertion_sort.c`), temporary key extraction & logical hole visualization, rightward shift animation (`OperationType.SHIFT`, 0 swaps), inversion count invariant, identity-aware stability verification ($[4_A, 2_A, 4_B, 1, 2_B] \rightarrow [1, 2_A, 2_B, 4_A, 4_B]$), and multi-language line synchronization.
- **Phase 01.4 — Divide-and-Conquer Sorting (Completed):**
  - **Phase 01.4.1 — Merge Sort (Completed - v0.5.0):**
    - Human-authored C reference verbatim (`implementations/c/merge_sort.c`), reusable recursive execution metadata (`CALL`, `RETURN`, `DIVIDE`, `ALLOCATE`, `COPY`, `MERGE`, `FREE`), interactive SVG recursion tree, live call stack panel, dynamic `L`/`R` auxiliary buffers, identity-aware stability verification ($[4_A, 2_A, 4_B, 1, 2_B]$), and multi-language line synchronization.
  - **Phase 01.4.2 — Quick Sort, Lomuto Partition (Completed - v0.6.0):**
    - Human-authored C reference verbatim (`implementations/c/quick_sort_lomuto.c`), last-element Lomuto partitioning (`<=` asc / `>=` desc), unconditional `swap(int *p, int *q)` with self-swap (`i == j`) accounting, pivot identity tracking, finalized-pivot exclusion, interactive partition state panel, skewed vs. balanced recursion tree & call stack visualization, demonstrable instability ($[2_A, 2_B, 1] \rightarrow [1, 2_B, 2_A]$), and multi-language line synchronization.
  - **Phase 01.4.3 — Quick Sort, Hoare Partition (Completed - v0.7.0):**
    - Canonical C reference verbatim (`implementations/c/quick_sort_hoare.c`), stored first-element pivot, out-of-range pointer initialization (`i = low - 1`, `j = high + 1`), bidirectional strict scans (`<` / `>` asc, `>` / `<` desc), pointer-crossing boundary return (`j`), swap only when `i < j` (0 self-swaps), boundary-inclusive recursion (`[low..j]` and `[j + 1..high]`), scheme-aware `PartitionInfoPanel`, `QuickSortComparisonPanel` (Lomuto vs. Hoare), singleton-leaf recursion tree, and multi-language line synchronization.
- **Phase 01.F — Unified Sorting Framework & Extensibility Architecture (Completed - v0.7.0):**
  - Unified capability-driven sorting contract (`types.js`, `sortingContract.js`, `frameValidator.js`, `identityUtils.js`, `SORTING_ADAPTER_TEMPLATE.js`).
  - Reusable visualizers (`TreeHeapVisualizer`, `BucketVisualizer`, `SortingNetworkVisualizer`, extended `ArrayVisualizer` with cell view/gap groups/prefix reversal brackets, extended `AuxiliaryArraysPanel` for generic buffers) + capability-aware `ExecutionStatsPanel` & `InputConfigPanel`.
- **Phase 01.5 — Heap Sort (Completed - v0.8.0):**
  - Canonical C reference verbatim (`implementations/c/heap_sort.c`), bottom-up max-heap construction, shrinking extraction loop, synchronized `TreeHeapVisualizer` & `ArrayVisualizer` selection, recursive `heapify()` call stack tracking, min-heap descending educational variant, instability proof ($[2_A, 2_B, 1] \rightarrow [1, 2_B, 2_A]$), and multi-language line synchronization.
- **Phase 01.COMPLETE — Full 25-Algorithm Sorting Suite, Explorer & Comparison Lab (Completed - v1.0.0):**
  - Preserved all 7 foundational canonical `.c` files byte-for-byte and authored & strictly compiled (`-std=c99 -Wall -Wextra -Werror -pedantic`) the remaining 18 canonical C99 sorting implementations across Essential (4) and Educational (14) tiers: Shell Sort, Counting Sort, Radix Sort, Bucket Sort, Cocktail Shaker Sort, Comb Sort, Gnome Sort, Cycle Sort, Pigeonhole Sort, TimSort (educational variant), IntroSort (real Heap Sort fallback + Insertion cleanup), Three-Way Quick Sort (Dutch National Flag), Randomized Quick Sort (seeded deterministic Mulberry32), Bitonic Sort, Odd-Even Sort, Pancake Sort, Strand Sort, and Tree Sort.
  - Integrated all 25 algorithms into `lazySortingLoader.js` (keeping initial bundle lean), added `SortingExplorerPage.jsx` (`/workspace/sorting/explorer`) with multi-tag search/filtering, and upgraded `SortingComparisonPage.jsx` (`/workspace/sorting/compare`) with multi-algorithm benchmarking, domain-incompatibility explanations, and synchronized side-by-side playback.
  - Zero planned sorting placeholders remain; Phases 02–06 remain queued on the roadmap.

### Phase 02 — Sequences & Searching (In Progress — Phase 02.1, 02.2, 02.2.1 & 02.2.2 Complete at v1.2.2)
- **Phase 02.1 — Complete Searching Curriculum (Completed — v1.1.0):**
  - Unified searching framework (`searchingContract.js`, `searchingCatalogue.js`, `searchingAdapterHelpers.js`, `boundarySearchHelpers.js`, `lazySearchingLoader.js`, `searchingComparisonLab.js`).
  - 20 complete searching modules with 20 AI-authored canonical C99 implementations (`implementations/c/`, `gcc -std=c99 -Wall -Wextra -Werror -pedantic`) and 100 multi-language implementations: Linear Search, Sentinel Linear Search, Iterative & Recursive Binary Search, Jump Search, Interpolation Search, Exponential Search, Fibonacci Search, Ternary Search, Uniform Binary Search, Meta Binary Search, Galloping Search, Indexed Sequential (Block) Search, First & Last Occurrence Search, Lower & Upper Bound, Rotated Sorted Array Search, Nearly Sorted Array Search, and Sorted 2D Matrix Search.
  - Specialized searching visualizers (`SearchRangePanel`, `SearchResultPanel`, `SearchBlockVisualizer`, `SearchFormulaPanel`, `MatrixVisualizer`), explicit unsorted-input guard with user-triggered `"Sort Input Ascending"`, `SearchingExplorerPage` (`/workspace/searching/explorer`), and `SearchingComparisonPage` (`/workspace/searching/compare`).
- **Phase 02.2 — Complete Two-Pointer Curriculum (Completed — v1.2.0):**
  - Unified Two-Pointer contract & descriptors (`twoPointerDescriptors.js`, `twoPointerContract.js`, `twoPointerIndex.js`, `twoPointerCatalogue.js`, `twoPointerAdapterHelpers.js`, `lazyTwoPointerLoader.js`, `twoPointerComparisonLab.js`).
  - 14 complete Two-Pointer modules across Opposite-Direction (5), Slow/Fast & Read/Write (3), Parallel Pointers (2), Multi-Pointer Sum (2), and Partitioning (2), backed by 14 AI-authored C99 implementations and 70 multi-language implementations (`59` total C files, `295` total code implementations).
  - Specialized Two-Pointer visualizers (`ContainerVisualizer`, `RainWaterVisualizer`, `DualArrayVisualizer`, `CompactionVisualizer`, `CombinationResultsPanel`, `PartitionRegionVisualizer`, `TwoPointerResultPanel`, stacked pointer pills inside `ArrayVisualizer`), `TwoPointerExplorerPage` (`/workspace/two-pointers/explorer`), and `TwoPointerComparisonPage` (`/workspace/two-pointers/compare`).
- **Phase 02.2.1 — Native Multilingual Source Architecture (Completed — v1.2.1):**
  - Extracted 236 standalone native implementations (`59` each in `implementations/cpp/`, `implementations/python/`, `implementations/java/`, `implementations/javascript/`) while preserving all 59 canonical C99 files byte-for-byte (`295` standalone native files total).
  - Introduced `src/algorithms/sourceRegistry.js`, refactored all 59 adapters to load native files via `?raw`, upgraded `SourceCodePanel.jsx` (metadata, download, race-condition guard, explicit error state), repaired 17 line-mapping defects, and expanded `scripts/verify-algorithms.mjs` across C99, C++17, JS ESM, Python 3, and Java 17.
- **Phase 02.2.2 — Standalone Native Algorithm Libraries (Current — v1.2.2):**
  - Reusable standalone native library interfaces across C99 (`libalgolens.a`), C++17 (`libalgolens_cpp.a`), Python 3 (`algolens`), Java 17 (`org.algolens` JAR), and JavaScript ESM (`@algolens/native-js`), cross-language contracts/fixtures (`libraries/contracts/`), runnable usage examples, independent test suites, reproducible native microbenchmarks, and strict Linux/Windows CI verification.
- **Phase 02.3 — Complete Sliding Window (Planned):**
  - Fixed-size and dynamic-size window mechanics.
- **Phase 02.4 — String Algorithms (Planned):**
  - Pattern matching and palindrome verification.
- **Phase 02.W — WebAssembly Pilot (Planned):**
  - Limited instrumented C-to-WebAssembly execution pilot decoupled from the JS visualization baseline.
- **Phase 02.QA — Final Integration (Planned):**
  - Combined Sequences & Searching release hardening.

### Phase 03 — Pointer-Based Data Structures
- Responsive SVG Node-and-Pointer Visualizer Canvas.
- Singly Linked List and Doubly Linked List node insertion, deletion, and reversal.
- Fast & Slow Pointer cycle detection (Floyd's Tortoise and Hare algorithm).
- Stack LIFO call frame visualizer and Monotonic Stack.
- Queue FIFO buffer and Circular Queue visualizer.

### Phase 04 — Trees & Hierarchical Structures
- Hierarchical SVG Tree Canvas with dynamic branch layout.
- Binary Search Tree (BST) insertion, search, and deletion (handling two-child node replacement).
- Tree Traversals: In-Order, Pre-Order, Post-Order, and Level-Order (BFS).
- Balanced Trees: AVL Tree balance factors and left/right single/double rotations.
- Hashing: Separate Chaining and Open Addressing collision handling visualizers.

### Phase 05 — Graphs & Network Algorithms
- Interactive Graph Visualizer (Adjacency Matrix & Adjacency List).
- Breadth-First Search (BFS) and Depth-First Search (DFS) with visited node tracking.
- Single-Source Shortest Path: Dijkstra's Algorithm with priority queue tracking.
- Minimum Spanning Trees (MST): Kruskal's Algorithm (Disjoint Set Union) and Prim's Algorithm.

### Phase 06 — Advanced Algorithmic Paradigms
- Recursion Tree & Call Stack Frame Visualizer.
- Backtracking: N-Queens state-space pruning and Maze pathfinding.
- Greedy Algorithms: Fractional Knapsack and Huffman Coding tree builder.
- Dynamic Programming Matrix Visualizer: 0/1 Knapsack table and Longest Common Subsequence (LCS).

## Phase 02.3 sliding windows

Phase 02.3 adds the fixed, variable, deque, budget and pattern-matching workspaces, bringing the curriculum to 74 algorithms. Hosted CI and manual acceptance are separate release gates.

## Phase 02.4 string algorithms (v1.4.0)

Phase 02.4 adds 15 complete string algorithms (Naive, KMP, Rabin-Karp, Z-Algorithm, Boyer-Moore, Horspool, Finite Automaton, Manacher's Algorithm, Longest Common Prefix, Expand-Around-Center Palindrome, String Rotation, String Periodicity, Run-Length Encoding, Anagram Checking, and Isomorphic Strings) with 75 native implementations and 75 public library APIs, bringing the curriculum to 89 algorithms and 445 educational source files. Hosted CI and manual acceptance remain separate release gates.

## Phase 02.5 WebAssembly Pilot & Phase 02.QA (v1.5.0 — Implementation Complete, Hosted CI Pending)

Phase 02.5 introduces a compiled C99-to-WebAssembly execution backend (`libraries/wasm/`, `src/algorithms/wasm/`, `ExecutionBackendControl.jsx`) for 10 pilot algorithms while preserving deterministic JavaScript educational tracing and transparent JavaScript fallback across all 89 algorithms. Phase 02.QA resolves Vitest coverage worker contention (`--maxWorkers=1`), raises overall line coverage to `91.14%`, synchronizes `1.5.0` metadata, and adds strict Emscripten CI (`wasm-verification`) and Linux ASan/UBSan sanitizer verification. Hosted CI execution, compiled `.wasm` browser verification, and owner manual acceptance remain pending before Phase 02 closure.

## P02 Architecture & Performance Engineering (`v5.0.0` — Implementation Complete)

- **Architecture & Bundle Splitting:** Extracted `curriculumSummary.js` and `engine/constants.js`, eliminated wildcard native globs in `dataStructures/adapter.js`, removed unused packages (`clsx`, `framer-motion`, `tailwind-merge`), lazy-loaded `SearchModal`/`SettingsModal`, and deferred inline `MonacoEditor` initialization via `deferEditor` (`index-*.js` `301.81 kB` -> `203.34 kB` raw; initial JS `388.32 kB` raw / `108.94 kB` gzip). See [ARCHITECTURE_BOUNDARIES.md](docs/ARCHITECTURE_BOUNDARIES.md) and [PERFORMANCE_BUDGETS.md](docs/PERFORMANCE_BUDGETS.md).
- **Rendering, Lifecycle & Workers:** Eliminated FLIP layout thrashing in `ArrayVisualizer.jsx`, bounded adapter/storage caches (`createBoundedCache`), added ES-module Web Worker sorting comparisons (`src/engine/worker/`), batched storage/sync updates, and added `check:budgets` + Chrome CDP `audit:perf` verification. See [P02_ARCHITECTURE_PERFORMANCE_REPORT.md](docs/P02_ARCHITECTURE_PERFORMANCE_REPORT.md).

## P02.1 Authenticated Experience & Interface Refinement (`v5.0.0` — Implementation Complete)

- **Mandatory Auth & Multi-Page Navigation:** Replaced optional guest access with fail-closed `ProtectedRoute` + `AuthProvider` guards (`VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY` required; public signup gated behind `VITE_AUTH_SIGNUP_ENABLED=true`), fixed viewport `AppShell` + `Sidebar` (`#010409`/`#0D1117`/`#161B22`), 6-section personal Dashboard with `MonthlyActivityCalendar`, dedicated `/algorithms`, `/learning`, `/resources`, `/compare`, `/help` pages, and Option F contextual CSS/SVG loaders. See [P02_1_INTERFACE_REFINEMENT_REPORT.md](docs/P02_1_INTERFACE_REFINEMENT_REPORT.md).
