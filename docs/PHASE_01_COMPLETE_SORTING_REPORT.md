# AlgoLens — Phase 01.COMPLETE & QA Master Sorting Report (`v1.0.0`)

**Project:** AlgoLens — *Visualize. Understand. Implement.*  
**Repository:** https://github.com/ByteCraft0/AlgoLens  
**Branch:** `feature/phase01-complete-sorting`  
**Baseline Commit:** `e1d7c6059314313f7fa324e3f2fb5798389035d1` (`v0.8.0`)  
**Milestone Version:** `v1.0.0` (Phase 01 — Complete Sorting Curriculum)

---

## A. Executive Summary

Phase 01.COMPLETE and its Phase 01.COMPLETE.QA hardening cycle complete the **25/25** sorting curriculum for AlgoLens (`0` planned sorting placeholders remaining) while leaving future curriculum topics (Phases 02–06: Strings, Searching, Linked Lists, Stacks/Queues, Trees, Graphs, Hashing, Dynamic Programming) strictly **Planned** and non-executable.

Verified engineering state at publication readiness:
- **Tests & Suites:** **313 / 313 passing tests across 21 / 21 test suites** (`0` failures, `0` skipped).
- **Coverage (`@vitest/coverage-v8`):** **89.86% Statements**, **80.51% Branches**, **75.56% Functions**, **91.12% Lines** (**96.10% line coverage** across `src/algorithms/sorting`).
- **ESLint:** **0 errors, 0 warnings** (`--max-warnings 0`).
- **Production Bundle (`vite build`):** **2275** transformed modules; main JS chunk **464.74 kB** (**101.97 kB gzip**) vs `451.98 kB` (`99.06 kB gzip`) baseline (`+12.76 kB` / `+2.91 kB gzip`), with all 18 additional adapters, `SortingExplorerPage`, and `SortingComparisonPage` code-split cleanly with **0 Vite plugin chunk warnings** (`14.37s` on this pass; `13.39s` independently measured by user on identical source).
- **Security Audits (`npm audit` & `npm audit --omit=dev`):** **0 vulnerabilities**.
- **Repository Hygiene:** `package.json` and `package-lock.json` contain strictly the `0.8.0 -> 1.0.0` version bump; `scripts/` contains only [verify-algorithms.mjs](file:///C:/Users/a2301/Desktop/AlgoLens/scripts/verify-algorithms.mjs) (zero temporary executables or scratch artifacts).
- **Explicit Pending Checks:** Automated Chromium browser QA (`browser` subagent and preview server daemon) was **canceled before completion**; JDK `javac` is **not installed** locally; MinGW GCC 6.3.0 **does not support `-fsanitize=address,undefined`**. These unrun host checks are clearly isolated in Section H and Section J.

---

## B. Corrective Engineering Changes Log (Phase 01.COMPLETE.QA)

| Issue Identified | Root Cause | Files Corrected | Verification Performed | Final Result |
|---|---|---|---|---|
| Silent sorting subroutines / low frame granularity in `TimSort`, `IntroSort`, `Strand Sort`, `Cycle Sort`, `Bitonic Sort`, `Odd-Even Sort`, `Bucket Sort`, `Pancake Sort` | Whole loops executed between single summary frames (`TIM_MIN_MERGE = 8` also skipped merges on `n < 8`; IntroSort partitions/insertion/fallback skipped per-step frames) | `implementations/c/tim_sort.c`, `timSortAdapter.js`, `introSortAdapter.js`, `strandSortAdapter.js`, `cycleSortAdapter.js`, `bitonicSortAdapter.js`, `oddEvenSortAdapter.js`, `bucketSortAdapter.js`, `pancakeSortAdapter.js` | Re-benchmarked all 25 adapters across 8 max-size distributions + 59 QA tests in `qaSortingVerification.test.js` | **FIXED** — step-by-step operations & metadata emitted cleanly (`default`: 25–60 frames across flagged algos; all max-size worst cases `<= 4218 < 5000`) |
| Abbreviated placeholder comments in `timSortAdapter` (C++/JS/Py/Java) & `introSortAdapter` (Py/Java) + STL heap shortcut in C++ | Summary comments used instead of executable code snippets; `strandSortAdapter.js` C++ also lacked `<cstddef>` & `<utility>` | `timSortAdapter.js`, `introSortAdapter.js`, `strandSortAdapter.js` | Executed `scripts/verify-algorithms.mjs` compiling & running all 18 C++17, JS, and Python snippets across 6–7 test distributions | **FIXED** — 18/18 pass `g++ -std=c++17 -Wall -Wextra -Werror`, `node`, and `python` |
| Weakened Comparison Lab test assertions & unavailable metric reporting as `0` | `sortingFramework.test.js` checked only `syncReport.results[0]`; `comparisonLab.js` defaulted N/A `shifts`/`maxRecursionDepth` to `0`; `SortingComparisonPage` read `.time` off `catalogueEntry.complexity` | `src/tests/sortingFramework.test.js`, `src/algorithms/sorting/comparisonLab.js`, `src/pages/SortingComparisonPage.jsx` | Verified in `sortingFramework.test.js` & `phase01CompleteUi.test.jsx` | **FIXED** — N/A metrics return `null` (rendered as `—`), `average`/`worst` columns render accurately, all sync/async results checked against independent oracle |
| 7 Vite dynamic/static duplicate import warnings in build log | `lazySortingLoader.js` dynamically imported the 7 foundational adapters that were already statically bundled by `App.jsx` & `registry.js` | `src/algorithms/sorting/lazySortingLoader.js` | Ran consecutive `npm run build` checks | **FIXED** — 0 chunk collision warnings; main chunk shrank to `464.74 kB` (`101.97 kB gzip`) |
| Lack of 25-algorithm parameterized test suite, stability/instability proofs, hand-derived exact stats & IntroSort fallback tests | Original Phase 01.COMPLETE tests covered smoke batches rather than exhaustive edge-cases, exact formulas, and worst-case matrices | Created `src/tests/qaSortingVerification.test.js`, updated `src/tests/sortingFramework.test.js`, added reusable `scripts/verify-algorithms.mjs` | Executed `npm run test:coverage` (`313/313` passed) and `node scripts/verify-algorithms.mjs` | **FIXED** — full parameterized matrix & independent hand-derived metric verification passing |

---

## C. Canonical C99 SHA-256 Fingerprints & Original 7 Preservation

All 25 `.c` files in `implementations/c/` were hashed and compiled with `gcc -std=c99 -Wall -Wextra -Werror -pedantic`:

| File | SHA-256 Fingerprint | Authorship / Preservation Status |
|---|---|---|
| `bubble_sort.c` | `2D1F8E2F68970A461B43BD104CFE1DF93523D556924FDE41D5BDBE6760154007` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `selection_sort.c` | `D7C001A560EFB504F146DF07498ABB3186288767AF65FBDE00D6CC968C52B3DD` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `insertion_sort.c` | `0A4C071712C7491CCC1B95F03DECABFA989553C0E7DEBB7A161E9F488088CC04` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `merge_sort.c` | `84B2D402E65A6F058E907F36E2596CC28D402B3CB6518BB6A03784CD17978A43` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `quick_sort_lomuto.c` | `9432363675B26C47C1C0B6CB2D6344791B15A9B0840BCA58A05517A328F461B0` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `quick_sort_hoare.c` | `86CF6A81F069C53D0C8A06D68601F588372086AF09B21BDF79BA5030CEA2FBF8` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `heap_sort.c` | `4072CCAC38FB845BBB9DE6B9C2469C49EE613F3A231159425FF20EEA6CCC9E8C` | Baseline Human/Milestone (**UNCHANGED byte-for-byte**) |
| `bitonic_sort.c` | `6DC5A25D53FD343EB2628A2EA39700B8D4845E270096E44FBE9087564A711C4C` | AI-authored Phase 01.COMPLETE |
| `bucket_sort.c` | `F46AD8DC062B83C5C3FE6EC1E7C69CB6E571F240B2509DF5A9945E61735CCCD7` | AI-authored Phase 01.COMPLETE |
| `cocktail_shaker_sort.c` | `4F64AF9D590DE964AF1F25E09305925DF4C68A5670D2519D373860566E8236F4` | AI-authored Phase 01.COMPLETE |
| `comb_sort.c` | `10BC01DB54D3F0434BF3A73099B0FD9823BA5983E5844319CAE8C36CDB7989DA` | AI-authored Phase 01.COMPLETE |
| `counting_sort.c` | `208E033AFDFBC4B72375B35B9479A617D9FADCC71F11417212169730DE6524EB` | AI-authored Phase 01.COMPLETE |
| `cycle_sort.c` | `574308C7E57B0113199D7384D571245AA0A2D7E4BD50170A80BA382476DF093A` | AI-authored Phase 01.COMPLETE |
| `gnome_sort.c` | `85662DE366BCCCBFE4D05D7B588A0443E45AC6AD71FFC46D7506C2FAAA19345F` | AI-authored Phase 01.COMPLETE |
| `intro_sort.c` | `7DEB0BAD69FADC3B850811BC27D41B6966294240DC69D14104EFD1BCDCF4267B` | AI-authored Phase 01.COMPLETE |
| `odd_even_sort.c` | `D23DFD8E587BB4689E68084B0AB682083DE09AC6D6D31E8AC019CA6D23526BD9` | AI-authored Phase 01.COMPLETE |
| `pancake_sort.c` | `E9283D3E890EF8DB5BEA2E0534920DCABF3F1B0BC3AA94D831E087F388DD1037` | AI-authored Phase 01.COMPLETE |
| `pigeonhole_sort.c` | `F8AFD4286A12A0BFB9BCAF3539D2A5FD970A5DCD62012F71E31FBBB3D14851D3` | AI-authored Phase 01.COMPLETE |
| `quick_sort_randomized.c` | `669966291E1AA77EEF1559E9BA114DFA1C87F7E4F68A78DF6A3009C91FEB6742` | AI-authored Phase 01.COMPLETE |
| `quick_sort_three_way.c` | `563EE592D03D8B4B4E2310050F45C405014A0E7E704544333A63009FD821F6E0` | AI-authored Phase 01.COMPLETE |
| `radix_sort.c` | `E49CAA87E13B77E3ABAC77F5F168EB3748A5FB2082C07A5DCCD1198AAAF6B44F` | AI-authored Phase 01.COMPLETE |
| `shell_sort.c` | `BDE9347B47E84F23126B6BF06A8D5C6E65E3C8F5E2EC94ED4DC7106E2EB99CFB` | AI-authored Phase 01.COMPLETE |
| `strand_sort.c` | `87DC934C65276A8DDB6DFD0BF32A630ADEE9104435D85C2A889F971812EBB618` | AI-authored Phase 01.COMPLETE |
| `tim_sort.c` | `BBEE5EA919DA31D885B495805D70A4672308BB713D219F9A21DB2A9E2608D016` | AI-authored Phase 01.COMPLETE |
| `tree_sort.c` | `541AB575F78A2ACAEFF7BECF43E3F57FBF3A1F86ED043F5D0C2423425F62C944` | AI-authored Phase 01.COMPLETE |

---

## D. Per-Algorithm Frame Bounds, Worst-Case Matrix & Per-Adapter Coverage

Benchmarked in Vitest/Node via `loadAllSortingAdapters()` across `sorted`, `reverse`, `random`, `nearlySorted`, `dups`, `allEqual`, `boundary`, and cyclic `shift1` at maximum supported size (`MAX_EXECUTION_FRAMES = 5000`), paired with exact V8 coverage from `npm run test:coverage`:

| Algorithm (`id`) | Default Frames | Max `n` | Worst-Case Dist / Frames | Gen / Val (ms) | Peak Rec Depth | Adapter Line Cov | Stmt / Branch Cov |
|---|---:|---:|---|---:|---:|---:|---:|
| `bubble-sort` | 43 | 50 | `reverse` / 2501 | 4.20 / 35.47 | — | 96.19% | 94.82% / 84.88% |
| `selection-sort` | 29 | 50 | `reverse` / 1999 | 3.19 / 23.92 | — | 94.68% | 93.06% / 87.12% |
| `insertion-sort` | 30 | 50 | `reverse` / 2599 | 9.53 / 46.20 | — | 93.89% | 93.05% / 84.92% |
| `merge-sort` | 118 | 50 | `random` / 1296 | 32.89 / 226.05 | 6 | 97.45% | 96.41% / 85.56% |
| `quick-sort-lomuto` | 69 | 50 | `sorted` / 4218 | 83.20 / 577.20 | 49 | 97.60% | 96.60% / 87.80% |
| `quick-sort-hoare` | 153 | 50 | `shift1` / 3434 | 78.29 / 473.47 | 49 | 96.07% | 94.98% / 80.50% |
| `heap-sort` | 86 | 50 | `sorted` / 1396 | 28.68 / 40.62 | 5 | 96.77% | 96.23% / 91.89% |
| `shell-sort` | 46 | 50 | `reverse` / 781 | 1.36 / 21.25 | — | 95.77% | 95.89% / 86.66% |
| `counting-sort` | 31 | 50 | `boundary` / 403 | 2.42 / 28.96 | — | 96.00% | 96.29% / 89.79% |
| `radix-sort` | 35 | 50 | `random` / 161 | 1.10 / 6.55 | — | 95.83% | 96.20% / 84.44% |
| `bucket-sort` | 22 | 50 | `reverse` / 423 | 3.50 / 11.03 | — | 96.10% | 96.47% / 85.29% |
| `cocktail-shaker-sort` | 34 | 50 | `reverse` / 2452 | 4.82 / 47.01 | — | 95.89% | 96.25% / 84.37% |
| `comb-sort` | 37 | 50 | `random` / 577 | 1.31 / 6.85 | — | 94.11% | 94.33% / 82.75% |
| `gnome-sort` | 31 | 50 | `reverse` / 2502 | 3.30 / 39.73 | — | 93.87% | 94.00% / 82.14% |
| `cycle-sort` | 60 | 50 | `shift1` / 3726 | 3.92 / 60.51 | — | 96.62% | 96.84% / 78.78% |
| `pigeonhole-sort` | 16 | 50 | `sorted` / 102 | 1.85 / 6.45 | — | 93.93% | 94.36% / 81.81% |
| `tim-sort` | 29 | 50 | `boundary` / 291 | 0.73 / 5.31 | — | 97.53% | 96.44% / 89.69% |
| `intro-sort` | 32 | 50 | `sorted` / 1448 | 16.28 / 108.33 | 10 | 98.29% | 98.47% / 91.89% |
| `three-way-quick-sort` | 38 | 50 | `reverse` / 2550 | 36.52 / 247.48 | 49 | 97.36% | 97.63% / 91.78% |
| `randomized-quick-sort` | 29 | 50 | `allEqual` / 2598 | 46.45 / 292.96 | 49 | 97.00% | 97.27% / 90.16% |
| `bitonic-sort` | 32 | 16 | `sorted` / 92 | 0.67 / 2.95 | — | 95.38% | 94.44% / 83.33% |
| `odd-even-sort` | 34 | 50 | `reverse` / 1328 | 20.57 / 138.98 | — | 95.08% | 95.23% / 81.48% |
| `pancake-sort` | 38 | 50 | `dups` / 1360 | 2.55 / 27.18 | — | 95.23% | 95.52% / 83.33% |
| `strand-sort` | 33 | 50 | `reverse` / 2602 | 14.53 / 69.19 | — | 96.84% | 97.05% / 92.75% |
| `tree-sort` | 29 | 31 | `sorted` / 529 | 1.75 / 7.78 | — | 96.66% | 95.91% / 82.35% |

Shared sorting infrastructure coverage: `lazySortingLoader.js` (**100% lines / 96.36% stmts**), `sortingCatalogue.js` (**100% lines / 92.85% stmts**), `comparisonLab.js` (**86.66% lines / 87.50% stmts**), `sortingAdapterHelpers.js` (**85.93% lines / 85.50% stmts**). All configuration variants (`Shell`: `shell`/`knuth`/`ciura`; `Radix`: `2`/`8`/`10`/`16`; `Bucket`: `2`/`5`/`10`/`16`; `Randomized Quick`: seeds `1`/`42`/`1337`/`9999`) are verified in `qaSortingVerification.test.js` at `n = 50` cleanly within `<= 5000` frames.

---

## E. Exact Operation-Count Verification & Advanced Algorithm Evidence

Hand-derived exact operation counts (independent of adapter execution, asserted in [qaSortingVerification.test.js](file:///C:/Users/a2301/Desktop/AlgoLens/src/tests/qaSortingVerification.test.js)) across all 18 new algorithms:
- `shell-sort` (`[3, 1, 2]`): `comparisons=3, swaps=0, reads=5, writes=4, shifts=2, gapPasses=1`
- `counting-sort` (`[4, 2, 4]`): `comparisons=0, swaps=0, reads=9, writes=3, frequencyUpdates=3, prefixSumUpdates=2`
- `radix-sort` (`[10, 2, 5]`, base `10`): `comparisons=0, swaps=0, reads=15, writes=6, digitPasses=2, bucketDistributions=6`
- `bucket-sort` (`[4, 1, 2]`, `bucketCount=2`): `comparisons=1, swaps=0, reads=6, writes=3, bucketDistributions=3`
- `cocktail-shaker-sort` (`[3, 1, 2]`): `comparisons=3, swaps=2, writes=4, passes=2`
- `comb-sort` (`[3, 1, 2]`): `comparisons=5, swaps=2, writes=4, gapPasses=3`
- `gnome-sort` (`[3, 1, 2]`): `comparisons=5, swaps=2, writes=4`
- `cycle-sort` (`[3, 1, 2]`): `comparisons=7, swaps=0, writes=3, cycleRotations=3`
- `pigeonhole-sort` (`[4, 2, 4]`): `comparisons=0, swaps=0, reads=6, writes=3, bucketDistributions=3`
- `tim-sort` (`[4, 2, 5, 1, 6, 3]`, `minRun=3`): `swaps=1, naturalRuns=2, mergeOperations=1`
- `intro-sort` (`[3, 1, 2]`): `comparisons=3, swaps=0, writes=4, partitionCalls=0, insertionRanges=1, fallbackActivations=0`
- `intro-sort` (`[1, 2, 3, 4, 5, 6]`, `depthBudgetOverride: 0`): `swaps=14, writes=28, partitionCalls=0, fallbackActivations=1`
- `three-way-quick-sort` (`[3, 1, 2]`): `comparisons=4, swaps=3, partitionCalls=2`
- `randomized-quick-sort` (`[3, 1, 2]`, `randomSeed=42`): `comparisons=3, partitionCalls=2`
- `bitonic-sort` (`[4, 2, 3, 1]`): `comparisons=6, swaps=3, writes=6, networkStages=3`
- `odd-even-sort` (`[3, 1, 2]`): `comparisons=6, swaps=2, writes=4, networkStages=6`
- `pancake-sort` (`[3, 1, 2]`): `comparisons=3, swaps=2, writes=4, prefixReversals=2`
- `strand-sort` (`[3, 1, 2]`): `comparisons=5, swaps=0, writes=4, mergeOperations=2`
- `tree-sort` (`[3, 1, 2]`): `comparisons=3, swaps=0, writes=3, treeInsertions=3, treeTraversals=3`

### TimSort Merge & IntroSort Fallback Evidence
- **TimSort Multi-Run Merging:** Using educational `TIM_MIN_MERGE = 6` (yielding `minRun` in `[3..5]` for `n >= 6` cleanly without misrepresenting production `MIN_MERGE = 32` / galloping mode), default input `[38, 27, 43, 3, 9, 82, 10]` computes `minRun = 4`, detects & reverses descending run `[38, 27]`, extends via Insertion shifts/inserts, pushes runs `[0..3]` and `[4..6]`, and merges them cleanly (`naturalRuns >= 2`, `mergeOperations >= 1`). Structured multi-run dataset `[10, 20, 30, 50, 40, 25, 15, 5, 12, 18, 24, 9, 7, 3]` enforces stack invariants and executes `mergeOperations >= 2`.
- **IntroSort Heap Sort Fallback:** Verified in two independent tests: (1) Natural ascending sorted `n = 16` (`[1..16]`) exhausts depth budget `2 * floor(log2 16) = 8` via skewed Lomuto partitions, triggering genuine Heap Sort fallback (`fallbackActivations >= 1`) with synchronized `treeHeap` frames; (2) Isolated `depthBudgetOverride: 0` deterministically forces `fallbackActivations = 1`, `partitionCalls = 0`, `14` swaps / `28` writes on `[1..6]` cleanly sorting the array.

---

## F. Native C & Cross-Language Verification (`scripts/verify-algorithms.mjs`)

Executed via `node scripts/verify-algorithms.mjs` on local toolchain:
- **`gcc`:** `gcc (MinGW.org GCC-6.3.0-1) 6.3.0` (`C:\MinGW\bin\gcc.exe`)
- **`g++`:** `g++ (MinGW.org GCC-6.3.0-1) 6.3.0` (`C:\MinGW\bin\g++.exe`)
- **`node`:** `v24.20.0` (`C:\Program Files\nodejs\node.exe`)
- **`python`:** `Python 3.14.7` (`C:\Users\a2301\AppData\Local\Programs\Python\Python314\python.exe`)
- **`javac`:** `NOT_FOUND`
- **Sanitizers (`-fsanitize=address,undefined`):** `NOT_SUPPORTED_BY_LOCAL_GCC` (probe compilation exited cleanly reporting unsupported runtime static libs under MinGW 6.3.0).

Results:
- **Native C99 (`25/25` PASS):** Every `.c` file compiled cleanly with `-std=c99 -Wall -Wextra -Werror -pedantic`, ran its standalone `main()`, and passed a non-intrusive temporary multi-case harness (`empty`, `singleton`, `sorted`, `reverse`, `duplicates`, `all-equal`, and negative / power-of-2 cases where applicable) without modifying any source `.c` file.
- **Cross-Language (`18/18` PASS across C++17, JS, Python):** Every new algorithm compiled cleanly via `g++ -std=c++17 -Wall -Wextra -Werror` and executed identically across 6–7 test distributions in C++17, Node.js, and Python.
- **Java (`javac` NOT_FOUND):** A reusable `JavaVerifyHarness.java` template & CLI command (`javac -d out <Class>.java JavaVerifyHarness.java && java -cp out JavaVerifyHarness`) are included in `scripts/verify-algorithms.mjs`; runtime compilation remains skipped until a JDK is available.

---

## G. Build Optimization & Bundle Size Comparison

| Metric | Baseline (`v0.8.0`) | Pre-QA Initial Build | Final Phase 01.COMPLETE.QA |
|---|---:|---:|---:|
| Build Duration (`vite build`) | 6.16s | 14.71s | **14.37s** (`13.39s` isolated warm build observed by user) |
| Transformed Modules | 2233 | 2275 | **2275** |
| Main JS Bundle (`index-*.js`) | 451.98 kB | 468.24 kB | **464.74 kB** (`+12.76 kB`) |
| Main JS Gzip | 99.06 kB | 102.98 kB | **101.97 kB** (`+2.91 kB`) |
| Vite Duplicate Dynamic Import Warnings | 0 | 7 | **0** |
| Lazy Split Chunks (18 adapters + Explorer + Comparison Lab) | — | 20 chunks (6.44–20.45 kB) | **20 chunks (6.44–23.26 kB)** |

Initial load remains lean (`+2.91 kB` gzip) because only the 7 foundational baseline adapters stay eager in `registry.js`, while `LazySortingWorkspace`, `SortingExplorerPage`, `SortingComparisonPage`, and all 18 additional adapters load dynamically on demand. Build wall time reflects Rollup splitting 21 distinct async chunks and bundling Monaco (`2,313.28 kB` / `600.71 kB` gzip) locally for offline use.

---

## H. Browser Verification Status & Pending User Acceptance Checks

- **Automated jsdom / React Testing Library Verification (PASS):** Covered cleanly inside Vitest (`phase01CompleteUi.test.jsx`, `navigation.test.jsx`, `frameworkVisualizers.test.jsx`, `playback.test.jsx`, `recursiveVisualizers.test.jsx`, `heapSort.test.js`) for Explorer filtering/search, Comparison Lab execution + incompatibility banner + sync step controls, lazy route resolution (`/workspace/sorting/tim-sort`), Three-Way Partition panel, and playback engine controls.
- **Live Browser Subagent Run (NOT COMPLETED / CANCELED):** The live Chromium verification subagent (`800a3ca9-f1b6-4f64-97db-401a57fd2bd1`) and local Vite preview daemon (`task-1237`) were explicitly canceled before returning a host-verified result. No fabricated browser claims are reported.
- **Remaining Manual Checks Before GitHub Publication:** Start `npm run preview` (`http://localhost:4173/`) and spot-check in Chromium/Edge/Firefox:
  1. Direct navigation & hard reload (`F5`) on lazy sorting slugs (e.g., `/#/workspace/sorting/tim-sort`, `/#/workspace/sorting/intro-sort`) with 0 console/network errors.
  2. Live Monaco Editor syntax rendering & language tab switching (`C`, `C++`, `JavaScript`, `Python`, `Java`).
  3. Interactive Explorer filters, Comparison Lab 3-algorithm playback, light/dark theme persistence, reduced-motion toggle, and mobile responsive layout.

---

## I. GitHub Publication Instructions (User-Managed)

No Git commit, push, merge, tag, or release was executed by automation. When ready after preview acceptance:

```bash
git status
git diff --stat
git add .
git commit -m "feat(sorting): complete all 25 sorting algorithms, explorer, and comparison lab (v1.0.0)"
git push -u origin feature/phase01-complete-sorting
```
