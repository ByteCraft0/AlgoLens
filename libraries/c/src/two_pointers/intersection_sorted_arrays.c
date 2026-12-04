#include "algolens/two_pointers.h"
#include "../internal.h"

#define intersectionSortedArrays algolens_tu_intersection_sorted_arrays_intersectionSortedArrays
#define main algolens_tu_intersection_sorted_arrays_main
#include "../../../../implementations/c/intersection_sorted_arrays.c"
#undef intersectionSortedArrays
#undef main

algolens_status_t algolens_intersection_sorted_arrays(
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
    if (n_a == 0 || n_b == 0) {
        return ALGOLENS_OK;
    }
    size_t max_len = (n_a < n_b) ? n_a : n_b;
    int *buf = (int *)algolens_safe_malloc(max_len, sizeof(int));
    if (buf == NULL) {
        return ALGOLENS_ERR_ALLOC;
    }
    int written = algolens_tu_intersection_sorted_arrays_intersectionSortedArrays(a, (int)n_a, b, (int)n_b, buf);
    if (written == 0) {
        free(buf);
        return ALGOLENS_OK;
    }
    out->data = buf;
    out->len = (size_t)written;
    return ALGOLENS_OK;
}
