#include "algolens/sorting.h"
#include "../internal.h"

#define gnomeSort algolens_tu_gnome_sort_gnomeSort
#define main algolens_tu_gnome_sort_main
#include "../../../../implementations/c/gnome_sort.c"
#undef gnomeSort
#undef main

algolens_status_t algolens_gnome_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_gnome_sort_gnomeSort(arr, (int)n);
    return ALGOLENS_OK;
}
