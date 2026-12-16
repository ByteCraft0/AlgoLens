# Changelog

## [5.0.1] - Proposed Maintenance Update (Public Registration, Auth Security & Turnstile Integration)

### Added
- **Cloudflare Turnstile Integration (`src/auth/captchaConfig.js`, `src/auth/turnstileLoader.js`, `src/components/auth/TurnstileWidget.jsx`):**
  - Zero-dependency lazy explicit-rendering integration (`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`) supporting Developer Dark and Clean Light themes, responsive sizing with reserved container height (zero CLS), accessible status/alert announcements, expiration/error retry handling, and clean widget teardown on unmount or route transitions.
  - Public configuration via `VITE_TURNSTILE_SITE_KEY` and controlled rollout flag `VITE_AUTH_CAPTCHA_ENABLED` (default `false`), validated in `scripts/public-build-config.mjs` to block secrets or malformed keys at build time and fail closed at runtime.
- **Documentation & Operational Runbooks (`docs/V5_0_1_*.md`):**
  - Public registration & Turnstile implementation report, privacy/eligibility gap analysis, controlled email acceptance checklist, and 10-gate production rollout & immediate rollback runbook.
- **Automated Tests (`src/tests/v501TurnstileServiceAndCsp.test.js`, `src/tests/v501RegistrationAndTurnstileUi.test.jsx`):**
  - Deterministic coverage for Turnstile configuration, script loader recovery, widget lifecycle, SDK `captchaToken` parameters, fail-closed missing/invalid config, duplicate-submit prevention, 60s resend cooldown, OTP anti-enumeration, CSP headers, and route/redirect safety.

