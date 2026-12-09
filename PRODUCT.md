# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

### Primary Audience

- **Computer science and engineering students** studying undergraduate and foundational computer science curricula.
- **Students learning data structures and algorithms** across fundamentals, linear structures, trees, hashing, graphs, and advanced algorithmic paradigms.
- **Learners studying foundational computer science concepts** such as memory/pointer behavior, asymptotic bounds, and operation counts.

### Secondary Audience

- **Technical interview candidates** practicing algorithmic patterns, edge cases, and time/space trade-offs.
- **Independent programming learners** building intuition across visualization and multi-language reference implementations.
- **Educators and classroom demonstration users** illustrating algorithmic mechanics step by step in lectures and labs.
- **Developers exploring algorithmic trade-offs** via side-by-side comparison laboratories and measured operation telemetry.

**Pedagogical balance:** Support beginners with clear step narration, guided roadmaps, and visual clarity without compromising technical depth, formal complexity rigor, or multi-language accuracy for advanced users.

## Product Purpose

AlgoLens is an open-source interactive computer science learning laboratory.

**Mission:** *Visualize. Understand. Implement.*

AlgoLens combines deterministic algorithm visualization, readable multi-language source-code education, reversible step-by-step execution playback, side-by-side comparative analysis, and planned future computer science simulation laboratories.

## Positioning

- **Educational correctness first:** Visualizations are driven by genuine algorithm execution events rather than decorative or pre-scripted animations.
- **Deterministic and reversible playback:** Pure JavaScript execution engines run decoupled from React rendering and emit immutable historical frames (capped at 5,000 frames via `deepFreeze`), enabling exact forward and backward timeline scrubbing.
- **Measured vs. asymptotic rigor:** Execution telemetry surfaces real measured operations (comparisons, swaps, reads, writes, probes, relaxations) alongside theoretical Big O time and space bounds.
- **Code-to-concept parity without false execution claims:** Reference source code across five languages is presented accurately alongside the visualizer, while clearly distinguishing static reference code presentation from actual browser execution (JavaScript visualization frame engine + 10 C99-to-WebAssembly pilot kernels with automatic JS fallback).
- **Local-first, open-access architecture with optional cloud sync:** Runs 100% client-side for guests with zero mandatory authentication, no product telemetry or behavioral tracking, and full offline/unconfigured resilience. Optional Supabase accounts add verified identity, personalized greetings, saved algorithm bookmarks, and consent-based cross-device synchronization.

## Operating Context

- **Static-hosting architecture:** Client-side Vite + React 18 SPA using `HashRouter` and relative asset paths (`base: './'`) for offline resilience and static hosting on GitHub Pages.
- **Core learning surfaces:** Overview bento command center (`/`), Algorithm Library (`/library`), Learning Roadmap (`/roadmap`), My Progress (`/progress`), Comparison Laboratory hub (`/labs`), Complexity Reference (`/complexity`), About (`/about`), topic Explorers (`/workspace/*/explorer`), interactive Workspaces/Studios (`/workspace/*/:algorithmId`), and category Comparison Labs (`/workspace/*/compare` and `/workspace/*/laboratory`).
- **Dynamic inventory reporting:** Summary statistics on the dashboard and library are computed dynamically from repository metadata (`src/data/curriculumMeta.js`) and `localStorage` rather than fabricated curriculum or learner progress.
- **Code presentation:** Lazy-loaded Monaco Editor for inspecting implementations across C99, C++17, Python 3, Java 17, and JavaScript ESM, with an accessible `<pre><code>` fallback.

## Capabilities and Constraints

### Verified Current Curriculum Inventory (v5.0.0)

- **184 curriculum entries** across **10 learning hubs**:
  - Sorting (`25`), Searching (`20`), Two Pointers (`14`), Sliding Window (`15`), Strings (`15`), Linked Structures / Data Structures (`25`), Trees (`21`), Hashing (`4`), Graphs (`20`), and Advanced Algorithms (`25`: 3 Recursion, 6 Backtracking, 6 Greedy, 10 Dynamic Programming).
- **185 active workspace routes:** 184 curriculum workspaces plus `1` Array Engine Demo (`/workspace/arrays`).
- **920 educational source implementations** (`184 × 5`) across **5 supported programming languages** (C99, C++17, Python 3, Java 17, JavaScript ESM) under `implementations/`.
- **5 standalone reusable native libraries** under `libraries/` (`libalgolens.a` in C99, `libalgolens_cpp.a` in C++17, `algolens` Python 3 package, `org.algolens` JDK 17 JAR, `@algolens/native-js` ESM package) backed by cross-language contracts (`libraries/contracts/`).
- **10 WebAssembly (WASM) pilot kernels** compiled from C99 (`libraries/wasm/`) with automatic JavaScript fallback when WASM artifacts are absent or unsupported.
- **9 implemented Comparison Laboratories** spanning all 10 hubs (Trees and Hashing share the unified Trees & Hashing Laboratory).

