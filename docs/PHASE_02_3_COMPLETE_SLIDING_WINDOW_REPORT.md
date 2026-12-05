# Phase 02.3 sliding window implementation report

## A. Repository state

Development started on clean main at `13de5b3ff6afdaa6e96b44fd4dbffe42fdf39bbe`, matching origin/main. The feature branch is `feature/phase02-3-complete-sliding-window`. HEAD still points to that baseline. The application and package versions advance from 1.2.2 to 1.3.0. The working tree contains 57 modified tracked files and 122 new files, all unstaged.

## B. Algorithm and API inventory

The catalogue contains 25 sorting, 20 searching, 14 two-pointer and 15 sliding-window algorithms. Each language provides 74 educational sources and 74 public algorithm APIs, for 370 of each. The 15 rows below link all 75 additions. The [API reference](NATIVE_LIBRARY_API_REFERENCE.md#phase-023-sliding-windows) lists the five exported names and result contract for each row.

| C99 | C++17 | Python | Java 17 | JavaScript ESM |
|---|---|---|---|---|
| [count_distinct_in_window.c](../implementations/c/count_distinct_in_window.c) | [count_distinct_in_window.cpp](../implementations/cpp/count_distinct_in_window.cpp) | [count_distinct_in_window.py](../implementations/python/count_distinct_in_window.py) | [CountDistinctInWindow.java](../implementations/java/CountDistinctInWindow.java) | [count_distinct_in_window.js](../implementations/javascript/count_distinct_in_window.js) |
| [find_all_anagrams.c](../implementations/c/find_all_anagrams.c) | [find_all_anagrams.cpp](../implementations/cpp/find_all_anagrams.cpp) | [find_all_anagrams.py](../implementations/python/find_all_anagrams.py) | [FindAllAnagrams.java](../implementations/java/FindAllAnagrams.java) | [find_all_anagrams.js](../implementations/javascript/find_all_anagrams.js) |
| [first_negative_in_window.c](../implementations/c/first_negative_in_window.c) | [first_negative_in_window.cpp](../implementations/cpp/first_negative_in_window.cpp) | [first_negative_in_window.py](../implementations/python/first_negative_in_window.py) | [FirstNegativeInWindow.java](../implementations/java/FirstNegativeInWindow.java) | [first_negative_in_window.js](../implementations/javascript/first_negative_in_window.js) |
| [fruit_into_baskets.c](../implementations/c/fruit_into_baskets.c) | [fruit_into_baskets.cpp](../implementations/cpp/fruit_into_baskets.cpp) | [fruit_into_baskets.py](../implementations/python/fruit_into_baskets.py) | [FruitIntoBaskets.java](../implementations/java/FruitIntoBaskets.java) | [fruit_into_baskets.js](../implementations/javascript/fruit_into_baskets.js) |
| [longest_repeating_character_replacement.c](../implementations/c/longest_repeating_character_replacement.c) | [longest_repeating_character_replacement.cpp](../implementations/cpp/longest_repeating_character_replacement.cpp) | [longest_repeating_character_replacement.py](../implementations/python/longest_repeating_character_replacement.py) | [LongestRepeatingCharacterReplacement.java](../implementations/java/LongestRepeatingCharacterReplacement.java) | [longest_repeating_character_replacement.js](../implementations/javascript/longest_repeating_character_replacement.js) |
| [longest_substring_k_distinct.c](../implementations/c/longest_substring_k_distinct.c) | [longest_substring_k_distinct.cpp](../implementations/cpp/longest_substring_k_distinct.cpp) | [longest_substring_k_distinct.py](../implementations/python/longest_substring_k_distinct.py) | [LongestSubstringKDistinct.java](../implementations/java/LongestSubstringKDistinct.java) | [longest_substring_k_distinct.js](../implementations/javascript/longest_substring_k_distinct.js) |
| [longest_substring_without_repeating.c](../implementations/c/longest_substring_without_repeating.c) | [longest_substring_without_repeating.cpp](../implementations/cpp/longest_substring_without_repeating.cpp) | [longest_substring_without_repeating.py](../implementations/python/longest_substring_without_repeating.py) | [LongestSubstringWithoutRepeating.java](../implementations/java/LongestSubstringWithoutRepeating.java) | [longest_substring_without_repeating.js](../implementations/javascript/longest_substring_without_repeating.js) |
| [maximum_average_subarray.c](../implementations/c/maximum_average_subarray.c) | [maximum_average_subarray.cpp](../implementations/cpp/maximum_average_subarray.cpp) | [maximum_average_subarray.py](../implementations/python/maximum_average_subarray.py) | [MaximumAverageSubarray.java](../implementations/java/MaximumAverageSubarray.java) | [maximum_average_subarray.js](../implementations/javascript/maximum_average_subarray.js) |
| [maximum_consecutive_ones_iii.c](../implementations/c/maximum_consecutive_ones_iii.c) | [maximum_consecutive_ones_iii.cpp](../implementations/cpp/maximum_consecutive_ones_iii.cpp) | [maximum_consecutive_ones_iii.py](../implementations/python/maximum_consecutive_ones_iii.py) | [MaximumConsecutiveOnesIii.java](../implementations/java/MaximumConsecutiveOnesIii.java) | [maximum_consecutive_ones_iii.js](../implementations/javascript/maximum_consecutive_ones_iii.js) |
| [maximum_sum_subarray_k.c](../implementations/c/maximum_sum_subarray_k.c) | [maximum_sum_subarray_k.cpp](../implementations/cpp/maximum_sum_subarray_k.cpp) | [maximum_sum_subarray_k.py](../implementations/python/maximum_sum_subarray_k.py) | [MaximumSumSubarrayK.java](../implementations/java/MaximumSumSubarrayK.java) | [maximum_sum_subarray_k.js](../implementations/javascript/maximum_sum_subarray_k.js) |
| [minimum_size_subarray_sum.c](../implementations/c/minimum_size_subarray_sum.c) | [minimum_size_subarray_sum.cpp](../implementations/cpp/minimum_size_subarray_sum.cpp) | [minimum_size_subarray_sum.py](../implementations/python/minimum_size_subarray_sum.py) | [MinimumSizeSubarraySum.java](../implementations/java/MinimumSizeSubarraySum.java) | [minimum_size_subarray_sum.js](../implementations/javascript/minimum_size_subarray_sum.js) |
| [minimum_window_substring.c](../implementations/c/minimum_window_substring.c) | [minimum_window_substring.cpp](../implementations/cpp/minimum_window_substring.cpp) | [minimum_window_substring.py](../implementations/python/minimum_window_substring.py) | [MinimumWindowSubstring.java](../implementations/java/MinimumWindowSubstring.java) | [minimum_window_substring.js](../implementations/javascript/minimum_window_substring.js) |
| [permutation_in_string.c](../implementations/c/permutation_in_string.c) | [permutation_in_string.cpp](../implementations/cpp/permutation_in_string.cpp) | [permutation_in_string.py](../implementations/python/permutation_in_string.py) | [PermutationInString.java](../implementations/java/PermutationInString.java) | [permutation_in_string.js](../implementations/javascript/permutation_in_string.js) |
| [sliding_window_maximum.c](../implementations/c/sliding_window_maximum.c) | [sliding_window_maximum.cpp](../implementations/cpp/sliding_window_maximum.cpp) | [sliding_window_maximum.py](../implementations/python/sliding_window_maximum.py) | [SlidingWindowMaximum.java](../implementations/java/SlidingWindowMaximum.java) | [sliding_window_maximum.js](../implementations/javascript/sliding_window_maximum.js) |
| [sliding_window_minimum.c](../implementations/c/sliding_window_minimum.c) | [sliding_window_minimum.cpp](../implementations/cpp/sliding_window_minimum.cpp) | [sliding_window_minimum.py](../implementations/python/sliding_window_minimum.py) | [SlidingWindowMinimum.java](../implementations/java/SlidingWindowMinimum.java) | [sliding_window_minimum.js](../implementations/javascript/sliding_window_minimum.js) |

## C. Architecture

The lightweight catalogue feeds navigation and the explorer. Opening a workspace loads its adapter and source modules. The JavaScript implementation emits operation events to an optional observer. The adapter converts them into immutable frames for the existing playback engine and the multilingual source viewer. Laboratory participants share one timeline and retain independent result contracts. The C and C++ libraries compile educational sources through wrappers. The Python and JavaScript packages stage the educational modules, and the Java build stages implementations behind the public facade. See the [architecture and input contracts](SLIDING_WINDOW_ARCHITECTURE.md).

## D. Correctness and E. Performance

The shared corpus contains 315 valid and 27 invalid cases. Expected results are checked separately from the adapters. The Vitest oracle suite also enumerates short numeric, binary and string inputs and compares results with brute-force interval searches. Frame tests cover each default trace, replay, immutability, deque expiration and domination, overlapping matches and replacement witnesses. All 295 earlier educational files matched their baseline content. All 74 canonical C sources passed trusted LF-normalized SHA-256 verification. Each of the 15 C sources also compiled independently with strict C99 warnings and ran its opt-in demonstration (`-DALGOLENS_DEMO`).

Measured on Windows using Vite SSR and the production adapter. The sample covers maximum browser lengths, increasing, decreasing, alternating, negative and constant values, and a range of window widths, budgets, and patterns. Times are single-run maxima in milliseconds. Serialized KiB describes the largest JSON snapshot sequence in that sample; shared in-memory references make this a different measurement from heap usage. Default frames include the initialization and completion frames.

| Algorithm | Valid + invalid shared fixtures | Default frames | Default operation counts | Largest observed frames | Generation ms | Validation ms | Serialized KiB |
|---|---:|---:|---|---:|---:|---:|---:|
| Maximum Sum Subarray of Size K | 21 + 2 | 12 | initial sum 2, enter 3, sum update 3, best window 2 | 150 | 14.11 | 45.17 | 99 |
| Maximum Average Subarray | 21 + 2 | 10 | initial sum 2, enter 2, sum update 2, best window 2 | 150 | 1.60 | 1.54 | 99 |
| First Negative Integer in Every Window | 21 + 2 | 14 | enter 5, queue insertion 2, emit 4, queue expiration 1 | 199 | 3.28 | 2.89 | 166 |
| Count Distinct Elements in Every Window | 21 + 2 | 18 | enter 5, frequency increment 5, emit 3, frequency update 2, remove frequency 1 | 250 | 2.29 | 3.83 | 200 |
| Sliding Window Maximum | 21 + 2 | 23 | enter 6, queue insertion 6, dominated candidate 4, emit 4, queue expiration 1 | 201 | 3.18 | 30.50 | 168 |
| Sliding Window Minimum | 21 + 2 | 22 | enter 6, queue insertion 6, dominated candidate 3, emit 4, queue expiration 1 | 201 | 5.67 | 6.08 | 164 |
| Minimum Size Subarray Sum | 21 + 2 | 27 | enter 6, sum update 6, contract window 5, best window 3, contract 5 | 212 | 2.86 | 3.73 | 143 |
| Maximum Consecutive Ones III | 21 + 2 | 20 | enter 6, budget check 6, best window 4, contract window 2 | 153 | 7.49 | 12.41 | 101 |
| Fruit Into Baskets | 21 + 0 | 20 | enter 5, frequency increment 5, best window 3, contract window 2, frequency update 2, remove frequency 1 | 248 | 10.74 | 3.41 | 206 |
| Longest Substring Without Repeating Characters | 21 + 1 | 23 | enter 6, frequency increment 6, best window 4, contract window 2, remove frequency 1, frequency update 2 | 401 | 42.40 | 5.82 | 290 |
| Longest Substring with K Distinct Characters | 21 + 2 | 22 | enter 6, frequency increment 6, best window 3, contract window 2, frequency update 2, remove frequency 1 | 502 | 15.02 | 14.88 | 371 |
| Minimum Window Substring | 21 + 2 | 51 | enter 13, pattern entry 13, contract window 10, best window 3, pattern removal 10 | 403 | 24.31 | 14.25 | 285 |
| Longest Repeating Character Replacement | 21 + 2 | 35 | enter 7, frequency increment 7, budget check 7, best window 4, contract window 4, frequency update 4 | 600 | 8.03 | 7.33 | 476 |
| Permutation in String | 21 + 2 | 16 | enter 5, pattern entry 5, pattern removal 3, match 1 | 301 | 2.90 | 3.96 | 189 |
| Find All Anagrams in a String | 21 + 2 | 16 | enter 4, pattern entry 4, match 3, pattern removal 3 | 402 | 15.91 | 12.87 | 320 |

The production main chunk measured 540.75 kB (117.58 kB gzip). Against the reported 1.2.2 baseline of 534.72 kB (115.89 kB gzip), growth was 1.13% raw and 1.46% gzip. The largest sampled trace used 600 of 5,000 allowed frames. The specialized workspace, adapter and educational source modules appear in separate production chunks.

## F. Verification

### JavaScript application

Lint and the production build passed. The complete Vitest run passed 560 tests across 30 suites with one worker.

### Native verification and portability

Strict educational verification passed on Windows with zero failed cases. C99, C++17, JavaScript and Python each passed 647 cases. Java 17 passed 648. The independent library verifier checked exactly 74 contracts and fixture groups. CTest passed all three targets for each C and C++ configuration in Debug and Release. The original library consumers exercised 415 C, 345 C++ and 384 Java cases, and separate fixture consumers exercised the 15 new APIs. The Java consumer ran against the built JAR. Python and JavaScript package tests passed, and isolated wheel and tarball consumers verified all 74 exports and invoked representatives of all four categories. Both dependency audits returned zero reported vulnerabilities.

## G. Corrective QA

The eager bundle initially exceeded the growth budget. Deferring sliding-window modules and workspace code brought the main bundle below the ceiling. Sparse JavaScript arrays could evade element validation because array iteration skipped holes. Explicit iteration now validates each value. Browser testing found an ambiguous accessible name on the laboratory mode control. An explicit label makes the control independently addressable. Native verification now executes result-producing educational harnesses and independently linked library fixtures, including Release builds.

## H. Verification limits

The Windows toolchain used MinGW GCC 6.3, Java 17, Python 3.14 and Node 24. Local GCC lacked AddressSanitizer and UndefinedBehaviorSanitizer support. Ubuntu and hosted Node 20/22 runs require hosted CI. Performance measurements are observed samples. User visual and accessibility acceptance, including contrast and clipping across devices, remains open.

## I. Documentation

Created this report and [Sliding window architecture](SLIDING_WINDOW_ARCHITECTURE.md). Updated the root README, ROADMAP and CHANGELOG, the architecture, visualization engine, integration guide, native library architecture and API reference documents, and the C, C++, Java, Python and JavaScript library READMEs.


## J. Final refinement and verification

Following the initial implementation, Phase 02.3 underwent
additional manual refinement and regression verification.

### User interface improvements

- Redesigned Sliding Window explorer with search and filters.
- Improved sidebar navigation and version branding.
- Redesigned workspace input and playback controls.
- Specialized window, frequency, queue and result visualization.
- Improved laboratory controls and playback lifecycle.
- Added explicit window status indicators: building, ready,
  valid, invalid, matched, not-matched and completed.
- Preserved backward compatibility with Boolean validity metadata.
- Improved dark and light theme presentation.

### Final application verification

| Metric | Result |
|---|---:|
| Automated tests | 607/607 |
| Test suites | 33/33 |
| Statement coverage | 89.83% |
| Branch coverage | 80.23% |
| Function coverage | 80.51% |
| Line coverage | 90.96% |
| Sliding Window line coverage | 97.80% |
| Sliding Window function coverage | 100% |
| ESLint | PASS |
| Production build | PASS |
| Main bundle | 541.46 kB |
| Gzipped main bundle | 117.65 kB |
| Raw bundle growth from v1.2.2 | 1.26% |
| Complete dependency vulnerabilities | 0 |
| Production dependency vulnerabilities | 0 |

The refinement added 47 automated tests to the original
560-test implementation baseline.

### Strict multilingual verification

The local Windows environment successfully executed:

    node scripts/verify-algorithms.mjs --require-all

| Language | Algorithms | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| C99 | 74 | 647 | 0 | 0 |
| C++17 | 74 | 647 | 0 | 0 |
| JavaScript | 74 | 647 | 0 | 0 |
| Python | 74 | 647 | 0 | 0 |
| Java 17 | 74 | 648 | 0 | 0 |
| Total | 370 implementations | 3236 | 0 | 0 |

All 74 canonical C sources passed LF-normalized integrity
verification. Java compilation passed for all 74 classes.

### Dependency security hardening

Migrated ESLint 8 to ESLint 9.39.5 flat configuration.
Updated eslint-plugin-react-hooks to 5.2.0 and declared
configuration dependencies explicitly.

Both complete and production-only dependency audits
reported zero vulnerabilities following migration.

ESLint 10 compatibility evaluation remains a future
maintenance task because ESLint 9 is no longer supported.

### Verification limitations and publication gates

- Local GCC 6.3 does not support the required sanitizers.
- Fresh strict standalone C/C++ library verification is
  delegated to hosted CI because CMake and Ninja are
  unavailable locally.
- Python wheel and JavaScript tarball consumer checks passed.
- Historical standalone verification results above are
  retained as implementation-stage evidence.
- Hosted Ubuntu and Windows verification remains pending.
- Post-refinement browser acceptance remains pending.
- SlidingWindowPage direct automated coverage should be
  improved in a subsequent quality-hardening milestone.
- Merge requires successful hosted CI and final acceptance.
