# AlgoLens Cross-Language Contracts & Fixtures

This directory defines the authoritative, language-neutral specification for all **59** algorithms exposed by the standalone AlgoLens native libraries (`C99`, `C++17`, `Python 3`, `Java 17`, `JavaScript ESM`).

## Files

- `algorithms.json` — Complete 59-algorithm API contract registry:
  - Authoritative algorithm ID, display name, and category (`sorting`, `searching`, `two-pointers`)
  - Language-specific public API entry points and signatures
  - Native source reuse classification for all 295 files under `implementations/`
  - Preconditions, supported input domains, mutation semantics, stability, numeric bounds, error behavior, memory ownership rules, and browser-vs-native limit distinctions
- `fixtures.json` — Structured, independently derived correctness and invalid-input test fixtures executed across all 5 language libraries.

## Browser vs. Native Limits

- **Browser Visualization Engine (`src/engine/frameValidator.js`):** Enforces visualization frame caps (`MAX_EXECUTION_FRAMES = 5000`) and interactive array caps (`<= 50` elements in Sorting, bounded presets in Searching / Two Pointers) to keep SVG/Monaco scrubbing responsive.
- **Standalone Native Libraries (`libraries/`):** Impose no visualization frame caps. Limits apply only where dictated by algorithmic safety or platform integer ranges (e.g., `MAX_COUNTING_RANGE = 10000` / `MAX_PIGEONHOLE_RANGE = 10000` in C/library guards, power-of-two length for `bitonic-sort`, non-negative integers for `radix-sort`, `{0, 1, 2}` domain for `dutch-national-flag`, and 32-bit `int` / 64-bit `long long` / 53-bit JS safe integer bounds).
