#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_maximum_consecutive_ones_iii(const int *values, size_t length, int k, algolens_window_result *out) {
    if (!out || (!values && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    if (k < 0) return ALGOLENS_ERR_INVALID_DOMAIN;
    for (size_t index = 0; index < length; ++index) {
        if (values[index] != 0 && values[index] != 1) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    size_t left = 0;
    long long total = 0;
    out->found = 1;
    for (size_t right = 0; right < length; ++right) {
        total += values[right] == 0;
        while (total > k) {
            total -= values[left++] == 0;
        }
        if (right + 1 - left > out->end - out->start) {
            out->found = 1; out->start = left; out->end = right + 1;
        }
    }
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const int values[] = {1, 0, 1, 1, 0, 1};
    algolens_window_result result;
    if (algolens_maximum_consecutive_ones_iii(values, sizeof(values) / sizeof(values[0]), 1, &result) != ALGOLENS_OK) return 1;
    if (result.found) printf("window = [%lu, %lu)\n", (unsigned long)result.start, (unsigned long)result.end);
    else puts("No window");
    free(result.items);
    return 0;
}
#endif
