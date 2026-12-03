# AlgoLens Native Multilingual Implementations (`implementations/`)

This directory contains the **295 standalone native algorithm implementations** backing AlgoLens (`59` implemented algorithms across **C99**, **C++17**, **Python 3**, **Java 17**, and **JavaScript ESM**).

## Inventory Summary

| Language | Directory | Standard / Runtime | Algorithm Files |
|---|---|---|---:|
| C | `implementations/c/` | ISO C99 (`-std=c99 -Wall -Wextra -Werror -pedantic`) | 59 |
| C++ | `implementations/cpp/` | ISO C++17 (`-std=c++17 -Wall -Wextra -Werror -pedantic`) | 59 |
| Python | `implementations/python/` | Python 3.x (zero external dependencies) | 59 |
| Java | `implementations/java/` | Java 17 (public class name matches filename) | 59 |
| JavaScript | `implementations/javascript/` | Node.js ESM (`export function ...`) | 59 |
| **Total** | | | **295** |

### Curriculum Coverage
- **Sorting (`25` algorithms):** Bubble, Selection, Insertion, Merge, Quick (Lomuto), Quick (Hoare), Heap, Shell, Counting, Radix, Bucket, Cocktail Shaker, Comb, Gnome, Cycle, Pigeonhole, Educational TimSort, IntroSort, Three-Way Quick, Randomized Quick, Bitonic, Odd-Even, Pancake, Strand, and Tree Sort.
- **Searching (`20` algorithms):** Linear, Sentinel Linear, Iterative Binary, Recursive Binary, Jump, Interpolation, Exponential, Fibonacci, Ternary, Uniform Binary, Meta Binary, Galloping, Indexed Sequential (Block), First Occurrence, Last Occurrence, Lower Bound, Upper Bound, Rotated Sorted Array, Nearly Sorted Array, and Sorted 2D Matrix Search.
- **Two Pointers (`14` algorithms):** Pair with Target Sum, Container With Most Water, Trapping Rain Water, Reverse Array, Squares of a Sorted Array, Remove Duplicates from Sorted Array, Remove Element, Move Zeroes, Merge Two Sorted Arrays, Intersection of Sorted Arrays, Three Sum, Four Sum, Dutch National Flag, and Partition Array.

## Important Architectural Note
- The browser visualization engine remains **JavaScript-based** (`src/algorithms/*Adapter.js` + `src/engine/VisualizationEngine.js`).
- Displayed source files in the UI (`SourceCodePanel.jsx`) are loaded directly from these native files via Vite `?raw` imports and `src/algorithms/sourceRegistry.js`, **not** executed natively inside the browser (WebAssembly is planned separately in Phase 02.W).

## Cross-Language Verification
Run the automated multi-runtime verification suite from the repository root:

```bash
node scripts/verify-algorithms.mjs
```

See language-specific compilation and execution guides in:
- [C (`implementations/c/README.md`)](c/README.md)
- [C++ (`implementations/cpp/README.md`)](cpp/README.md)
- [Python (`implementations/python/README.md`)](python/README.md)
- [Java (`implementations/java/README.md`)](java/README.md)
- [JavaScript (`implementations/javascript/README.md`)](javascript/README.md)
