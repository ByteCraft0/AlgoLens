#include "algolens/sorting.h"
#include "../internal.h"

#define threeWayQuickSort algolens_tu_quick_sort_three_way_threeWayQuickSort
#define main algolens_tu_quick_sort_three_way_main
#include "../../../../implementations/c/quick_sort_three_way.c"
#undef threeWayQuickSort
#undef main

algolens_status_t algolens_three_way_quick_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_quick_sort_three_way_threeWayQuickSort(arr, 0, (int)(n - 1));
    return ALGOLENS_OK;
}
