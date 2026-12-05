# AlgoLens System Architecture — Phase 00 Foundation

**Tagline:** Visualize. Understand. Implement.

## 1. Architectural Philosophy

AlgoLens is designed as a standalone, open-source educational learning environment for computer science students. Unlike superficial sorting animations, AlgoLens decouples pure algorithmic execution from browser rendering, providing deterministic execution playback, multi-language code inspection, and theoretical vs. measured complexity analysis.

### Core Architectural Principles
1. **Zero Backend Requirement:** 100% client-side web application. Runs entirely within modern browsers without external databases, paid APIs, user authentication, or telemetry.
2. **Deterministic Frame Architecture:** Algorithmic execution produces an immutable list of execution frames upfront. The playback controller operates as a pure state scrubber over these historical frames.
3. **Framework Independence:** The core visualization engine is written in pure JavaScript ES modules, completely isolated from React components, DOM elements, or CSS animation engines.
4. **Hybrid Educational Model:** Application infrastructure, visualization canvas, and UI shell are AI-assisted, while individual data structures and algorithms are implemented and understood directly by human students across subsequent milestones.
5. **Static Hosting Compatibility:** Fully compatible with GitHub Pages and static web servers using relative routing and hash-based navigation.

---

## 2. System Layer Diagram

```
+--------------------------------------------------------------------------+
|                              Presentation Layer                          |
|  +--------------------+ +---------------------+ +----------------------+ |
|  | Header & Search    | | Collapsible Sidebar | | Settings Modal       | |
|  +--------------------+ +---------------------+ +----------------------+ |
|  +--------------------------------------------------------------------+  |
|  |                 AlgorithmWorkspace Component                       |  |
|  |  +-------------------+ +-------------------+ +-------------------+ |  |
|  |  | Array Visualizer  | | Lazy Monaco Code  | | Statistics Panel  | |  |
|  |  | (SVG Canvas)      | | (Multi-Language)  | | (Measured & Asymp)| |  |
|  |  +-------------------+ +-------------------+ +-------------------+ |  |
|  |  +---------------------------------------------------------------+ |  |
|  |  |             Playback Controls & Timeline Scrubber             | |  |
|  |  +---------------------------------------------------------------+ |  |
|  +--------------------------------------------------------------------+  |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
|                          State & Context Layer                           |
|  +-------------------+ +--------------------+ +-----------------------+  |
|  |   ThemeContext    | |  SettingsContext   | | useVisualizationEngine|  |
|  | (Dark/Light/Sys)  | | (Speeds & Labels)  | | (React Lifecycle Hook)|  |
|  +-------------------+ +--------------------+ +-----------------------+  |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
|                       Visualization Engine Core                          |
|  +--------------------------------------------------------------------+  |
|  | VisualizationEngine Class (Pure JS Event Emitter)                  |  |
|  | - Step Index & Bounds Clamping     - Dynamic Speed Recalculation   |  |
|  | - Play / Pause / Restart Scrubber  - Timer & Memory Cleanup        |  |
|  +--------------------------------------------------------------------+  |
|  +--------------------------------------------------------------------+  |
|  | Frame Validator & Immutability Sanitizer                           |  |
|  | - Recursive deepFreeze()           - Malformed Frame Fallback      |  |
|  | - Bound Enforcement (5000 frames)  - Input Sanitization            |  |
|  +--------------------------------------------------------------------+  |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
|                          Algorithm Adapters                              |
|  +--------------------------------------------------------------------+  |
|  | Algorithm Registry (Curriculum Schema & Topic Index)               |  |
|  | - Available: Array Engine Demo + 25 Sorting + 20 Searching + 14 TP |  |
|  | - Lazy Chunks: 18 Sorting + 20 Searching + 14 Two-Pointer + Tools |  |
|  | - Planned: Sliding Window, Strings, Lists, Stacks, Queues, Trees  |  |
|  +--------------------------------------------------------------------+  |
+--------------------------------------------------------------------------+
                                     |
                                     v
+--------------------------------------------------------------------------+
|                       Local Storage Persistence                          |
|  +--------------------------------------------------------------------+  |
|  | Storage Service (Versioned Schema v1 + Automated JSON Recovery)   |  |
|  +--------------------------------------------------------------------+  |
+--------------------------------------------------------------------------+
```

---

## 3. Directory Structure

