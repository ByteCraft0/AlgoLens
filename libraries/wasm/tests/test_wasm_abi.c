#include "algolens_wasm.h"

#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    assert(algolens_wasm_api_version() == ALGOLENS_WASM_ABI_VERSION);

    /* 1. Bubble Sort & Merge Sort */
    int32_t a1[] = {5, -2, 4, 0, 4};
    assert(algolens_wasm_bubble_sort(a1, 5) == 0);
    assert(a1[0] == -2 && a1[1] == 0 && a1[2] == 4 && a1[3] == 4 && a1[4] == 5);
    assert(algolens_wasm_bubble_sort(NULL, 0) == 0);
    assert(algolens_wasm_bubble_sort(NULL, -1) != 0);

    int32_t a2[] = {10, -10, 3, 1};
    assert(algolens_wasm_merge_sort(a2, 4) == 0);
    assert(a2[0] == -10 && a2[1] == 1 && a2[2] == 3 && a2[3] == 10);

    /* 2. Linear & Binary Search */
    int32_t sorted[] = {-5, 0, 3, 7, 12};
    int32_t idx = -99;
    assert(algolens_wasm_linear_search(sorted, 5, 7, &idx) == 0 && idx == 3);
    assert(algolens_wasm_linear_search(sorted, 5, 99, &idx) == 0 && idx == -1);
    assert(algolens_wasm_binary_search_iterative(sorted, 5, 0, &idx) == 0 && idx == 1);
    assert(algolens_wasm_binary_search_iterative(NULL, 0, 5, &idx) == 0 && idx == -1);

    /* 3. Move Zeroes & Pair With Target Sum (64-bit lo/hi target) */
    int32_t mz[] = {0, 1, 0, -3, 12};
    assert(algolens_wasm_move_zeroes(mz, 5) == 0);
    assert(mz[0] == 1 && mz[1] == -3 && mz[2] == 12 && mz[3] == 0 && mz[4] == 0);

    int32_t tp[] = {-4, 1, 2, 7, 11};
    int32_t left = -1, right = -1, found = 0;
    assert(algolens_wasm_pair_with_target_sum(tp, 5, 9, 0, &left, &right, &found) == 0);
    assert(found == 1 && left == 2 && right == 3);
    assert(algolens_wasm_pair_with_target_sum(tp, 5, 100, 0, &left, &right, &found) == 0);
    assert(found == 0);

    /* 4. Maximum Sum Subarray K & Sliding Window Maximum */
    int32_t sw[] = {2, 1, 5, 1, 3, 2};
    int32_t sw_found = 0, sw_start = 0, sw_end = 0, sum_lo = 0, sum_hi = 0;
    assert(algolens_wasm_maximum_sum_subarray_k(sw, 6, 3, &sw_found, &sw_start, &sw_end, &sum_lo, &sum_hi) == 0);
    assert(sw_found == 1 && sw_start == 2 && sw_end == 5 && sum_lo == 9 && sum_hi == 0);

    int32_t *max_items = NULL;
    int32_t max_count = 0;
    assert(algolens_wasm_sliding_window_maximum(sw, 6, 3, &sw_found, &max_items, &max_count) == 0);
    assert(sw_found == 1 && max_count == 4 && max_items != NULL);
    assert(max_items[0] == 5 && max_items[1] == 5 && max_items[2] == 5 && max_items[3] == 3);
    algolens_wasm_free(max_items);

    /* 5. Knuth-Morris-Pratt (overlapping) & Manacher */
    const uint8_t *text = (const uint8_t *)"aaaaa";
    const uint8_t *pat = (const uint8_t *)"aaa";
    int32_t *matches = NULL;
    int32_t match_count = 0;
    assert(algolens_wasm_knuth_morris_pratt(text, 5, pat, 3, &matches, &match_count) == 0);
    assert(match_count == 3 && matches[0] == 0 && matches[1] == 1 && matches[2] == 2);
    algolens_wasm_free(matches);

    const uint8_t *pal = (const uint8_t *)"babad";
    int32_t p_found = 0, p_start = 0, p_end = 0, p_len = 0;
    assert(algolens_wasm_manachers_algorithm(pal, 5, &p_found, &p_start, &p_end, &p_len) == 0);
    assert(p_found == 1 && p_start == 0 && p_end == 3 && p_len == 3);

    printf("test_wasm_abi: 10/10 pilot ABI checks passed.\n");
    return 0;
}
