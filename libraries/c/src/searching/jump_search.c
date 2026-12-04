#include "algolens/searching.h"
#include "../internal.h"

#define jumpSearchWithBlock algolens_tu_jump_search_jumpSearchWithBlock
#define jumpSearch algolens_tu_jump_search_jumpSearch
#define main algolens_tu_jump_search_main
#include "../../../../implementations/c/jump_search.c"
#undef jumpSearchWithBlock
#undef jumpSearch
#undef main

algolens_status_t algolens_jump_search_with_block(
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
    *out_index = algolens_tu_jump_search_jumpSearchWithBlock(arr, (int)n, target, block_size);
    return ALGOLENS_OK;
}

algolens_status_t algolens_jump_search(const int *arr, size_t n, int target, int *out_index) {
    return algolens_jump_search_with_block(arr, n, target, 0, out_index);
}
