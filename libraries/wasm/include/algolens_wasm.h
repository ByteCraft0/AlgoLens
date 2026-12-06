#ifndef ALGOLENS_WASM_H
#define ALGOLENS_WASM_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define ALGOLENS_WASM_ABI_VERSION 0x010500u

/* Memory & metadata helpers */
uint32_t algolens_wasm_api_version(void);
void *algolens_wasm_alloc(size_t bytes);
void algolens_wasm_free(void *ptr);

/* Sorting (in-place on arr[0..n-1]) */
int32_t algolens_wasm_bubble_sort(int32_t *arr, int32_t n);
int32_t algolens_wasm_merge_sort(int32_t *arr, int32_t n);

/* Searching (non-mutating; writes 0-based index or -1 to *out_index) */
int32_t algolens_wasm_linear_search(const int32_t *arr, int32_t n, int32_t target, int32_t *out_index);
int32_t algolens_wasm_binary_search_iterative(const int32_t *arr, int32_t n, int32_t target, int32_t *out_index);

/* Two Pointers */
int32_t algolens_wasm_move_zeroes(int32_t *arr, int32_t n);
int32_t algolens_wasm_pair_with_target_sum(
    const int32_t *arr,
    int32_t n,
    int32_t target_lo,
    int32_t target_hi,
    int32_t *out_left,
    int32_t *out_right,
    int32_t *out_found
);

/* Sliding Window */
int32_t algolens_wasm_maximum_sum_subarray_k(
    const int32_t *values,
    int32_t length,
    int32_t k,
    int32_t *out_found,
    int32_t *out_start,
    int32_t *out_end,
    int32_t *out_sum_lo,
    int32_t *out_sum_hi
);

int32_t algolens_wasm_sliding_window_maximum(
    const int32_t *values,
    int32_t length,
    int32_t k,
    int32_t *out_found,
    int32_t **out_items_ptr,
    int32_t *out_count
);

/* Strings (printable ASCII [32, 126], explicit byte lengths) */
int32_t algolens_wasm_knuth_morris_pratt(
    const uint8_t *text,
    int32_t text_len,
    const uint8_t *pattern,
    int32_t pattern_len,
    int32_t **out_matches_ptr,
    int32_t *out_count
);

int32_t algolens_wasm_manachers_algorithm(
    const uint8_t *text,
    int32_t text_len,
    int32_t *out_found,
    int32_t *out_start,
    int32_t *out_end,
    int32_t *out_length
);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_WASM_H */
