# AlgoLens

<div align="center">

**Visualize. Understand. Implement.**

An interactive educational platform designed to help computer science students understand data structures and algorithms through deterministic step-by-step visualizations, readable multi-language source code, and rigorous complexity analysis.


[![CI](https://github.com/ByteCraft0/AlgoLens/actions/workflows/ci.yml/badge.svg)](https://github.com/ByteCraft0/AlgoLens/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-208%20passed-emerald.svg)](docs/PHASE_01_4_3_QUICK_SORT_HOARE_REPORT.md)
[![Vite](https://img.shields.io/badge/Vite-6.0-purple.svg)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://react.dev)

</div>

---

## Overview

AlgoLens is built from first principles to be more than a simple sorting visualizer. It aims to provide a comprehensive computer science learning environment covering the undergraduate DSA curriculum through an incremental, phase-based development roadmap:

- **Deterministic Visualization Engine:** Algorithmic execution is completely decoupled from rendering. Immutable historical execution frames guarantee seamless forward and backward timeline scrubbing.
- **Developer Dark Design System:** IDE-inspired aesthetic with accessible high-contrast color tokens, dual-encoding geometric symbols (for color-blind accessibility), and reduced-motion support.
- **Multi-Language Source Code:** Inspect implementations across **JavaScript, Python, C++, C, and Java** side-by-side with locally bundled Monaco Editor presentation.
- **Theoretical vs. Measured Complexity:** Clearly distinguishes measured machine operations (comparisons, memory swaps, reads, writes) from theoretical Big O asymptotic bounds.
- **Zero Backend & Offline-Ready:** 100% client-side web application. Runs entirely within the browser without external databases, user accounts, paid APIs, or telemetry.

---

## Current Development Milestone

**Phase 01.4.3: Quick Sort (Hoare Partition) & Partition Scheme Comparison** (Implementation Complete — Pending Manual Acceptance — Version 0.7.0)

AlgoLens completes the Divide-and-Conquer Sorting subdivision (`Phase 01.4`) with Quick Sort (Hoare Partition):
- **Canonical C Reference:** Preserves `implementations/c/quick_sort_hoare.c` verbatim (SHA-256 verified), compiled with `-std=c99 -Wall -Wextra -Werror -pedantic` (output: `Sorted array: 3 9 10 27 38 43 82`).
- **Bidirectional Hoare Partitioning:** Captures first element `arr[low]` as a constant stored pivot value, initializes `i = low - 1` and `j = high + 1` safely outside bounds, scans inward with strict comparisons (`<` / `>` ascending; `>` / `<` descending), swaps only when `i < j` (`0` self-swaps), returns boundary `j` upon `i >= j` without finalizing a pivot slot, and recurses on `[low..j]` and `[j + 1..high]`.
- **Scheme-Aware Visualization & Comparison:** Extends `ArrayVisualizer`, `PartitionInfoPanel`, `RecursionTreeVisualizer`, and `CallStackPanel` for Hoare mode alongside `QuickSortComparisonPanel` comparing Lomuto vs. Hoare concepts and canonical default-input metrics.
- **Exact Reference Metrics & Instability:** Default input `[38, 27, 43, 3, 9, 82, 10]` executes 13 `quickSort` calls, 6 partitions, 7 singleton base cases, peak 4 `quickSort` frames (depth 3), 31 comparisons (15L / 16R), 13 pointer-crossing checks, 7 swaps (7 distinct / 0 self-swaps), 51 logical reads, 14 logical writes, and 0 auxiliary array allocations. Demonstrates instability on `[2A, 2B, 1] → [1, 2B, 2A]`.
- **Multi-Language Presentation:** Locally bundled Monaco Editor displaying aligned C, C++, JavaScript, Python, and Java implementations with accurate per-language line synchronization.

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

# Build production bundle (Vite)
npm run build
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
| **State Management** | Pure JS Engine Event Emitter + Versioned LocalStorage Service |
| **Automated Testing** | Vitest, React Testing Library, jsdom |
| **Icons & Motion** | Lucide React, Framer Motion |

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
- [Visualization Engine](docs/VISUALIZATION_ENGINE.md)
- [Project Roadmap](ROADMAP.md)
- [Report an Issue](https://github.com/ByteCraft0/AlgoLens/issues)



## License

AlgoLens is open-source software distributed under the
[MIT License](LICENSE).
