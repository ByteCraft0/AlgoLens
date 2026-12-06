# AlgoLens WebAssembly Backend (`libraries/wasm`)

Thin C99 ABI adapter layer compiling 10 pilot algorithms directly from `libraries/c` into a modularized ES6 WebAssembly artifact (`public/wasm/algolens_wasm.js` + `public/wasm/algolens_wasm.wasm`) via Emscripten (`emcc`).

## Pilot Algorithms (10)
1. `bubble-sort` -> `algolens_wasm_bubble_sort`
2. `merge-sort` -> `algolens_wasm_merge_sort`
3. `binary-search-iterative` -> `algolens_wasm_binary_search_iterative`
4. `linear-search` -> `algolens_wasm_linear_search`
5. `move-zeroes` -> `algolens_wasm_move_zeroes`
6. `pair-with-target-sum` -> `algolens_wasm_pair_with_target_sum`
7. `maximum-sum-subarray-k` -> `algolens_wasm_maximum_sum_subarray_k`
8. `sliding-window-maximum` -> `algolens_wasm_sliding_window_maximum`
9. `knuth-morris-pratt` -> `algolens_wasm_knuth_morris_pratt`
10. `manachers-algorithm` -> `algolens_wasm_manachers_algorithm`

## Build & Test
- `npm run build:wasm` (requires Emscripten `emcc` on `PATH` or `EMSDK`)
- `npm run build:wasm -- --mode=debug` (unoptimized `-O0 -g3 -sASSERTIONS=2` build)
- `npm run test:wasm` (Vitest WASM bridge, parity & lifecycle suite + native C ABI check when `gcc`/`emcc` is available)

## Memory & ABI Rules
- All pointer buffers entering or leaving WASM are `int32_t*` or `uint8_t*` in linear memory.
- 64-bit signed values (`target`, `sum`) cross the ABI boundary as explicit `(lo, hi)` `int32_t` halves to avoid JS `Number` precision loss and `WASM_BIGINT` coupling.
- Caller (JS bridge) allocates inputs via `algolens_wasm_alloc`, releases them in `try/finally` via `algolens_wasm_free`, and releases heap-allocated output arrays (`sliding_window_maximum`, `knuth_morris_pratt`) via `algolens_wasm_free`.
