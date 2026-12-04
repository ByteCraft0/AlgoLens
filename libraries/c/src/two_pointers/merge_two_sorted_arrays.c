#include "algolens/two_pointers.h"
#include "../internal.h"

#define mergeTwoSortedArrays algolens_tu_merge_two_sorted_arrays_mergeTwoSortedArrays
#define main algolens_tu_merge_two_sorted_arrays_main
#include "../../../../implementations/c/merge_two_sorted_arrays.c"
#undef mergeTwoSortedArrays
#undef main

algolens_status_t algolens_merge_two_sorted_arrays(
    const int *a,
    size_t n_a,
    const int *b,
    size_t n_b,
    algolens_int_array_t *out
) {
    if (out == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    out->data = NULL;
    out->len = 0;
    algolens_status_t st = algolens_validate_array_arg(a, n_a);
    if (st != ALGOLENS_OK) {
        return st;
    }
    st = algolens_validate_array_arg(b, n_b);
    if (st != ALGOLENS_OK) {
        return st;
    }
    if (n_a > (size_t)INT_MAX - n_b) {
        return ALGOLENS_ERR_OVERFLOW;
    }
    size_t total = n_a + n_b;
    if (total == 0) {
        return ALGOLENS_OK;
    }
    int *buf = (int *)algolens_safe_malloc(total, sizeof(int));
    if (buf == NULL) {
        return ALGOLENS_ERR_ALLOC;
    }
    int written = algolens_tu_merge_two_sorted_arrays_mergeTwoSortedArrays(a, (int)n_a, b, (int)n_b, buf);
    out->data = buf;
    out->len = (size_t)written;
    return ALGOLENS_OK;
}
