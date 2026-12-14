# AlgoLens

<div align="center">

**Visualize. Understand. Implement.**

An interactive educational platform designed to help computer science students understand data structures and algorithms through deterministic step-by-step visualizations, readable multi-language source code, and rigorous complexity analysis.


[![CI](https://github.com/ByteCraft0/AlgoLens/actions/workflows/ci.yml/badge.svg)](https://github.com/ByteCraft0/AlgoLens/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-5.0.0-indigo.svg)](ROADMAP.md)
[![Tests](https://img.shields.io/badge/Tests-936%20passed-emerald.svg)](docs/P02_1_INTERFACE_REFINEMENT_REPORT.md)
[![Vite](https://img.shields.io/badge/Vite-6.4-purple.svg)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://react.dev)

</div>

---

## Overview

AlgoLens is built from first principles to be more than a simple sorting visualizer. It aims to provide a comprehensive computer science learning environment covering the undergraduate DSA curriculum through an incremental, phase-based development roadmap:

- **25 Complete Sorting Visualizers:** Full Phase 01 sorting curriculum spanning comparison, non-comparison, distribution, sorting network, tree-based, and hybrid paradigms (`Bubble`, `Selection`, `Insertion`, `Merge`, `Quick Lomuto`, `Quick Hoare`, `Heap`, `Shell`, `Counting`, `Radix`, `Bucket`, `Cocktail Shaker`, `Comb`, `Gnome`, `Cycle`, `Pigeonhole`, `TimSort`, `IntroSort`, `Three-Way Quick`, `Randomized Quick`, `Bitonic`, `Odd-Even`, `Pancake`, `Strand`, and `Tree Sort`).
- **20 Complete Searching Visualizers:** Full Phase 02.1 searching curriculum spanning sequential (`Linear`, `Sentinel Linear`), logarithmic/interval (`Iterative Binary`, `Recursive Binary`, `Jump`, `Interpolation`, `Exponential`, `Fibonacci`, `Ternary`), specialized (`Uniform Binary`, `Meta Binary`, `Galloping`, `Indexed Sequential Block`), boundary (`First Occurrence`, `Last Occurrence`, `Lower Bound`, `Upper Bound`), and modified/2D (`Rotated Sorted Array`, `Nearly Sorted Array`, `Sorted 2D Matrix`).
- **14 Complete Two-Pointer Visualizers:** Full Phase 02.2 curriculum across Opposite-Direction (`Pair with Target Sum`, `Container With Most Water`, `Trapping Rain Water`, `Reverse Array`, `Squares of a Sorted Array`), Slow/Fast & Read/Write (`Remove Duplicates`, `Remove Element`, `Move Zeroes`), Parallel (`Merge Two Sorted Arrays`, `Intersection of Sorted Arrays`), Multi-Pointer (`Three Sum`, `Four Sum`), and Partitioning (`Dutch National Flag / Sort Colors`, `Partition Array`).
- **Explorers & Comparison Labs:** Browse Sorting (`/workspace/sorting/explorer`), Searching (`/workspace/searching/explorer`), and Two-Pointers (`/workspace/two-pointers/explorer`), or launch `/workspace/sorting/compare`, `/workspace/searching/compare`, and `/workspace/two-pointers/compare`.
- **Deterministic Visualization Engine:** Algorithmic execution is completely decoupled from rendering. Immutable historical execution frames guarantee seamless forward and backward timeline scrubbing.
- **Developer Dark Design System:** IDE-inspired aesthetic with accessible high-contrast color tokens, dual-encoding geometric symbols (for color-blind accessibility), and reduced-motion support.
- **25 Complete Data Structures Visualizers (Phase 03 — v2.0.0):** Singly Linked Lists (6), Doubly Linked Lists (4), Circular Linked Lists (3), Stacks & Expressions (4), Queues (4), Deques (2), Floyd's Cycle Detection, and Singly Linked List Reversal — backed by a shared node-and-pointer visualization engine, interactive operation workbench, and simulated memory inspector (`/workspace/data-structures/explorer` & `/workspace/data-structures/compare`).
- **25 Complete Trees & Hashing Visualizers (Phase 04 — v3.0.0):** Binary Trees (6), Binary Search Trees (4), AVL Trees (2), Red-Black Tree Insertion, Heaps & Priority Queue (3), Tries (3), Segment Tree, Fenwick Tree, and Hashing (Separate Chaining, Linear Probing, Quadratic Probing, Double Hashing) — featuring the Unified Interactive Tree Studio with same-tree traversal switching (`/workspace/trees/explorer`, `/workspace/hashing`, `/workspace/trees/laboratory`).
- **20 Complete Graph Algorithm Visualizers (Phase 05 — v4.0.0):** BFS, DFS, Connected Components, Bipartite Checking, Undirected & Directed Cycle Detection, Topological Sort (Kahn & DFS), Unweighted Shortest Path, Dijkstra, Bellman-Ford, Floyd-Warshall, DAG Shortest Path, Prim's MST, Kruskal's MST, Kosaraju & Tarjan SCC, Bridges, Articulation Points, and Disjoint Set Union — featuring the Unified Interactive Graph Studio, Explorer, and Comparison Lab (`/workspace/graphs/explorer`, `/workspace/graphs/compare`).
- **25 Complete Advanced Algorithm Visualizers (Phase 06 — v5.0.0):** Recursion (3: Fibonacci, Tower of Hanoi, Subsets), Backtracking (6: N-Queens, Sudoku Solver, Rat in a Maze, Permutations, Combination Sum, Word Search), Greedy (6: Activity Selection, Fractional Knapsack, Job Sequencing, Huffman Coding, Jump Game, Minimum Platforms), and Dynamic Programming (10: Fibonacci DP, 0/1 Knapsack, LCS, LIS, Edit Distance, Coin Change Min, Coin Change Ways, Matrix Chain Multiplication, Rod Cutting, Subset Sum) — featuring the Unified Interactive Advanced Algorithms Studio, Explorer, and Comparison Lab (`/workspace/advanced/explorer`, `/workspace/advanced/compare`).
- **Multi-Language Source Code:** Inspect implementations across **C, C++, JavaScript, Python, and Java** (920 implementations across 184 curriculum entries, 920 public curriculum APIs across 5 standalone libraries) with locally bundled Monaco Editor presentation.
- **WebAssembly Execution Pilot (v1.5.0):** 10 pilot algorithms compile from C99 (`libraries/wasm/`) to WebAssembly via Emscripten (`npm run build:wasm`, `npm run test:wasm`, `npm run benchmark:wasm`) with automatic JavaScript fallback when compiled artifacts are absent, while JavaScript continues generating deterministic visualization frames. See [WASM_EXECUTION_ARCHITECTURE.md](docs/WASM_EXECUTION_ARCHITECTURE.md).
- **Theoretical vs. Measured Complexity:** Clearly distinguishes measured machine operations (comparisons, memory swaps, reads, writes) from theoretical Big O asymptotic bounds.
- **Authenticated Platform & Account-Scoped Sync (P02.1):** Mandatory authenticated entry (`VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY` required at build/runtime; public signup remains restricted by default unless `VITE_AUTH_SIGNUP_ENABLED=true`) with email-only login, route guards, fixed Instrument Bench shell, 6-section personal dashboard, monthly activity calendar, and server-side Supabase RLS isolation (see [AUTHENTICATION_ARCHITECTURE.md](docs/AUTHENTICATION_ARCHITECTURE.md), [APPLICATION_ROUTING_ARCHITECTURE.md](docs/APPLICATION_ROUTING_ARCHITECTURE.md), and [SUPABASE_SETUP_GUIDE.md](docs/SUPABASE_SETUP_GUIDE.md)).
- **Memory & Hardware Intelligence (P03):** Lazy-loaded educational simulation of contiguous & heap memory (`DATA`/`HEAP`/`STACK`), C-like pointers, recursive call stacks, configurable CPU caches (Direct-Mapped, Set-Associative, Fully Associative LRU/FIFO), and operation-count flame graphs across 36 instrumented algorithms plus 3 dedicated hardware laboratories (`/labs/memory-layout`, `/labs/stack-heap`, `/labs/cpu-cache`). See [P03_MEMORY_HARDWARE_REPORT.md](docs/P03_MEMORY_HARDWARE_REPORT.md) and [INSTRUMENTATION_CAPABILITY_MATRIX.md](docs/INSTRUMENTATION_CAPABILITY_MATRIX.md).
- **Interactive Learning Intelligence (P04):** Modular challenge architecture with 552 concept quiz questions (`184 × 3`, category-split lazy banks), 42 C debugging exercises across all 10 categories, 28 live execution-frame prediction algorithms, interactive Complexity Challenge Engine, 4-level progressive hints, guided practice sessions (`/practice`), Workspace Practice tabs, evidence-based mastery & revision scheduling, and account-scoped mistake review. See [P04_INTERACTIVE_LEARNING_REPORT.md](docs/P04_INTERACTIVE_LEARNING_REPORT.md).
- **Real-World Systems Laboratory (P05):** Four deterministic interactive systems labs (`/labs/autocomplete`, `/labs/pathfinding`, `/labs/consistent-hashing`, `/labs/lru-cache`) bringing total laboratories to 16, each with comparison baselines, step playback, telemetry, experiment presets, and 20 integrated systems-learning challenges. See [P05_REAL_WORLD_SYSTEMS_REPORT.md](docs/P05_REAL_WORLD_SYSTEMS_REPORT.md).

---

## Current Development Milestone

**Phase 06 — Advanced Algorithmic Paradigms & Unified Visualization Studio** (Version 5.0.0)

AlgoLens pairs the interactive browser visualization platform with standalone reusable algorithm libraries under `libraries/` covering all **184 implemented curriculum entries** across **C99**, **C++17**, **Python 3**, **Java 17**, and **JavaScript ESM**, while preserving all **920 standalone native files** under `implementations/`:
- **Independent Native Consumption:** Build `libalgolens.a` (C99) or `libalgolens_cpp.a` (C++17) via CMake, import `algolens` in Python 3, build `org.algolens` JAR with JDK 17, or import `@algolens/native-js` in Node.js—with zero dependency on React, Vite, Monaco, or the visualization engine.
- **Cross-Language Contracts & Verification:** `libraries/contracts/algorithms.json` and `fixtures.json` define uniform semantics across all 184 entries, verified via `npm run test:libraries` and `npm run verify:native`.
- **Preserved Browser Visualization:** All 184 curriculum visualizers across Sorting, Searching, Two-Pointers, Sliding Window, Strings, Data Structures, Trees & Hashing, Graphs, Recursion, Backtracking, Greedy, and Dynamic Programming—alongside Explorers and Comparison Labs—run on the deterministic JavaScript visualization frame engine without eager native library bundling.
- **Hybrid Human + AI Authorship:** Foundational C references and architectural direction are human-authored, with AI-assisted curriculum expansion, multi-language native implementations, studio visualizers, and automated verification suites reviewed and verified locally.

---

## Quick Start

### Prerequisites
- Node.js `v18+` or `v20+` (Tested on Node `v24.20.0`)
- npm `v9+` or `v10+`

### Installation
```bash
# Clone the repository
git clone https://github.com/ByteCraft0/AlgoLens.git
cd AlgoLens

# Install dependencies
npm install

# Start development server
npm run dev
```

### Running Automated Tests
```bash
# Run unit and integration tests (Vitest)
npm run test

# Check linting standards (ESLint)
npm run lint

# Build production bundle (Vite) & check budgets / CDP perf
npm run build
npm run check:budgets
npm run audit:perf
```

---

## Architecture & Technology Stack

| Layer | Technologies |
|---|---|
| **Core Framework** | React 18, Vite, ES Modules |
| **Routing** | React Router (HashRouter for GitHub Pages static compatibility) |
| **Styling** | Tailwind CSS, PostCSS, Custom Developer Dark CSS Variables |
| **Visualization Canvas** | Responsive SVG, Geometric Accessible Symbols |
| **Code Presentation** | Lazy-loaded Monaco Editor with accessible `<pre><code>` fallback |
| **State Management** | Pure JS Engine Event Emitter + Versioned LocalStorage + Optional Supabase Sync |
| **Automated Testing** | Vitest, React Testing Library, jsdom |
| **Icons & Motion** | Lucide React, CSS Motion Primitives |

For in-depth architectural details, see [ARCHITECTURE.md](docs/ARCHITECTURE.md) and [VISUALIZATION_ENGINE.md](docs/VISUALIZATION_ENGINE.md).

---

## Curriculum Roadmap

1. **Fundamentals:** Arrays, Strings, Searching, Sorting.
2. **Linear Data Structures:** Linked Lists, Stacks, Queues.
3. **Non-Linear Data Structures:** Trees, Graphs, Hashing.
4. **Advanced Algorithms:** Recursion, Backtracking, Greedy, Dynamic Programming.

See the complete roadmap in [ROADMAP.md](ROADMAP.md).

---


## Contributing

AlgoLens welcomes meaningful contributions from students,
developers, and open-source enthusiasts.

The project follows a **hybrid development model**:
application infrastructure is AI-assisted, while data
structures and algorithmic implementations are human-led.

### Ways to Contribute

- Report bugs and unexpected visualization behavior.
- Suggest new algorithms and educational features.
- Improve documentation and accessibility.
- Add deterministic regression tests.
- Improve algorithm explanations and complexity analysis.

### Contribution Workflow

1. Fork or clone the repository.
2. Create a dedicated feature or fix branch.
3. Implement and document your changes.
4. Run the required quality checks.
5. Submit a pull request with a clear description.

### Quality Checks

Before submitting a pull request, run:

```bash
npm run lint
npm run test
npm run build
```

Algorithm implementations must remain readable,
deterministic, educational, and mathematically accurate.

### Developer Resources

- [Contribution Guidelines](CONTRIBUTING.md)
- [Algorithm Integration Guide](docs/ALGORITHM_INTEGRATION_GUIDE.md)
- [Architecture Documentation](docs/ARCHITECTURE.md)
- [Searching Architecture](docs/SEARCHING_ARCHITECTURE.md)
- [Two-Pointer Architecture](docs/TWO_POINTER_ARCHITECTURE.md)
- [Native Multilingual Architecture](docs/NATIVE_MULTILINGUAL_ARCHITECTURE.md)
- [Native Library Architecture](docs/NATIVE_LIBRARY_ARCHITECTURE.md)
- [Native Library API Reference](docs/NATIVE_LIBRARY_API_REFERENCE.md)
- [Phase 02.1 Complete Searching Report](docs/PHASE_02_1_COMPLETE_SEARCHING_REPORT.md)
- [Phase 02.2 Complete Two-Pointers Report](docs/PHASE_02_2_COMPLETE_TWO_POINTERS_REPORT.md)
- [Phase 02.2.1 Native Multilingual Architecture Report](docs/PHASE_02_2_1_NATIVE_MULTILINGUAL_ARCHITECTURE_REPORT.md)
- [Phase 02.2.2 Native Libraries Report](docs/PHASE_02_2_2_NATIVE_LIBRARIES_REPORT.md)
- [Visualization Engine](docs/VISUALIZATION_ENGINE.md)
- [Architecture Boundaries](docs/ARCHITECTURE_BOUNDARIES.md)
- [Performance Budgets](docs/PERFORMANCE_BUDGETS.md)
- [Execution & Worker Architecture](docs/EXECUTION_AND_WORKER_ARCHITECTURE.md)
- [Performance Benchmark Guide](docs/PERFORMANCE_BENCHMARK_GUIDE.md)
- [P02 Architecture & Performance Report](docs/P02_ARCHITECTURE_PERFORMANCE_REPORT.md)
- [P02 Architecture & Performance Checkpoint](docs/P02_ARCHITECTURE_PERFORMANCE_CHECKPOINT.md)
- [P02.1 Authenticated Experience Checkpoint](docs/P02_1_AUTHENTICATED_EXPERIENCE_CHECKPOINT.md)
- [P02.1 Interface Refinement Report](docs/P02_1_INTERFACE_REFINEMENT_REPORT.md)
- [Application Routing Architecture](docs/APPLICATION_ROUTING_ARCHITECTURE.md)
- [Contextual Loading System](docs/CONTEXTUAL_LOADING_SYSTEM.md)
- [Dashboard & Application Shell](docs/DASHBOARD_AND_APPLICATION_SHELL.md)
- [Project Roadmap](ROADMAP.md)
- [Report an Issue](https://github.com/ByteCraft0/AlgoLens/issues)



## License

AlgoLens is open-source software distributed under the
[MIT License](LICENSE).

## Phase 02.3 sliding windows

Browse the 15 [sliding-window algorithms](docs/SLIDING_WINDOW_ARCHITECTURE.md) from the Sliding Window Explorer. The technique laboratory synchronizes up to three traces.

## Learning Beyond Visualization

AlgoLens encourages a deeper understanding of data structures and algorithms through three complementary approaches:

- **Visualize:** Observe algorithm behavior through step-by-step execution.
- **Understand:** Explore complexity, structural patterns, and the reasoning behind each operation.
- **Implement:** Study native implementations across C, C++, Python, Java, and JavaScript.

The project emphasizes understanding over memorization. Visualizations and complexity estimates support learning but do not replace formal correctness proofs or independent testing.
