#include "algolens/sorting.h"
#include "../internal.h"

#define introSort algolens_tu_intro_sort_introSort
#define main algolens_tu_intro_sort_main
#include "../../../../implementations/c/intro_sort.c"
#undef introSort
#undef main

algolens_status_t algolens_intro_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_intro_sort_introSort(arr, (int)n);
    return ALGOLENS_OK;
}