### Product Principles

1. **Educational correctness before decorative presentation.**
2. **Visualizations driven by genuine algorithm execution events.**
3. **Deterministic and reversible playback.**
4. **Accurate source-code presentation** (never confusing reference code display with live execution of that language).
5. **Meaningful operation metrics** separating measured counts from theoretical Big O bounds.
6. **Accessible and inclusive interaction** across keyboard, screen reader, motion, and color-vision needs.
7. **Local-first user preferences and learning progress** persisted in versioned `localStorage` without fabricated streaks or mastery, with optional consent-based Supabase synchronization when signed in.
8. **No mandatory authentication, no product telemetry or tracking services, and full guest access even when cloud services are unconfigured or offline.**

### Distribution & Hosting Constraints

- Hosted in a public **GitHub repository** under the existing **MIT License**.
- Deployed as a static production bundle to **GitHub Pages**.
- Preserve existing `HashRouter` routes, relative `./` base configuration, offline-ready client execution, and static-hosting compatibility.

## Brand Commitments

- **Name:** AlgoLens
- **Tagline / Mission:** *Visualize. Understand. Implement.*
- **Authorship model:** Foundational C references and architectural direction are human-authored, paired with AI-assisted curriculum expansion, visualization engines, UI architecture, and automated verification suites.
- **Authenticity commitment:** Never fabricate curriculum counts, completion metrics, activity streaks, user testimonials, or compliance certifications.

## Evidence on Hand

- Curriculum & route sources of truth: `src/data/curriculumMeta.js`, `src/App.jsx`, `src/algorithms/registry.js`.
- Native educational sources and reusable libraries: `implementations/` (920 source files across 5 languages + per-language READMEs) and `libraries/` (contracts, 5 native packages, 10 C99 WASM pilot sources).
- Architecture & milestone docs: `README.md`, `ROADMAP.md`, `CHANGELOG.md`, `docs/ARCHITECTURE.md`, `docs/VISUALIZATION_ENGINE.md`, `docs/DESIGN_SYSTEM.md`, `docs/WASM_EXECUTION_ARCHITECTURE.md`.
- **Absences not to fabricate:** No external user testimonials, customer case studies, commercial pricing, or formal WCAG audit sign-offs exist in the repository.

## Product Principles Summary

1. **Truthful Execution over Decoration:** Every visual state traces back to an immutable engine frame and authentic algorithm event.
2. **Zero-Friction Open Access:** Static, local-first, MIT-licensed, and free of accounts, telemetry, or network lock-in.
3. **Multi-Language Clarity:** Connect conceptual visualizations directly to idiomatic reference implementations across 5 languages without misrepresenting what executes in-browser.
4. **Accessible Technical Rigor:** Pair beginner-friendly visual intuition with WCAG 2.2 AA engineering discipline and authentic operation telemetry.

## Accessibility & Inclusion

- **Target standard:** **WCAG 2.2 AA** (target goal; do not claim formal compliance until full accessibility verification is performed).
- **Required capabilities:** Full keyboard navigation, visible focus indicators, sufficient text and UI contrast across Developer Dark and Clean Light themes, accessible form and playback controls, `prefers-reduced-motion` + in-app `reducedMotion` support, and non-color state indicators (geometric badges `●`, `?`, `⇄`, `✓` and distinct solid/dashed stroke patterns).

## Planned Expansion (Planned — Not Yet Implemented)

The following roadmap phases are **planned** and must not be surfaced as active or operational features until built:

- **P02 — Architecture & Performance Engineering**
- **P03 — Memory & Hardware Intelligence:** Simulated RAM and hexadecimal memory inspection, pointer visualization, allocation and deallocation, memory leak simulation, CPU cache locality, and call stacks and recursion flamegraphs.
- **P04 — Interactive Learning Intelligence:** Predict the Next Step, educational scoring and streaks, and isolated bug-hunt challenges.
- **P05 — Real-World Systems Laboratory:** Trie autocomplete, traffic and pathfinding simulation, consistent hashing, distributed load balancing, and LRU caching.
- **P06 — Algorithm Race & Stress-Test Arena:** Adversarial input generation, synchronized algorithm comparison, and execution telemetry.
- **P07 — Live Code Execution & Time Travel:** Sandboxed custom code execution, AST instrumentation, accurate source-line synchronization, and reversible state differences.
- **P08 — Comprehensive Production Audit**
- **P09 — Production Deployment**
- **P10 — Official Release**
