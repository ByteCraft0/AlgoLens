# C Algorithm Implementations

This directory houses human-led C implementations of foundational data structures and algorithms for AlgoLens. In accordance with the AlgoLens hybrid development philosophy, algorithmic logic is implemented in C by developers and instructors, and then integrated with the AI-assisted visualization engine and educational user interface.

---

## Implemented Algorithms

### 1. Bubble Sort (`bubble_sort.c`)
- **File:** `implementations/c/bubble_sort.c`
- **Standard:** ISO C99 / C11 (`#include <stdbool.h>`)
- **Key Features:**
  - In-place adjacent element comparison and swapping.
  - Decreasing inner loop bound (`n - i - 1`) as largest elements bubble to final positions.
  - Early termination optimization via boolean `swapped` flag, stopping execution when a pass produces zero swaps.
- **Reference Array:** `int arr[] = {64, 34, 25, 12, 22, 11, 90};`
- **Metrics Verified on Reference Array:**
  - Sorted output: `11 12 22 25 34 64 90`
  - Comparisons: 21
  - Swaps: 14
  - Completed passes: 6
- **Compilation & Verification:**
  ```bash
  gcc -std=c99 -Wall -Wextra -Wpedantic implementations/c/bubble_sort.c -o bubble_sort
  ./bubble_sort
  ```
  Verified with MinGW GCC 6.3.0 with zero compiler warnings and zero memory leaks.

### 2. Selection Sort (`selection_sort.c`)
- **File:** `implementations/c/selection_sort.c`
- **Standard:** ISO C99 / C11
- **Key Features:**
  - In-place selection-based sorting.
  - Systematically scans unsorted suffix `[i+1 .. n-1]` to identify the index of the minimum element (`min_idx`).
  - Self-swap avoidance optimization: conditional swap executed only when `min_idx != i`.
  - Deterministic comparison count: strictly $n(n - 1) / 2$ for all array permutations of length $n$.
  - Minimal memory writes: at most $n - 1$ swaps across execution (beneficial in EEPROM/flash memory).
  - Unstable sorting order: long-distance swaps can invert the relative order of duplicate elements.
- **Reference Array:** `int arr[] = {64, 25, 12, 22, 11};`
- **Metrics Verified on Reference Array:**
  - Sorted output: `11 12 22 25 64`
  - Comparisons: 10
  - Swaps: 3
  - Completed passes: 4
  - Candidate updates: 5
- **Compilation & Verification:**
  ```bash
  gcc -std=c99 -Wall -Wextra -Wpedantic implementations/c/selection_sort.c -o selection_sort
  ./selection_sort
  ```
  Verified with MinGW GCC 6.3.0 with zero compiler warnings and clean execution.

### 3. Insertion Sort (`insertion_sort.c`)
- **File:** `implementations/c/insertion_sort.c`
- **Standard:** ISO C99 / C11
- **Key Features:**
  - In-place, adaptive, and stable sorting building a sorted prefix from left to right.
  - Extracts `key = arr[i]` into a temporary scalar variable, shifts elements `arr[j] > key` one position rightward (`arr[j + 1] = arr[j]`), and writes `arr[j + 1] = key` on every outer-loop pass.
  - Strict greater-than comparison (`arr[j] > key`) preserves relative ordering of equal keys.
  - Zero swaps: shifts perform single-element moves rather than 3-assignment swaps.
  - Adaptive $O(n)$ best case on sorted arrays; $O(n^2)$ worst case on reverse-sorted arrays; $O(1)$ auxiliary space.
- **Reference Array:** `int arr[] = {12, 11, 13, 5, 6};`
- **Metrics Verified on Reference Array:**
  - Sorted output: `5 6 11 12 13`
  - Comparisons: 9
  - Shifts: 7
  - Array writes: 11 (7 shifts + 4 key insertions)
  - Completed passes: 4
  - Swaps: 0
- **Compilation & Verification:**
  ```bash
  gcc -std=c99 -Wall -Wextra -Wpedantic implementations/c/insertion_sort.c -o insertion_sort
  ./insertion_sort
  ```
  Verified with zero compiler warnings and clean execution (`Sorted array: 5 6 11 12 13`).

---

## Guidelines for Contributors
- Code must adhere strictly to standard C99/C11 conventions.
- Provide clean, readable source code with descriptive variable names and loop bounds comments.
- Do not introduce external third-party libraries; rely only on the C Standard Library (`<stdio.h>`, `<stdbool.h>`, `<stdlib.h>`).
- Explicitly document time and auxiliary space complexity in header comments.

---

## Phase 02.1 Searching Implementations (`v1.1.0`)

All 20 canonical searching C99 files (`linear_search.c`, `sentinel_linear_search.c`, `binary_search_iterative.c`, `binary_search_recursive.c`, `jump_search.c`, `interpolation_search.c`, `exponential_search.c`, `fibonacci_search.c`, `ternary_search.c`, `uniform_binary_search.c`, `meta_binary_search.c`, `galloping_search.c`, `block_search.c`, `first_occurrence_search.c`, `last_occurrence_search.c`, `lower_bound.c`, `upper_bound.c`, `rotated_array_search.c`, `nearly_sorted_array_search.c`, and `sorted_matrix_search.c`) were AI-authored for the Phase 02.1 Complete Searching Curriculum while preserving all 25 Phase 01 sorting `.c` files unchanged (SHA-256 verified).

---

## Phase 02.2 Two-Pointer Implementations (`v1.2.0`)

All 14 canonical Two-Pointer C99 files (`pair_with_target_sum.c`, `container_with_most_water.c`, `trapping_rain_water.c`, `reverse_array.c`, `sorted_squares.c`, `remove_duplicates_sorted_array.c`, `remove_element.c`, `move_zeroes.c`, `merge_two_sorted_arrays.c`, `intersection_sorted_arrays.c`, `three_sum.c`, `four_sum.c`, `dutch_national_flag.c`, and `partition_array.c`) were AI-authored for the Phase 02.2 Complete Two-Pointer Curriculum while preserving all 45 pre-existing sorting and searching `.c` files unchanged (SHA-256 verified). All 59 C99 files compile cleanly under `gcc -std=c99 -Wall -Wextra -Werror -pedantic` (`-lm` for math-dependent searches) and are verified by `node scripts/verify-algorithms.mjs`.

---

## Phase 02.2.1 Native Multilingual Architecture (`v1.2.1`)

All 59 canonical C99 files in `implementations/c/` remain **byte-for-byte unchanged** (verified via SHA-256 checksums in `scripts/verify-algorithms.mjs`). Standalone native sibling implementations now live alongside `implementations/c/` under `implementations/cpp/`, `implementations/python/`, `implementations/java/`, and `implementations/javascript/` (see [implementations/README.md](../README.md)).
