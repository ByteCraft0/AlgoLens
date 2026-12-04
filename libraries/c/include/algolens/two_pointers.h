#ifndef ALGOLENS_TWO_POINTERS_H
#define ALGOLENS_TWO_POINTERS_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

algolens_status_t algolens_pair_with_target_sum(
    const int *arr,
    size_t n,
    long long target,
    int *out_left,
    int *out_right,
    int *out_found
);

/* Domain: height[i] >= 0; returns ALGOLENS_ERR_INVALID_DOMAIN on negative heights. */
algolens_status_t algolens_container_with_most_water(
    const int *height,
    size_t n,
    long long *out_area,
    int *out_left,
    int *out_right
);

/* Domain: height[i] >= 0; returns ALGOLENS_ERR_INVALID_DOMAIN on negative heights. */
algolens_status_t algolens_trapping_rain_water(
    const int *height,
    size_t n,
    long long *out_water
);

/* In-place array reversal. */
algolens_status_t algolens_reverse_array(int *arr, size_t n);

/* Allocates `out->data` (length n); caller must call algolens_long_array_free(out). */
algolens_status_t algolens_sorted_squares(
    const int *arr,
    size_t n,
    algolens_long_array_t *out
);

/* In-place compaction; sets *out_len to compacted prefix length k. */
algolens_status_t algolens_remove_duplicates_sorted_array(
    int *arr,
    size_t n,
    size_t *out_len
);

/* In-place compaction; sets *out_len to compacted prefix length k. */
algolens_status_t algolens_remove_element(
    int *arr,
    size_t n,
    int target_val,
    size_t *out_len
);

/* In-place compaction moving zeroes to tail. */
algolens_status_t algolens_move_zeroes(int *arr, size_t n);

/* Allocates `out->data` (length n_a + n_b); caller must call algolens_int_array_free(out). */
algolens_status_t algolens_merge_two_sorted_arrays(
    const int *a,
    size_t n_a,
    const int *b,
    size_t n_b,
    algolens_int_array_t *out
);

/* Allocates `out->data` (length <= min(n_a, n_b)); caller must call algolens_int_array_free(out). */
algolens_status_t algolens_intersection_sorted_arrays(
    const int *a,
    size_t n_a,
    const int *b,
    size_t n_b,
    algolens_int_array_t *out
);

/* Allocates `out->data` dynamically; caller must call algolens_tuples3_free(out). */
algolens_status_t algolens_three_sum(
    const int *arr,
    size_t n,
    long long target,
    algolens_tuples3_t *out
);

/* Allocates `out->data` dynamically; caller must call algolens_tuples4_free(out). */
algolens_status_t algolens_four_sum(
    const int *arr,
    size_t n,
    long long target,
    algolens_tuples4_t *out
);

/* Domain: elements strictly in {0, 1, 2}; returns ALGOLENS_ERR_INVALID_DOMAIN otherwise. */
algolens_status_t algolens_dutch_national_flag(int *arr, size_t n);

/* In-place partitioning around pivot; sets *out_boundary in [0..n]. */
algolens_status_t algolens_partition_array(
    int *arr,
    size_t n,
    int pivot,
    size_t *out_boundary
);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_TWO_POINTERS_H */
