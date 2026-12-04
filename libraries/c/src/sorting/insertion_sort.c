#include "algolens/sorting.h"
#include "../internal.h"

#define insertionSort algolens_tu_insertion_sort_insertionSort
#define printArray algolens_tu_insertion_sort_printArray
#define main algolens_tu_insertion_sort_main
#include "../../../../implementations/c/insertion_sort.c"
#undef insertionSort
#undef printArray
#undef main

algolens_status_t algolens_insertion_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_insertion_sort_insertionSort(arr, (int)n);
    return ALGOLENS_OK;
}
