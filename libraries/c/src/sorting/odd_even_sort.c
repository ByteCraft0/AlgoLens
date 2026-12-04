#include "algolens/sorting.h"
#include "../internal.h"

#define oddEvenSort algolens_tu_odd_even_sort_oddEvenSort
#define main algolens_tu_odd_even_sort_main
#include "../../../../implementations/c/odd_even_sort.c"
#undef oddEvenSort
#undef main

algolens_status_t algolens_odd_even_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_odd_even_sort_oddEvenSort(arr, (int)n);
    return ALGOLENS_OK;
}
