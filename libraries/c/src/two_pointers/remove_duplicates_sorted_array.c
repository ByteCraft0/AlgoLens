#include "algolens/two_pointers.h"
#include "../internal.h"

#define removeDuplicatesSortedArray algolens_tu_remove_duplicates_sorted_array_removeDuplicatesSortedArray
#define main algolens_tu_remove_duplicates_sorted_array_main
#include "../../../../implementations/c/remove_duplicates_sorted_array.c"
#undef removeDuplicatesSortedArray
#undef main

algolens_status_t algolens_remove_duplicates_sorted_array(
    int *arr,
    size_t n,
    size_t *out_len
) {
    if (out_len == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_len = 0;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_len = (size_t)algolens_tu_remove_duplicates_sorted_array_removeDuplicatesSortedArray(arr, (int)n);
    return ALGOLENS_OK;
}
