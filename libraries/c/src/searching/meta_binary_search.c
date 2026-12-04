#include "algolens/searching.h"
#include "../internal.h"

#define metaBinarySearch algolens_tu_meta_binary_search_metaBinarySearch
#define main algolens_tu_meta_binary_search_main
#include "../../../../implementations/c/meta_binary_search.c"
#undef metaBinarySearch
#undef main

algolens_status_t algolens_meta_binary_search(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_meta_binary_search_metaBinarySearch(arr, (int)n, target);
    return ALGOLENS_OK;
}
