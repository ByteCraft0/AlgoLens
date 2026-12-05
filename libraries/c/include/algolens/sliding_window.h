#ifndef ALGOLENS_SLIDING_WINDOW_H
#define ALGOLENS_SLIDING_WINDOW_H
#include "common.h"
#ifdef __cplusplus
extern "C" {
#endif

/* Half-open bounds index the caller's original input. Free items after success.
 * First-negative uses zero for a window with no negative value. */
typedef struct {
    int found;
    size_t start, end;
    long long sum;
    double average;
    int *items;
    size_t count;
} algolens_window_result;

algolens_status_t algolens_maximum_sum_subarray_k(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_maximum_average_subarray(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_first_negative_in_window(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_count_distinct_in_window(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_sliding_window_maximum(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_sliding_window_minimum(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_minimum_size_subarray_sum(const int *values, size_t length, int target, algolens_window_result *out);
algolens_status_t algolens_maximum_consecutive_ones_iii(const int *values, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_fruit_into_baskets(const int *values, size_t length, algolens_window_result *out);
algolens_status_t algolens_longest_substring_without_repeating(const char *source, size_t length, algolens_window_result *out);
algolens_status_t algolens_longest_substring_k_distinct(const char *source, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_minimum_window_substring(const char *source, size_t length, const char *pattern, size_t width, algolens_window_result *out);
algolens_status_t algolens_longest_repeating_character_replacement(const char *source, size_t length, int k, algolens_window_result *out);
algolens_status_t algolens_permutation_in_string(const char *source, size_t length, const char *pattern, size_t width, algolens_window_result *out);
algolens_status_t algolens_find_all_anagrams(const char *source, size_t length, const char *pattern, size_t width, algolens_window_result *out);
#ifdef __cplusplus
}
#endif
#endif
