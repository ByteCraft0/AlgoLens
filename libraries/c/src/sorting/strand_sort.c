#include "algolens/sorting.h"
#include "../internal.h"

#define strandSort algolens_tu_strand_sort_strandSort
#define main algolens_tu_strand_sort_main
#include "../../../../implementations/c/strand_sort.c"
#undef strandSort
#undef main

algolens_status_t algolens_strand_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    return (algolens_tu_strand_sort_strandSort(arr, (int)n) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
}
