#include "algolens/searching.h"
#include "../internal.h"

#define gallopingSearchWithHint algolens_tu_galloping_search_gallopingSearchWithHint
#define gallopingSearch algolens_tu_galloping_search_gallopingSearch
#define main algolens_tu_galloping_search_main
#include "../../../../implementations/c/galloping_search.c"
#undef gallopingSearchWithHint
#undef gallopingSearch
#undef main

algolens_status_t algolens_galloping_search(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_galloping_search_gallopingSearch(arr, (int)n, target);
    return ALGOLENS_OK;
}
