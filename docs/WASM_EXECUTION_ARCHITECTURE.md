# AlgoLens WebAssembly Execution Architecture (Phase 02.5 — v1.5.0)

## 1. Architectural Separation
AlgoLens separates five distinct concerns so WebAssembly adds genuine compiled C99 execution without rewriting or duplicating the educational curriculum:
1. **Educational source implementations** (`implementations/{c,cpp,python,java,javascript}/`): 445 source files (89 algorithms × 5 languages), unchanged.
2. **Standalone native libraries** (`libraries/{c,cpp,python,java,javascript}/`): 445 public APIs across 5 libraries.
3. **Native result computation** (`libraries/wasm/`): Thin C99 ABI layer compiling 10 pilot algorithms directly from `libraries/c` via Emscripten (`emcc`).
4. **Visualization frame generation** (`src/algorithms/`): Deterministic JavaScript adapters continue generating step-by-step historical frames.
5. **Browser execution orchestration** (`src/algorithms/wasm/`): Lazy-loaded runtime, execution bridge, result normalization, parity verification, and transparent JavaScript fallback.

---

## 2. Supported Pilot Algorithms (10)

| Registry ID | Category | C ABI Export |
|---|---|---|
| `bubble-sort` | Sorting | `_algolens_wasm_bubble_sort` |
| `merge-sort` | Sorting | `_algolens_wasm_merge_sort` |
| `linear-search` | Searching | `_algolens_wasm_linear_search` |
| `binary-search-iterative` | Searching | `_algolens_wasm_binary_search_iterative` |
| `move-zeroes` | Two Pointers | `_algolens_wasm_move_zeroes` |
| `pair-with-target-sum` | Two Pointers | `_algolens_wasm_pair_with_target_sum` |
| `maximum-sum-subarray-k` | Sliding Window | `_algolens_wasm_maximum_sum_subarray_k` |
| `sliding-window-maximum` | Sliding Window | `_algolens_wasm_sliding_window_maximum` |
| `knuth-morris-pratt` | Strings | `_algolens_wasm_knuth_morris_pratt` |
| `manachers-algorithm` | Strings | `_algolens_wasm_manachers_algorithm` |

The remaining 79 algorithms continue executing via the established JavaScript architecture.

---

## 3. C ABI & Memory Ownership
Defined in [algolens_wasm.h](file:///libraries/wasm/include/algolens_wasm.h) and [algolens_wasm.c](file:///libraries/wasm/src/algolens_wasm.c):
- **Types:** Explicit fixed-width `int32_t` / `uint8_t` buffers and scalar out-pointers; 64-bit signed values (`target`, `sum`) cross the boundary as explicit `(lo, hi)` `int32_t` halves (`packInt64` / `unpackInt64`) so precision is preserved without requiring `WASM_BIGINT`.
- **String contract:** Printable ASCII `[32, 126]` encoded as `uint8_t` byte arrays with explicit lengths (no null-termination assumptions).
- **Ownership:** JS allocates input and out-param buffers with `_algolens_wasm_alloc`, copies validated inputs into linear memory, reads results into JS-owned arrays/values, and frees every allocated pointer (including heap-returned arrays from `sliding_window_maximum` and `knuth_morris_pratt`) inside `try/finally` via `_algolens_wasm_free`.

---

## 4. Runtime Initialization, Bridge & Fallback
- **Runtime (`src/algorithms/wasm/runtime.js`):** Lazy singleton initialized on demand; deduplicates concurrent `init()` calls; probes `${import.meta.env.BASE_URL}wasm/manifest.json` before importing `algolens_wasm.js` so Vite dev, preview, production, browser refresh, and GitHub Pages subpath hosting work without hardcoded URLs.
- **Execution Bridge (`src/algorithms/wasm/executionBridge.js`):** Supports `auto`, `javascript`, and `wasm` modes:
  - `javascript`: Skips WASM initialization and executes JS directly (`Executed using JavaScript`).
  - `auto`: Uses WASM if the algorithm is one of the 10 pilots and the runtime initializes cleanly; otherwise executes JS fallback (`JavaScript fallback`).
  - `wasm`: Requests WASM explicitly; if artifacts are unavailable or initialization fails, falls back visibly (`WebAssembly unavailable — JavaScript fallback`) without claiming WASM execution.
  - **Parity Guardrail:** When a JS reference oracle is supplied, `compareNativeAndJsResult` verifies exact equality and surfaces any mismatch explicitly as `WebAssembly parity mismatch`.

---

## 5. Build, Testing, Artifacts & Performance Limitations
- **Optional Local Build (`npm run build:wasm` / `npm run test:wasm`):** Gracefully skips native `.wasm` compilation and compiled-binary parity if `emcc` / `public/wasm/algolens_wasm.js` is absent, preserving JavaScript-only local development.
- **Strict CI Verification (`npm run build:wasm:strict` / `npm run test:wasm:strict`):** Requires `emcc` (`--require-emcc`), emits `algolens_wasm.wasm`, `algolens_wasm.js`, `manifest.json`, and `checksums.sha256` into `public/wasm/`, sets `ALGOLENS_REQUIRE_WASM=1` (disabling `it.skip`), verifies SHA-256 checksums, runs all 10 compiled parity tests, verifies `dist/wasm/` production assets, and uploads `algolens-wasm-artifacts` via `actions/upload-artifact@v4`.
- **Downloading Verified CI Artifacts for Local Production Preview:**
  1. Open the GitHub Actions workflow run for the `wasm-verification` job and download the `algolens-wasm-artifacts` zip archive (no GitHub Release is created).
  2. Extract its contents (`algolens_wasm.wasm`, `algolens_wasm.js`, `manifest.json`, `checksums.sha256`, `BUILD_SUMMARY.md`, `benchmark_summary.json`) into `public/wasm/`.
  3. Verify checksums (`Get-FileHash public/wasm/algolens_wasm.* -Algorithm SHA256` on Windows or `sha256sum -c checksums.sha256` inside `public/wasm/` on Linux/macOS).
  4. Run `npm run test:wasm:strict` and `npm run build && npm run preview` to test real WebAssembly execution locally.
- **Benchmark:** `npm run benchmark:wasm` measures cold init, copy-in, warm native kernel, copy-out, and end-to-end vs JS median timings separately. Because JS–WASM buffer marshaling carries fixed overhead, WASM is not automatically faster on small educational inputs.
- **Extension Strategy:** Additional algorithms can join the pilot by exporting a thin `algolens_wasm_<id>` wrapper in `libraries/wasm/src/algolens_wasm.c`, adding the export symbol to `scripts/build-wasm.mjs`, and registering its spec in `src/algorithms/wasm/registry.js`.