```
AlgoLens/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Automated CI: lint, test, build
├── docs/
│   ├── ARCHITECTURE.md            # System architecture reference
│   ├── VISUALIZATION_ENGINE.md    # Engine contract and state mechanics
│   ├── ALGORITHM_INTEGRATION_GUIDE.md # Student implementation tutorial
│   ├── DESIGN_SYSTEM.md           # Developer Dark design system specification
│   └── PHASE_00_REPORT.md         # Comprehensive milestone deliverable report
├── implementations/               # Protected 295-file educational native sources (59 x 5)
│   ├── c/                         # 59 canonical C99 implementations
│   ├── cpp/                       # 59 standalone C++17 implementations
│   ├── javascript/                # 59 pure ES modules implementations
│   ├── python/                    # 59 standalone Python 3 implementations
│   └── java/                      # 59 standalone Java 17 implementations
├── libraries/                     # Standalone reusable algorithm libraries (Phase 02.2.2)
│   ├── contracts/                 # 59-algorithm API contracts & language-neutral fixtures
│   ├── c/                         # libalgolens.a (C99 static library + CMake)
│   ├── cpp/                       # libalgolens_cpp.a (C++17 static library + CMake)
│   ├── python/                    # algolens Python 3 package (pyproject.toml)
│   ├── java/                      # org.algolens JDK 17 library + JAR builder
│   └── javascript/                # @algolens/native-js standalone ESM library
├── public/                        # Static assets and icons
├── src/
│   ├── algorithms/
│   │   ├── arrays/                # Phase 00 Engine Demonstration Adapter
│   │   ├── sorting/               # 25 sorting adapters & Comparison Lab
│   │   ├── searching/             # Phase 02.1 searching framework & 20 adapters
│   │   ├── twoPointers/           # Phase 02.2 two-pointer framework & 14 adapters
│   │   ├── linkedLists/           # Future pointer-based data structures
│   │   ├── stacks/                # Future LIFO adapters
│   │   ├── queues/                # Future FIFO adapters
│   │   ├── trees/                 # Future tree adapters
│   │   ├── graphs/                # Future graph adapters
│   │   └── registry.js            # Central algorithm & native source registry
│   │   ├── sourceRegistry.js      # Unified 295-file native source registry & loader
│   ├── components/
│   │   ├── controls/              # PlaybackControls, scrubbers, speed dials
│   │   ├── layout/                # AppShell, Header, Sidebar, SearchModal, SettingsModal
│   │   └── workspace/             # AlgorithmWorkspace, SourceCodePanel, StatsPanel, InputConfig
│   ├── context/                   # ThemeContext, SettingsContext
│   ├── engine/                    # Framework-agnostic visualization engine
│   │   ├── frameValidator.js      # Frame sanitization, immutability, semantic bounds
│   │   ├── identityUtils.js       # Shared duplicate-tag identity & stability helpers
│   │   ├── recursionUtils.js      # Safe recursive call-stack & tree cloning
│   │   ├── sortingContract.js     # Capability resolver & input constraint validation
│   │   ├── searchingContract.js   # Searching capability resolver, result normalization & validators
│   │   ├── twoPointerContract.js  # Two-Pointer result builder & domain validation
│   │   ├── twoPointerDescriptors.js # Lightweight Two-Pointer capabilities & stat descriptors
│   │   ├── types.js               # JSDoc contracts, OperationType & taxonomy enums
│   │   └── VisualizationEngine.js # Core playback controller class
│   ├── hooks/
│   │   └── useVisualizationEngine.js # React hook binding engine to UI
│   ├── pages/                     # Overview, Roadmap, Complexity, Progress, About, Sorting/Searching Explorer & Compare, PlannedModule
│   ├── services/                  # storageService with corruption fallback
│   ├── styles/                    # Tailwind entry and Developer Dark tokens
│   ├── tests/                     # Vitest and React Testing Library suites (+ helpers/)
│   ├── visualizers/               # Array, Matrix, SearchRange/Result/Block/Formula, TreeHeap, Auxiliary, Bucket, Network, RecursionTree, CallStack, PartitionInfo
│   ├── App.jsx                    # Root routing and layout
│   └── main.jsx                   # React entry point
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

---

## 4. Key Subsystems

### 4.1. Visualization Engine
The visualization engine is completely agnostic of React. When an algorithm adapter is loaded:
1. `validateInput(input)` validates element count (2–20), data types, and numerical bounds.
2. `generateFrames(input)` executes the algorithm logic synchronously in memory and captures an immutable snapshot (`ExecutionFrame`) at every key step.
3. `validateFrames()` verifies and deep-freezes every frame so historical steps cannot be accidentally mutated by rendering code.
4. The `VisualizationEngine` playback loop emits state events to subscribers on each tick.
5. Pausing, scrubbing, or resetting cancels pending timeouts immediately, preventing stale timers or race conditions.

### 4.2. Developer Dark Design System
Inspired by professional IDEs (VS Code, JetBrains), AlgoLens avoids distracting neon effects and excessive animations. It uses accessible contrast tokens, distinctive geometric indicator glyphs beyond color alone (ensuring accessibility for color-blind learners), and full support for reduced-motion accessibility preferences.

### 4.4. Phase 01.COMPLETE Capability-Driven Sorting Suite (v1.0.0)
- `src/algorithms/sorting/sortingCatalogue.js` marks all 25 sorting algorithms as `available` (`0` planned sorting entries remaining), preserving the 7 pre-existing human/milestone `.c` references byte-for-byte alongside 18 Phase 01.COMPLETE C99 implementations.
- `src/algorithms/sorting/lazySortingLoader.js` keeps the 7 core sorting adapters eager in the initial bundle while code-splitting the remaining 18 adapters, `SortingExplorerPage.jsx` (`/workspace/sorting/explorer`), and `SortingComparisonPage.jsx` (`/workspace/sorting/compare`) into on-demand Vite chunks.
- `resolveAdapterCapabilities()` (`src/engine/sortingContract.js`) maps declared adapter capabilities (`arrayView`, `treeHeap`, `auxiliaryArrays`, `buckets`, `sortingNetwork`, `recursionTree`, `callStack`, `partitionInfo`, `comparisonLab`, `orderToggle`, `cellViewToggle`) onto modular workspace visualizers cleanly without algorithm-ID switch trees.
- `src/algorithms/sorting/comparisonLab.js` provides both `compareAvailableSortingAdapters()` and `compareSortingAdaptersAsync()`, supporting all 25 algorithms with transparent domain-incompatibility explanations and optional synchronized playback preview.

### 4.5. Phase 02.1 Complete Searching Suite (v1.1.0)
- `src/algorithms/searching/searchingCatalogue.js` exposes all 20 searching algorithms as `available` with explicit variant provenance, input preconditions, and normalized result semantics (`SearchResultType`).
- `src/algorithms/searching/lazySearchingLoader.js` lazy-loads all 20 searching adapters (`LazySearchingWorkspace.jsx`), `SearchingExplorerPage.jsx` (`/workspace/searching/explorer`), and `SearchingComparisonPage.jsx` (`/workspace/searching/compare`) as isolated chunks so initial load stays minimal.
- `resolveSearchingCapabilities()` (`src/engine/searchingContract.js`) drives searching UI mounting across `ArrayVisualizer` (`metadata.search` semantic bands & `ins=k` insertion markers), `SearchRangePanel`, `SearchResultPanel`, `SearchBlockVisualizer`, `SearchFormulaPanel`, `MatrixVisualizer`, plus `RecursionTreeVisualizer` & `CallStackPanel` for Recursive Binary Search. See [SEARCHING_ARCHITECTURE.md](SEARCHING_ARCHITECTURE.md) for details.

### 4.6. Phase 02.2 Complete Two-Pointer Suite (v1.2.0)
- `src/algorithms/twoPointers/twoPointerCatalogue.js` exposes all 14 Two-Pointer algorithms across Opposite-Direction, Slow/Fast Compaction, Parallel Pointers, Multi-Pointer Sum, and Partitioning groups.
- `src/algorithms/twoPointers/lazyTwoPointerLoader.js` lazy-loads all 14 adapters (`LazyTwoPointerWorkspace.jsx`), while `TwoPointerWorkspaceAddon.jsx`, `TwoPointerInputConfigPanel.jsx`, `TwoPointerExplorerPage.jsx`, and `TwoPointerComparisonPage.jsx` load on demand to keep the main JS chunk compact (`521.47 kB` raw at v1.2.0).
- See [TWO_POINTER_ARCHITECTURE.md](TWO_POINTER_ARCHITECTURE.md) for full details.

### 4.7. Phase 02.2.1 Native Multilingual Source Architecture (v1.2.1)
- All `59` implemented algorithms now resolve **295 standalone native files** (`59` each in `implementations/c/`, `implementations/cpp/`, `implementations/python/`, `implementations/java/`, and `implementations/javascript/`), with zero embedded multiline source strings inside `*Adapter.js`.
- `src/algorithms/sourceRegistry.js` maps every `(algorithmId, language)` pair to its native path, filename, language metadata, and lazy `?raw` loader, integrated into `SourceCodePanel.jsx` with download, race-condition protection, and explicit error reporting. Note: browser visualization remains JS-adapter driven rather than executing native C/C++/Python/Java binaries in-browser.
- See [NATIVE_MULTILINGUAL_ARCHITECTURE.md](NATIVE_MULTILINGUAL_ARCHITECTURE.md) for full details.

### 4.8. Phase 02.2.2 Standalone Native Algorithm Libraries (v1.2.2)
- `libraries/` exposes reusable, independently testable C99, C++17, Python 3, Java 17, and JavaScript ESM library APIs for all 59 algorithms, backed by shared cross-language contracts/fixtures (`libraries/contracts/`) and direct reuse of `implementations/`.
- Browser UI and `src/algorithms/*Adapter.js` remain decoupled from `libraries/` with zero bundle impact. See [NATIVE_LIBRARY_ARCHITECTURE.md](NATIVE_LIBRARY_ARCHITECTURE.md) and [NATIVE_LIBRARY_API_REFERENCE.md](NATIVE_LIBRARY_API_REFERENCE.md).

## Phase 02.3 sliding windows

The sliding-window catalogue loads its adapter and the selected native source texts on demand. See [Sliding window architecture](SLIDING_WINDOW_ARCHITECTURE.md).
