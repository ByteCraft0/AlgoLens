# C++17 Algorithm Implementations (`implementations/cpp/`)

Contains **59 standalone ISO C++17 implementations** (`25` sorting + `20` searching + `14` two-pointer algorithms) using standard library containers (`std::vector`, `std::pair`, `std::utility`, `std::algorithm`, `std::cmath`, `std::random`) without compiler-specific extensions.

## Guidelines
- Target standard C++17 (`-std=c++17 -Wall -Wextra -Werror -pedantic`).
- Showcase clean algorithm structure with standard containers (`std::vector`, `std::pair`) and all required standard headers.
- Include memory-safe bounds and overflow-safe arithmetic where required.

## Compilation & Verification

Compile any individual file cleanly with strict C++17 warnings:

```bash
g++ -std=c++17 -Wall -Wextra -Werror -pedantic -c implementations/cpp/bubble_sort.cpp -o /tmp/bubble_sort.o
```

Five foundational baseline files (`selection_sort.cpp`, `insertion_sort.cpp`, `merge_sort.cpp`, `quick_sort_lomuto.cpp`, `quick_sort_hoare.cpp`) include a standalone `int main()` entry point and can be linked and executed directly. All 59 C++17 files are compiled and executed against independent correctness oracles via:

```bash
node scripts/verify-algorithms.mjs
```

## Notes
- Extracted and verified in Phase 02.2.1 (`v1.2.1`) from the AlgoLens multilingual curriculum; AI-assisted/extracted implementations are documented transparently rather than misattributed to human authorship.
- Browser visualization runs via JS execution adapters (`src/algorithms/`), not by executing C++ inside the browser.
