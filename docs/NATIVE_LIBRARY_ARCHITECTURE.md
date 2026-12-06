# AlgoLens Standalone Native Library Architecture (Phase 02.4 — v1.4.0)

## 1. Overview

Phase 02.4 expands AlgoLens into a **hybrid interactive DSA learning platform and reusable multilingual algorithm library** covering all **89** implemented algorithms (**25 Sorting**, **20 Searching**, **14 Two Pointers**, **15 Sliding Windows**, **15 String Algorithms**) across **5 languages** (**C99**, **C++17**, **Python 3**, **Java 17**, **JavaScript ESM**).

Consumers can clone the repository, build or import any language library independently under `libraries/`, and execute algorithms without starting React, Vite, Monaco Editor, or the browser visualization engine—while the web application continues to run on its deterministic JavaScript visualization engine (`src/engine/` + `src/algorithms/*Adapter.js`) with zero eager dependency on `libraries/`.

---

## 2. Directory Structure

```
AlgoLens/
├── implementations/                 # Protected 445-file educational source tree (89 x 5)
│   ├── c/                           # 89 canonical C99 files (SHA-256 LF-integrity verified)
│   ├── cpp/                         # 89 standalone C++17 implementations
│   ├── python/                      # 89 standalone Python 3 implementations
│   ├── java/                        # 89 standalone Java 17 implementations
│   └── javascript/                  # 89 standalone Node.js ESM implementations
├── libraries/
│   ├── contracts/
│   │   ├── algorithms.json          # 89-algorithm API contract & 445-entry reuse audit
│   │   ├── fixtures.json            # Language-neutral correctness & invalid-input fixtures
│   │   └── README.md
│   ├── c/
│   │   ├── include/algolens/        # algolens.h, common.h, sorting.h, searching.h, two_pointers.h, sliding_window.h, strings.h
│   │   ├── src/                     # common.c + 89 isolated C99 translation units
│   │   ├── tests/test_algolens.c    # Standalone C99 test suite
│   │   ├── examples/basic_usage.c
│   │   ├── benchmarks/benchmark_c.c
│   │   ├── CMakeLists.txt
│   │   └── README.md
│   ├── cpp/
│   │   ├── include/algolens/        # algolens.hpp, common.hpp, sorting.hpp, searching.hpp, two_pointers.hpp, sliding_window.hpp, strings.hpp
│   │   ├── src/                     # 89 namespace-isolated C++17 translation units
│   │   ├── tests/test_algolens_cpp.cpp
│   │   ├── examples/basic_usage.cpp
│   │   ├── benchmarks/benchmark_cpp.cpp
│   │   ├── CMakeLists.txt
│   │   └── README.md
│   ├── python/
│   │   ├── algolens/                # __init__.py, _loader.py, contracts.py, sorting/, searching/, two_pointers/
│   │   ├── tests/test_algolens.py
│   │   ├── examples/basic_usage.py
│   │   ├── benchmarks/benchmark_py.py
│   │   ├── pyproject.toml
│   │   └── README.md
│   ├── java/
│   │   ├── src/org/algolens/        # AlgoLens, contracts/, sorting/, searching/, twopointers/
│   │   ├── tools/StageNativeImpls.java
│   │   ├── tests/AlgoLensLibraryTest.java
│   │   ├── examples/BasicUsage.java
│   │   ├── benchmarks/JavaBenchmark.java
│   │   └── README.md
│   └── javascript/
│       ├── src/                     # index.js, contracts.js, sorting.js, searching.js, twoPointers.js
│       ├── tests/algolens.test.mjs
│       ├── examples/basic_usage.mjs
│       ├── benchmarks/benchmark.mjs
│       ├── package.json
│       └── README.md
└── scripts/
    ├── canonicalIntegrity.mjs       # Cross-platform canonical C99 SHA-256 verification
    ├── verify-algorithms.mjs        # Original 370-file educational verification harness
    ├── verify-native-libraries.mjs  # Standalone 5-language library build/test orchestrator
    └── benchmark-native.mjs         # Cross-language seeded microbenchmark runner
```

---

## 3. Native Implementation Reuse Strategy (370 / 370 Audited)

Every one of the **370** files under `implementations/` is mapped in `libraries/contracts/algorithms.json` without maintaining duplicate algorithm bodies:

