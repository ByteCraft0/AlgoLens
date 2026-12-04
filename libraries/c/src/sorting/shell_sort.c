#include "algolens/sorting.h"
#include "../internal.h"

#define shellSort algolens_tu_shell_sort_shellSort
#define main algolens_tu_shell_sort_main
#include "../../../../implementations/c/shell_sort.c"
#undef shellSort
#undef main

algolens_status_t algolens_shell_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_shell_sort_shellSort(arr, (int)n);
    return ALGOLENS_OK;
}
