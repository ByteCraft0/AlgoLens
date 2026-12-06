#include "algolens_wasm.h"

#include "algolens/searching.h"
#include "algolens/sliding_window.h"
#include "algolens/sorting.h"
#include "algolens/strings.h"
#include "algolens/two_pointers.h"

#include <limits.h>
#include <stdlib.h>
#include <string.h>

static int64_t unpack_i64(int32_t lo, int32_t hi) {
    uint64_t raw = ((uint64_t)(uint32_t)hi << 32) | (uint64_t)(uint32_t)lo;
    return (int64_t)raw;
}

static void pack_i64(int64_t val, int32_t *out_lo, int32_t *out_hi) {
    uint64_t raw = (uint64_t)val;
    if (out_lo) {
        *out_lo = (int32_t)(uint32_t)(raw & 0xFFFFFFFFu);
    }
    if (out_hi) {
        *out_hi = (int32_t)(uint32_t)((raw >> 32) & 0xFFFFFFFFu);
    }
}

uint32_t algolens_wasm_api_version(void) {
    return ALGOLENS_WASM_ABI_VERSION;
}

void *algolens_wasm_alloc(size_t bytes) {
    if (bytes == 0) {
        bytes = 1;
    }
    return calloc(1, bytes);
}

void algolens_wasm_free(void *ptr) {
    free(ptr);
}

int32_t algolens_wasm_bubble_sort(int32_t *arr, int32_t n) {
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    return (int32_t)algolens_bubble_sort((int *)arr, (size_t)n);
}

int32_t algolens_wasm_merge_sort(int32_t *arr, int32_t n) {
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    return (int32_t)algolens_merge_sort((int *)arr, (size_t)n);
}

int32_t algolens_wasm_linear_search(const int32_t *arr, int32_t n, int32_t target, int32_t *out_index) {
    int idx = -1;
    algolens_status_t st;
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_index) return ALGOLENS_ERR_NULL;
    st = algolens_linear_search((const int *)arr, (size_t)n, (int)target, &idx);
    *out_index = (int32_t)idx;
    return (int32_t)st;
}

int32_t algolens_wasm_binary_search_iterative(const int32_t *arr, int32_t n, int32_t target, int32_t *out_index) {
    int idx = -1;
    algolens_status_t st;
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_index) return ALGOLENS_ERR_NULL;
    st = algolens_binary_search_iterative((const int *)arr, (size_t)n, (int)target, &idx);
    *out_index = (int32_t)idx;
    return (int32_t)st;
}

int32_t algolens_wasm_move_zeroes(int32_t *arr, int32_t n) {
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    return (int32_t)algolens_move_zeroes((int *)arr, (size_t)n);
}

int32_t algolens_wasm_pair_with_target_sum(
    const int32_t *arr,
    int32_t n,
    int32_t target_lo,
    int32_t target_hi,
    int32_t *out_left,
    int32_t *out_right,
    int32_t *out_found
) {
    int left = -1;
    int right = -1;
    int found = 0;
    algolens_status_t st;
    if (n < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_left || !out_right || !out_found) return ALGOLENS_ERR_NULL;
    st = algolens_pair_with_target_sum(
        (const int *)arr,
        (size_t)n,
        (long long)unpack_i64(target_lo, target_hi),
        &left,
        &right,
        &found
    );
    *out_left = (int32_t)left;
    *out_right = (int32_t)right;
    *out_found = (int32_t)found;
    return (int32_t)st;
}

int32_t algolens_wasm_maximum_sum_subarray_k(
    const int32_t *values,
    int32_t length,
    int32_t k,
    int32_t *out_found,
    int32_t *out_start,
    int32_t *out_end,
    int32_t *out_sum_lo,
    int32_t *out_sum_hi
) {
    algolens_window_result res;
    algolens_status_t st;
    if (length < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_found || !out_start || !out_end || !out_sum_lo || !out_sum_hi) return ALGOLENS_ERR_NULL;
    memset(&res, 0, sizeof(res));
    st = algolens_maximum_sum_subarray_k((const int *)values, (size_t)length, (int)k, &res);
    *out_found = (int32_t)res.found;
    *out_start = (int32_t)res.start;
    *out_end = (int32_t)res.end;
    pack_i64((int64_t)res.sum, out_sum_lo, out_sum_hi);
    free(res.items);
    return (int32_t)st;
}

