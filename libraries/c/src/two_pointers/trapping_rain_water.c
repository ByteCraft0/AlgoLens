#include "algolens/two_pointers.h"
#include "../internal.h"

#define trappingRainWater algolens_tu_trapping_rain_water_trappingRainWater
#define main algolens_tu_trapping_rain_water_main
#include "../../../../implementations/c/trapping_rain_water.c"
#undef trappingRainWater
#undef main

algolens_status_t algolens_trapping_rain_water(
    const int *height,
    size_t n,
    long long *out_water
) {
    if (out_water == NULL) {
        return ALGOLENS_ERR_NULL;
    }
    *out_water = 0LL;
    algolens_status_t st = algolens_validate_array_arg(height, n);
    if (st != ALGOLENS_OK) {
        return st;
    }
    for (size_t i = 0; i < n; i++) {
        if (height[i] < 0) {
            return ALGOLENS_ERR_INVALID_DOMAIN;
        }
    }
    if (n < 3) {
        return ALGOLENS_OK;
    }
    *out_water = algolens_tu_trapping_rain_water_trappingRainWater(height, (int)n);
    return ALGOLENS_OK;
}
