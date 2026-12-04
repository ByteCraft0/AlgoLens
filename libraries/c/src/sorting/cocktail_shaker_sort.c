#include "algolens/sorting.h"
#include "../internal.h"

#define cocktailShakerSort algolens_tu_cocktail_shaker_sort_cocktailShakerSort
#define main algolens_tu_cocktail_shaker_sort_main
#include "../../../../implementations/c/cocktail_shaker_sort.c"
#undef cocktailShakerSort
#undef main

algolens_status_t algolens_cocktail_shaker_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    algolens_tu_cocktail_shaker_sort_cocktailShakerSort(arr, (int)n);
    return ALGOLENS_OK;
}
