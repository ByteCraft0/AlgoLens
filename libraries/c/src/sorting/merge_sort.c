#include "algolens/sorting.h"
#include "../internal.h"
#include <stdlib.h>

/*
 * Narrowly-scoped C library adaptation of `implementations/c/merge_sort.c`.
 * Canonical file calls fprintf(stderr) and exit(EXIT_FAILURE) on malloc failure;
 * this adaptation propagates ALGOLENS_ERR_ALLOC cleanly without terminating.
 */

static algolens_status_t merge_ranges(int *arr, int left, int mid, int right) {
    int n1 = mid - left + 1;
    int n2 = right - mid;

    int *L = (int *)algolens_safe_malloc((size_t)n1, sizeof(int));
    int *R = (int *)algolens_safe_malloc((size_t)n2, sizeof(int));
    if (L == NULL || R == NULL) {
        free(L);
        free(R);
        return ALGOLENS_ERR_ALLOC;
    }

    for (int i = 0; i < n1; i++) {
        L[i] = arr[left + i];
    }
    for (int j = 0; j < n2; j++) {
        R[j] = arr[mid + 1 + j];
    }

    int i = 0;
    int j = 0;
    int k = left;
    while (i < n1 && j < n2) {
        if (L[i] <= R[j]) {
            arr[k++] = L[i++];
        } else {
            arr[k++] = R[j++];
        }
    }
    while (i < n1) {
        arr[k++] = L[i++];
    }
    while (j < n2) {
        arr[k++] = R[j++];
    }

    free(L);
    free(R);
    return ALGOLENS_OK;
}

static algolens_status_t merge_sort_rec(int *arr, int left, int right) {
    if (left >= right) {
        return ALGOLENS_OK;
    }
    int mid = left + (right - left) / 2;
    algolens_status_t st = merge_sort_rec(arr, left, mid);
    if (st != ALGOLENS_OK) {
        return st;
    }
    st = merge_sort_rec(arr, mid + 1, right);
    if (st != ALGOLENS_OK) {
        return st;
    }
    return merge_ranges(arr, left, mid, right);
}

algolens_status_t algolens_merge_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    return merge_sort_rec(arr, 0, (int)(n - 1));
}
