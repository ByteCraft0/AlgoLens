#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_minimum_window_substring(const char *source, size_t length, const char *pattern, size_t width, algolens_window_result *out) {
    if (!out || (!source && length) || (!pattern && width)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX || width > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    for (size_t index = 0; index < length; ++index) {
        if (source[index] < 32 || source[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    for (size_t index = 0; index < width; ++index) {
        if (pattern[index] < 32 || pattern[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }

    if (!width) {
        out->found = 1;
        return ALGOLENS_OK;
    }
    int deficit[128] = {0};
    for (size_t index = 0; index < width; ++index) ++deficit[(unsigned char)pattern[index]];
    size_t missing = width, left = 0;
    for (size_t right = 0; right < length; ++right) {
        if (deficit[(unsigned char)source[right]]-- > 0) --missing;
        while (!missing) {
            if (!out->found || right + 1 - left < out->end - out->start) {
                out->found = 1; out->start = left; out->end = right + 1;
            }
            if (++deficit[(unsigned char)source[left++]] > 0) ++missing;
        }
    }
    return ALGOLENS_OK;
}

/* Compile with -DALGOLENS_DEMO to run this example. */
#ifdef ALGOLENS_DEMO
#include <stdio.h>
int main(void) {
    const char source[] = "ADOBECODEBANC";
    const char pattern[] = "ABC";
    algolens_window_result result;
    if (algolens_minimum_window_substring(source, sizeof(source) - 1, pattern, sizeof(pattern) - 1, &result) != ALGOLENS_OK) return 1;
    if (result.found) printf("window = [%lu, %lu)\n", (unsigned long)result.start, (unsigned long)result.end);
    else puts("No window");
    free(result.items);
    return 0;
}
#endif