int32_t algolens_wasm_sliding_window_maximum(
    const int32_t *values,
    int32_t length,
    int32_t k,
    int32_t *out_found,
    int32_t **out_items_ptr,
    int32_t *out_count
) {
    algolens_window_result res;
    algolens_status_t st;
    if (length < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_found || !out_items_ptr || !out_count) return ALGOLENS_ERR_NULL;
    *out_found = 0;
    *out_items_ptr = NULL;
    *out_count = 0;
    memset(&res, 0, sizeof(res));
    st = algolens_sliding_window_maximum((const int *)values, (size_t)length, (int)k, &res);
    if (st != ALGOLENS_OK) {
        free(res.items);
        return (int32_t)st;
    }
    *out_found = (int32_t)(res.found || res.count > 0 ? 1 : 0);
    *out_count = (int32_t)res.count;
    if (res.count > 0 && res.items != NULL) {
        int32_t *buf = (int32_t *)algolens_wasm_alloc(res.count * sizeof(int32_t));
        if (!buf) {
            free(res.items);
            *out_found = 0;
            *out_count = 0;
            return ALGOLENS_ERR_ALLOC;
        }
        for (size_t i = 0; i < res.count; ++i) {
            buf[i] = (int32_t)res.items[i];
        }
        *out_items_ptr = buf;
    }
    free(res.items);
    return ALGOLENS_OK;
}

int32_t algolens_wasm_knuth_morris_pratt(
    const uint8_t *text,
    int32_t text_len,
    const uint8_t *pattern,
    int32_t pattern_len,
    int32_t **out_matches_ptr,
    int32_t *out_count
) {
    algolens_int_array_t res;
    algolens_status_t st;
    if (text_len < 0 || pattern_len < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_matches_ptr || !out_count) return ALGOLENS_ERR_NULL;
    *out_matches_ptr = NULL;
    *out_count = 0;
    memset(&res, 0, sizeof(res));
    st = algolens_knuth_morris_pratt(
        (const char *)text,
        (size_t)text_len,
        (const char *)pattern,
        (size_t)pattern_len,
        &res
    );
    if (st != ALGOLENS_OK) {
        algolens_int_array_free(&res);
        return (int32_t)st;
    }
    *out_count = (int32_t)res.len;
    if (res.len > 0 && res.data != NULL) {
        int32_t *buf = (int32_t *)algolens_wasm_alloc(res.len * sizeof(int32_t));
        if (!buf) {
            algolens_int_array_free(&res);
            *out_count = 0;
            return ALGOLENS_ERR_ALLOC;
        }
        for (size_t i = 0; i < res.len; ++i) {
            buf[i] = (int32_t)res.data[i];
        }
        *out_matches_ptr = buf;
    }
    algolens_int_array_free(&res);
    return ALGOLENS_OK;
}

int32_t algolens_wasm_manachers_algorithm(
    const uint8_t *text,
    int32_t text_len,
    int32_t *out_found,
    int32_t *out_start,
    int32_t *out_end,
    int32_t *out_length
) {
    algolens_palindrome_result_t res;
    algolens_status_t st;
    if (text_len < 0) return ALGOLENS_ERR_INVALID_ARG;
    if (!out_found || !out_start || !out_end || !out_length) return ALGOLENS_ERR_NULL;
    memset(&res, 0, sizeof(res));
    st = algolens_manachers_algorithm((const char *)text, (size_t)text_len, &res);
    *out_found = (int32_t)res.found;
    *out_start = (int32_t)res.start;
    *out_end = (int32_t)res.end;
    *out_length = (int32_t)res.length;
    return (int32_t)st;
}
