#include "algolens/sorting.h"
#include "../internal.h"

#define pancakeSort algolens_tu_pancake_sort_pancakeSort
#define main algolens_tu_pancake_sort_main
#include "../../../../implementations/c/pancake_sort.c"
#undef pancakeSort
#undef main

algolens_status_t algolens_pancake_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_pancake_sort_pancakeSort(arr, (int)n);
    return ALGOLENS_OK;
}
