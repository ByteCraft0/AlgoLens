#include "algolens/two_pointers.h"
#include "../internal.h"

#define partitionArray algolens_tu_partition_array_partitionArray
#define main algolens_tu_partition_array_main
#include "../../../../implementations/c/partition_array.c"
#undef partitionArray
#undef main

algolens_status_t algolens_partition_array(
    int *arr,
    size_t n,
    int pivot,
    size_t *out_boundary
) {
    if (out_boundary == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_boundary = 0;
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n == 0) {
        return st;
    }
    *out_boundary = (size_t)algolens_tu_partition_array_partitionArray(arr, (int)n, pivot);
    return ALGOLENS_OK;
}
