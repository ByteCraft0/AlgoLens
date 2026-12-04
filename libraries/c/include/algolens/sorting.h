#ifndef ALGOLENS_SORTING_H
#define ALGOLENS_SORTING_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

/*
 * All 25 sorting algorithms mutate `arr[0..n-1]` in-place in ascending order.
 * When `n == 0`, `arr` may be NULL or non-NULL and returns ALGOLENS_OK.
 * When `n > 0`, `arr == NULL` returns ALGOLENS_ERR_NULL.
 * When `n > (size_t)INT_MAX`, returns ALGOLENS_ERR_OVERFLOW.
 */

algolens_status_t algolens_bubble_sort(int *arr, size_t n);
algolens_status_t algolens_selection_sort(int *arr, size_t n);
algolens_status_t algolens_insertion_sort(int *arr, size_t n);
algolens_status_t algolens_merge_sort(int *arr, size_t n);
algolens_status_t algolens_quick_sort_lomuto(int *arr, size_t n);
algolens_status_t algolens_quick_sort_hoare(int *arr, size_t n);
algolens_status_t algolens_heap_sort(int *arr, size_t n);
algolens_status_t algolens_shell_sort(int *arr, size_t n);

/* Domain: value range (max - min + 1) <= 10000; returns ALGOLENS_ERR_INVALID_DOMAIN otherwise. */
algolens_status_t algolens_counting_sort(int *arr, size_t n);

/* Domain: all elements >= 0; returns ALGOLENS_ERR_INVALID_DOMAIN on negative values. */
algolens_status_t algolens_radix_sort(int *arr, size_t n);

/* Domain: bucket_count >= 1; returns ALGOLENS_ERR_INVALID_ARG if bucket_count <= 0. */
algolens_status_t algolens_bucket_sort(int *arr, size_t n, int bucket_count);

algolens_status_t algolens_cocktail_shaker_sort(int *arr, size_t n);
algolens_status_t algolens_comb_sort(int *arr, size_t n);
algolens_status_t algolens_gnome_sort(int *arr, size_t n);
algolens_status_t algolens_cycle_sort(int *arr, size_t n);

/* Domain: value range (max - min + 1) <= 10000; returns ALGOLENS_ERR_INVALID_DOMAIN otherwise. */
algolens_status_t algolens_pigeonhole_sort(int *arr, size_t n);

algolens_status_t algolens_tim_sort(int *arr, size_t n);
algolens_status_t algolens_intro_sort(int *arr, size_t n);
algolens_status_t algolens_three_way_quick_sort(int *arr, size_t n);

/* Zero global mutable state: uses deterministic local state or caller-supplied seed. */
algolens_status_t algolens_randomized_quick_sort(int *arr, size_t n);
algolens_status_t algolens_randomized_quick_sort_seeded(int *arr, size_t n, uint32_t seed);

/* Domain: n == 0 or power of two; returns ALGOLENS_ERR_INVALID_DOMAIN otherwise. */
algolens_status_t algolens_bitonic_sort(int *arr, size_t n);

algolens_status_t algolens_odd_even_sort(int *arr, size_t n);
algolens_status_t algolens_pancake_sort(int *arr, size_t n);
algolens_status_t algolens_strand_sort(int *arr, size_t n);
algolens_status_t algolens_tree_sort(int *arr, size_t n);

#ifdef __cplusplus
}
#endif

#endif /* ALGOLENS_SORTING_H */
