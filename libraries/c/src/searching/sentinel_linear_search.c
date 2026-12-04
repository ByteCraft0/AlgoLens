#include "algolens/searching.h"
#include "../internal.h"

#define sentinelLinearSearch algolens_tu_sentinel_linear_search_sentinelLinearSearch
#define main algolens_tu_sentinel_linear_search_main
#include "../../../../implementations/c/sentinel_linear_search.c"
#undef sentinelLinearSearch
#undef main

algolens_status_t algolens_sentinel_linear_search(
    const int *arr,
    size_t n,
    int target,
    int *out_index
) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    int stack_buf[256];
    int *buf = (n <= 256) ? stack_buf : (int *)algolens_safe_malloc(n, sizeof(int));
    if (buf == NULL) {
        return ALGOLENS_ERR_ALLOC;
    }
    for (size_t i = 0; i < n; i++) {
        buf[i] = arr[i];
    }
    *out_index = algolens_tu_sentinel_linear_search_sentinelLinearSearch(buf, (int)n, target);
    if (buf != stack_buf) {
        free(buf);
    }
    return ALGOLENS_OK;
}
