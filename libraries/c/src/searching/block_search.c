#include "algolens/searching.h"
#include "../internal.h"

#define blockSearchWithSize algolens_tu_block_search_blockSearchWithSize
#define blockSearch algolens_tu_block_search_blockSearch
#define main algolens_tu_block_search_main
#include "../../../../implementations/c/block_search.c"
#undef blockSearchWithSize
#undef blockSearch
#undef main

algolens_status_t algolens_block_search_with_size(
    const int *arr,
    size_t n,
    int target,
    int block_size,
    int *out_index
) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    if (block_size < 0) {
        return ALGOLENS_ERR_INVALID_ARG;
    }
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_block_search_blockSearchWithSize(arr, (int)n, target, block_size);
    return ALGOLENS_OK;
}

algolens_status_t algolens_block_search(const int *arr, size_t n, int target, int *out_index) {
    return algolens_block_search_with_size(arr, n, target, 0, out_index);
}
