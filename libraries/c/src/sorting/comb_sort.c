#include "algolens/sorting.h"
#include "../internal.h"

#define combSort algolens_tu_comb_sort_combSort
#define main algolens_tu_comb_sort_main
#include "../../../../implementations/c/comb_sort.c"
#undef combSort
#undef main

algolens_status_t algolens_comb_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_comb_sort_combSort(arr, (int)n);
    return ALGOLENS_OK;
}
