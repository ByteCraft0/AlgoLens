#include "algolens/two_pointers.h"
#include "../internal.h"

#define sortedSquares algolens_tu_sorted_squares_sortedSquares
#define main algolens_tu_sorted_squares_main
#include "../../../../implementations/c/sorted_squares.c"
#undef sortedSquares
#undef main

algolens_status_t algolens_sorted_squares(
    const int *arr,
    size_t n,
    algolens_long_array_t *out
) {
    if (out == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    out->data = NULL;
    out->len = 0;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    long long *buf = (long long *)algolens_safe_malloc(n, sizeof(long long));
    if (buf == NULL) {
        return ALGOLENS_ERR_ALLOC;
    }
    algolens_tu_sorted_squares_sortedSquares(arr, (int)n, buf);
    out->data = buf;
    out->len = n;
    return ALGOLENS_OK;
}
