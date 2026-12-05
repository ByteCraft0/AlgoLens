#include "../../libraries/c/include/algolens/sliding_window.h"
#include <limits.h>
#include <stdint.h>
#include <stdlib.h>

algolens_status_t algolens_longest_substring_without_repeating(const char *source, size_t length, algolens_window_result *out) {
    if (!out || (!source && length)) return ALGOLENS_ERR_NULL;
    *out = (algolens_window_result){0};
    if (length > INT_MAX) return ALGOLENS_ERR_OVERFLOW;
    for (size_t index = 0; index < length; ++index) {
        if (source[index] < 32 || source[index] > 126) return ALGOLENS_ERR_INVALID_DOMAIN;
    }
    size_t left = 0;
    int counts[128] = {0};
    out->found = 1;
    for (size_t right = 0; right < length; ++right) {
        ++counts[(unsigned char)source[right]];
        while (counts[(unsigned char)source[right]] > 1) {
            --counts[(unsigned char)source[left++]];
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
    const char source[] = "abcbad";
    algolens_window_result result;
    if (algolens_longest_substring_without_repeating(source, sizeof(source) - 1, &result) != ALGOLENS_OK) return 1;
    if (result.found) printf("window = [%lu, %lu)\n", (unsigned long)result.start, (unsigned long)result.end);
    else puts("No window");
    free(result.items);
    return 0;
}
#endif
