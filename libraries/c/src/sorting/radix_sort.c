#include "algolens/sorting.h"
#include "../internal.h"

#define radixSort algolens_tu_radix_sort_radixSort
#define main algolens_tu_radix_sort_main
#include "../../../../implementations/c/radix_sort.c"
#undef radixSort
#undef main

algolens_status_t algolens_radix_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    for (size_t i = 0; i < n; i++) {
        if (arr[i] < 0) {
            return ALGOLENS_ERR_INVALID_DOMAIN;
        }
    }
    return (algolens_tu_radix_sort_radixSort(arr, (int)n) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
}
