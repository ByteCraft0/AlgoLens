#include "algolens/two_pointers.h"
#include "../internal.h"
#include <stdlib.h>

/*
 * Narrowly-scoped C library adaptation of `implementations/c/four_sum.c`.
 * Canonical file writes into a fixed-capacity outQuads[][4]; this adaptation
 * dynamically grows algolens_tuples4_t with explicit algolens_tuples4_free() ownership.
 */

static void insertion_sort_copy(int *arr, size_t n) {
    for (size_t i = 1; i < n; i++) {
        int key = arr[i];
        size_t j = i;
        while (j > 0 && arr[j - 1] > key) {
            arr[j] = arr[j - 1];
            j--;
        }
        arr[j] = key;
    }
}

static algolens_status_t push_quad(algolens_tuples4_t *out, int a, int b, int c, int d) {
    if (out->len == out->capacity) {
        size_t next_cap = (out->capacity == 0) ? 16 : out->capacity * 2;
        if (next_cap < out->capacity || next_cap > SIZE_MAX / sizeof(int[4])) {
            return ALGOLENS_ERR_OVERFLOW;
        }
        int (*grown)[4] = (int (*)[4])algolens_safe_realloc(out->data, next_cap, sizeof(int[4]));
        if (grown == NULL) {
            return ALGOLENS_ERR_ALLOC;
        }
        out->data = grown;
        out->capacity = next_cap;
    }
    out->data[out->len][0] = a;
    out->data[out->len][1] = b;
    out->data[out->len][2] = c;
    out->data[out->len][3] = d;
    out->len++;
    return ALGOLENS_OK;
}

algolens_status_t algolens_four_sum(
    const int *arr,
    size_t n,
    long long target,
    algolens_tuples4_t *out
) {
    if (out == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    out->data = NULL;
    out->len = 0;
    out->capacity = 0;

    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK) {
        return st;
    }
    if (n < 4) {
        return ALGOLENS_OK;
    }

    int *sorted = (int *)algolens_safe_malloc(n, sizeof(int));
    if (sorted == NULL) {
        return ALGOLENS_ERR_ALLOC;
    }
    for (size_t idx = 0; idx < n; idx++) {
        sorted[idx] = arr[idx];
    }
    insertion_sort_copy(sorted, n);

    for (size_t i = 0; i + 3 < n; i++) {
        if (i > 0 && sorted[i] == sorted[i - 1]) {
            continue;
        }
        for (size_t j = i + 1; j + 2 < n; j++) {
            if (j > i + 1 && sorted[j] == sorted[j - 1]) {
                continue;
            }
            size_t left = j + 1;
            size_t right = n - 1;
            while (left < right) {
                long long sum = (long long)sorted[i]
                    + (long long)sorted[j]
                    + (long long)sorted[left]
                    + (long long)sorted[right];
                if (sum == target) {
                    st = push_quad(out, sorted[i], sorted[j], sorted[left], sorted[right]);
                    if (st != ALGOLENS_OK) {
                        free(sorted);
                        algolens_tuples4_free(out);
                        return st;
                    }
                    while (left < right && sorted[left] == sorted[left + 1]) {
                        left++;
                    }
                    while (left < right && sorted[right] == sorted[right - 1]) {
                        right--;
                    }
                    left++;
                    if (right == 0) {
                        break;
                    }
                    right--;
                } else if (sum < target) {
                    left++;
                } else {
                    if (right == 0) {
                        break;
                    }
                    right--;
                }
            }
        }
    }

    free(sorted);
    return ALGOLENS_OK;
}