| Language | Strategy | Count | Mechanism |
|---|---|---:|---|
| **C99** | `build-time-adaptation` (TU macro isolation) | 55 | Each wrapper TU `#define`-isolates `main` and non-static helper symbols before `#include`ing the byte-for-byte unchanged canonical `.c` file, adding NULL/overflow/domain validation (`sentinel_linear_search` copies into a local buffer to guarantee `const int *` safety). |
| **C99** | `narrow-library-adaptation` | 4 | `merge-sort` (propagates `ALGOLENS_ERR_ALLOC` instead of `fprintf(stderr)` + `exit(EXIT_FAILURE)`), `randomized-quick-sort` (local `xorshift32` PRNG state instead of global libc `rand()`), `three-sum` & `four-sum` (dynamically grown `algolens_tuples3_t` / `algolens_tuples4_t` with `algolens_tuples*_free()` instead of fixed capacity truncation). |
| **Sliding windows** | Direct source reuse (C, C++, Python, JS) and Java package staging | 75 | See the sliding-window architecture for the fifteen algorithms and their five entry points. |
| **C++17** | `build-time-adaptation` | 59 | Pre-includes standard headers (`<vector>`, `<algorithm>`, etc.), then `#include`s `implementations/cpp/*.cpp` inside `namespace algolens_impl_<snake>` (with `main` macro-renamed where present) and exposes `algolens::{sorting,searching,two_pointers}` with `const`-correctness and domain validation. |
| **Python 3** | `thin-wrapper` | 59 | `algolens._loader.load_native_module()` loads `implementations/python/*.py` via `importlib.util.spec_from_file_location` without executing `__main__`, wrapped with type hints, docstrings, and `AlgoLensError` / `TypeError` checks. |
| **Java 17** | `build-time-adaptation` | 59 | `StageNativeImpls.java` stages `implementations/java/*.java` into a temporary build directory with `package org.algolens.internal.<family>;` injected; public facades `SortingAlgorithms`, `SearchingAlgorithms`, and `TwoPointerAlgorithms` delegate after `Validation` checks. |
| **JavaScript ESM** | `thin-wrapper` | 59 | Direct ESM imports from `implementations/javascript/*.js` wrapped with uniform signatures, `AlgoLensError` domain/type validation, and non-mutating copy protection for `sentinelLinearSearch`. |

---

## 4. Browser Engine vs. Standalone Library Contract

- **Browser Visualization Engine (`src/engine/`):** Caps sorting inputs (`n <= 50`) and execution frames (`MAX_EXECUTION_FRAMES = 5000`) to keep SVG rendering, timeline scrubbing, and Monaco line synchronization responsive.
- **Standalone Native Libraries (`libraries/`):** Impose **no visualization frame limits**. Limits exist only where required by algorithmic safety or platform integer representation (e.g., `MAX_COUNTING_RANGE = 10000`, `MAX_PIGEONHOLE_RANGE = 10000`, power-of-two length for `bitonic-sort`, non-negative values for `radix-sort`, `{0, 1, 2}` domain for `dutch-national-flag`, and 32-bit/64-bit integer limits).

---

## 5. Build, Test, Benchmark & CI Workflows

- **Verify original 370 files + canonical C99 SHA-256:** `node scripts/verify-algorithms.mjs`
- **Verify all standalone libraries:** `npm run test:libraries` (`node scripts/verify-native-libraries.mjs`, supports `--lang=...` and `--require-all`)
- **Run reproducible microbenchmarks:** `npm run benchmark:native`
- **Language-native standalone builds (without Node.js/npm):** See `libraries/<lang>/README.md` for CMake (`libraries/c`, `libraries/cpp`), Python `unittest`/`pyproject.toml`, JDK 17 `StageNativeImpls.java` + `javac`/`jar`, and Node `node --test`.
- **CI Enforcement (`.github/workflows/ci.yml`):** Preserves Node 20/22 `build-and-test` and `native-multilingual-and-java-verification` (`--require-all`), and adds `native-libraries-verification` across `ubuntu-latest` and `windows-latest` with `--require-all`.

## Phase 02.3 sliding windows

The current inventory contains 89 public algorithms per language (445 total APIs). Window and string wrappers reuse educational source files during compilation, staging or import. See [Sliding window architecture](SLIDING_WINDOW_ARCHITECTURE.md) and [String algorithms architecture](STRING_ALGORITHMS_ARCHITECTURE.md) for result ownership and domain rules.
