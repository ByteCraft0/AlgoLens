#include "algolens/searching.h"
#include "../internal.h"

#define lowerBound algolens_tu_lower_bound_lowerBound
#define main algolens_tu_lower_bound_main
#include "../../../../implementations/c/lower_bound.c"
#undef lowerBound
#undef main

algolens_status_t algolens_lower_bound(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = 0;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_lower_bound_lowerBound(arr, (int)n, target);
    return ALGOLENS_OK;
}
