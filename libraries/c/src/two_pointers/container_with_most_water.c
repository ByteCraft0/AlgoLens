#include "algolens/two_pointers.h"
#include "../internal.h"

#define containerWithMostWater algolens_tu_container_with_most_water_containerWithMostWater
#define main algolens_tu_container_with_most_water_main
#include "../../../../implementations/c/container_with_most_water.c"
#undef containerWithMostWater
#undef main

algolens_status_t algolens_container_with_most_water(
    const int *height,
    size_t n,
    long long *out_area,
    int *out_left,
    int *out_right
) {
    if (out_left != NULL) *out_left = -1;
    if (out_right != NULL) *out_right = -1;
    if (out_area == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_area = 0LL;
    algolens_status_t st = algolens_validate_array_arg(height, n);
    if (st != ALGOLENS_OK) {
        return st;
    }
    for (size_t i = 0; i < n; i++) {
        if (height[i] < 0) {
            return ALGOLENS_ERR_INVALID_DOMAIN;
        }
    }
    if (n < 2) {
        return ALGOLENS_OK;
    }
    *out_area = algolens_tu_container_with_most_water_containerWithMostWater(height, (int)n, out_left, out_right);
    return ALGOLENS_OK;
}
