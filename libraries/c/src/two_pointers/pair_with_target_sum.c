#include "algolens/two_pointers.h"
#include "../internal.h"

#define pairWithTargetSum algolens_tu_pair_with_target_sum_pairWithTargetSum
#define main algolens_tu_pair_with_target_sum_main
#include "../../../../implementations/c/pair_with_target_sum.c"
#undef pairWithTargetSum
#undef main

algolens_status_t algolens_pair_with_target_sum(
    const int *arr,
    size_t n,
    long long target,
    int *out_left,
    int *out_right,
    int *out_found
) {
    if (out_left != NULL) *out_left = -1;
    if (out_right != NULL) *out_right = -1;
    if (out_found != NULL) *out_found = 0;
    if (out_left == NULL || out_right == NULL || out_found == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    algolens_status_t st = algolens_validate_array_arg(arr, n);
    if (st != ALGOLENS_OK || n < 2) {
        return st;
    }
    *out_found = algolens_tu_pair_with_target_sum_pairWithTargetSum(arr, (int)n, target, out_left, out_right);
    return ALGOLENS_OK;
}
