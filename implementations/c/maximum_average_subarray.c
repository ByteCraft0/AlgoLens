#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_maximum_average_subarray(const int *values, size_t length, int k, algolens_window_result *out) {
    if (!out || (!values && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    if (k < 1 || (size_t)k > length) return ALGOLENS_ERR_INVALID_DOMAIN;
    long long sum = 0;
    for (int index = 0; index < k; ++index) sum += values[index];
    long long best = sum;
    for (size_t right = (size_t)k; right < length; ++right) {
        sum += (long long)values[right] - values[right - (size_t)k];
        if (sum > best) {
            best = sum;
            out->start = right + 1 - (size_t)k;
        }
    }
    out->found = 1;
    out->end = out->start + (size_t)k;
    out->sum = best;
    out->average = (double)best / k;
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const int values[] = {-8, -2, -4, -1};
    algolens_window_result result;
    if (algolens_maximum_average_subarray(values, sizeof(values) / sizeof(values[0]), 2, &result) != ALGOLENS_OK) return 1;
    printf("average = %g\n", result.average);
    free(result.items);
    return 0;
}
#endif
