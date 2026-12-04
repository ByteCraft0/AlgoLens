#include "algolens/sorting.h"
#include "../internal.h"

#define cycleSort algolens_tu_cycle_sort_cycleSort
#define main algolens_tu_cycle_sort_main
#include "../../../../implementations/c/cycle_sort.c"
#undef cycleSort
#undef main

algolens_status_t algolens_cycle_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_cycle_sort_cycleSort(arr, (int)n);
    return ALGOLENS_OK;
}
