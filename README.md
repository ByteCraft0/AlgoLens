# AlgoLens

<div align="center">

**Visualize. Understand. Implement.**

An interactive educational platform designed to help computer science students understand data structures and algorithms through deterministic step-by-step visualizations, readable multi-language source code, and rigorous complexity analysis.


[![CI](https://github.com/ByteCraft0/AlgoLens/actions/workflows/ci.yml/badge.svg)](https://github.com/ByteCraft0/AlgoLens/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-313%20passed-emerald.svg)](docs/PHASE_01_COMPLETE_SORTING_REPORT.md)
[![Vite](https://img.shields.io/badge/Vite-6.4-purple.svg)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://react.dev)

</div>

---

## Overview

AlgoLens is built from first principles to be more than a simple sorting visualizer. It aims to provide a comprehensive computer science learning environment covering the undergraduate DSA curriculum through an incremental, phase-based development roadmap:

- **25 Complete Sorting Visualizers:** Full Phase 01 sorting curriculum spanning comparison, non-comparison, distribution, sorting network, tree-based, and hybrid paradigms (`Bubble`, `Selection`, `Insertion`, `Merge`, `Quick Lomuto`, `Quick Hoare`, `Heap`, `Shell`, `Counting`, `Radix`, `Bucket`, `Cocktail Shaker`, `Comb`, `Gnome`, `Cycle`, `Pigeonhole`, `TimSort`, `IntroSort`, `Three-Way Quick`, `Randomized Quick`, `Bitonic`, `Odd-Even`, `Pancake`, `Strand`, and `Tree Sort`).
- **Sorting Explorer & Comparison Lab:** Filter all 25 algorithms interactively (`/workspace/sorting/explorer`) or run side-by-side operation counts and synchronized step playback on shared datasets (`/workspace/sorting/compare`).
- **Deterministic Visualization Engine:** Algorithmic execution is completely decoupled from rendering. Immutable historical execution frames guarantee seamless forward and backward timeline scrubbing.
- **Developer Dark Design System:** IDE-inspired aesthetic with accessible high-contrast color tokens, dual-encoding geometric symbols (for color-blind accessibility), and reduced-motion support.
- **Multi-Language Source Code:** Inspect implementations across **C, C++, JavaScript, Python, and Java** (125 implementations across 25 algorithms) with locally bundled Monaco Editor presentation.
- **Theoretical vs. Measured Complexity:** Clearly distinguishes measured machine operations (comparisons, memory swaps, reads, writes) from theoretical Big O asymptotic bounds.
- **Zero Backend & Offline-Ready:** 100% client-side web application. Runs entirely within the browser without external databases, user accounts, paid APIs, or telemetry.

---

## Current Development Milestone

**Phase 01.COMPLETE: Complete Sorting Curriculum, Explorer & Comparison Laboratory** (Version 1.0.0)

AlgoLens completes all 25 sorting algorithms cleanly atop the Phase 01.F unified framework:
- **Canonical C99 Provenance:** Preserves all 7 foundational human/milestone `.c` references (`bubble_sort.c`, `selection_sort.c`, `insertion_sort.c`, `merge_sort.c`, `quick_sort_lomuto.c`, `quick_sort_hoare.c`, `heap_sort.c`) byte-for-byte with verified SHA-256 digests, paired with 18 AI-authored Phase 01.COMPLETE C99 implementations strictly compiled with `gcc -std=c99 -Wall -Wextra -Werror -pedantic`.
- **Specialized Visualizers:** Synchronized `ArrayVisualizer` (`Bars` / `Cells`, gap groups, prefix-reversal brackets, partition boundaries), `TreeHeapVisualizer` (Binary Max/Min-Heap and Tree Sort BST), `AuxiliaryArraysPanel` (`L`/`R`, frequency, prefix-sum, strand/run buffers), `BucketVisualizer` (Bucket scatter, Radix digit buckets, Pigeonholes), `SortingNetworkVisualizer` (Bitonic & Odd-Even comparator stages), `RecursionTreeVisualizer`, `CallStackPanel`, and `PartitionInfoPanel` (Lomuto / Hoare / Three-Way DNF).
- **Lean Lazy-Loaded Bundle:** Keeps the 7 foundational adapters eager while code-splitting the 18 additional adapters, Explorer, and Comparison Lab into lightweight on-demand Vite chunks (`468.24 kB` / `102.98 kB` gzip main bundle).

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
