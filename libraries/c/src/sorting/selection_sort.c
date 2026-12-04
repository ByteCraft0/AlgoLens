#include "algolens/sorting.h"
#include "../internal.h"

#define selectionSort algolens_tu_selection_sort_selectionSort
#define main algolens_tu_selection_sort_main
#include "../../../../implementations/c/selection_sort.c"
#undef selectionSort
#undef main

algolens_status_t algolens_selection_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_selection_sort_selectionSort(arr, (int)n);
    return ALGOLENS_OK;
}
