#include "algolens/sorting.h"
#include "../internal.h"

#define pigeonholeSort algolens_tu_pigeonhole_sort_pigeonholeSort
#define main algolens_tu_pigeonhole_sort_main
#include "../../../../implementations/c/pigeonhole_sort.c"
#undef pigeonholeSort
#undef main

algolens_status_t algolens_pigeonhole_sort(int *arr, size_t n) {
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    int min_v = arr[0];
    int max_v = arr[0];
    for (size_t i = 1; i < n; i++) {
        if (arr[i] < min_v) min_v = arr[i];
        if (arr[i] > max_v) max_v = arr[i];
    }
    long long span = (long long)max_v - (long long)min_v + 1LL;
    if (span <= 0 || span > 10000LL) {
        return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    return (algolens_tu_pigeonhole_sort_pigeonholeSort(arr, (int)n) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
}
