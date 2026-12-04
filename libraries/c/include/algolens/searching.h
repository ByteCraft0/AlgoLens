#ifndef ALGOLENS_SEARCHING_H
#define ALGOLENS_SEARCHING_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

/*
 * All 20 searching algorithms are non-mutating on caller arrays.
 * `out_index` (or `out_coord`) must be non-NULL (returns ALGOLENS_ERR_NULL otherwise).
 * Empty arrays (`n == 0`) return ALGOLENS_OK with `*out_index = -1` (or `0` for lower/upper bound).
 */

algolens_status_t algolens_linear_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_sentinel_linear_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_binary_search_iterative(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_binary_search_recursive(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_jump_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_jump_search_with_block(const int *arr, size_t n, int target, int block_size, int *out_index);
algolens_status_t algolens_interpolation_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_exponential_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_fibonacci_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_ternary_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_uniform_binary_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_meta_binary_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_galloping_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_block_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_block_search_with_size(const int *arr, size_t n, int target, int block_size, int *out_index);
algolens_status_t algolens_first_occurrence_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_last_occurrence_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_lower_bound(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_upper_bound(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_rotated_array_search(const int *arr, size_t n, int target, int *out_index);
algolens_status_t algolens_nearly_sorted_array_search(const int *arr, size_t n, int target, int *out_index);

/* Row-major `matrix[rows * cols]`. */
algolens_status_t algolens_sorted_matrix_search(
    const int *matrix,
    size_t rows,
    size_t cols,
    int target,
    algolens_matrix_coord_t *out_coord
);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_SEARCHING_H */
