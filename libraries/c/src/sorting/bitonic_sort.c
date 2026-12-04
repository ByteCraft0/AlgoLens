#include "algolens/sorting.h"
#include "../internal.h"

#define bitonicSort algolens_tu_bitonic_sort_bitonicSort
#define main algolens_tu_bitonic_sort_main
#include "../../../../implementations/c/bitonic_sort.c"
#undef bitonicSort
#undef main

algolens_status_t algolens_bitonic_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    if ((n & (n - 1)) != 0) {
        return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    return (algolens_tu_bitonic_sort_bitonicSort(arr, (int)n) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_INVALID_DOMAIN;
}
