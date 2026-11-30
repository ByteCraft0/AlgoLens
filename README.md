# AlgoLens

<div align="center">

**Visualize. Understand. Implement.**

An interactive educational platform designed to help computer science students understand data structures and algorithms through deterministic step-by-step visualizations, readable multi-language source code, and rigorous complexity analysis.

[![CI](https://github.com/algolens/algolens/actions/workflows/ci.yml/badge.svg)](https://github.com/algolens/algolens/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-72%20passed-emerald.svg)](docs/PHASE_01_1_BUBBLE_SORT_REPORT.md)
[![Vite](https://img.shields.io/badge/Vite-6.0-purple.svg)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://react.dev)

</div>

---

## Overview

AlgoLens is built from first principles to be more than a simple sorting visualizer. It provides a comprehensive computer science learning environment covering the complete undergraduate DSA curriculum:

- **Deterministic Visualization Engine:** Algorithmic execution is completely decoupled from rendering. Immutable historical execution frames guarantee seamless forward and backward timeline scrubbing.
- **Developer Dark Design System:** IDE-inspired aesthetic with accessible high-contrast color tokens, dual-encoding geometric symbols (for color-blind accessibility), and reduced-motion support.
- **Multi-Language Source Code:** Inspect implementations across **JavaScript, Python, C++, C, and Java** side-by-side with lazy-loaded Monaco Editor presentation.
- **Theoretical vs. Measured Complexity:** Clearly distinguishes measured machine operations (comparisons, memory swaps, reads, writes) from theoretical Big O asymptotic bounds.
- **Zero Backend & Offline-Ready:** 100% client-side web application. Runs entirely within the browser without external databases, user accounts, paid APIs, or telemetry.

---

## Current Development Milestone

**Phase 01.1: Bubble Sort Implementation & Visualization** (Completed & Verified)

AlgoLens has successfully delivered its first production algorithmic module:
- **Human-Led C Reference:** Preserves `implementations/c/bubble_sort.c` verbatim, verified with MinGW GCC 6.3.0 compiler (`-Wall -Wextra -Wpedantic`).
- **Deterministic Visualization Adapter:** Full execution frame generation (`COMPARE`, `SWAP`, `FINALIZE`, `COMPLETE`), tracking exact discrete comparisons, swaps, reads, writes, and passes.
- **Early Termination Optimization:** Verified $O(n)$ best-case performance on pre-sorted arrays via `swapped` boolean flag.
- **Multi-Language Presentation:** Locally bundled Monaco Editor displaying identical line-by-line algorithm logic across C, JavaScript, Python, C++, and Java.
- **Rich Educational Analysis:** Integrated deep-dive section covering definitions, step-by-step mechanics, algorithm stability, in-place $O(1)$ memory, and trade-offs.
- **Full Quality Baseline:** 68/68 automated tests passing, 0 ESLint warnings, 0 `npm audit` vulnerabilities, and successful production build.

---

## Quick Start

### Prerequisites
- Node.js `v18+` or `v20+` (Tested on Node `v24.20.0`)
- npm `v9+` or `v10+`

### Installation
```bash
# Clone the repository
git clone https://github.com/algolens/algolens.git
cd algolens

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

AlgoLens follows a **hybrid development model**: application infrastructure is AI-assisted, while data structures and algorithmic implementations are human-led.

To implement an algorithm adapter for an upcoming phase, please read [ALGORITHM_INTEGRATION_GUIDE.md](docs/ALGORITHM_INTEGRATION_GUIDE.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

---

## License

Recommended under the [MIT License](LICENSE). Copyright details will be finalized upon official publication.
