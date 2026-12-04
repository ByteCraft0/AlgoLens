#include "algolens/searching.h"
#include "../internal.h"

#define uniformBinarySearch algolens_tu_uniform_binary_search_uniformBinarySearch
#define main algolens_tu_uniform_binary_search_main
#include "../../../../implementations/c/uniform_binary_search.c"
#undef uniformBinarySearch
#undef main

algolens_status_t algolens_uniform_binary_search(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_uniform_binary_search_uniformBinarySearch(arr, (int)n, target);
    return ALGOLENS_OK;
}
