#include "algolens/sorting.h"
#include "../internal.h"

#define timSort algolens_tu_tim_sort_timSort
#define main algolens_tu_tim_sort_main
#include "../../../../implementations/c/tim_sort.c"
#undef timSort
#undef main

algolens_status_t algolens_tim_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    return (algolens_tu_tim_sort_timSort(arr, (int)n) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
}
