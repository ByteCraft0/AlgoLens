#include "algolens/sorting.h"
#include "../internal.h"

#define swap algolens_tu_heap_sort_swap
#define heapify algolens_tu_heap_sort_heapify
#define heapSort algolens_tu_heap_sort_heapSort
#define main algolens_tu_heap_sort_main
#include "../../../../implementations/c/heap_sort.c"
#undef swap
#undef heapify
#undef heapSort
#undef main

algolens_status_t algolens_heap_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_heap_sort_heapSort(arr, (int)n);
    return ALGOLENS_OK;
}
