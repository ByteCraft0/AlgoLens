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

---

## Guidelines for Contributors
- Code must adhere strictly to standard C99/C11 conventions.
- Provide clean, readable source code with descriptive variable names and loop bounds comments.
- Do not introduce external third-party libraries; rely only on the C Standard Library (`<stdio.h>`, `<stdbool.h>`, `<stdlib.h>`).
- Explicitly document time and auxiliary space complexity in header comments.
