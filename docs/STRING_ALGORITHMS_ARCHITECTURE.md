# AlgoLens String Algorithms Architecture (Phase 02.4 — v1.4.0)

## 1. Module Architecture

All Phase 02.4 frontend string logic lives under `src/algorithms/strings/` and renders through the shared `StringVisualizer` (`src/components/visualizers/StringVisualizer.jsx`):

- `catalogue.js`: Lightweight metadata, category/technique taxonomy, complexity breakdowns, educational notes, and presets for all 15 algorithms (zero eager native source imports).
- `sourceLines.js`: Authoritative 1-based line-mapping table across C99, C++17, JavaScript ESM, Python 3, and Java 17.
- `adapter.js`: Lazy adapter loader (`import.meta.glob`) wrapping the pure JavaScript implementations under `implementations/javascript/*.js` via `observe?.(op, details)` callbacks to emit immutable, deterministic execution frames compatible with `VisualizationEngine` and `validateFrameSemantics`.
- Pages: `StringExplorerPage.jsx`, `StringWorkspacePage.jsx`, `StringLaboratoryPage.jsx`, all lazy-loaded in `src/App.jsx`.

## 2. Shared Cross-Language Contracts

- **Character Domain:** Printable ASCII (`0x20`–`0x7E`, decimal `32`–`126`). No implicit normalization or Unicode claims.
- **Indexing:** Zero-based indices; half-open `[start, end)` substring bounds (`length = end - start`).
- **Empty Pattern Semantics:** All 7 pattern-matching algorithms return `[0, 1, ..., text.length]` when `pattern` is empty.
- **Overlapping Matches:** All 7 pattern-matching algorithms return every valid occurrence in ascending order (e.g., `"aaaaa"`, `"aaa"` -> `[0, 1, 2]`).
- **Tie-Breaking:** Both Manacher's algorithm and Expand-Around-Center select the earliest starting position on equal-length palindrome ties.
- **Error Handling:** C returns `ALGOLENS_ERR_NULL`, `ALGOLENS_ERR_INVALID_DOMAIN`, `ALGOLENS_ERR_OVERFLOW`, or `ALGOLENS_ERR_ALLOC`. C++ throws `std::invalid_argument`; Python raises `ValueError`; Java throws `IllegalArgumentException`; JS throws `RangeError`.

## 3. Visualization Modes

`StringVisualizer` switches presentation by `visualMode`:
1. `pattern`: Character alignment, active comparison, matched prefix, mismatch position, shift distance/reason, discovered matches.
2. `prefix-z`: Pattern alignment plus KMP LPS table or Z-Algorithm combined sequence (`P + ⟨SEP⟩ + T`) with active Z-box `[L, R]`.
3. `rolling-hash`: Pattern hash vs window hash (`base=256, mod=101`), outgoing/incoming characters, collision rejection vs verified match.
4. `shift-table`: Boyer–Moore Bad-Character and Good-Suffix tables (with `max(BC, GS)` candidate shifts) or Horspool shift table.
5. `finite-automaton`: Current/previous/accepting states, incoming character, and compact DFA transition table restricted to the pattern alphabet.
6. `palindrome`: Center, `[left, right]` boundaries, best span, and Manacher transformed odd/even radius array with mirror center reuse.
7. `properties`: LCP candidate prefix, rotation virtual index & LPS, periodicity minimal unit/period/repetitions, unambiguous `{char, count}` RLE runs, net ASCII frequency balance, and bijective forward/reverse character maps.

## 4. Browser Input Limits & Frame Semantics

- Text / single-string / rotation / anagram / isomorphic inputs: up to `100` chars.
- Pattern-matching pattern inputs: up to `50` chars.
- `longest-common-prefix` collection: up to `10` strings, each up to `50` chars.
- Execution frame cap: `MAX_EXECUTION_FRAMES = 5000`.
- Lifecycle frames (`init`, `complete`) do not increment algorithm operation counters (`stats.comparisons`, `stats.writes`, `stats.custom`).

## 5. Laboratory Comparison Rules

- **Cohort A (Pattern Matching):** Compares 1–3 distinct pattern-matching algorithms on shared `(text, pattern)` inputs.
- **Cohort B (Palindrome Searching):** Compares `manachers-algorithm` and `longest-palindromic-substring` on shared `text`.
- **Independent Exploration:** Explores up to 3 distinct string algorithms using each algorithm's own default input without false ranking.
- Synchronized playback holds shorter traces on their final frame while longer traces continue. Trace-generation timings measure browser frame generation, not native execution benchmarks.

## 6. Standalone Native Library Integration & Verification

- Canonical C99 sources (`implementations/c/*.c`) and C++17 sources (`implementations/cpp/*.cpp`) are reused via 1-line `#include` wrappers in `libraries/{c,cpp}/src/strings/`.
- Python (`algolens.strings`), Java (`org.algolens.strings.StringAlgorithms`), and JS ESM (`@algolens/native-js/strings`) expose all 15 APIs without duplicating algorithm bodies.
- Cross-language contracts and fixtures (`libraries/contracts/algorithms.json`, `libraries/contracts/fixtures.json`) drive C99, C++17, Python 3, Java 17, and JS ESM verification via `scripts/verify-algorithms.mjs`, `scripts/verify-native-libraries.mjs`, and `scripts/package-native-libraries.mjs`.
