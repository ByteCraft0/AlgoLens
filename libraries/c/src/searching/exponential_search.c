#include "algolens/searching.h"
#include "../internal.h"

#define exponentialSearch algolens_tu_exponential_search_exponentialSearch
#define main algolens_tu_exponential_search_main
#include "../../../../implementations/c/exponential_search.c"
#undef exponentialSearch
#undef main

algolens_status_t algolens_exponential_search(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_exponential_search_exponentialSearch(arr, (int)n, target);
    return ALGOLENS_OK;
}
