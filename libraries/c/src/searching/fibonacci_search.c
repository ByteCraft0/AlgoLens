#include "algolens/searching.h"
#include "../internal.h"

#define fibonacciSearch algolens_tu_fibonacci_search_fibonacciSearch
#define main algolens_tu_fibonacci_search_main
#include "../../../../implementations/c/fibonacci_search.c"
#undef fibonacciSearch
#undef main

algolens_status_t algolens_fibonacci_search(const int *arr, size_t n, int target, int *out_index) {
    if (out_index == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_index = -1;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_index = algolens_tu_fibonacci_search_fibonacciSearch(arr, (int)n, target);
    return ALGOLENS_OK;
}
