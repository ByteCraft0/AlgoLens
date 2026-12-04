#include "algolens/sorting.h"
#include "../internal.h"

#define bubbleSort algolens_tu_bubble_sort_bubbleSort
#define main algolens_tu_bubble_sort_main
#include "../../../../implementations/c/bubble_sort.c"
#undef bubbleSort
#undef main

algolens_status_t algolens_bubble_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_bubble_sort_bubbleSort(arr, (int)n);
    return ALGOLENS_OK;
}
