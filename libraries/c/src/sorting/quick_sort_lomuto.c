#include "algolens/sorting.h"
#include "../internal.h"

#define swap algolens_tu_quick_sort_lomuto_swap
#define partition algolens_tu_quick_sort_lomuto_partition
#define quickSort algolens_tu_quick_sort_lomuto_quickSort
#define printArray algolens_tu_quick_sort_lomuto_printArray
#define main algolens_tu_quick_sort_lomuto_main
#include "../../../../implementations/c/quick_sort_lomuto.c"
#undef swap
#undef partition
#undef quickSort
#undef printArray
#undef main

algolens_status_t algolens_quick_sort_lomuto(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_quick_sort_lomuto_quickSort(arr, 0, (int)(n - 1));
    return ALGOLENS_OK;
}
