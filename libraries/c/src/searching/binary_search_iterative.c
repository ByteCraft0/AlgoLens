#include "algolens/searching.h"
#include "../internal.h"

#define binarySearchIterative algolens_tu_binary_search_iterative_binarySearchIterative
#define main algolens_tu_binary_search_iterative_main
#include "../../../../implementations/c/binary_search_iterative.c"
#undef binarySearchIterative
#undef main

algolens_status_t algolens_binary_search_iterative(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_binary_search_iterative_binarySearchIterative(arr, (int)n, target);
    return ALGOLENS_OK;
}
