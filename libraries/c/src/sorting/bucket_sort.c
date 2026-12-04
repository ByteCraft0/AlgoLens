#include "algolens/sorting.h"
#include "../internal.h"

#define bucketSort algolens_tu_bucket_sort_bucketSort
#define main algolens_tu_bucket_sort_main
#include "../../../../implementations/c/bucket_sort.c"
#undef bucketSort
#undef main

algolens_status_t algolens_bucket_sort(int *arr, size_t n, int bucket_count) {
    if (bucket_count <= 0) {
        return ALGOLENS_ERR_INVALID_ARG;
    }
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n <= 1) {
        return st;
    }
    return (algolens_tu_bucket_sort_bucketSort(arr, (int)n, bucket_count) == 0) ? ALGOLENS_OK : ALGOLENS_ERR_ALLOC;
}