### Changed & Hardened
- **Authentication Service & Forms (`src/auth/authService.js`, `LoginPage`, `SignupPage`, `ForgotPasswordPage`, `VerifyPage`, `OTPInput`, `AccountSecurityPage`):**
  - Enforced fresh single-use `captchaToken` verification across all supported Supabase Auth SDK operations (`signUp`, `signInWithPassword`, `signInWithOtp`, `resend`, `resetPasswordForEmail`, and session re-authentication) when CAPTCHA is enabled, with automatic token reset after each attempt and synchronous duplicate-submission guards.
  - Aligned `OTPInput` resend cooldown from `30s` to `60s` (matching Supabase's 60-second resend interval) with 10-minute code expiration guidance and Turnstile-gated resend after cooldown.
  - Prevented OTP login account enumeration when Supabase rejects unregistered `shouldCreateUser: false` sign-in attempts and added safe CAPTCHA error normalization without exposing backend diagnostics.
  - Added baseline password requirement hints, explicit `/privacy` notice link on registration, and removed stale SMS recovery copy in `ResetPasswordPage` and placeholder wording in `AccountSettingsPage`.
- **Content Security Policy (`public/_headers`) & Service Worker (`public/sw.js`, `src/offline/swPolicy.js`, `ConnectivityStatusBar`, `AuthLayout`):**
  - Narrowly permitted `https://challenges.cloudflare.com` strictly in root `script-src` and `frame-src` while keeping Python/Java sandbox CSPs (`default-src 'none'`, `connect-src 'none'`) and all existing security headers intact.
  - Updated service worker shell cache identifier to `algolens-shell-v5.0.1`, switched HTML shell navigations to network-first (with offline cache fallback), added `controllerchange`-synchronized reload (`activateServiceWorkerUpdateAndReload`), and surfaced update-ready reload prompts on `AuthLayout` as well as `ConnectivityStatusBar`.
- **Application Maintenance Versioning (`package.json`, `package-lock.json`, `AboutPage.jsx`, `experimentExport.js`):**
  - Aligned application version metadata to `5.0.1` while preserving all 5 standalone libraries at `5.0.0`.
- **Privacy Disclosures (`src/pages/PrivacyPage.jsx`):**
  - Documented Cloudflare Turnstile bot protection, Gmail SMTP email delivery, Cloudflare Pages hosting, Supabase Auth/DB/Storage, local browser storage, deletion limits, and pending owner eligibility/terms review.

### Pending Owner Gates
- Public registration (`VITE_AUTH_SIGNUP_ENABLED=false`) and CAPTCHA enforcement (`VITE_AUTH_CAPTCHA_ENABLED=false`) remain closed by default pending owner privacy/eligibility review, Gmail SMTP acceptance verification, and staged Cloudflare/Supabase configuration.

---

## [Unreleased] — v5.0.0 candidate

### Added
- 184 algorithms, 185 workspaces, 920 sources/APIs, five libraries, 10 WASM pilots, 18 labs and 1,004 unique challenges.
- Memory simulation, practice/revision, systems labs, race/stress testing and local multi-language Developer Studio.
- Local analytics, offline shell, code intelligence and benchmark lab.

### Changed / Security
- Email-only protected experience; public registration closed.
- Local runtimes replace required remote compilation; Java execution restricted to local development.
- Isolated hosted backend verification, production least-privilege migration and deletion function deployment completed.
- Initial Cloudflare Pages deployment completed on December 15, 2026 from main 09d070e. Legacy GitHub Pages deployment remains disabled.

### Verification
- See [release candidate evidence](docs/FINAL_RELEASE_CANDIDATE_EVIDENCE.md) for the 4,089-test local candidate and accepted limitations.

### Pending
- Official release publication, final Site URL confirmation and remaining privacy, registration and licensing requirements.

See [release candidate notes](docs/releases/v5.0.0.md). Earlier entries below are historical.

## [1.5.0] - Phase 02.5 WebAssembly Execution Architecture & Phase 02.QA - 2026-12-07

### Added
- **WebAssembly Pilot Backend (`libraries/wasm/`, `src/algorithms/wasm/`):** Compiled C99 ABI adapter layer (`algolens_wasm.h` / `algolens_wasm.c`), Emscripten build pipeline (`scripts/build-wasm.mjs`), and reproducible benchmark (`scripts/benchmark-wasm.mjs`) for 10 pilot algorithms (`bubble-sort`, `merge-sort`, `linear-search`, `binary-search-iterative`, `move-zeroes`, `pair-with-target-sum`, `maximum-sum-subarray-k`, `sliding-window-maximum`, `knuth-morris-pratt`, `manachers-algorithm`).
- **Browser Execution Bridge & Controls:** Lazy-loaded WASM runtime, `Auto` / `JavaScript` / `WebAssembly` backend selector (`ExecutionBackendControl`), observable JavaScript fallback, parity mismatch detection, and educational WASM documentation (`docs/WASM_EXECUTION_ARCHITECTURE.md`, `AboutPage`).
- **CI WASM Pipeline:** Added pinned Emscripten `wasm-verification` job to `.github/workflows/ci.yml`.

### Fixed & Synchronized
- **Coverage Stability (`Phase 02.QA`):** Configured `test:coverage` with `--maxWorkers=1` to eliminate parallel V8 transform contention timeouts in `twoPointerUiAndComparison.test.jsx`.
- **Version Synchronization:** Synchronized application, lockfile, native contracts, and all 5 standalone library packages to `1.5.0`.

---

## [1.4.0] - Phase 02.4 Complete String Algorithms Curriculum - 2026-12-07

### Added
- **15 Complete String Algorithms:** Naive Pattern Matching, Knuthâ€“Morrisâ€“Pratt, Rabinâ€“Karp, Z Algorithm, Boyerâ€“Moore (bad-character + good-suffix), Horspool, Finite Automaton Pattern Matching, Manacher's Algorithm, Longest Common Prefix, Longest Palindromic Substring (Expand Around Center), String Rotation, String Periodicity, Run-Length Encoding, String Anagram Checking, and Isomorphic Strings.
- **75 Native Educational Sources & 75 Public Library APIs:** Extended C99 (`algolens/strings.h`), C++17 (`algolens::strings`), Python 3 (`algolens.strings`), Java 17 (`org.algolens.strings.StringAlgorithms`), and JavaScript ESM (`@algolens/native-js/strings`) to 89 algorithms and 445 source files.
- **Specialized String Visualizer, Explorer & Laboratory:** Added `src/algorithms/strings/`, `StringVisualizer`, `StringExplorerPage`, `StringWorkspacePage`, `StringLaboratoryPage`, and `docs/STRING_ALGORITHMS_ARCHITECTURE.md`.

---

## [1.2.2] - Phase 02.2.2 Standalone Native Algorithm Libraries - 2026-12-04

### Added
- **Standalone Native Algorithm Libraries (`libraries/`):** Reusable, independently buildable/importable APIs covering all **59** implemented algorithms (**25 Sorting**, **20 Searching**, **14 Two Pointers**) across **C99** (`libalgolens.a` + CMake), **C++17** (`algolens::{sorting,searching,two_pointers}` + CMake), **Python 3** (`algolens` + `pyproject.toml`), **Java 17** (`org.algolens` + JDK 17 `StageNativeImpls.java` JAR build), and **JavaScript ESM** (`@algolens/native-js`), without requiring React, Vite, Monaco, or the browser visualization engine.
- **Cross-Language Contracts & Fixtures (`libraries/contracts/`):** `algorithms.json` (59 public API contracts and 295-file reuse audit) and `fixtures.json` (language-neutral correctness and invalid-domain fixtures).
- **Standalone Tests, Examples & Benchmarks:** Independent native test suites, runnable examples, and reproducible seeded microbenchmarks (`npm run test:libraries`, `npm run verify:native`, `npm run benchmark:native`).
- **Documentation & Regression Tests:** Added `docs/NATIVE_LIBRARY_ARCHITECTURE.md`, `docs/NATIVE_LIBRARY_API_REFERENCE.md`, `docs/PHASE_02_2_2_NATIVE_LIBRARIES_REPORT.md`, per-library READMEs, `src/tests/nativeLibraries.test.js`, and Linux/Windows `native-libraries-verification` CI matrix.

### Preserved
- All 59 canonical C99 implementations (`implementations/c/`) preserved byte-for-byte (LF-normalized SHA-256 verified), full 295-file native inventory, all 519 baseline Vitest tests, browser bundle separation, and existing visualization/playback/theme behavior.

---

## [0.4.0] - Phase 01.3 Insertion Sort Implementation & Visualization - 2026-12-01

### Added
- **Human-Led C Reference Integration:**
  - Preserved `implementations/c/insertion_sort.c` verbatim matching ISO C99 conventions (`insertionSort(int arr[], int n)`, variables `i`, `key`, `j`).
  - Compiled with `gcc -std=c99 -Wall -Wextra -Wpedantic` with zero compiler warnings and verified execution (`Sorted array: 5 6 11 12 13`).
  - Documented C reference and verified metrics in `implementations/c/README.md`.
- **Insertion Sort Visualization Adapter (`src/algorithms/sorting/insertionSortAdapter.js`):**
  - Full adherence to `AlgorithmAdapter` and `ExecutionFrame` contracts (`INIT`, `READ` key extraction, `COMPARE`, `SHIFT`, `INSERT`, `FINALIZE`, `COMPLETE`).
  - Added `OperationType.SHIFT` (`'shift'`) to `src/engine/types.js` so rightward shifts are never modeled as swaps (`swaps = 0` invariant).
  - Exact metrics for `[12, 11, 13, 5, 6]`: 9 comparisons, 7 shifts, 11 array writes, 4 passes, 4 key insertions, 0 swaps.
  - Explicit visual state tracking (`keyValue`, `keyOriginIndex`, `compareIndex`, `insertionIndex`, `holeIndex`, `sortedPrefixEnd`) in every frame for exact backward stepping and timeline scrubbing.
  - Identity-aware stability tracking (`originIndices`, `elementTags`, and `sortWithIdentityTags` helper) verifying `[4A, 2A, 4B, 1, 2B] -> [1, 2A, 2B, 4A, 4B]`.
  - Support for ascending and descending order, empty arrays, single-element arrays, duplicates, negative values, and custom inputs up to 50 elements (`[-999, 999]`).
- **Visualization & Workspace Enhancements:**
  - Updated `ArrayVisualizer.jsx` with a compact Temporary Storage (`key`) indicator bar, dashed Logical Hole (`â—Œ HOLE`) slot rendering (avoiding duplicate bars during shifting), sorted-prefix boundary line, smooth rightward shift / key insertion animations (respecting `reducedMotion`), and duplicate identity tags.
  - Updated `ExecutionStatsPanel.jsx` to render Element Shifts and Key Insertions counters.
  - Added Insertion Sort tab and `/workspace/sorting/insertion-sort` route in `App.jsx`, `AlgorithmWorkspace.jsx`, `registry.js`, `OverviewPage.jsx`, `RoadmapPage.jsx`, `AboutPage.jsx`, `ComplexityPage.jsx`, `Header.jsx`, and `Sidebar.jsx`.
  - Enhanced `SourceCodePanel.jsx` with guarded Monaco Editor active-line decoration highlighting.
- **Testing & Quality Assurance:**
  - Added `src/tests/insertionSort.test.js` (24 unit & invariant tests) and expanded `navigation.test.jsx`, `visualizer.test.jsx`, and `playback.test.jsx`.
  - Total automated test suite expanded from 121 to 149 passing tests across 9 test files.
  - Maintained 0 ESLint warnings/errors, 0 `npm audit` vulnerabilities, and clean production Vite build.

---

## [0.3.0] - Phase 01.2 Selection Sort Implementation & Visualization - 2026-12-01

### Added
- **Human-Led C Reference Integration:**
  - Preserved `implementations/c/selection_sort.c` verbatim matching standard C99 conventions (`selectionSort(int arr[], int n)`, variables `i`, `j`, `min_idx`, `temp`).
  - Verified compilation with MinGW GCC 6.3.0 (`-std=c99 -Wall -Wextra -Wpedantic`) with zero warnings and verified execution on standard reference array `{64, 25, 12, 22, 11}`.
  - Documented C implementation, step-by-step dry run, self-swap optimization, and compiler instructions in `implementations/c/README.md`.
- **Selection Sort Visualization Adapter (`src/algorithms/sorting/selectionSortAdapter.js`):**
  - Full adherence to the AlgoLens `AlgorithmAdapter` and `ExecutionFrame` contracts.
  - Deterministic step-by-step frame generation (`INIT`, `COMPARE`, `HIGHLIGHT` candidate updates, `SWAP`, `FINALIZE`, `COMPLETE`).
  - Real-time candidate minimum/maximum tracking (`candidateIds`) with distinct cyan bar styling (`#22D3EE`) and star badge (`â˜…`).
  - Self-swap avoidance: no memory write or swap increment when `min_idx == i`.
  - Strict input immutability: original input arrays remain untouched.
  - Input validation supporting array of numbers, comma-separated numeric strings, or configuration objects up to 50 elements with values in range `[-999, 999]`.
  - Safe handling of edge cases: empty arrays (`[]`), single elements (`[x]`), duplicates, negative values, and zero.
  - Additional descending sort visualizer toggle (`asc` vs. `desc`).
- **Multi-Algorithm Workspace Navigation:**
  - Added module switching tabs in `AlgorithmWorkspace.jsx` allowing seamless switching between Bubble Sort and Selection Sort without route disruption.
  - Added direct sub-routes `/workspace/sorting/bubble-sort` and `/workspace/sorting/selection-sort`.
  - Updated `OverviewPage.jsx` featuring both available sorting algorithms.
  - Updated `Sidebar.jsx` with active "Available" badges for sorting modules.
- **Rich Educational Analysis:**
  - Added `EducationalDetailsPanel.jsx` deep dive with invariant definition, pseudocode, dry run walkthrough table, advantages, limitations, and use cases.
  - Documented stability analysis with counterexample demonstration ($[2_A, 2_B, 1] \rightarrow [1, 2_B, 2_A]$).
- **Testing & Quality Assurance:**
  - Added dedicated test suite `src/tests/selectionSort.test.js` (29 comprehensive tests).
  - Total automated test count expanded to 121 tests across 8 test suites, all passing.
  - Maintained 0 ESLint warnings, 0 `npm audit` vulnerabilities, and clean production build.

### Fixed & Hardened
- **Monaco Editor Sourcemap Warning:** Added Vite pre-transform loader plugin stripping dangling `marked.umd.js.map` sourcemap comment.
- **JSDOM Test Mocks:** Polyfilled `<canvas>` 2d context and `ResizeObserver` in `src/tests/setup.js`, eliminating JSDOM Monaco rendering warnings during test execution.
- **Destroyed Engine Playback Guard:** Hardened `play()` in `VisualizationEngine.js` to prevent stale destroyed engine references from resuming playback.
- **Bubble Sort Duplicate Metric Verification:** Confirmed 21 comparisons, 13 swaps, and 6 passes matching original C reference and array inversion count.

---

## [0.2.0] - Phase 01.1 Bubble Sort Implementation & Visualization - 2026-11-30

### Added
- **Human-Led C Reference Integration:**
  - Preserved `implementations/c/bubble_sort.c` verbatim matching standard C99/C11 conventions.
  - Verified compilation with MinGW GCC 6.3.0 (`-std=c99 -Wall -Wextra -Wpedantic`) with zero warnings and verified execution on standard reference array `{64, 34, 25, 12, 22, 11, 90}`.
  - Documented C implementation, bounds safety, and compiler invocation in `implementations/c/README.md`.
- **Bubble Sort Visualization Adapter (`src/algorithms/sorting/bubbleSortAdapter.js`):**
  - Full adherence to the AlgoLens `AlgorithmAdapter` and `ExecutionFrame` contracts.
  - Deterministic step-by-step frame generation (`INIT`, `COMPARE`, `SWAP`, `FINALIZE`, `COMPLETE`).
  - Strict input immutability: original input arrays remain untouched.
  - Input validation supporting array of numbers, comma-separated numeric strings, or configuration objects up to 50 elements with values in range `[-999, 999]`.
  - Safe handling of edge cases: empty arrays (`[]`), single elements (`[x]`), duplicates, negative values, and zero.
  - Early termination optimization via boolean `swapped` flag, achieving $O(n)$ best-case execution on pre-sorted arrays.
  - Additional descending sort visualizer toggle (`asc` vs. `desc`).
- **Interactive Workspace & Educational Features:**
  - Registered `bubbleSortAdapter` in central `ADAPTER_REGISTRY` and activated `/workspace/sorting` workspace route.
  - Added interactive input presets: `C Reference (Default)`, `Already Sorted (Best Case)`, `Reverse Sorted (Worst Case)`, `With Duplicates`, `With Negatives`, and `Random (8)`.
  - Added `EducationalDetailsPanel.jsx` rendering comprehensive conceptual breakdown: algorithm definition, step-by-step execution mechanics, stability, in-place $O(1)$ memory analysis, and comparative trade-offs with future algorithms (Merge Sort, Quick Sort).
  - Enhanced `ExecutionStatsPanel.jsx` with real-time pass count tracking and finalized elements counter.
  - Enhanced `SourceCodePanel.jsx` with language-specific line mapping for C, JavaScript, Python, C++, and Java.
- **Testing & Quality Assurance:**
  - Added comprehensive test suite `src/tests/bubbleSort.test.js` (24 new unit and integration tests).
  - Updated `src/tests/navigation.test.jsx` to verify sorting workspace routing.
  - Total automated test count expanded from 43 to 68 tests across 6 test files, all passing.
  - Maintained 0 ESLint warnings, 0 `npm audit` vulnerabilities, and clean production build.

---

## [0.1.1] - Phase 00.1 Security, Dependency Hardening & Baseline Stabilization - 2026-11-30

### Security
- **Zero Vulnerabilities Achieved:** Resolved all 8 security advisories reported by `npm audit` (2 critical, 1 high, 5 moderate):
  - **Tinypool Prototype Pollution RCE (GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr - Critical):** Resolved by upgrading test framework to `vitest@4.1.12`, which removed vulnerable `tinypool` dependencies.
  - **Vitest Mocker Path Traversal / Code Injection (GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8 - Moderate):** Resolved by upgrading `@vitest/mocker` to `4.1.12`.
  - **Vite Path Traversal / Command Injection & esbuild (GHSA-587h-7wmj-h5pm, GHSA-67mh-4wv8-2f99 - High/Moderate):** Resolved by eliminating transitive `vite@5` sub-trees and aligning with root `vite@6.4.6` and `esbuild@0.25.12`.
  - **React Router Open Redirect & Constructor Injection (GHSA-wrjc-x8rr-h8h6, GHSA-337j-9hxr-rhxg - Moderate):** Upgraded `react-router-dom` to `7.18.7`.

### Changed & Hardened
- **Monaco Editor Offline Bundling:** Installed `monaco-editor@0.52.2` and configured `@monaco-editor/react` via `loader.config({ monaco })` in `SourceCodePanel.jsx`. The application now loads all Monaco syntax, tokens, and codicon fonts locally from bundled chunks without external CDN requests.
- **Test Coverage Infrastructure:** Added `@vitest/coverage-v8@4.1.12` and configured `v8` provider in `vite.config.js`. Full coverage reports text, JSON, and HTML.
- **Test Output Cleanup:** Captured intentional `console.warn` occurrences in `src/tests/storage.test.js` during corrupt storage recovery tests, preventing misleading error traces in terminal output while preserving visibility for actual application failures.
- **Server Hardening:** Configured `vite.config.js` with secure localhost-only defaults (`host: 'localhost'`, `cors: false`) for both development and preview servers.
- **CI Workflow Hardening:** Integrated automated security verification (`npm audit --omit=dev`) and code coverage checks (`npm run test:coverage`) into `.github/workflows/ci.yml`.

---

## [0.1.0] - Phase 00 Foundation - 2026-11-30

### Added
- **Core Architecture:**
  - Standalone React 18 + Vite 6 + Tailwind CSS application structure.
  - Framework-independent deterministic visualization engine (`src/engine/VisualizationEngine.js`).
  - Immutable execution frame contract and validator (`src/engine/frameValidator.js`).
  - Custom React lifecycle hook (`useVisualizationEngine`) with keyboard shortcuts (Space, ArrowLeft, ArrowRight, R).
  - Versioned local storage management (`src/services/storageService.js`) with automated JSON corruption recovery.

- **Design System â€” Developer Dark:**
  - Developer Dark theme tokens and Clean Light alternative mode.
  - Interface typography (Inter) and code typography (JetBrains Mono) with local fallbacks.
  - Accessible non-color state differentiation (geometric indicator glyphs: â—, ?, â‡„, âœ“).
  - Reduced-motion support responding to OS preference and user setting.

- **Visualization Engine & Canvas:**
  - Responsive SVG array visualizer supporting positive, zero, and negative values.
  - Interactive playback controller supporting Play, Pause, Restart, Previous Step, Next Step, Timeline Scrubbing, and dynamic speed adjustments (0.25x, 0.5x, 1x, 1.5x, 2x, 4x).
  - Array Operations Engine Demonstration adapter verifying engine mechanics without prematurely implementing full production algorithms.

- **UI & Workspace Architecture:**
  - Application shell with sticky header, brand logo, theme toggle, settings dialog, and GitHub link.
  - Collapsible sidebar organizing 14 curriculum topics across 5 categories.
  - Global Search Modal (Command Palette) triggered by Ctrl+K / Cmd+K.
  - Multi-language read-only Source Code Panel with lazy-loaded Monaco Editor and fallback `<pre><code>`.
  - Execution Statistics Panel distinguishing measured machine operations from theoretical Big O/Omega/Theta bounds.
  - Overview Dashboard, Learning Roadmap with genuine progress tracking, Complexity Reference with SVG curve charts, Learning Progress page, and About page.
  - Standardized Coming-Soon pages for planned modules to ensure zero dead links.

- **Testing & Continuous Integration:**
  - Automated test suite with 43 tests in Vitest and React Testing Library covering engine, playback, storage corruption recovery, visualizer canvas, and routing.
  - GitHub Actions CI workflow (`.github/workflows/ci.yml`) testing across Node 20.x and 22.x.
  - Comprehensive documentation: `ARCHITECTURE.md`, `VISUALIZATION_ENGINE.md`, `ALGORITHM_INTEGRATION_GUIDE.md`, `DESIGN_SYSTEM.md`, and `PHASE_00_REPORT.md`.

## Phase 02.3 sliding windows

Version 1.3.0 adds 15 sliding-window workspaces and 75 educational sources and public library entry points. The new fixtures exercise both native build configurations.
